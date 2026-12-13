import argparse
import json
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable

import osmium

BASE_DIR = Path(__file__).resolve().parents[2]
DEFAULT_INPUT_FILE = BASE_DIR / "data" / "raw" / "map_information" / "OSM" / "nordeste-261104.osm.pbf"
DEFAULT_OUTPUT_DIR = BASE_DIR / "data" / "extracted" / "nordeste-area"

TARGET_ADMIN_LEVELS = frozenset({"4", "8"})
EXPECTED_RELATION_TYPES = frozenset({"boundary", "multipolygon"})


@dataclass
class AdminExtractionSummary:
    """Statistics and diagnostic findings collected during administrative boundary extraction."""

    state_relations_count: int = 0
    municipality_relations_count: int = 0
    unique_ways_count: int = 0
    unique_nodes_count: int = 0
    expected_way_ids: set[int] = field(default_factory=set)
    found_way_ids: set[int] = field(default_factory=set)
    expected_node_ids: set[int] = field(default_factory=set)
    found_node_ids: set[int] = field(default_factory=set)
    invalid_coordinate_node_ids: list[int] = field(default_factory=list)
    skipped_admin_levels: Counter[str] = field(default_factory=Counter)
    target_level_non_admin_boundary: list[dict] = field(default_factory=list)
    unexpected_or_incomplete_relations: list[dict] = field(default_factory=list)
    way_to_relations: dict[int, list[int]] = field(default_factory=dict)

    @property
    def missing_way_ids(self) -> set[int]:
        return self.expected_way_ids - self.found_way_ids

    @property
    def missing_node_ids(self) -> set[int]:
        return self.expected_node_ids - self.found_node_ids


class _AdminRelationPassHandler(osmium.SimpleHandler):
    """Pass 1: Extract target administrative relations and collect referenced way/node IDs."""

    def __init__(self, relations_file, summary: AdminExtractionSummary):
        super().__init__()
        self.relations_file = relations_file
        self.summary = summary
        self._seen_relation_ids: set[int] = set()

    def relation(self, relation: osmium.osm.Relation) -> None:
        tags = dict(relation.tags)
        boundary = tags.get("boundary")
        admin_level = tags.get("admin_level")

        if boundary != "administrative":
            if admin_level in TARGET_ADMIN_LEVELS:
                self.summary.target_level_non_admin_boundary.append(
                    {
                        "osm_id": relation.id,
                        "admin_level": admin_level,
                        "boundary": boundary,
                        "type": tags.get("type"),
                        "name": tags.get("name"),
                    }
                )
            return

        if admin_level not in TARGET_ADMIN_LEVELS:
            level_key = admin_level if admin_level is not None else "<missing>"
            self.summary.skipped_admin_levels[level_key] += 1
            return

        if relation.id in self._seen_relation_ids:
            self.summary.unexpected_or_incomplete_relations.append(
                {
                    "osm_id": relation.id,
                    "admin_level": admin_level,
                    "name": tags.get("name"),
                    "issues": ["duplicate_relation_id"],
                }
            )
            return
        self._seen_relation_ids.add(relation.id)

        members = []
        way_member_count = 0
        subrelation_member_count = 0

        for member in relation.members:
            members.append(
                {
                    "type": member.type,
                    "ref": member.ref,
                    "role": member.role,
                }
            )
            if member.type == "w":
                way_member_count += 1
                self.summary.expected_way_ids.add(member.ref)
                self.summary.way_to_relations.setdefault(member.ref, []).append(relation.id)
            elif member.type == "n":
                self.summary.expected_node_ids.add(member.ref)
            elif member.type == "r":
                subrelation_member_count += 1

        issues: list[str] = []
        rel_type = tags.get("type")
        if rel_type not in EXPECTED_RELATION_TYPES:
            issues.append(f"unexpected_type:{rel_type}")
        if not (tags.get("name") or "").strip():
            issues.append("missing_name")
        if way_member_count == 0:
            issues.append("no_way_members")
        if subrelation_member_count > 0:
            issues.append(f"contains_subrelations:{subrelation_member_count}")

        if issues:
            self.summary.unexpected_or_incomplete_relations.append(
                {
                    "osm_id": relation.id,
                    "admin_level": admin_level,
                    "name": tags.get("name"),
                    "issues": issues,
                }
            )

        relation_data = {
            "osm_id": relation.id,
            "osm_type": "relation",
            "admin_level": admin_level,
            "tags": tags,
            "members": members,
        }
        self.relations_file.write(json.dumps(relation_data, ensure_ascii=False) + "\n")

        if admin_level == "4":
            self.summary.state_relations_count += 1
        elif admin_level == "8":
            self.summary.municipality_relations_count += 1


