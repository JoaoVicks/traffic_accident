import argparse
import json
from dataclasses import dataclass, field
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]
DEFAULT_OUTPUT_DIR = BASE_DIR / "data" / "extracted" / "nordeste-area"

TARGET_ADMIN_LEVELS = frozenset({"4", "8"})


@dataclass
class AdminValidationReport:
    """Results of integrity validation across extracted administrative JSONL files."""

    relations_count: int = 0
    state_relations_count: int = 0
    municipality_relations_count: int = 0
    ways_count: int = 0
    nodes_count: int = 0
    duplicate_relation_ids: list[int] = field(default_factory=list)
    duplicate_way_ids: list[int] = field(default_factory=list)
    duplicate_node_ids: list[int] = field(default_factory=list)
    invalid_relations: list[int] = field(default_factory=list)
    orphan_way_ids: list[int] = field(default_factory=list)
    orphan_node_ids: list[int] = field(default_factory=list)
    missing_way_refs: set[int] = field(default_factory=set)
    missing_node_refs: set[int] = field(default_factory=set)
    invalid_node_coords: list[int] = field(default_factory=list)
    empty_ways: list[int] = field(default_factory=list)
    parse_errors: list[str] = field(default_factory=list)

    @property
    def passed_structural_checks(self) -> bool:
        return not any(
            [
                self.duplicate_relation_ids,
                self.duplicate_way_ids,
                self.duplicate_node_ids,
                self.invalid_relations,
                self.orphan_way_ids,
                self.orphan_node_ids,
                self.invalid_node_coords,
                self.empty_ways,
                self.parse_errors,
            ]
        )


def validate_extracted_admin_files(
    output_dir: Path = DEFAULT_OUTPUT_DIR,
) -> AdminValidationReport:
    """Validate integrity, deduplication, and referential relationships of extracted JSONL files."""
    report = AdminValidationReport()

    relations_path = output_dir / "administrative_relations.jsonl"
    ways_path = output_dir / "administrative_ways.jsonl"
    nodes_path = output_dir / "administrative_nodes.jsonl"

    referenced_way_ids: set[int] = set()
    referenced_node_ids: set[int] = set()
    seen_relation_ids: set[int] = set()
    seen_way_ids: set[int] = set()
    seen_node_ids: set[int] = set()

    # 1. Validate relations
    with open(relations_path, "r", encoding="utf-8") as f:
        for line_num, line in enumerate(f, start=1):
            try:
                rel = json.loads(line)
            except json.JSONDecodeError as exc:
                report.parse_errors.append(f"{relations_path.name}:{line_num}: {exc}")
                continue

            report.relations_count += 1
            osm_id = rel.get("osm_id")
            if osm_id in seen_relation_ids:
                report.duplicate_relation_ids.append(osm_id)
            seen_relation_ids.add(osm_id)

            tags = rel.get("tags") or {}
            admin_level = rel.get("admin_level")
            if (
                rel.get("osm_type") != "relation"
                or tags.get("boundary") != "administrative"
                or tags.get("admin_level") not in TARGET_ADMIN_LEVELS
                or admin_level != tags.get("admin_level")
            ):
                report.invalid_relations.append(osm_id)

            if admin_level == "4":
                report.state_relations_count += 1
            elif admin_level == "8":
                report.municipality_relations_count += 1

            for member in rel.get("members", []):
                m_type = member.get("type")
                m_ref = member.get("ref")
                if m_type == "w":
                    referenced_way_ids.add(m_ref)
                elif m_type == "n":
                    referenced_node_ids.add(m_ref)

    # 2. Validate ways
    with open(ways_path, "r", encoding="utf-8") as f:
        for line_num, line in enumerate(f, start=1):
            try:
                way = json.loads(line)
            except json.JSONDecodeError as exc:
                report.parse_errors.append(f"{ways_path.name}:{line_num}: {exc}")
                continue

            report.ways_count += 1
            osm_id = way.get("osm_id")
            if osm_id in seen_way_ids:
                report.duplicate_way_ids.append(osm_id)
            seen_way_ids.add(osm_id)

            if osm_id not in referenced_way_ids:
                report.orphan_way_ids.append(osm_id)

            nodes = way.get("nodes")
            if not isinstance(nodes, list) or len(nodes) == 0:
                report.empty_ways.append(osm_id)
            else:
                referenced_node_ids.update(nodes)

    report.missing_way_refs = referenced_way_ids - seen_way_ids

    # 3. Validate nodes
    with open(nodes_path, "r", encoding="utf-8") as f:
        for line_num, line in enumerate(f, start=1):
            try:
                node = json.loads(line)
            except json.JSONDecodeError as exc:
                report.parse_errors.append(f"{nodes_path.name}:{line_num}: {exc}")
                continue

            report.nodes_count += 1
            osm_id = node.get("osm_id")
            if osm_id in seen_node_ids:
                report.duplicate_node_ids.append(osm_id)
            seen_node_ids.add(osm_id)

            if osm_id not in referenced_node_ids:
                report.orphan_node_ids.append(osm_id)

            lat = node.get("lat")
            lon = node.get("lon")
            if (
                not isinstance(lat, (int, float))
                or not isinstance(lon, (int, float))
                or not (-90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0)
            ):
                report.invalid_node_coords.append(osm_id)

    report.missing_node_refs = referenced_node_ids - seen_node_ids

    return report


def print_validation_report(report: AdminValidationReport) -> None:
    print("\n=== Administrative Extraction Validation Report ===")
    print(f"Relations parsed:           {report.relations_count} (states={report.state_relations_count}, municipalities={report.municipality_relations_count})")
    print(f"Ways parsed:                {report.ways_count}")
    print(f"Nodes parsed:               {report.nodes_count}")
    print(f"JSONL parse errors:         {len(report.parse_errors)}")
    print(f"Invalid relations:          {len(report.invalid_relations)}")
    print(f"Duplicate relation IDs:     {len(report.duplicate_relation_ids)}")
    print(f"Duplicate way IDs:          {len(report.duplicate_way_ids)}")
    print(f"Duplicate node IDs:         {len(report.duplicate_node_ids)}")
    print(f"Orphan ways:                {len(report.orphan_way_ids)}")
    print(f"Orphan nodes:               {len(report.orphan_node_ids)}")
    print(f"Empty ways:                 {len(report.empty_ways)}")
    print(f"Invalid node coordinates:   {len(report.invalid_node_coords)}")
    print(f"Missing way references:     {len(report.missing_way_refs)}")
    print(f"Missing node references:    {len(report.missing_node_refs)}")
    print(f"Structural checks passed:   {report.passed_structural_checks}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Validate extracted OSM administrative boundary JSONL files."
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_OUTPUT_DIR,
        help=f"Directory containing extracted JSONL files (default: {DEFAULT_OUTPUT_DIR})",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    report = validate_extracted_admin_files(output_dir=args.output_dir)
    print_validation_report(report)


if __name__ == "__main__":
    main()
