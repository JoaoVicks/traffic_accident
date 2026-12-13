import logging

from extractors.prf.prf_extractor import extractAccident, extractVictims
from pipelines.prf.accident_pipeline import run_accident_pipeline
from pipelines.prf.city_pipeline import run_city_pipeline
from pipelines.prf.participant_pipeline import run_participant_pipeline
from pipelines.prf.road_pipeline import run_road_pipeline
from pipelines.prf.state_pipeline import run_state_pipeline
from pipelines.prf.vehicle_pipeline import run_vehicle_pipeline


logger = logging.getLogger(__name__)


def run_prf_job(postgre_loader) -> None:
    """Extract, transform, and load PRF accident, road, vehicle, and participant data."""
    logger.info("Starting PRF ETL job...")
    df_prf = extractAccident()
    df_prf_victims = extractVictims()

    state_df, state_map = run_state_pipeline(df_prf)
    city_df, city_map = run_city_pipeline(df_prf, state_map)
    road_df, road_city_df, road_map = run_road_pipeline(df_prf, city_map)
    accident_df, accident_map = run_accident_pipeline(df_prf, road_map, city_map)
    vehicle_df, vehicle_map = run_vehicle_pipeline(df_prf_victims, accident_map)
    participant_df = run_participant_pipeline(df_prf_victims, accident_map, vehicle_map)

    steps = [
        ("state", state_df),
        ("city", city_df),
        ("road", road_df),
        ("road_cities_city", road_city_df),
        ("accident", accident_df),
        ("vehicle", vehicle_df),
        ("participant", participant_df),
    ]

    for table_name, df in steps:
        try:
            postgre_loader.load(df, table_name)
            logger.info("Loaded %s (%s rows).", table_name, len(df))
        except Exception:
            logger.exception("Failed to load table '%s'.", table_name)
            raise

    logger.info("PRF ETL job completed.")
