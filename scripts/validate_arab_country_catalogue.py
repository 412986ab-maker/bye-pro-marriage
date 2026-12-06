#!/usr/bin/env python3
"""Validate that client nationality catalogues exactly match the canonical source."""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CANONICAL = ROOT / "shared/catalogues/arab_countries.json"
CLIENT_COPIES = (
    ROOT / "apps/web/public/catalogues/arab_countries.json",
    ROOT / "apps/mobile/assets/catalogues/arab_countries.json",
)


def load(path: Path) -> list[dict[str, str]]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, list):
        raise ValueError(f"{path} must contain a JSON array")
    return value


def main() -> None:
    canonical = load(CANONICAL)
    codes = [item.get("code") for item in canonical]
    if len(canonical) != 22 or len(set(codes)) != 22:
        raise SystemExit("The canonical Arab nationality catalogue must contain 22 unique entries")
    for item in canonical:
        if not isinstance(item, dict):
            raise SystemExit("Every nationality entry must be an object")
        if not re.fullmatch(r"[A-Z]{2}", str(item.get("code", ""))):
            raise SystemExit(f"Invalid ISO alpha-2 code: {item.get('code')}")
        if not item.get("name_ar") or not item.get("name_en"):
            raise SystemExit(f"Missing localized names for {item.get('code')}")

    for copy in CLIENT_COPIES:
        if load(copy) != canonical:
            raise SystemExit(f"Client catalogue differs from canonical source: {copy.relative_to(ROOT)}")

    expected_codes = {"AE", "BH", "DZ", "DJ", "EG", "IQ", "JO", "KW", "LB", "LY",
                      "MR", "MA", "OM", "PS", "QA", "SA", "SO", "SD", "SY", "TN", "YE", "KM"}
    if set(codes) != expected_codes:
        raise SystemExit("The Arab nationality catalogue is missing or contains an unexpected country code")

    print("Arab nationality catalogue valid: 22 unique ISO alpha-2 entries; web and Android copies match.")


if __name__ == "__main__":
    main()
