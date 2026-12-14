import logging

from loaders.city_loader import CityLoader
from loaders.state_loader import StateLoader
from pipelines.osm.admin_pipeline import (
    run_osm_cities_pipeline,
    run_osm_states_pipeline,
)


logger = logging.getLogger(__name__)


def run_osm_states_job(postgre_loader, include_geometry: bool = True) -> None:
    """Run the OSM states pipeline and enrich existing `state` rows."""
    logger.info("Starting OSM states enrichment job...")
    states_df = run_osm_states_pipeline(include_geometry=include_geometry)
    state_loader = StateLoader(postgre_loader)
    state_loader.load(states_df)
    logger.info("OSM states enrichment job completed.")


def run_osm_cities_job(postgre_loader, include_geometry: bool = True) -> None:
    """Run the OSM cities pipeline and upsert `city` rows."""
    logger.info("Starting OSM cities enrichment job...")
    cities_df = run_osm_cities_pipeline(include_geometry=include_geometry)
    city_loader = CityLoader(postgre_loader)
    city_loader.load(cities_df)
    logger.info("OSM cities enrichment job completed.")
