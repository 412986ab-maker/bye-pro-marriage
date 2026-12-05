#!/usr/bin/env python3
"""Run Flutter Android commands with pinned tooling and reversible SDK setup."""

from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

AGP_VERSION = "9.3.1"
KOTLIN_VERSION = "2.4.20"
GRADLE_VERSION = "9.5.0"
MARKER = "// BYE PRO MARRIAGE: plugin repositories for Flutter's included build."


def update_plugin_version(source: str, plugin_id: str, version: str) -> str:
    pattern = re.compile(
        r'(id\(["\'])'
        + re.escape(plugin_id)
        + r'(["\']\)\s+version\s+)(["\'])([^"\']+)(["\'])'
    )

    def replace(match: re.Match[str]) -> str:
        return (
            match.group(1)
            + plugin_id
            + match.group(2)
            + match.group(3)
            + version
            + match.group(5)
        )

    updated, count = pattern.subn(replace, source, count=1)
    if count != 1:
        raise ValueError(
            f"Expected one Gradle plugin declaration for {plugin_id}, found {count}"
        )
    return updated


def remove_managed_plugin_block(source: str) -> str:
    pattern = re.compile(
        rf"(?m)^{re.escape(MARKER)}\npluginManagement\s*\{{[\s\S]*?\n\}}\n*"
    )
    return pattern.sub("", source, count=1)


def add_plugin_management_repositories(source: str) -> str:
    if re.search(r"(?m)^pluginManagement\s*\{", source):
        raise ValueError(
            "Flutter SDK already defines pluginManagement; review its repositories "
            "instead of adding a duplicate block."
        )

    return f"""{MARKER}
pluginManagement {{
    repositories {{
        google()
        mavenCentral()
        gradlePluginPortal()
    }}
}}

""" + source


def update_android_generated_files(android_dir: Path) -> tuple[Path, str, str]:
    local_properties = android_dir / "local.properties"
    root_settings = android_dir / "settings.gradle.kts"
    wrapper_properties = android_dir / "gradle" / "wrapper" / "gradle-wrapper.properties"
    gradle_properties = android_dir / "gradle.properties"

    required_files = (
        local_properties,
        root_settings,
        wrapper_properties,
        gradle_properties,
    )
    missing = [str(path) for path in required_files if not path.is_file()]
    if missing:
        raise ValueError(
            "Generated Android Gradle files are incomplete; run flutter create first. "
            f"Missing: {', '.join(missing)}"
        )

    local_values: dict[str, str] = {}
    for line in local_properties.read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            key, value = line.split("=", 1)
            local_values[key.strip()] = value.strip()

    flutter_sdk = local_values.get("flutter.sdk")
    if not flutter_sdk:
        raise ValueError("flutter.sdk is missing from android/local.properties")

    sdk_settings = (
        Path(flutter_sdk)
        / "packages"
        / "flutter_tools"
        / "gradle"
        / "settings.gradle.kts"
    )
    if not sdk_settings.is_file():
        raise ValueError(f"Flutter included-build settings file not found: {sdk_settings}")

    settings_source = root_settings.read_text(encoding="utf-8")
    settings_source = update_plugin_version(
        settings_source, "com.android.application", AGP_VERSION
    )
    settings_source = update_plugin_version(
        settings_source, "org.jetbrains.kotlin.android", KOTLIN_VERSION
    )

    wrapper_source = wrapper_properties.read_text(encoding="utf-8")
    distribution = (
        f"distributionUrl=https\\://services.gradle.org/distributions/"
        f"gradle-{GRADLE_VERSION}-all.zip"
    )
    wrapper_source, wrapper_count = re.subn(
        r"(?m)^distributionUrl=.*$",
        lambda _: distribution,
        wrapper_source,
        count=1,
    )
    if wrapper_count != 1:
        raise ValueError("Could not find Gradle wrapper distributionUrl")

    gradle_source = gradle_properties.read_text(encoding="utf-8")
    for key in ("android.builtInKotlin", "android.newDsl"):
        expression = rf"(?m)^{re.escape(key)}=.*$"
        if re.search(expression, gradle_source):
            gradle_source = re.sub(expression, f"{key}=false", gradle_source)
        else:
            gradle_source = gradle_source.rstrip() + f"\n{key}=false\n"

    current_sdk_settings = sdk_settings.read_text(encoding="utf-8")
    # Remove only this tool's managed block if a previous interrupted build left it.
    sdk_baseline = remove_managed_plugin_block(current_sdk_settings)
    sdk_patched = add_plugin_management_repositories(sdk_baseline)

    if AGP_VERSION not in settings_source or KOTLIN_VERSION not in settings_source:
        raise ValueError("Android plugin versions could not be pinned")
    if distribution not in wrapper_source:
        raise ValueError("Gradle wrapper version could not be pinned")
    if not all(
        repository in sdk_patched
        for repository in ("google()", "mavenCentral()", "gradlePluginPortal()")
    ):
        raise ValueError("Flutter included-build plugin repositories are incomplete")

    root_settings.write_text(settings_source, encoding="utf-8")
    wrapper_properties.write_text(wrapper_source, encoding="utf-8")
    gradle_properties.write_text(gradle_source.rstrip() + "\n", encoding="utf-8")
    return sdk_settings, sdk_baseline, sdk_patched


def main() -> int:
    flutter_args = sys.argv[1:]
    if not flutter_args:
        print(
            "Usage: python3 tool/run_flutter_android.py <flutter-command> [arguments...]",
            file=sys.stderr,
        )
        return 2

    android_dir = Path(__file__).resolve().parents[1] / "android"
    if not android_dir.is_dir():
        print(
            f"Android directory not found: {android_dir}. Run flutter create first.",
            file=sys.stderr,
        )
        return 1

    sdk_settings: Path | None = None
    sdk_baseline: str | None = None
    sdk_patched: str | None = None

    try:
        sdk_settings, sdk_baseline, sdk_patched = update_android_generated_files(
            android_dir
        )

        # The Flutter SDK change exists only for this build process. Restore the
        # original file in finally so the installed SDK is not left modified.
        sdk_settings.write_text(sdk_patched, encoding="utf-8")

        print(
            "Running Flutter Android command with "
            f"AGP {AGP_VERSION}, Gradle {GRADLE_VERSION}, Kotlin {KOTLIN_VERSION}: "
            + " ".join(flutter_args),
            flush=True,
        )
        result = subprocess.run(
            ["flutter", *flutter_args],
            cwd=android_dir.parent,
            check=False,
        )
        return result.returncode
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        print(f"Android APK build setup failed: {error}", file=sys.stderr)
        return 1
    finally:
        if sdk_settings is not None and sdk_baseline is not None:
            try:
                sdk_settings.write_text(sdk_baseline, encoding="utf-8")
                print("Restored the original Flutter SDK Gradle settings.", flush=True)
            except OSError as error:
                print(
                    f"WARNING: could not restore Flutter SDK settings: {error}",
                    file=sys.stderr,
                )


if __name__ == "__main__":
    raise SystemExit(main())
