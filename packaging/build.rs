fn main() {
    // Reuse the release's version and asInvoker manifest with an updater-specific icon.
    for file in [
        "../app.rc",
        "../assets/app.manifest",
        "../assets/update.ico",
    ] {
        println!("cargo:rerun-if-changed={file}");
    }
    let dir = std::path::PathBuf::from(std::env::var_os("OUT_DIR").unwrap());
    let assets = std::fs::canonicalize("../assets").unwrap();
    let rc = std::fs::read_to_string("../app.rc")
        .unwrap()
        .replace(
            "assets/",
            &format!(
                "{}/",
                assets
                    .display()
                    .to_string()
                    .replace('\\', "/")
                    .trim_start_matches("//?/")
            ),
        )
        .replace("rustnote.ico", "update.ico")
        .replace(
            r#""FileDescription", "RustNote""#,
            r#""FileDescription", "RustNote Updater""#,
        )
        .replace(r#""RustNote.exe""#, r#""RustNote-Update.exe""#);
    let file = dir.join("update.rc");
    std::fs::write(&file, rc).unwrap();
    embed_resource::compile(file, embed_resource::NONE)
        .manifest_required()
        .expect("Windows resource compiler");
}