class _AdminWayPassHandler(osmium.SimpleHandler):
    """Pass 2: Extract unique boundary ways referenced by selected relations and collect node IDs."""

    def __init__(self, ways_file, summary: AdminExtractionSummary):
        super().__init__()
        self.ways_file = ways_file
        self.summary = summary

    def way(self, way: osmium.osm.Way) -> None:
        if way.id not in self.summary.expected_way_ids:
            return
        if way.id in self.summary.found_way_ids:
            return

        node_ids = [node.ref for node in way.nodes]
        self.summary.expected_node_ids.update(node_ids)
        self.summary.found_way_ids.add(way.id)
        self.summary.unique_ways_count += 1

        way_data = {
            "osm_id": way.id,
            "osm_type": "way",
            "tags": dict(way.tags),
            "nodes": node_ids,
        }
        self.ways_file.write(json.dumps(way_data, ensure_ascii=False) + "\n")


class _AdminNodePassHandler(osmium.SimpleHandler):
    """Pass 3: Extract unique nodes referenced by extracted ways or directly by selected relations."""

    def __init__(self, nodes_file, summary: AdminExtractionSummary):
        super().__init__()
        self.nodes_file = nodes_file
        self.summary = summary

    def node(self, node: osmium.osm.Node) -> None:
        if node.id not in self.summary.expected_node_ids:
            return
        if node.id in self.summary.found_node_ids:
            return

        if not node.location.valid():
            self.summary.invalid_coordinate_node_ids.append(node.id)
            return

        lat = node.location.lat
        lon = node.location.lon
        if not (-90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0):
            self.summary.invalid_coordinate_node_ids.append(node.id)
            return

        self.summary.found_node_ids.add(node.id)
        self.summary.unique_nodes_count += 1

        node_data = {
            "osm_id": node.id,
            "osm_type": "node",
            "lat": lat,
            "lon": lon,
            "tags": dict(node.tags),
        }
        self.nodes_file.write(json.dumps(node_data, ensure_ascii=False) + "\n")


def extract_administrative_boundaries(
    input_file: Path = DEFAULT_INPUT_FILE,
    output_dir: Path = DEFAULT_OUTPUT_DIR,
) -> AdminExtractionSummary:
    """
    Execute a 3-pass PyOsmium extraction for Brazilian state (admin_level=4)
    and municipality (admin_level=8) administrative boundaries.
    """
    if not input_file.exists():
        raise FileNotFoundError(f"OSM PBF input file not found: {input_file}")

    output_dir.mkdir(parents=True, exist_ok=True)
    summary = AdminExtractionSummary()

    relations_path = output_dir / "administrative_relations.jsonl"
    ways_path = output_dir / "administrative_ways.jsonl"
    nodes_path = output_dir / "administrative_nodes.jsonl"

    print(f"Starting OSM administrative extraction from: {input_file}")
    print(f"Output directory: {output_dir}")

    # Pass 1: Relations
    print("Pass 1/3: Scanning administrative relations (admin_level 4 and 8)...")
    with open(relations_path, "w", encoding="utf-8") as relations_file:
        rel_handler = _AdminRelationPassHandler(relations_file, summary)
        rel_handler.apply_file(str(input_file), locations=False)

    # Pass 2: Ways
    print(
        f"Pass 2/3: Scanning ways ({len(summary.expected_way_ids)} unique way IDs referenced)..."
    )
    with open(ways_path, "w", encoding="utf-8") as ways_file:
        way_handler = _AdminWayPassHandler(ways_file, summary)
        way_handler.apply_file(str(input_file), locations=False)

    # Pass 3: Nodes
    print(
        f"Pass 3/3: Scanning nodes ({len(summary.expected_node_ids)} unique node IDs referenced)..."
    )
    with open(nodes_path, "w", encoding="utf-8") as nodes_file:
        node_handler = _AdminNodePassHandler(nodes_file, summary)
        node_handler.apply_file(str(input_file), locations=False)

    return summary


