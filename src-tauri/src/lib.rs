mod auth;
#[cfg(desktop)]
use tauri::Manager;
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, _, _| {
        if let Some(window) = app.get_webview_window("main") {
            let _ = window.unminimize();
            let _ = window.show();
            let _ = window.set_focus();
        }
    }));
    builder
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .manage(auth::AuthState::default())
        .invoke_handler(tauri::generate_handler![
            greet,
            auth::auth_get_status,
            auth::auth_set_browser_agent,
            auth::auth_connect_apps,
            auth::auth_start_login,
            auth::auth_cancel_login,
            auth::auth_logout,
            auth::auth_forget_session,
            auth::classroom_get_timeline,
            auth::classroom_get_submissions,
            auth::classroom_get_finished,
            auth::classroom_get_announcements,
            auth::classroom_get_courses,
            auth::mia_get_schedule,
            auth::mia_get_progress,
            auth::mia_get_teaching_week,
            auth::mia_get_attendance,
            auth::mia_get_live_class,
            auth::mia_check_in,
            auth::mia_get_record,
            auth::skem_get_progress
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
