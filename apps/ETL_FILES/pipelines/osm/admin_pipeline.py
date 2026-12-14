from pathlib import Path
import pandas as pd

from config.paths import EXTRACTED_DIR
from extractors.osm.admin_reader import (
    extract_admin_nodes,
    extract_admin_relations,
    extract_admin_ways,
)
from transformers.osm.admin_transform import (
    attach_admin_geometries,
    transform_osm_cities,
    transform_osm_states,
)

DEFAULT_ADMIN_DIR = EXTRACTED_DIR / "brazil"


def run_osm_states_pipeline(
    input_dir: Path = DEFAULT_ADMIN_DIR,
    include_geometry: bool = True,
) -> pd.DataFrame:
    """
    Read extracted OSM administrative JSONL files and return the transformed
    `states_df` DataFrame ready for loading.
    """
    relations_df = extract_admin_relations(input_dir)
    states_df = transform_osm_states(relations_df)

    if include_geometry:
        ways_df = extract_admin_ways(input_dir)
        nodes_df = extract_admin_nodes(input_dir)
        states_df = attach_admin_geometries(states_df, ways_df, nodes_df)
    else:
        states_df = states_df.drop(columns=["members"])

    return states_df


def run_osm_cities_pipeline(
    input_dir: Path = DEFAULT_ADMIN_DIR,
    include_geometry: bool = True,
) -> pd.DataFrame:
    """
    Read extracted OSM administrative JSONL files and return the transformed
    `cities_df` DataFrame ready for loading.
    """
    relations_df = extract_admin_relations(input_dir)
    states_df = transform_osm_states(relations_df)
    cities_df = transform_osm_cities(relations_df, states_df=states_df)

    if include_geometry:
        ways_df = extract_admin_ways(input_dir)
        nodes_df = extract_admin_nodes(input_dir)
        cities_df = attach_admin_geometries(cities_df, ways_df, nodes_df)
    else:
        cities_df = cities_df.drop(columns=["members"])

    return cities_df


def run_osm_admin_pipeline(
    input_dir: Path = DEFAULT_ADMIN_DIR,
    include_geometry: bool = True,
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """
    Read extracted OSM administrative JSONL files and return transformed
    (states_df, cities_df) DataFrames ready for loading.
    """
    relations_df = extract_admin_relations(input_dir)
    states_df = transform_osm_states(relations_df)
    cities_df = transform_osm_cities(relations_df, states_df=states_df)

    if include_geometry:
        ways_df = extract_admin_ways(input_dir)
        nodes_df = extract_admin_nodes(input_dir)
        states_df = attach_admin_geometries(states_df, ways_df, nodes_df)
        cities_df = attach_admin_geometries(cities_df, ways_df, nodes_df)
    else:
        states_df = states_df.drop(columns=["members"])
        cities_df = cities_df.drop(columns=["members"])

    return states_df, cities_df


if __name__ == "__main__":
    states_df, cities_df = run_osm_admin_pipeline()
    print(f"Transformed Brazilian states: {len(states_df)}")
    print(f"Transformed Brazilian municipalities: {len(cities_df)}")
    print(f"States with valid WKT geometry: {states_df['geometry_wkt'].notna().sum()}")
    print(f"Municipalities with valid WKT geometry: {cities_df['geometry_wkt'].notna().sum()}")
