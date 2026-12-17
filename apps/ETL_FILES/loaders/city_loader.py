import logging

import pandas as pd
from sqlalchemy import text

from transformers.osm.admin_transform import normalize_admin_name
from utils.uuid_helper import generate_uuid


logger = logging.getLogger(__name__)

# Legacy PRF municipality names that differ by spelling, preposition, or official rename
# from current IBGE/OSM municipality names.
PRF_CITY_NAME_ALIASES: dict[tuple[str, str], str] = {
    ("BA", "muquem de sao francisco"): "muquem do sao francisco",
    ("MT", "santo antonio do leverger"): "santo antonio de leverger",
    ("PB", "santa teresinha"): "santa terezinha",
    ("PE", "belem de sao francisco"): "belem do sao francisco",
    ("PE", "sao caitano"): "sao caetano",
    ("RN", "acu"): "assu",
    ("RN", "ares"): "arez",
    ("RN", "augusto severo"): "campo grande",
    ("TO", "fortaleza do tabocao"): "tabocao",
}


class CityLoader:
    """
    Upsert OpenStreetMap municipality (`city`) rows into PostgreSQL:
    - Attaches each city to its corresponding `state.id` (`state_id`).
    - Updates existing `city` rows (preserving their primary key `id`).
    - Inserts new `city` rows for municipalities not yet in the database.
    """

    def __init__(self, postgres_loader):
        self.postgres_loader = postgres_loader

    def find_states(self) -> pd.DataFrame:
        """Retrieve existing states from PostgreSQL to resolve `state_id`."""
        query = text("""
            SELECT
                id AS state_id,
                state_code
            FROM state
        """)

        with self.postgres_loader.engine.connect() as connection:
            return pd.read_sql(query, connection)

    def associate_states(
        self,
        osm_cities_df: pd.DataFrame,
        states_df: pd.DataFrame,
    ) -> pd.DataFrame:
        """Attach `state_id` to each transformed OSM city by `state_code`."""
        matched_df = osm_cities_df.merge(
            states_df,
            on="state_code",
            how="inner",
            validate="many_to_one",
        )

        unmatched_count = len(osm_cities_df) - len(matched_df)
        if unmatched_count:
            logger.warning(
                "Skipped %s OSM cities because their state_code was not found in the database.",
                unmatched_count,
            )

        return matched_df

    def ensure_columns(self, include_geometry: bool = True) -> None:
        """Ensure enrichment columns exist on the `city` table."""
        statements = [
            "ALTER TABLE city ADD COLUMN IF NOT EXISTS city_name VARCHAR(255);",
            "ALTER TABLE city ADD COLUMN IF NOT EXISTS normalized_name VARCHAR(255);",
            "ALTER TABLE city ADD COLUMN IF NOT EXISTS ibge_code VARCHAR(7);",
            "ALTER TABLE city ADD COLUMN IF NOT EXISTS state_ibge_code VARCHAR(2);",
            "ALTER TABLE city ADD COLUMN IF NOT EXISTS source_relation_id BIGINT;",
            "ALTER TABLE city ADD COLUMN IF NOT EXISTS admin_level VARCHAR(10);",
            "ALTER TABLE city ADD COLUMN IF NOT EXISTS source_name VARCHAR(100);",
        ]
        if include_geometry:
            statements.append(
                "ALTER TABLE city ADD COLUMN IF NOT EXISTS geometry geometry(MultiPolygon, 4326);"
            )

        with self.postgres_loader.engine.begin() as connection:
            for stmt in statements:
                connection.execute(text(stmt))

    def find_cities(self) -> pd.DataFrame:
        """Retrieve existing cities from PostgreSQL."""
        query = text("""
            SELECT
                c.id AS city_id,
                c.city_name,
                c.state_id,
                s.state_code,
                c.ibge_code
            FROM city c
            JOIN state s ON s.id = c.state_id
        """)

        with self.postgres_loader.engine.connect() as connection:
            existing_cities_df = pd.read_sql(query, connection)

        if existing_cities_df.empty:
            existing_cities_df["normalized_name"] = pd.Series(dtype="object")
        else:
            existing_cities_df["normalized_name"] = [
                PRF_CITY_NAME_ALIASES.get(
                    (state_code, normalize_admin_name(city_name)),
                    normalize_admin_name(city_name),
                )
                for state_code, city_name in zip(
                    existing_cities_df["state_code"],
                    existing_cities_df["city_name"],
                )
            ]

        return existing_cities_df

    def associate_cities(
        self,
        osm_cities_df: pd.DataFrame,
        existing_cities_df: pd.DataFrame,
    ) -> tuple[pd.DataFrame, pd.DataFrame]:
        """
        Split `osm_cities_df` into `(to_update_df, to_insert_df)`.
        Matches existing rows first by `ibge_code` (when populated) and then by
        `(state_id, normalized_name)` for legacy PRF-loaded rows.
        """
        if existing_cities_df.empty:
            to_update_df = osm_cities_df.iloc[0:0].copy()
            to_update_df["city_id"] = pd.Series(dtype="object")
            return to_update_df, osm_cities_df.copy()

        # 1. Match by ibge_code for rows that already have one
        existing_with_ibge = existing_cities_df[
            existing_cities_df["ibge_code"].notna()
        ][["city_id", "ibge_code"]].drop_duplicates(subset=["ibge_code"])

        ibge_matched = osm_cities_df.merge(
            existing_with_ibge,
            on="ibge_code",
            how="inner",
            validate="one_to_one",
        )

        matched_ibge_codes = set(ibge_matched["ibge_code"])
        matched_city_ids = set(ibge_matched["city_id"])

        remaining_osm = osm_cities_df[
            ~osm_cities_df["ibge_code"].isin(matched_ibge_codes)
        ].copy()
        remaining_existing = existing_cities_df[
            ~existing_cities_df["city_id"].isin(matched_city_ids)
        ][["city_id", "state_id", "normalized_name"]].drop_duplicates(
            subset=["state_id", "normalized_name"]
        )

        # 2. Match remaining PRF-loaded rows by (state_id, normalized_name)
        name_matched = remaining_osm.merge(
            remaining_existing,
            on=["state_id", "normalized_name"],
            how="inner",
            validate="one_to_one",
        )

        to_update_df = pd.concat([ibge_matched, name_matched], ignore_index=True)

        all_matched_ibge = set(to_update_df["ibge_code"])
        to_insert_df = osm_cities_df[
            ~osm_cities_df["ibge_code"].isin(all_matched_ibge)
        ].copy()

        return to_update_df, to_insert_df

    def _build_records(
        self,
        df: pd.DataFrame,
        include_geometry: bool,
        is_insert: bool = False,
    ) -> list[dict]:
        records = []
        for row in df.itertuples(index=False):
            params = {
                "city_id": generate_uuid() if is_insert else row.city_id,
                "city_name": row.city_name,
                "normalized_name": row.normalized_name,
                "ibge_code": row.ibge_code,
                "state_ibge_code": row.state_ibge_code,
                "source_relation_id": int(row.source_relation_id),
                "admin_level": str(row.admin_level),
                "source_name": row.source_name,
                "state_id": row.state_id,
            }
            if include_geometry:
                params["geometry_wkt"] = (
                    row.geometry_wkt if pd.notna(row.geometry_wkt) else None
                )
            records.append(params)
        return records

    def load(self, df: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
        """
        Upsert transformed OSM `city` rows into PostgreSQL, attaching each city
        to its corresponding `state_id`. Returns `(updated_df, inserted_df)`.
        """
        include_geometry = "geometry_wkt" in df.columns

        # 1. Ensure target columns exist on `city`
        self.ensure_columns(include_geometry=include_geometry)

        # 2. Attach `state_id` from existing `state` rows
        states_df = self.find_states()
        cities_with_state_df = self.associate_states(df, states_df)

        if cities_with_state_df.empty:
            logger.info("No cities matched existing states to load.")
            empty_df = cities_with_state_df.copy()
            return empty_df, empty_df

        # 3. Split into existing cities (update) and new cities (insert)
        existing_cities_df = self.find_cities()
        to_update_df, to_insert_df = self.associate_cities(
            cities_with_state_df, existing_cities_df
        )

        # 4. Update existing city rows
        if not to_update_df.empty:
            if include_geometry:
                update_sql = text("""
                    UPDATE city
                    SET
                        city_name = :city_name,
                        normalized_name = :normalized_name,
                        ibge_code = :ibge_code,
                        state_ibge_code = :state_ibge_code,
                        source_relation_id = :source_relation_id,
                        admin_level = :admin_level,
                        source_name = :source_name,
                        state_id = :state_id,
                        geometry = CASE
                            WHEN :geometry_wkt IS NOT NULL
                            THEN ST_GeomFromText(:geometry_wkt, 4326)
                            ELSE geometry
                        END
                    WHERE id = :city_id
                """)
            else:
                update_sql = text("""
                    UPDATE city
                    SET
                        city_name = :city_name,
                        normalized_name = :normalized_name,
                        ibge_code = :ibge_code,
                        state_ibge_code = :state_ibge_code,
                        source_relation_id = :source_relation_id,
                        admin_level = :admin_level,
                        source_name = :source_name,
                        state_id = :state_id
                    WHERE id = :city_id
                """)

            update_records = self._build_records(
                to_update_df, include_geometry=include_geometry, is_insert=False
            )
            with self.postgres_loader.engine.begin() as connection:
                connection.execute(update_sql, update_records)

        # 5. Insert new city rows
        if not to_insert_df.empty:
            if include_geometry:
                insert_sql = text("""
                    INSERT INTO city (
                        id,
                        city_name,
                        normalized_name,
                        ibge_code,
                        state_ibge_code,
                        source_relation_id,
                        admin_level,
                        source_name,
                        state_id,
                        geometry
                    )
                    VALUES (
                        :city_id,
                        :city_name,
                        :normalized_name,
                        :ibge_code,
                        :state_ibge_code,
                        :source_relation_id,
                        :admin_level,
                        :source_name,
                        :state_id,
                        CASE
                            WHEN :geometry_wkt IS NOT NULL
                            THEN ST_GeomFromText(:geometry_wkt, 4326)
                            ELSE NULL
                        END
                    )
                """)
            else:
                insert_sql = text("""
                    INSERT INTO city (
                        id,
                        city_name,
                        normalized_name,
                        ibge_code,
                        state_ibge_code,
                        source_relation_id,
                        admin_level,
                        source_name,
                        state_id
                    )
                    VALUES (
                        :city_id,
                        :city_name,
                        :normalized_name,
                        :ibge_code,
                        :state_ibge_code,
                        :source_relation_id,
                        :admin_level,
                        :source_name,
                        :state_id
                    )
                """)

            insert_records = self._build_records(
                to_insert_df, include_geometry=include_geometry, is_insert=True
            )
            with self.postgres_loader.engine.begin() as connection:
                connection.execute(insert_sql, insert_records)

        logger.info(
            "Updated %s existing cities and inserted %s new cities.",
            len(to_update_df),
            len(to_insert_df),
        )
        return to_update_df, to_insert_df
