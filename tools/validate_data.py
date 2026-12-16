#!/usr/bin/env python3
"""Validate the research data layer and source traceability (public export variant).

This public copy intentionally ships no third-party evidence files: missing
local evidence is a warning, not an error. The legacy dashboard is not part of
this export.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

REQUIRED_FILES = [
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

SOURCE_ID = re.compile(r"^[A-G]-\d{2}$")


def load(name: str):
    with (DATA / name).open(encoding="utf-8") as handle:
        return json.load(handle)


def walk_refs(value):
    """Yield all strings in a JSON structure that look like source IDs."""
    if isinstance(value, dict):
        for item in value.values():
            yield from walk_refs(item)
    elif isinstance(value, list):
        for item in value:
            yield from walk_refs(item)
    elif isinstance(value, str):
        for token in re.findall(r"\b[A-G]-\d{2}\b", value):
            yield token


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []

    for filename in REQUIRED_FILES:
        if not (DATA / filename).exists():
            errors.append(f"缺少数据文件：{filename}")

    if errors:
        print("\n".join(errors))
        return 1

    docs = {filename: load(filename) for filename in REQUIRED_FILES}
    sources_doc = docs["sources.json"]
    sources = sources_doc.get("sources", [])
    source_ids = [source.get("id") for source in sources]

    if len(source_ids) != len(set(source_ids)):
        errors.append("来源 ID 存在重复。")

    for source in sources:
        sid = source.get("id", "?")
        for field in ["id", "title", "publisher", "type", "type_label", "key_statement", "credibility", "desk_checked", "human_checked", "field_checked"]:
            if field not in source:
                errors.append(f"{sid} 缺少字段 {field}")
        if source.get("type") not in list("ABCDEFG"):
            errors.append(f"{sid} 的来源类型不合法：{source.get('type')}")
        if source.get("type") != "G" and not source.get("url"):
            warnings.append(f"{sid} 没有 URL（可能是计算/待核实来源）。")
        if source.get("human_checked") is True and not sources_doc.get("human_review"):
            warnings.append(f"{sid} 被标记为人工核实，但来源台账缺少 human_review 记录。")
        if source.get("local_file"):
            local = ROOT / source["local_file"]
            if not local.exists():
                # Public export: third-party evidence files are not redistributed.
                warnings.append(f"{sid} 的本地证据未随公开仓库提供：{source['local_file']}")

    all_refs = set()
    for filename, doc in docs.items():
        if filename == "sources.json":
            text = json.dumps(doc, ensure_ascii=False)
        else:
            text = json.dumps(doc, ensure_ascii=False)
        all_refs.update(walk_refs(text))

    missing = sorted(ref for ref in all_refs if ref not in set(source_ids))
    if missing:
        errors.append("引用了不存在的来源：" + ", ".join(missing))

    project = docs["project.json"]
    modules = project.get("modules", [])
    if len(modules) != 8:
        errors.append(f"模块数量应为 8，当前为 {len(modules)}")
    module_ids = {module.get("id") for module in modules}
    if module_ids != {"overview", "product", "process", "equipment", "quality", "data", "advantage", "sources"}:
        errors.append(f"模块 ID 不完整：{sorted(module_ids)}")

    process = docs["process.json"]
    nodes = process.get("nodes", [])
    if len(nodes) < 10:
        errors.append("工艺节点数量不足。")
    orders = [node.get("order") for node in nodes]
    if orders != sorted(orders) or len(orders) != len(set(orders)):
        errors.append("工艺节点 order 必须唯一且递增。")
    groups = {group.get("id") for group in process.get("groups", [])}
    for node in nodes:
        if node.get("group") not in groups:
            errors.append(f"工艺节点 {node.get('id')} 的 group 不存在。")
        for field in ["id", "order", "name", "purpose", "inputs", "outputs", "equipment", "parameters", "cqa", "cpp", "qc", "evidence", "analysis", "verification", "gap"]:
            if field not in node:
                errors.append(f"工艺节点 {node.get('id')} 缺少字段 {field}")

    product = docs["product.json"]
    herbs = product.get("formula", {}).get("herbs", [])
    if len(herbs) != 5:
        errors.append(f"药典处方应有 5 味药材，当前为 {len(herbs)}")
    if product.get("formula", {}).get("herb_total_g_per_batch") != 708.6:
        errors.append("药材总投料量应为 708.6g。")

    company = docs["company.json"]
    if company.get("snapshot_2025", {}).get("employees") != 4352:
        errors.append("2025 年员工数应为 4,352。")

    market = docs["market.json"]
    if len(market.get("products_2025", [])) < 5:
        errors.append("2025 年主要产品数据不足 5 项。")
    if len(market.get("peer_comparison", {}).get("rows", [])) < 6:
        errors.append("同行比较数据不足。")

    advantages = docs["advantages.json"]
    if len(advantages.get("items", [])) < 10:
        errors.append("竞争优势条目少于 10 项。")

    quality = docs["quality.json"]
    if len(quality.get("element_matrix", [])) < 14:
        errors.append("GMP 要素矩阵少于 14 项。")

    # Public export: legacy dashboard assets are not included.

    human_count = sum(1 for source in sources if source.get("human_checked") is True)
    field_count = sum(1 for source in sources if source.get("field_checked") is True)
    human_review = sources_doc.get("human_review")
    if human_review:
        if human_review.get("sources_human_checked") != human_count:
            errors.append(
                f"human_review.sources_human_checked={human_review.get('sources_human_checked')}，"
                f"实际 human_checked={human_count}。"
            )
        if human_review.get("sources_field_checked") != field_count:
            errors.append(
                f"human_review.sources_field_checked={human_review.get('sources_field_checked')}，"
                f"实际 field_checked={field_count}。"
            )

    print(f"Data files: {len(REQUIRED_FILES)}")
    print(f"Sources: {len(sources)}; unique references: {len(all_refs)}")
    print(f"Human checked: {human_count}; field checked: {field_count}")
    print(f"Modules: {len(modules)}; process nodes: {len(nodes)}")
    print(f"Warnings: {len(warnings)}")
    for warning in warnings:
        print(f"  - {warning}")

    if errors:
        print("\nERRORS:")
        for error in errors:
            print(f"  - {error}")
        return 1

    print("OK: data layer and source references are consistent.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
