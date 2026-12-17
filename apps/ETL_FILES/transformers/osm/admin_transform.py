import unicodedata

import pandas as pd


def normalize_admin_name(value: object) -> str:
    """Return a lowercased, accent-stripped, punctuation- and whitespace-normalized name."""
    text = str(value or "").strip()
    decomposed = unicodedata.normalize("NFKD", text)
    ascii_text = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    ascii_text = ascii_text.replace("'", "").replace("’", "").replace("-", " ")
    return " ".join(ascii_text.lower().split())


def extract_admin_tags(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()

    tag_columns = [
        "name",
        "boundary",
        "admin_level",
        "ISO3166-2",
        "IBGE:GEOCODIGO",
        "short_name",
        "ref",
        "type",
    ]

    for column in tag_columns:
        df[column] = df["tags"].apply(
            lambda tags: tags.get(column)
            if isinstance(tags, dict)
            else None
        )

    return df


def add_admin_source_information(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["source_name"] = "OpenStreetMap"
    return df


def rename_admin_columns(df: pd.DataFrame) -> pd.DataFrame:
    return df.rename(
        columns={
            "osm_id": "source_relation_id",
        }
    )


# ---------------------------------------------------------------------------
# State (admin_level=4) transformation pipeline
# ---------------------------------------------------------------------------

def filter_brazilian_states(df: pd.DataFrame) -> pd.DataFrame:
    return df[
        (df["boundary"] == "administrative") &
        (df["admin_level"] == "4") &
        (df["ISO3166-2"].str.fullmatch(r"BR-[A-Z]{2}", na=False))
    ].copy()


def derive_state_fields(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["state_code"] = df["ISO3166-2"].str.split("-", n=1).str[1]
    df["state_name"] = df["name"].astype(str).str.strip()
    df["normalized_name"] = df["state_name"].apply(normalize_admin_name)
    df["ibge_code"] = df["IBGE:GEOCODIGO"].astype(str).str.strip()
    return df


def remove_duplicate_states(df: pd.DataFrame) -> pd.DataFrame:
    return df.drop_duplicates(
        subset=["state_code"],
        ignore_index=True,
    )


def select_state_columns(df: pd.DataFrame) -> pd.DataFrame:
    return df[
        [
            "source_relation_id",
            "state_code",
            "state_name",
            "normalized_name",
            "ibge_code",
            "admin_level",
            "source_name",
            "members",
        ]
    ].copy()


def validate_states(df: pd.DataFrame) -> pd.DataFrame:
    required_columns = [
        "source_relation_id",
        "state_code",
        "state_name",
        "normalized_name",
        "ibge_code",
        "admin_level",
        "source_name",
    ]

    if df[required_columns].isna().any().any():
        raise ValueError("State transformation contains missing values.")

    if not df["state_code"].str.fullmatch(r"[A-Z]{2}").all():
        raise ValueError("Invalid Brazilian state_code found.")

    if not df["ibge_code"].str.fullmatch(r"\d{2}").all():
        raise ValueError("Invalid Brazilian state ibge_code found.")

    return df


def transform_osm_states(df: pd.DataFrame) -> pd.DataFrame:
    df = extract_admin_tags(df)
    df = filter_brazilian_states(df)
    df = derive_state_fields(df)
    df = add_admin_source_information(df)
    df = rename_admin_columns(df)
    df = remove_duplicate_states(df)
    df = select_state_columns(df)
    df = validate_states(df)
    return df


# ---------------------------------------------------------------------------
# Municipality / City (admin_level=8) transformation pipeline
# ---------------------------------------------------------------------------

def filter_brazilian_cities(df: pd.DataFrame) -> pd.DataFrame:
    cities = df[
        (df["boundary"] == "administrative") &
        (df["admin_level"] == "8") &
        (df["IBGE:GEOCODIGO"].str.fullmatch(r"\d{7}", na=False))
    ].copy()

    # In OSM, Distrito Federal has no admin_level=8 relation for Brasília;
    # the federal district (admin_level=4, IBGE=53) shares Brasília's boundary (IBGE=5300108).
    if "5300108" not in set(cities["IBGE:GEOCODIGO"]):
        df_relation = df[
            (df["boundary"] == "administrative") &
            (df["admin_level"] == "4") &
            (df["IBGE:GEOCODIGO"] == "53")
        ].copy()
        if not df_relation.empty:
            df_relation["name"] = "Brasília"
            df_relation["admin_level"] = "8"
            df_relation["IBGE:GEOCODIGO"] = "5300108"
            cities = pd.concat([cities, df_relation], ignore_index=True)

    return cities


def derive_city_fields(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["city_name"] = df["name"].astype(str).str.strip()
    df["normalized_name"] = df["city_name"].apply(normalize_admin_name)
    df["ibge_code"] = df["IBGE:GEOCODIGO"].astype(str).str.strip()
    df["state_ibge_code"] = df["ibge_code"].str[:2]
    return df


def associate_city_state_code(
    df: pd.DataFrame,
    states_df: pd.DataFrame,
) -> pd.DataFrame:
    state_map = dict(zip(states_df["ibge_code"], states_df["state_code"]))
    df = df.copy()
    df["state_code"] = df["state_ibge_code"].map(state_map)
    return df


def remove_duplicate_cities(df: pd.DataFrame) -> pd.DataFrame:
    return df.drop_duplicates(
        subset=["ibge_code"],
        ignore_index=True,
    )


def select_city_columns(df: pd.DataFrame) -> pd.DataFrame:
    columns = [
        "source_relation_id",
        "city_name",
        "normalized_name",
        "ibge_code",
        "state_ibge_code",
        "admin_level",
        "source_name",
        "members",
    ]
    if "state_code" in df.columns:
        columns.insert(3, "state_code")
    return df[columns].copy()


def validate_cities(df: pd.DataFrame) -> pd.DataFrame:
    required_columns = [
        "source_relation_id",
        "city_name",
        "normalized_name",
        "ibge_code",
        "state_ibge_code",
        "admin_level",
        "source_name",
    ]
    if "state_code" in df.columns:
        required_columns.append("state_code")

    if df[required_columns].isna().any().any():
        raise ValueError("City transformation contains missing values.")

    if not df["ibge_code"].str.fullmatch(r"\d{7}").all():
        raise ValueError("Invalid Brazilian municipality ibge_code found.")

    return df


def transform_osm_cities(
    df: pd.DataFrame,
    states_df: pd.DataFrame | None = None,
) -> pd.DataFrame:
    df = extract_admin_tags(df)
    df = filter_brazilian_cities(df)
    df = derive_city_fields(df)
    if states_df is not None:
        df = associate_city_state_code(df, states_df)
    df = add_admin_source_information(df)
    df = rename_admin_columns(df)
    df = remove_duplicate_cities(df)
    df = select_city_columns(df)
    df = validate_cities(df)
    return df


# ---------------------------------------------------------------------------
# Pure-Python Ring Stitching & WKT Geometry Reconstruction (SRID 4326)
# ---------------------------------------------------------------------------

def _stitch_ways_into_rings(
    way_node_lists: list[list[int]],
) -> tuple[list[list[int]], bool]:
    """
    Stitch unordered OSM way node lists into closed node-ID rings.
    Returns (closed_rings, all_closed).
    """
    remaining = [list(nodes) for nodes in way_node_lists if len(nodes) >= 2]
    closed_rings: list[list[int]] = []
    all_closed = True

    while remaining:
        current = remaining.pop(0)
        if current[0] == current[-1] and len(current) >= 4:
            closed_rings.append(current)
            continue

        extended = True
        while extended and current[0] != current[-1]:
            extended = False
            tail = current[-1]
            head = current[0]

            for idx, candidate in enumerate(remaining):
                if candidate[0] == tail:
                    current.extend(candidate[1:])
                    remaining.pop(idx)
                    extended = True
                    break
                if candidate[-1] == tail:
                    current.extend(reversed(candidate[:-1]))
                    remaining.pop(idx)
                    extended = True
                    break
                if candidate[-1] == head:
                    current = candidate[:-1] + current
                    remaining.pop(idx)
                    extended = True
                    break
                if candidate[0] == head:
                    current = list(reversed(candidate[1:])) + current
                    remaining.pop(idx)
                    extended = True
                    break

        if current[0] == current[-1] and len(current) >= 4:
            closed_rings.append(current)
        else:
            all_closed = False

    return closed_rings, all_closed


def _point_in_ring(
    point: tuple[float, float],
    ring: list[tuple[float, float]],
) -> bool:
    """Ray-casting point-in-polygon check for assigning inner holes to outer rings."""
    px, py = point
    inside = False
    n = len(ring)
    for i in range(n - 1):
        x1, y1 = ring[i]
        x2, y2 = ring[i + 1]
        if ((y1 > py) != (y2 > py)) and (
            px < (x2 - x1) * (py - y1) / ((y2 - y1) or 1e-15) + x1
        ):
            inside = not inside
    return inside


def _format_ring_wkt(coords: list[tuple[float, float]]) -> str:
    return "(" + ", ".join(f"{lon} {lat}" for lon, lat in coords) + ")"


def build_multipolygon_wkt(
    members: list[dict],
    ways_by_id: dict[int, list[int]],
    nodes_by_id: dict[int, tuple[float, float]],
) -> str | None:
    """
    Reconstruct a WKT MULTIPOLYGON string from a relation's members,
    way node lists, and node (lon, lat) coordinates.
    """
    outer_ways: list[list[int]] = []
    inner_ways: list[list[int]] = []

    for member in members:
        if member.get("type") != "w":
            continue
        way_nodes = ways_by_id.get(member.get("ref"))
        if not way_nodes:
            return None
        role = member.get("role", "")
        if role == "inner":
            inner_ways.append(way_nodes)
        else:
            outer_ways.append(way_nodes)

    if not outer_ways:
        return None

    outer_rings_ids, outer_ok = _stitch_ways_into_rings(outer_ways)
    inner_rings_ids, inner_ok = _stitch_ways_into_rings(inner_ways)
    if not outer_ok or not inner_ok or not outer_rings_ids:
        return None

    def to_coords(node_ids: list[int]) -> list[tuple[float, float]] | None:
        coords = []
        for nid in node_ids:
            pt = nodes_by_id.get(nid)
            if pt is None:
                return None
            coords.append(pt)
        return coords

    outer_coords = []
    for ring_ids in outer_rings_ids:
        c = to_coords(ring_ids)
        if c is None:
            return None
        outer_coords.append(c)

    inner_coords = []
    for ring_ids in inner_rings_ids:
        c = to_coords(ring_ids)
        if c is None:
            return None
        inner_coords.append(c)

    polygons: list[list[list[tuple[float, float]]]] = [[outer] for outer in outer_coords]
    for hole in inner_coords:
        sample_pt = hole[0]
        for poly in polygons:
            if _point_in_ring(sample_pt, poly[0]):
                poly.append(hole)
                break

    poly_wkt_parts = [
        "(" + ", ".join(_format_ring_wkt(ring) for ring in poly) + ")"
        for poly in polygons
    ]
    return f"MULTIPOLYGON({', '.join(poly_wkt_parts)})"


def attach_admin_geometries(
    df: pd.DataFrame,
    ways_df: pd.DataFrame,
    nodes_df: pd.DataFrame,
) -> pd.DataFrame:
    """
    Reconstruct `geometry_wkt` (MULTIPOLYGON in SRID 4326) for each administrative relation
    and drop raw `members` from the transformed output.
    """
    ways_by_id = dict(zip(ways_df["osm_id"], ways_df["nodes"]))
    nodes_by_id = dict(
        zip(nodes_df["osm_id"], zip(nodes_df["lon"], nodes_df["lat"]))
    )

    df = df.copy()
    df["geometry_wkt"] = df["members"].apply(
        lambda members: build_multipolygon_wkt(members, ways_by_id, nodes_by_id)
    )
    return df.drop(columns=["members"])
