#!/usr/bin/env python3
"""Validate that every open decision is represented in the Phase 2 closure matrix.

This is a documentation consistency check only. It does not approve decisions
or authorize schema, API, UI, collection, or feature work.
"""
from __future__ import annotations

import re
import sys
from collections import Counter
from pathlib import Path

DECISION_ID = re.compile(r"^D-\d{3}$")
DECISION_REF = re.compile(r"D-\d{3}")


def markdown_cells(line: str) -> list[str]:
    return [cell.strip() for cell in line.strip().strip("|").split("|")]


def read_decisions(path: Path) -> tuple[set[str], set[str], list[str]]:
    known: set[str] = set()
    opened: set[str] = set()
    seen: list[str] = []
    errors: list[str] = []

    for line_number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.lstrip().startswith("|"):
            continue
        cells = markdown_cells(line)
        if len(cells) < 4 or not DECISION_ID.fullmatch(cells[0]):
            continue
        decision_id = cells[0]
        seen.append(decision_id)
        known.add(decision_id)
        if "مفتوح" in cells[2] or re.search(r"\bopen\b", cells[2], re.IGNORECASE):
            opened.add(decision_id)

    duplicates = sorted(item for item, count in Counter(seen).items() if count > 1)
    if duplicates:
        errors.append("Duplicate decision IDs in decision log: " + ", ".join(duplicates))
    if not known:
        errors.append(f"No decision rows found in {path}")
    if not opened:
        errors.append(f"No open decisions found in {path}")
    return known, opened, errors


def read_matrix(path: Path) -> tuple[set[str], list[str]]:
    content = path.read_text(encoding="utf-8").splitlines()
    in_section = False
    in_table = False
    found_section = False
    references: set[str] = set()

    for line in content:
        heading = re.match(r"^##\s+2\.", line)
        if heading:
            in_section = True
            found_section = True
            continue
        if in_section and re.match(r"^##\s+", line):
            break
        if not in_section:
            continue
        if not line.lstrip().startswith("|"):
            if in_table and line.strip():
                in_table = False
            continue

        cells = markdown_cells(line)
        if len(cells) < 2 or set(cells[0]) <= {"-", ":"}:
            continue
        if cells[0].lower() == "cluster":
            in_table = True
            continue
        if not in_table:
            continue
        references.update(DECISION_REF.findall(cells[1]))

    errors: list[str] = []
    if not found_section:
        errors.append(f"Missing '## 2. Blocking decision clusters' section in {path}")
    if not references:
        errors.append(f"No decision references found in the blocking matrix in {path}")
    return references, errors


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    decision_path = root / "docs/01-foundation/DECISION_LOG.md"
    matrix_path = root / "docs/09-engineering/PHASE2_DECISION_CLOSURE_MATRIX.md"

    known, opened, errors = read_decisions(decision_path)
    matrix_ids, matrix_errors = read_matrix(matrix_path)
    errors.extend(matrix_errors)

    missing = sorted(opened - matrix_ids)
    unknown = sorted(matrix_ids - known)

    if missing:
        errors.append("Open decisions missing from closure matrix: " + ", ".join(missing))
    if unknown:
        errors.append("Matrix references absent from decision log: " + ", ".join(unknown))

    if errors:
        print("Phase 2 decision matrix validation FAILED:")
        for error in errors:
            print(f" - {error}")
        return 1

    print(
        "Phase 2 decision matrix validation passed: "
        f"{len(known)} known decisions, {len(opened)} open decisions, "
        f"{len(matrix_ids)} unique matrix references."
    )
    print("This validates documentation coverage only; it does not close or approve decisions.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
