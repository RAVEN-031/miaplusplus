fn main() {
    // Rebuild when an icon changes so the executable embeds the current artwork.
    println!("cargo:rerun-if-changed=icons");
    tauri_build::build()
}
