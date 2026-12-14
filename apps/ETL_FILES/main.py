import argparse
import logging
import os

from jobs import run_osm_cities_job, run_osm_roads_job, run_osm_states_job, run_prf_job
from loaders.postgre_loader import PostgreLoader


DEFAULT_DB_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5433/acidentes_db",
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Run Beltwise ETL jobs (PRF accidents and OSM enrichment).",
    )
    parser.add_argument(
        "--job",
        choices=["prf", "osm-roads", "osm-states", "osm-cities", "all"],
        required=True,
        help="ETL job to execute.",
    )
    parser.add_argument(
        "--db-url",
        default=DEFAULT_DB_URL,
        help="PostgreSQL connection string (defaults to DATABASE_URL or local dev DB).",
    )
    parser.add_argument(
        "--no-geometry",
        action="store_true",
        help="Skip geometry reconstruction for OSM administrative jobs.",
    )
    return parser.parse_args()


def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )
    args = parse_args()
    postgre_loader = PostgreLoader(args.db_url)

    if args.job in ("prf", "all"):
        run_prf_job(postgre_loader)
    if args.job in ("osm-roads", "all"):
        run_osm_roads_job(postgre_loader)
    if args.job in ("osm-states", "all"):
        run_osm_states_job(postgre_loader, include_geometry=not args.no_geometry)
    if args.job in ("osm-cities", "all"):
        run_osm_cities_job(postgre_loader, include_geometry=not args.no_geometry)


if __name__ == "__main__":
    main()
