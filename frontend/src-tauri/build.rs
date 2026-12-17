fn main() {
    // Re-embed the Windows executable icon whenever icon.ico changes. Without
    // this, tauri-build only re-runs when tauri.conf.json changes, so a new
    // icon.ico keeps the previously embedded (stale) icon until a full
    // `cargo clean`. This line makes icon updates take effect on a normal build.
    println!("cargo:rerun-if-changed=icons/icon.ico");
    tauri_build::build()
}
