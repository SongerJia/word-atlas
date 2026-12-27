# Word Atlas Windows 安装包说明

本仓库在开源 Web/PWA 应用（[designfuchen/word-atlas](https://github.com/designfuchen/word-atlas)，MIT / CC BY 4.0）基础上接入了 Tauri 2 桌面壳，采用**全量内置媒体**策略。

## 打包方式

- 自动：推 `word-atlas-v*` 标签，或在 Actions 页面手动运行 `Windows Release`（`workflow_dispatch`）；不轮询流水线状态。
- 本地（如需）：`npm ci && npx tauri build`（需 Node 22+、Rust stable、WebView2）。`tauri build` 会先执行 `npm run build` 生成 `dist/`。

## 包体积预估

`dist/` 约 645 MB、37,700+ 个文件（音频 366 MB、插画 185 MB、缩略图 70 MB、词库与词条约 20 MB）；媒体已高度压缩，NSIS / MSI 安装包预计 **610–660 MB**，安装后约 650–700 MB。实际体积以 CI 产出为准。

## 中文 MSI 代码页

`src-tauri/wix/zh-CN.wxl` 把 `WixLocalization/@Codepage` 设为 936（GBK），避免中文产品描述导致 `LGHT0311`。

## 许可与署名

代码 MIT（Copyright © 2026 Word Atlas contributors）；词库、插画、录音与音效 CC BY 4.0，署名 Word Atlas contributors（词光）。分发时请保留 `LICENSE` 与 `CONTENT_LICENSE.md`。
