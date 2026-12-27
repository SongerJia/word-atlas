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
    <div role="status" className="fixed inset-x-0 top-0 z-[90] flex flex-wrap items-center justify-center gap-2 border-b border-[var(--line)] bg-[var(--card,#fff)]/95 px-4 py-2 text-[13px] shadow-sm backdrop-blur">
      <span className="font-medium">离线插画与朗读包未安装</span>
      <span className="opacity-70">词库与背词可正常使用；导入媒体包后解锁全部插画与英美发音（约 620 MB）</span>
      <a href={`${REPO_URL}/releases/latest`} target="_blank" rel="noopener noreferrer" className="underline">下载媒体包</a>
      <button type="button" onClick={() => void pick()} disabled={busy} className="rounded-full bg-[var(--accent,#2563eb)] px-3 py-1 text-[12px] font-medium text-white disabled:opacity-60">
        {busy ? "导入中…" : "选择本地 zip 导入"}
      </button>
      <button type="button" onClick={() => setDismissed(true)} className="opacity-60 hover:opacity-100">暂不</button>
      {msg && <div className="w-full text-center text-[12px] opacity-80">{msg}</div>}
    </div>
  );
}
