#!/usr/bin/env python3
"""Add the Supabase email-confirmation deep link to the generated Android runner."""

from __future__ import annotations

import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path


def main() -> int:
    if len(sys.argv) != 3:
        print(
            "usage: patch_android_manifest.py <AndroidManifest.xml> <scheme>",
            file=sys.stderr,
        )
        return 2

    manifest_path = Path(sys.argv[1])
    scheme = sys.argv[2].strip()

    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9+.-]*", scheme):
        print("Invalid Android deep-link scheme.", file=sys.stderr)
        return 2

    if not manifest_path.is_file():
        print(f"Android manifest not found: {manifest_path}", file=sys.stderr)
        return 1

    source = manifest_path.read_text(encoding="utf-8")
    host = "auth-callback"

    if f'android:scheme="{scheme}"' in source and f'android:host="{host}"' in source:
        ET.fromstring(source)
        print("Supabase deep-link intent filter is already present.")
        return 0

    activity_match = re.search(
        r"(<activity\b[^>]*>)([\s\S]*?)(</activity>)",
        source,
        flags=re.IGNORECASE,
    )
    if activity_match is None:
        print("No Android activity element was found.", file=sys.stderr)
        return 1

    intent_filter = f"""
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="{scheme}" android:host="{host}" />
            </intent-filter>
"""

    updated = (
        source[: activity_match.start(3)]
        + intent_filter
        + source[activity_match.start(3) :]
    )

    # Parse before writing so malformed XML never reaches the Android build.
    ET.fromstring(updated)
    manifest_path.write_text(updated, encoding="utf-8")
    print(f"Added Supabase auth callback: {scheme}://{host}/")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
