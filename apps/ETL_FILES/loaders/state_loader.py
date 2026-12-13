import logging

import pandas as pd
from sqlalchemy import text


logger = logging.getLogger(__name__)


class StateLoader:
    """Enrich existing PRF-loaded `state` rows with OpenStreetMap attributes and geometry."""

    def __init__(self, postgres_loader):
        self.postgres_loader = postgres_loader

    def find_states(self) -> pd.DataFrame:
        """Retrieve existing states from PostgreSQL."""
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
        osm_states_df: pd.DataFrame,
        existing_states_df: pd.DataFrame,
    ) -> pd.DataFrame:
        """Match transformed OSM states against existing database rows by `state_code`."""
        return osm_states_df.merge(
            existing_states_df,
            on="state_code",
            how="inner",
            validate="one_to_one",
        )

    def ensure_columns(self, include_geometry: bool = True) -> None:
        """Ensure enrichment columns exist on the `state` table."""
        statements = [
            "ALTER TABLE state ADD COLUMN IF NOT EXISTS state_name VARCHAR(255);",
            "ALTER TABLE state ADD COLUMN IF NOT EXISTS normalized_name VARCHAR(255);",
            "ALTER TABLE state ADD COLUMN IF NOT EXISTS ibge_code VARCHAR(2);",
            "ALTER TABLE state ADD COLUMN IF NOT EXISTS source_relation_id BIGINT;",
            "ALTER TABLE state ADD COLUMN IF NOT EXISTS admin_level VARCHAR(10);",
            "ALTER TABLE state ADD COLUMN IF NOT EXISTS source_name VARCHAR(100);",
        ]
        if include_geometry:
            statements.append(
                "ALTER TABLE state ADD COLUMN IF NOT EXISTS geometry geometry(MultiPolygon, 4326);"
            )

        with self.postgres_loader.engine.begin() as connection:
            for stmt in statements:
                connection.execute(text(stmt))

    def load(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Check existing `state` rows in PostgreSQL and update them with the new
        OpenStreetMap columns (`state_name`, `normalized_name`, `ibge_code`,
        `source_relation_id`, `admin_level`, `source_name`, and `geometry` if present).
        """
        include_geometry = "geometry_wkt" in df.columns

        # 1. Retrieve existing states loaded from PRF
        existing_states_df = self.find_states()

        # 2. Match OSM states with existing DB rows by state_code
        matched_df = self.associate_states(df, existing_states_df)

        unmatched_count = len(df) - len(matched_df)
        if unmatched_count:
            logger.warning(
                "Skipped %s OSM states because their state_code was not found in the database.",
                unmatched_count,
            )

        if matched_df.empty:
            logger.info("No matching states found to update.")
            return matched_df

        # 3. Ensure target columns exist on `state`
        self.ensure_columns(include_geometry=include_geometry)

        # 4. Update existing state rows with the new columns
        if include_geometry:
            update_sql = text("""
                UPDATE state
                SET
                    state_name = :state_name,
                    normalized_name = :normalized_name,
                    ibge_code = :ibge_code,
                    source_relation_id = :source_relation_id,
                    admin_level = :admin_level,
                    source_name = :source_name,
                    geometry = CASE
                        WHEN :geometry_wkt IS NOT NULL
                        THEN ST_GeomFromText(:geometry_wkt, 4326)
                        ELSE geometry
                    END
                WHERE id = :state_id
            """)
        else:
            update_sql = text("""
                UPDATE state
                SET
                    state_name = :state_name,
                    normalized_name = :normalized_name,
                    ibge_code = :ibge_code,
                    source_relation_id = :source_relation_id,
                    admin_level = :admin_level,
                    source_name = :source_name
                WHERE id = :state_id
            """)

        records = []
        for row in matched_df.itertuples(index=False):
            params = {
                "state_id": row.state_id,
                "state_name": row.state_name,
                "normalized_name": row.normalized_name,
                "ibge_code": row.ibge_code,
                "source_relation_id": int(row.source_relation_id),
                "admin_level": str(row.admin_level),
                "source_name": row.source_name,
            }
            if include_geometry:
                params["geometry_wkt"] = (
                    row.geometry_wkt if pd.notna(row.geometry_wkt) else None
                )
            records.append(params)

        with self.postgres_loader.engine.begin() as connection:
            connection.execute(update_sql, records)

        logger.info("Updated %s existing states with OSM columns.", len(matched_df))
        return matched_df
