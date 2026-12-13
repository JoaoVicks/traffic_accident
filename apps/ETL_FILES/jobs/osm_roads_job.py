import logging

from extractors.osm.osm_reader import extractRoadRelations
from loaders.road_name_loader import RoadNameLoader
from transformers.osm.relation_tranform import transform_osm_road_names


logger = logging.getLogger(__name__)


def run_osm_roads_job(postgre_loader) -> None:
    """Extract OSM road relations, transform road names, and load them into PostgreSQL."""
    logger.info("Starting OSM road names ETL job...")
    road_name_loader = RoadNameLoader(postgre_loader)
    relations_df = extractRoadRelations()
    transformed_df = transform_osm_road_names(relations_df)
    road_name_loader.load(transformed_df)
    logger.info("OSM road names ETL job completed.")
