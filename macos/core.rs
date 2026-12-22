#[path = "../src/drafts.rs"]
mod drafts;
#[path = "../src/files.rs"]
mod files;
#[path = "../src/recent.rs"]
mod recent;
#[path = "../src/spell.rs"]
mod spell;
use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::{json, Value};
use std::{
    ffi::{c_char, CStr, CString},
    path::Path,
};

// Called only by the native host, which obtains file URLs from AppKit.
fn dispatch(mut v: Value) -> Result<Value, String> {
    let path = Path::new(v["nativePath"].as_str().unwrap_or("")).to_owned();
    let io = |e: std::io::Error| e.to_string();
    match v["cmd"].as_str().unwrap_or("") {
        "init" => {
            let mut s = if path.exists() {
                serde_json::from_slice::<Value>(&std::fs::read(&path).map_err(io)?)
                    .map_err(|e| e.to_string())?
            } else {
                json!({"tabs":[]})
            };
            if !s["tabs"].is_array() {
                return Err("Invalid session".into());
            }
            drafts::restore(&path, &mut s)?;
            Ok(json!({"session":s,"max":false}))
        }
        "persist" => {
            let exit = v["exit"] == true;
            drafts::persist(&path, &mut v["session"], exit)
        }
        "recent" => Ok(json!(recent::list(&path))),
        "clearRecent" => recent::update(&path, None).map(|_| Value::Null).map_err(io),
        "remember" => recent::update(
            &path,
            Some(Path::new(v["file"].as_str().ok_or("Missing path")?)),
        )
        .map(|_| Value::Null)
        .map_err(io),
        "read" => files::read(&path),
        "save" => {
            let bytes = files::encode_text(
                v["data"].as_str().ok_or("Missing data")?,
                v["encoding"].as_str().unwrap_or(""),
            );
            files::write(&path, &bytes).map_err(io)?;
            Ok(json!(path))
        }
        "convert" => files::media(
            "Image.tiff",
            STANDARD
                .decode(v["data"].as_str().unwrap_or(""))
                .map_err(|e| e.to_string())?,
        ),
        "spell" => Ok(spell::handle(&v)),
        _ => Err("Unknown command".into()),
    }
}
#[no_mangle]
pub unsafe extern "C" fn rustnote_call(ptr: *const c_char) -> *mut c_char {
    let input = CStr::from_ptr(ptr).to_bytes();
    let result = std::panic::catch_unwind(|| {
        serde_json::from_slice(input)
            .map_err(|e| e.to_string())
            .and_then(dispatch)
    })
    .unwrap_or_else(|_| Err("RustNote operation failed".into()));
    let out = match result {
        Ok(value) => json!({"result":value}),
        Err(error) => json!({"error":error}),
    };
    CString::new(out.to_string()).unwrap().into_raw()
}
#[no_mangle]
pub unsafe extern "C" fn rustnote_free(ptr: *mut c_char) {
    drop(CString::from_raw(ptr))
}
