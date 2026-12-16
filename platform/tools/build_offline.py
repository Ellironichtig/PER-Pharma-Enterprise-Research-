#!/usr/bin/env python3
"""Build the copy-and-open offline edition of the research platform.

Output:
  platform/offline/
    华润江中可视化平台.html      # one self-contained file (code + CSS + data)
    evidence/                     # local evidence files referenced by the ledger
    使用说明.txt                  # Windows / macOS usage notes
  platform/华润江中可视化平台_离线版.zip   # the folder above, ready to copy

The single HTML is opened directly (file://) in Chrome/Edge/Safari; it does
not need Node.js, Python, a local server or an internet connection. The
research data is embedded into the HTML; the original data/ remains the
single source of truth and is never modified.
"""

from __future__ import annotations

import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

PLATFORM_ROOT = Path(__file__).resolve().parents[1]
PUBLIC_EVIDENCE = PLATFORM_ROOT / "public" / "evidence"
OFFLINE_DIR = PLATFORM_ROOT / "offline"
HTML_NAME = "华润江中可视化平台.html"
ZIP_NAME = "华润江中可视化平台_离线版.zip"
ZIP_ROOT = "华润江中可视化平台离线版"

USAGE_TEXT = """华润江中制药企业研究与生产可视化平台 —— 离线版

适用系统：Windows 10/11、macOS、Linux（使用 Edge / Chrome / Safari 等现代浏览器）
不需要 Node.js、Python，也不需要联网；原始链接需要联网时才会访问网络。

使用方法
--------
1. 将压缩包完整解压（Windows：右键 → 全部解压缩）。
2. 保持“华润江中可视化平台.html”和“evidence”文件夹在同一目录；
   不要只单独移动 HTML 文件。
3. 双击“华润江中可视化平台.html”，用 Edge 或 Chrome（Windows）
   或 Safari 或 Chrome（macOS）打开。
4. 左侧导航可切换 9 个页面；工艺节点、来源详情、搜索、筛选均可交互。
5. 本公开演示版不包含第三方证据文件；来源详情中的“本地证据”不可用，
   但来源的原始链接仍可点击。

说明
----
- 数据截止 2026-12-15，为公开资料版；数据已内嵌在 HTML 中，不是企业实时数据。
- 阶段6按用户决定略过，现场核实 0 条；所有推断与数据缺口均保留原证据边界。
- Windows 首次打开若提示安全警告，可选择“更多信息 → 仍要运行”；
  本地 HTML 没有数字签名，属系统正常提示。
- 公开演示版不包含 evidence/；如自行将证据文件放入同目录 evidence/ 并提供
  相应 data/sources.json 的 local_file，本地证据链接才可用。
- 重新生成：在 platform/ 目录执行 npm run build:offline。
"""


def run(command: list[str], cwd: Path) -> None:
    print("$", " ".join(command))
    subprocess.run(command, cwd=cwd, check=True)


def write_usage() -> None:
    # UTF-8 BOM helps older Windows Notepad versions display Chinese correctly.
    (OFFLINE_DIR / "使用说明.txt").write_text(USAGE_TEXT, encoding="utf-8-sig")


def copy_evidence() -> int:
    target = OFFLINE_DIR / "evidence"
    if target.exists():
        shutil.rmtree(target)
    shutil.copytree(PUBLIC_EVIDENCE, target)
    return sum(1 for path in target.rglob("*") if path.is_file())


def rename_html() -> None:
    source = OFFLINE_DIR / "index.html"
    if not source.exists():
        raise SystemExit(f"Offline build did not produce {source}")
    target = OFFLINE_DIR / HTML_NAME
    if target.exists():
        target.unlink()
    source.rename(target)


def clean_generated_leftovers() -> None:
    # singlefile inlines all JS/CSS; these directories should be empty. Remove
    # them if the plugin left an empty shell so the copy set stays minimal.
    for name in ("assets", "data"):
        path = OFFLINE_DIR / name
        if path.exists():
            if any(path.rglob("*")):
                raise SystemExit(
                    f"Offline build left unexpected files in {path}; single-file inlining failed."
                )
            shutil.rmtree(path)


def create_zip() -> int:
    zip_path = PLATFORM_ROOT / ZIP_NAME
    if zip_path.exists():
        zip_path.unlink()
    count = 0
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for path in sorted(OFFLINE_DIR.rglob("*")):
            if not path.is_file():
                continue
            arcname = Path(ZIP_ROOT) / path.relative_to(OFFLINE_DIR)
            archive.write(path, arcname.as_posix())
            count += 1
    return count


def main() -> int:
    # 1) validate project-root data and refresh public/data + public/evidence
    run([sys.executable, str(PLATFORM_ROOT / "tools" / "build_platform_data.py")], PLATFORM_ROOT)

    # 2) build the single-file app (embedded data via virtual:offline-data)
    node = shutil.which("node")
    vite_bin = PLATFORM_ROOT / "node_modules" / "vite" / "bin" / "vite.js"
    if not node:
        raise SystemExit("未找到 node。请先安装 Node.js 并在此目录执行 npm install。")
    if not vite_bin.exists():
        raise SystemExit("未找到 node_modules/vite。请先在此目录执行 npm install。")
    run([node, str(vite_bin), "build", "--config", "vite.offline.config.ts"], PLATFORM_ROOT)

    # 3) package: rename HTML, copy evidence, write notes, zip
    clean_generated_leftovers()
    rename_html()
    evidence_count = copy_evidence()
    write_usage()
    html = OFFLINE_DIR / HTML_NAME
    zip_count = create_zip()

    html_mb = html.stat().st_size / (1024 * 1024)
    zip_mb = (PLATFORM_ROOT / ZIP_NAME).stat().st_size / (1024 * 1024)
    print("")
    print("离线版构建完成：")
    print(f"  单文件程序：{html}（{html_mb:.1f} MB）")
    print(f"  本地证据：{OFFLINE_DIR / 'evidence'}（{evidence_count} 个文件）")
    print(f"  使用说明：{OFFLINE_DIR / '使用说明.txt'}")
    print(f"  可复制压缩包：{PLATFORM_ROOT / ZIP_NAME}（{zip_mb:.1f} MB，{zip_count} 个文件）")
    print("复制整个压缩包或 offline/ 文件夹；保持 HTML 与 evidence/ 同目录。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
