use crate::files;
use serde_json::{json, Value};
use std::{collections::HashSet, fs, path::Path};

fn key(m: &Value) -> Result<String, String> {
    let id = m["key"].as_str().unwrap_or("");
    if id.len() != 32 || !id.bytes().all(|c| c.is_ascii_hexdigit()) {
        return Err("Invalid attachment ID".into());
    }
    Ok(id.to_owned())
}
pub fn restore(path: &Path, state: &mut Value) -> Result<(), String> {
    let dir = path.with_extension("media");
    if let Some(tabs) = state["tabs"].as_array_mut() {
        for t in tabs {
            if let Some(media) = t.get_mut("media").and_then(Value::as_object_mut) {
                for m in media.values_mut() {
                    if m["data"].is_null() {
                        let id = key(m)?;
                        let s = fs::read_to_string(dir.join(id))
                            .map_err(|_| "Attachment missing. Keep the session folder and restore the missing file.")?;
                        m["data"] = Value::String(s)
                    }
                }
                t["restored"] = json!(true)
            }
        }
    }
    Ok(())
}
pub fn persist(path: &Path, state: &mut Value, exit: bool) -> Result<Value, String> {
    let dir = path.with_extension("media");
    let mut kept = HashSet::new();
    for tab in state["tabs"]
        .as_array_mut()
        .ok_or("Could not save the session")?
    {
        if let Some(media) = tab.get_mut("media").and_then(Value::as_object_mut) {
            for m in media.values_mut() {
                let id = key(m)?;
                let file = dir.join(&id);
                if let Some(data) = m.as_object_mut().and_then(|v| v.remove("data")) {
                    if !file.exists() {
                        fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
                        files::write(&file, data.as_str().ok_or("Invalid attachment")?.as_bytes())
                            .map_err(|e| e.to_string())?;
                    }
                }
                if !file.is_file() {
                    return Err("Missing attachment. Session left unchanged.".into());
                }
                kept.insert(id);
            }
        }
    }
    files::write(path, &serde_json::to_vec(state).unwrap()).map_err(|e| e.to_string())?;
    if exit {
        if let Ok(files) = fs::read_dir(dir) {
            for item in files.flatten() {
                let id = item.file_name().to_string_lossy().to_string();
                if id.len() == 32
                    && id.bytes().all(|b| b.is_ascii_hexdigit())
                    && !kept.contains(&id)
                {
                    let _ = fs::remove_file(item.path());
                }
            }
        }
    }
    Ok(json!(kept))
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn roundtrip() {
        let dir = std::env::temp_dir().join(format!("RustNote-test-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        let path = dir.join("session.json");
        let mut state = json!({"tabs":[{"html":"test","media":{"m":{"key":"0123456789abcdef0123456789abcdef","data":"data:image/png;base64,abcd"}}}]});
        persist(&path, &mut state, false).unwrap();
        assert!(state["tabs"][0]["media"]["m"]["data"].is_null());
        persist(&path, &mut state, true).unwrap();
        let mut loaded = serde_json::from_slice(&fs::read(path.clone()).unwrap()).unwrap();
        restore(&path, &mut loaded).unwrap();
        assert_eq!(
            loaded["tabs"][0]["media"]["m"]["data"],
            "data:image/png;base64,abcd"
        );
        fs::remove_dir_all(dir).unwrap();
    }
}
