# Word Atlas Windows 安装包说明（档位 1：媒体外置）

## 体积与构成

| 产物 | 大小 | 内容 |
|---|---:|---|
| `word-atlas_<ver>_x64-setup.exe` / `.msi` | **约 25 MB** | 程序 + 7,298 词条数据 + 14,596 例句 + 界面 |
| `word-atlas_<ver>_media.zip` | 约 620 MB | 7,298 幅插画 + 7,298 张缩略图 + 22,905 段英美音/例句朗读 |

## 工作原理

- 构建：`npm run build:slim` 先执行 `npm run build`，再由 `scripts/split-media.mjs` 把 `dist/atlas/{img,thumb,audio}` 移到 `media-pack/atlas/` 并打成 `word-atlas_<ver>_media.zip`，因此打到安装包里的 `dist/` 只剩约 25 MB。
- 安装后：应用首次启动显示温和提示条（不阻塞学习，词库与 FSRS 照常可用），用户下载 `word-atlas_<ver>_media.zip` 后点「选择本地 zip 导入」，Rust 解压到 `%APPDATA%\com.songerjia.wordatlas\media\atlas`。
- 读取：`public/sw.js` 对 `/atlas/(img|thumb|audio)/*` 做 Cache-First；内置资源不存在时通过 MessageChannel 向页面请求 `read_media` 命令读取本地文件，并保留原有音频 Range（206）处理。业务代码零改动。

## 打包

GitHub Actions：推 `word-atlas-v*` 标签自动构建并上传安装包与媒体包；或在 Actions 页面手动 Run `Windows Release`。

本地：`npm ci && npm run tauri:build`（产物在 `src-tauri/target/release/bundle/`，媒体包在 `media-pack/`）。

## 许可

代码 MIT（Copyright © 2026 Word Atlas contributors）；词库、插画、录音与音效 CC BY 4.0，署名 Word Atlas contributors（词光）。分发时请保留 `LICENSE` 与 `CONTENT_LICENSE.md`。
