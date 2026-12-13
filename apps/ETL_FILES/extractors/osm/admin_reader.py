from pathlib import Path
import pandas as pd

from config.paths import EXTRACTED_DIR

DEFAULT_ADMIN_DIR = EXTRACTED_DIR / "brazil"


def extract_admin_relations(input_dir: Path = DEFAULT_ADMIN_DIR) -> pd.DataFrame:
    return pd.read_json(
        Path(input_dir) / "administrative_relations.jsonl",
        lines=True,
    )


def extract_admin_ways(input_dir: Path = DEFAULT_ADMIN_DIR) -> pd.DataFrame:
    return pd.read_json(
        Path(input_dir) / "administrative_ways.jsonl",
        lines=True,
    )


def extract_admin_nodes(input_dir: Path = DEFAULT_ADMIN_DIR) -> pd.DataFrame:
    return pd.read_json(
        Path(input_dir) / "administrative_nodes.jsonl",
        lines=True,
    )
