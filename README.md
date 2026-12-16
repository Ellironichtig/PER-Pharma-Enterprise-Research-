# 华润江中制药企业研究与生产可视化平台（公开代码版）

药学专业工程训练项目：以华润江中药业股份有限公司与代表产品健胃消食片（0.8g 薄膜衣片，国药准字 Z20013220）为研究对象，将企业、药品、生产工艺、设备、GMP 质量、生产数据、竞争优势与来源台账组织为可交互的可视化平台。

> 本项目是课程工程训练成果，不是企业官方系统、审计报告、法律意见或投资建议。界面为公开资料版：阶段6（实地走访与数据核实）按项目决定略过，现场核实 0 条。

## 这个公开仓库包含什么

```text
public-repo/
├── README.md
├── NOTICE.md
├── .gitignore
├── data/                       # 10 个结构化研究 JSON（展示与检索用）
├── demo/                       # 预生成的公开离线演示版（单文件 HTML，无第三方证据）
├── tools/validate_data.py      # 数据校验（公开版：缺少证据文件只警告）
└── platform/                   # React + TypeScript 交互式平台源码
    ├── src/                    # 9 个简体中文页面、组件、服务、图表
    ├── tests/                  # Vitest 单元测试 + 浏览器冒烟
    ├── tools/                  # 数据同步、离线单文件构建脚本
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    ├── vite.offline.config.ts
    └── ...
```

### 有意不包含的内容

本公开仓库**不分发第三方原始证据文件**，因此不包含：

- `sources/` 下的 PDF、图片、OCR/全文 TXT 等（如年度报告、ESG 报告、药典正文摘录、说明书图片、专利、监管公告）；
- 旧版离线看板中的产品说明书图片；
- 离线交付包 `offline/`、`*.zip` 及其中的 `evidence/` 文件；
- 阶段研究报告、成果汇总包等包含大量来源摘录的文档。

`data/sources.json` 是从研究台账生成的公开副本：其中 `local_file` 字段已清空（原私有研究环境中有 17 个本地证据文件），研究结论、来源 ID、证据等级与核实状态字段保持不变。来源详情中的“本地证据”在公开仓库中不可用；来源的原始 URL 仍保留，点击时按原链接访问。

如果将来需要公开完整证据，请先确认版权/再分发许可，或只公开指向原始来源的链接。

## 立即查看（无需安装）

公开仓库已包含一个可直接打开的演示文件：

```text
demo/华润江中可视化平台.html
```

Windows 10/11 双击该文件用 Edge/Chrome 打开；macOS 双击用 Safari/Chrome 打开。程序、样式与 10 个数据 JSON 已内嵌，不需要 Node.js、Python、本地服务器或联网。公开演示版不包含第三方证据文件，因此“本地证据”不可用，原始来源链接仍保留。也可直接复制整个 `demo/` 文件夹到其他电脑使用。

## 运行源码

需要：

- Node.js（实测 Node v24.20.0、npm 11.19.0；建议 Node 18 以上）
- Python 3（数据同步与校验；实测 Python 3.13.2）

```bash
cd platform
npm install
npm run dev        # http://127.0.0.1:5173/
npm run build      # 生产构建，输出 platform/dist/
npm run preview    # 预览生产构建
```

`predev` / `prebuild` 会自动执行：

```bash
python3 tools/build_platform_data.py
```

该脚本读取项目根 `data/`，生成 `platform/public/data/`（不修改 `data/`）。公开版没有 `sources/`，脚本会跳过缺失的本地证据；由于公开副本已清空 `local_file`，正常不会产生额外警告。如果本地自行放入证据文件，请从私有研究环境恢复相应的 `local_file` 字段后再运行。

### 离线单文件版（可选）

```bash
cd platform
npm run build:offline   # 生成 platform/offline/华润江中可视化平台.html + 空 evidence/ + ZIP
npm run test:offline    # 用 file:// 直接打开做离线冒烟
```

公开仓库不提交 `platform/offline/` 与 ZIP；它们已在 `.gitignore` 中忽略。公开版离线包可以运行程序，但没有本地证据文件；完整离线证据包保留在私有研究环境中。`demo/` 是已提交的公开演示版，不含第三方证据。

## 页面与交互

1. 项目总览
2. 企业概况
3. 药品信息
4. 生产工艺（React Flow 13 道工序；连线是 `order` 顺序骨架，不代表企业实际物流连接）
5. 生产设备（企业公开设备 9 项 + 行业参考设备 5 项；严格区分）
6. GMP 质量（22 项要素矩阵、质量风险链、检查历史与阶段6略过）
7. 生产数据
8. 竞争优势（10 项评分；公开资料判断，不是投资建议）
9. 来源与可信度（78 条来源、筛选、搜索、反向追溯；无本地证据文件）

全局功能包括全局搜索、全局筛选、来源详情抽屉、设备↔工序联动和 CSV 导出（来源/设备/工艺参数/当前筛选结果）。

## 验证

```bash
cd platform
npm test             # Vitest：26 项（数据、来源索引、筛选、搜索、设备关联、CSV）
npm run smoke        # 生产构建 + 本机 Chrome/Edge 冒烟（16 项；需要 Chrome/Edge 或设置 CHROME_PATH）
npm run test:offline # 离线 file:// 冒烟（6 项；需要先 build:offline）
npm run validate     # 数据校验 + 同步
```

浏览器冒烟需要本机安装 Chrome/Edge/Chromium；使用 `playwright-core`，不会下载浏览器。

## 数据边界

- 来源台账 78 条：A 企业官方公开 21、B 政府及监管部门公开 18、C 学术/专业文献/专利 6、D 实地走访 1（D-01 空占位）、E 行业参考 23、F 计算 1、G 暂时无法获得 8；
- 文件/页面级核对 67 条、未做页面级核对 11 条；人工复查 78 条；现场核实 0 条；
- 工艺参数、CPP、CQA、产能利用率、OEE、质量执行记录等未公开内容没有补造；
- 2019 设计产能、2026 环评规模与实际产销量不可相互替代；
- 优势评分（总体 3.6/5，置信度中低）是项目组基于公开资料的判断，不是财务评级或投资建议。

## 许可与第三方权利

本仓库没有自动选择开源许可证；公开前请由项目组决定代码/数据许可证。第三方材料的权利归原作者/机构，不因本仓库而获得再许可。详见 [`NOTICE.md`](NOTICE.md)。
