import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { isTauri } from "@tauri-apps/api/core";
import { REPO_URL } from "../config";
interface MediaStatus {
  installed: boolean;
  dir: string;
  files: number;
  bytes: number;
}
/**
 * 媒体外置引导（仅 Tauri 安装版）：
 * 安装包只含程序与词库（~25 MB）；插画、缩略图与朗读音频在独立的 word-atlas_*_media.zip 里。
 * 用户下载后选本地 zip 导入，解压到 appData/media/atlas，由 sw.js 按需读取。
 * 未导入时词库、FSRS 与文字练习照常可用。
 */
export function MediaPackSetup() {
  const [status, setStatus] = useState<MediaStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    if (!isTauri()) return;
    void invoke<MediaStatus>("media_status").then(setStatus).catch(() => null);
  }, []);
  if (!isTauri() || !status || status.installed || dismissed) return null;
  const pick = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const { open } = await import("@tauri-apps/plugin-dialog");
      const selected = await open({
        multiple: false,
        title: "选择离线媒体包（word-atlas_*_media.zip）",
        filters: [{ name: "媒体包", extensions: ["zip"] }],
      });
      if (!selected || Array.isArray(selected)) return;
      const next = await invoke<MediaStatus>("import_media_bundle", { path: selected });
      setStatus(next);
      setMsg(`已导入 ${next.files} 个媒体文件，正在刷新以启用插画与朗读…`);
      setTimeout(() => location.reload(), 1200);
    } catch (e) {
      setMsg(`导入失败：${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div role="status" className="fixed right-4 bottom-4 z-[90] w-[min(380px,calc(100vw-32px))] rounded-[14px] border border-[var(--line)] bg-[var(--card,#fff)]/97 p-3.5 text-[12.5px] leading-5 shadow-[var(--elev-2)] backdrop-blur">
      <div className="flex items-start justify-between gap-2">
        <span className="font-semibold">离线插画与朗读包未安装</span>
        <button type="button" onClick={() => setDismissed(true)} aria-label="暂不" className="opacity-60 hover:opacity-100">✕</button>
      </div>
      <p className="mt-1 opacity-75">词库与背词可正常使用；下载并导入媒体包后解锁全部插画与英美发音（约 620 MB）。</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <a href={`${REPO_URL}/releases/latest`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[var(--accent,#2563eb)] px-3 py-1 text-[12px] font-medium text-white">下载媒体包</a>
        <button type="button" onClick={() => void pick()} disabled={busy} className="rounded-full border border-[var(--line)] px-3 py-1 text-[12px] font-medium disabled:opacity-60">
          {busy ? "导入中…" : "选择本地 zip 导入"}
        </button>
      </div>
      {msg && <div className="mt-2 text-[12px] opacity-80">{msg}</div>}
    </div>
  );
}
