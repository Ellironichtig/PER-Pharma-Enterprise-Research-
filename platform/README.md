# platform/ — 交互式可视化平台

公开代码版；完整研究说明见上级 [`../README.md`](../README.md)。

- 数据来源：上级 `../data/`（唯一数据源）；公开版不含 `../sources/` 第三方证据文件。
- 界面语言：简体中文
- 技术栈：React 18 + TypeScript 5 + Vite 6 + Ant Design 5 + Tailwind CSS 3 + ECharts 5 + React Flow（`@xyflow/react` 12）

```bash
cd platform
npm install
npm run dev        # http://127.0.0.1:5173/
npm run build      # 生产构建，输出 dist/
npm run preview    # 预览生产构建
npm test           # 26 项单元测试
npm run smoke      # 生产包浏览器冒烟（需要本机 Chrome/Edge）
npm run test:offline # 离线 file:// 冒烟（先生成离线单文件）
```

数据同步脚本 `tools/build_platform_data.py` 会读取 `../data/`，生成 `public/data/`；公开仓库没有第三方证据文件，`data/sources.json` 的 `local_file` 字段已清空。因此来源详情中的“本地证据”不可用，原始来源 URL 仍保留。完整证据与离线证据包保留在私有研究环境。

离线单文件版：

```bash
npm run build:offline   # 生成 offline/华润江中可视化平台.html、evidence/（公开版为空）与 ZIP
npm run smoke:offline   # file:// 冒烟（6 项）
```

生成物 `public/`、`dist/`、`offline/`、`*.zip` 与 `node_modules/` 均被 `.gitignore` 忽略。
