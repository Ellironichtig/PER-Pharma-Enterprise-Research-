#!/usr/bin/env python3
"""Sync the research data layer into the React platform's static data directory.

The platform lives in ``platform/``; the research data remains the project
root's ``data/`` (single source of truth) and ``sources/``. This script:

1. runs the existing research-data validator (project root ``tools/validate_data.py``);
2. copies the 10 JSON files to ``platform/public/data/`` (never modifies the originals);
3. copies the local evidence files referenced by ``sources.json`` to
   ``platform/public/evidence/`` so the platform can open them in the browser;
4. writes ``platform/public/data/manifest.json`` with checksums and evidence indexes.

Generated directories are listed in ``platform/.gitignore`` and can be rebuilt
with ``npm run validate`` or automatically by ``predev``/``prebuild``.
"""

from __future__ import annotations

import hashlib
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

PLATFORM_ROOT = Path(__file__).resolve().parents[1]
PROJECT_ROOT = PLATFORM_ROOT.parent
DATA = PROJECT_ROOT / "data"
PUBLIC_DATA = PLATFORM_ROOT / "public" / "data"
PUBLIC_EVIDENCE = PLATFORM_ROOT / "public" / "evidence"
RESEARCH_TOOLS = PROJECT_ROOT / "tools"

DATA_FILES = [
    "project.json",
    "company.json",
    "product.json",
    "process.json",
    "equipment.json",
    "quality.json",
    "market.json",
    "advantages.json",
    "visit.json",
    "sources.json",
]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def run_research_validator() -> None:
    """Run the existing validator without changing it."""
    sys.path.insert(0, str(RESEARCH_TOOLS))
    import validate_data  # type: ignore  # noqa: PLC0415

    code = validate_data.main()
    if code != 0:
        raise SystemExit("Research data validation failed; platform data was not rebuilt.")


def sync_file(src: Path, dest: Path) -> bool:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists():
        src_stat = src.stat()
        dest_stat = dest.stat()
        if src_stat.st_size == dest_stat.st_size and int(src_stat.st_mtime) == int(dest_stat.st_mtime):
            return False
    shutil.copy2(src, dest)
    return True


def sync_json() -> dict:
    PUBLIC_DATA.mkdir(parents=True, exist_ok=True)
    for filename in DATA_FILES:
        src = DATA / filename
        if not src.exists():
            raise SystemExit(f"Missing data file: {src}")
        sync_file(src, PUBLIC_DATA / filename)

    # Remove stale generated JSON files (only inside the generated directory).
    keep = set(DATA_FILES) | {"manifest.json"}
    for path in PUBLIC_DATA.iterdir():
        if path.is_file() and path.name not in keep:
            path.unlink()

    files = {}
    for filename in DATA_FILES:
        public_path = PUBLIC_DATA / filename
        files[filename] = {
            "sha256": sha256(public_path),
            "bytes": public_path.stat().st_size,
            "same_as_source": sha256(DATA / filename) == sha256(public_path),
        }
    return files


def sync_evidence(sources: list[dict]) -> dict:
    PUBLIC_EVIDENCE.mkdir(parents=True, exist_ok=True)
    expected: set[Path] = set()
    index: dict[str, dict] = {}

    for source in sources:
        local_file = source.get("local_file")
        if not local_file:
            continue
        src = PROJECT_ROOT / local_file
        if not src.exists():
            # Public export: third-party evidence files are not redistributed.
            print(f"[提示] 本地证据未随公开仓库提供，已跳过：{source.get('id')} -> {local_file}")
            continue
        dest = PUBLIC_EVIDENCE / local_file
        expected.add(dest)
        sync_file(src, dest)
        index[source["id"]] = {
            "local_file": local_file,
            "url": f"evidence/{local_file}",
            "exists": True,
            "bytes": dest.stat().st_size,
        }

    # Remove stale generated evidence files.
    for path in sorted(PUBLIC_EVIDENCE.rglob("*")):
        if path.is_file() and path not in expected:
            path.unlink()

    return index


def main() -> int:
    run_research_validator()

    files = sync_json()
    sources_doc = json.loads((DATA / "sources.json").read_text(encoding="utf-8"))
    project = json.loads((DATA / "project.json").read_text(encoding="utf-8"))
    sources = sources_doc.get("sources", [])
    evidence = sync_evidence(sources)

    manifest = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "data_as_of": project.get("as_of"),
        "source_count": len(sources),
        "data_file_count": len(DATA_FILES),
        "files": files,
        "evidence": evidence,
        "note": "Generated from data/*.json. Do not edit generated copies; edit data/ and rerun tools/build_platform_data.py.",
    }
    manifest_path = PUBLIC_DATA / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"Platform data: {PUBLIC_DATA}")
    print(f"Data files synced: {len(files)}; evidence files synced: {len(evidence)}; sources: {len(sources)}")
    print(f"Manifest: {manifest_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
