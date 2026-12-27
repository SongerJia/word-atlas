mod media_pack;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            media_pack::media_status,
            media_pack::read_media,
            media_pack::import_media_bundle,
            media_pack::clear_media_bundle,
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
