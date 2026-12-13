import logging

from loaders.state_loader import StateLoader
from pipelines.osm.admin_pipeline import run_osm_admin_pipeline


logger = logging.getLogger(__name__)


def run_osm_states_job(postgre_loader, include_geometry: bool = True) -> None:
    """Run the OSM administrative pipeline and enrich existing `state` rows."""
    logger.info("Starting OSM states enrichment job...")
    states_df, _ = run_osm_admin_pipeline(include_geometry=include_geometry)
    state_loader = StateLoader(postgre_loader)
    state_loader.load(states_df)
    logger.info("OSM states enrichment job completed.")
