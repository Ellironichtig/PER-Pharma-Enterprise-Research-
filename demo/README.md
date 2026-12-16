# 公开演示版（无需安装）

- `华润江中可视化平台.html`：公开代码版生成的单文件程序，程序、样式与 `data/` 中的结构化研究数据已内嵌，内嵌时 `local_file` 为空；
- `使用说明.txt`：打开方式说明；
- 本目录**不包含**第三方证据文件（PDF、说明书图片、OCR 全文等）。来源详情中的“本地证据”不可用，原始来源链接仍可点击。

Windows 10/11：双击 `华润江中可视化平台.html`，用 Edge 或 Chrome 打开；
macOS：双击用 Safari 或 Chrome 打开。不需要 Node.js、Python、本地服务器或联网。

如需在源码模式运行并重新生成：

```bash
cd ../platform
npm install
npm run dev
npm run build:offline
```

`platform/offline/` 与 ZIP 为生成物，已被 `.gitignore` 忽略；本 `demo/` 是公开演示用的预生成文件。
