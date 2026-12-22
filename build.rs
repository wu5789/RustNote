fn main() {
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") {
        for file in ["app.rc", "assets/app.manifest", "assets/rustnote.ico"] {
            println!("cargo:rerun-if-changed={file}");
        }
        embed_resource::compile("app.rc", embed_resource::NONE)
            .manifest_required()
            .expect("Windows resource compiler");
    }
}