def _format_sample_ids(ids: Iterable[int], limit: int = 10) -> str:
    sample = sorted(ids)[:limit]
    suffix = " ..." if len(ids) > limit else ""  # type: ignore[arg-type]
    return f"{sample}{suffix}"


def print_extraction_summary(summary: AdminExtractionSummary) -> None:
    missing_ways = summary.missing_way_ids
    missing_nodes = summary.missing_node_ids

    print("\n=== Administrative Extraction Summary ===")
    print(f"State relations (admin_level=4):        {summary.state_relations_count}")
    print(f"Municipality relations (admin_level=8): {summary.municipality_relations_count}")
    print(f"Total target relations:                 {summary.state_relations_count + summary.municipality_relations_count}")
    print(f"Total unique ways extracted:            {summary.unique_ways_count}")
    print(f"Total unique nodes extracted:           {summary.unique_nodes_count}")
    print(f"Missing way references:                 {len(missing_ways)}")
    print(f"Missing node references:                {len(missing_nodes)}")
    print(f"Invalid coordinate nodes:               {len(summary.invalid_coordinate_node_ids)}")

    if summary.skipped_admin_levels:
        print(f"Skipped boundary=administrative levels: {dict(sorted(summary.skipped_admin_levels.items()))}")

    if summary.target_level_non_admin_boundary:
        print(
            f"Relations with admin_level 4/8 without boundary=administrative: "
            f"{len(summary.target_level_non_admin_boundary)}"
        )
        for item in summary.target_level_non_admin_boundary[:10]:
            print(f"  - {item}")

    if summary.unexpected_or_incomplete_relations:
        print(
            f"Target relations with unexpected/incomplete structure: "
            f"{len(summary.unexpected_or_incomplete_relations)}"
        )
        for item in summary.unexpected_or_incomplete_relations[:15]:
            print(f"  - {item}")

    if missing_ways:
        affected_relations = {
            rel_id
            for way_id in missing_ways
            for rel_id in summary.way_to_relations.get(way_id, [])
        }
        print(
            f"Sample missing way IDs ({len(missing_ways)} total, "
            f"affecting {len(affected_relations)} relations): "
            f"{_format_sample_ids(missing_ways)}"
        )

    if missing_nodes:
        print(
            f"Sample missing node IDs ({len(missing_nodes)} total): "
            f"{_format_sample_ids(missing_nodes)}"
        )


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Extract OSM administrative boundaries (admin_level 4 and 8) to JSONL."
    )
    parser.add_argument(
        "--input",
        type=Path,
        default=DEFAULT_INPUT_FILE,
        help=f"Path to input .osm.pbf file (default: {DEFAULT_INPUT_FILE})",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_OUTPUT_DIR,
        help=f"Directory for extracted JSONL files (default: {DEFAULT_OUTPUT_DIR})",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    summary = extract_administrative_boundaries(
        input_file=args.input,
        output_dir=args.output_dir,
    )
    print_extraction_summary(summary)


if __name__ == "__main__":
    main()
