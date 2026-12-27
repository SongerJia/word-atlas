// 构建后把插画 / 缩略图 / 朗读音频从 dist 移到独立的媒体包 zip，
// 让 Windows 安装包只含程序 + 词库（~25 MB）；用户下载后在 App 内选 zip 导入。
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const pack = path.join(root, "media-pack");
const atlasPack = path.join(pack, "atlas");
const ver = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")).version;
const zipName = `word-atlas_${ver}_media.zip`;
const zipPath = path.join(pack, zipName);

mkdirSync(atlasPack, { recursive: true });
let moved = 0;
for (const kind of ["img", "thumb", "audio"]) {
  const from = path.join(dist, "atlas", kind);
  if (!existsSync(from)) continue;
  const to = path.join(atlasPack, kind);
  if (existsSync(to)) rmSync(to, { recursive: true, force: true });
  renameSync(from, to);
  moved++;
}
if (moved === 0) {
  console.log("split-media: 没有需要拆出的媒体目录（可能已拆过）");
} else {
  console.log(`split-media: 已从 dist 拆出 ${moved} 个媒体目录，正在压缩 ${zipName} …`);
  const tar = process.platform === "win32" ? "tar.exe" : "tar";
  execFileSync(tar, ["-a", "-cf", zipPath, "-C", pack, "atlas"], { stdio: "inherit" });
  console.log(`split-media: 媒体包已生成 ${zipPath}`);
}
