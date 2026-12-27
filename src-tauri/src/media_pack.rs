//! 离线媒体包（学习材料层）：插画、缩略图与朗读音频不打进安装包，
//! 单独以 word-atlas_<ver>_media.zip 发布；用户下载后在本机选文件导入，
//! 解压到 appData/media/atlas，前端 sw.js 通过 read_media 命令按需读取。

use std::fs;
use std::io::{Cursor, Read};
use std::path::{Component, Path, PathBuf};

use tauri::AppHandle;

#[derive(serde::Serialize)]
pub struct MediaStatus {
    pub installed: bool,
    pub dir: String,
    pub files: u64,
    pub bytes: u64,
}

fn media_root(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("拿不到应用数据目录：{e}"))?
        .join("media")
        .join("atlas");
    fs::create_dir_all(&dir).map_err(|e| format!("建媒体目录失败：{e}"))?;
    Ok(dir)
}

fn safe_rel(rel: &str) -> Result<PathBuf, String> {
    let p = Path::new(rel.trim().trim_start_matches('/'));
    if p.as_os_str().is_empty() || !p.components().all(|c| matches!(c, Component::Normal(_))) {
        return Err("非法媒体路径".into());
    }
    Ok(p.to_path_buf())
}

#[tauri::command]
pub fn media_status(app: AppHandle) -> Result<MediaStatus, String> {
    let dir = media_root(&app)?;
    let mut files = 0u64;
    let mut bytes = 0u64;
    for kind in ["img", "thumb", "audio"] {
        let sub = dir.join(kind);
        if sub.is_dir() {
            for e in fs::read_dir(&sub).map_err(|e| e.to_string())? {
                let p = e.map_err(|e| e.to_string())?.path();
                if p.is_file() {
                    files += 1;
                    bytes += fs::metadata(&p).map(|m| m.len()).unwrap_or(0);
                }
            }
        }
    }
    Ok(MediaStatus {
        installed: files >= 100,
        dir: dir.to_string_lossy().into_owned(),
        files,
        bytes,
    })
}

/// 读取单个媒体文件（供 sw.js 代理本地文件请求）；返回原始字节
#[tauri::command]
pub fn read_media(app: AppHandle, rel: String) -> Result<Vec<u8>, String> {
    let root = media_root(&app)?;
    let rel = rel.trim().trim_start_matches('/');
    let rel = rel.strip_prefix("atlas/").unwrap_or(rel);
    let sub = safe_rel(rel)?;
    let path = root.join(&sub);
    // 防路径穿越：规范化后必须仍在 root 下
    let root_can = root.canonicalize().unwrap_or_else(|_| root.clone());
    let canonical = path.canonicalize().map_err(|_| format!("媒体文件不存在：{rel}"))?;
    if !canonical.starts_with(&root_can) {
        return Err("非法媒体路径".into());
    }
    fs::read(&canonical).map_err(|e| format!("读媒体失败：{e}"))
}

/// 从用户选择的本地 zip 导入媒体包（zip 根目录含 atlas/img、atlas/thumb、atlas/audio）
#[tauri::command]
pub fn import_media_bundle(app: AppHandle, path: String) -> Result<MediaStatus, String> {
    let root = media_root(&app)?;
    let data = fs::read(&path).map_err(|e| format!("读媒体包失败：{e}"))?;
    let mut archive = zip::ZipArchive::new(Cursor::new(data)).map_err(|e| format!("不是有效的 zip 媒体包：{e}"))?;
    let mut count = 0u64;
    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(|e| e.to_string())?;
        let name = entry.name().to_string();
        let rel = name.trim_start_matches('/');
        let Some(rest) = rel.strip_prefix("atlas/") else { continue };
        if !rest.starts_with("img/") && !rest.starts_with("thumb/") && !rest.starts_with("audio/") {
            continue;
        }
        let sub = safe_rel(rest)?;
        let dest = root.join(&sub);
        if entry.is_dir() {
            fs::create_dir_all(&dest).map_err(|e| e.to_string())?;
            continue;
        }
        if let Some(parent) = dest.parent() {
            fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        let mut buf = Vec::new();
        entry.read_to_end(&mut buf).map_err(|e| e.to_string())?;
        fs::write(&dest, &buf).map_err(|e| e.to_string())?;
        count += 1;
    }
    if count < 100 {
        return Err("媒体包里没找到插画 / 音频文件，请确认选的是 word-atlas_*_media.zip".into());
    }
    media_status(app)
}

/// 清空已导入的媒体包
#[tauri::command]
pub fn clear_media_bundle(app: AppHandle) -> Result<MediaStatus, String> {
    let root = media_root(&app)?;
    for kind in ["img", "thumb", "audio"] {
        let sub = root.join(kind);
        if sub.is_dir() {
            fs::remove_dir_all(&sub).map_err(|e| format!("清理媒体失败：{e}"))?;
        }
    }
    media_status(app)
}
