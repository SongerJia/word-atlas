import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { MediaPackSetup } from "./components/MediaPackSetup";
import { invoke, isTauri } from "@tauri-apps/api/core";
import "./styles/fonts.css";
import "./styles/app.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MediaPackSetup />
    <App />
  </StrictMode>,
);

// SW 代理本地媒体包：Cache miss 时页面调用 Rust read_media 把字节回传给 SW
if (isTauri()) {
  window.addEventListener("message", (event) => {
    if (event.data?.type !== "atlas-media-read" || !event.ports[0]) return;
    const port = event.ports[0];
    void invoke<number[]>("read_media", { rel: String(event.data.rel || "") }).then(
      (bytes) => {
        const arr = new Uint8Array(bytes);
        port.postMessage({ ok: true, bytes: arr }, [arr.buffer]);
      },
      (err) => port.postMessage({ ok: false, error: String(err) }),
    );
  });
}

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => null);
}
