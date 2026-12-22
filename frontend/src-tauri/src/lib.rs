use std::sync::Mutex;
use tauri::{
    image::Image,
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager, RunEvent, State, WindowEvent,
};
use tauri_plugin_shell::process::CommandChild;
use tauri_plugin_shell::ShellExt;

struct AppState {
    child: Mutex<Option<CommandChild>>,
}

/// Windows only displays notifications from apps it knows. Without an installer,
/// nothing registers our identifier, so we do it ourselves (current user only).
#[cfg(windows)]
fn register_notification_identity(app: &tauri::AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    use winreg::{enums::HKEY_CURRENT_USER, RegKey};

    let dir = app.path().app_local_data_dir()?;
    std::fs::create_dir_all(&dir)?;
    let icon = dir.join("notification.png");
    std::fs::write(&icon, include_bytes!("../icons/128x128.png"))?;

    let config = app.config();
    let (key, _) = RegKey::predef(HKEY_CURRENT_USER).create_subkey(format!(
        "Software\\Classes\\AppUserModelId\\{}",
        config.identifier
    ))?;
    key.set_value("DisplayName", &config.product_name.as_deref().unwrap_or("ValoZone"))?;
    key.set_value("IconUri", &icon.to_string_lossy().as_ref())?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[allow(unused_mut)]
    let mut builder = tauri::Builder::default()
        // Must be the first plugin: when a second instance is launched, focus the
        // existing window instead of opening another copy of the app.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .manage(AppState {
            child: Mutex::new(None),
        })
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_http::init());

    // Windows 11 Snap Layouts: a native overlay over the custom maximize button
    // (id="snap-btn") answers WM_NCHITTEST with HTMAXBUTTON so the OS snap flyout
    // appears on hover — the WebView2 child window otherwise swallows that hit test.
    #[cfg(windows)]
    {
        builder = builder.plugin(
            tauri_plugin_snap_layout::init()
                .button_id("snap-btn")
                .build(),
        );
    }

    builder = builder.setup(|app| {
            // Launch the app automatically when the user logs in.
            {
                use tauri_plugin_autostart::ManagerExt;
                let autostart_manager = app.autolaunch();
                let _ = autostart_manager.enable();
            }

            // Best effort: the app works without notifications.
            #[cfg(windows)]
            if let Err(err) = register_notification_identity(app.handle()) {
                eprintln!("unable to register notifications: {err}");
            }

            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            if !cfg!(dev) {
                let state = app.state::<AppState>();
                let sidecar_command = app.shell().sidecar("valovault-backend").unwrap();
                let (_rx, child) = sidecar_command.spawn().expect("Failed to spawn sidecar");
                *state.child.lock().unwrap() = Some(child);
            }

            let quit_i = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&quit_i])?;

            // Dedicated tray icon: white burst on a TRANSPARENT background
            // (the window/taskbar icon keeps its solid square background).
            let tray_icon = Image::new(include_bytes!("../icons/tray.rgba"), 64, 64);
            let _tray = TrayIconBuilder::new()
                .icon(tray_icon)
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "quit" => {
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| match event {
                    TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } => {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.unminimize();
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                    _ => {}
                })
                .build(app)?;

            Ok(())
        });

    let app = builder
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app_handle, event| {
        if !cfg!(dev) {
            if let RunEvent::ExitRequested { .. } = &event {
                let state: State<AppState> = app_handle.state();
                if let Some(child) = state.child.lock().unwrap().take() {
                    child.kill().expect("Failed to kill sidecar");
                };
            }
        }

        // Clicking the window's X (close) hides the app to the tray instead of
        // quitting. The app keeps running in the background (tray + backend);
        // the user quits explicitly via the tray's "Quit" item.
        if let RunEvent::WindowEvent {
            label,
            event: WindowEvent::CloseRequested { api, .. },
            ..
        } = &event
        {
            if label == "main" {
                api.prevent_close();
                if let Some(window) = app_handle.get_webview_window("main") {
                    let _ = window.hide();
                }
            }
        }

        if let RunEvent::WindowEvent {
            event: WindowEvent::Resized(_),
            ..
        } = &event
        {
            if let Some(window) = app_handle.get_webview_window("main") {
                if let Ok(true) = window.is_minimized() {
                    let _ = window.hide();
                }
            }
        }
    });
}
