use crate::{files, Msg};
use serde_json::{json, Value};
use std::{fs, path::PathBuf};
use tao::event_loop::EventLoopProxy;
use webview2_com::{Microsoft::Web::WebView2::Win32::ICoreWebView2_7, PrintToPdfCompletedHandler};
use windows_core::{Interface, HSTRING};
use wry::WebViewExtWindows;

pub fn reply(proxy: EventLoopProxy<Msg>, id: Value, result: Result<(), String>) {
    let value = match result {
        Ok(()) => json!({"id":id,"result":true}),
        Err(error) => json!({"id":id,"error":error}),
    };
    let _ = proxy.send_event(Msg::Answer(value));
}

// Render into a separate file so a cancelled or failed print cannot truncate a document.
pub fn pdf(
    web: &wry::WebView,
    path: PathBuf,
    proxy: EventLoopProxy<Msg>,
    id: Value,
) -> windows_core::Result<()> {
    let temp = path.with_file_name(format!(
        ".rustnote-{:016x}.pdf",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_nanos()
    ));
    let dest = HSTRING::from(temp.as_os_str());
    let callback = PrintToPdfCompletedHandler::create(Box::new(move |hr, ok| {
        let res = if hr.is_ok() && ok {
            fs::rename(&temp, &path).map_err(|e| e.to_string())
        } else {
            Err("PDF export failed".into())
        };
        if res.is_err() {
            let _ = fs::remove_file(temp);
        }
        reply(proxy, id, res);
        Ok(())
    }));
    unsafe {
        web.controller()
            .CoreWebView2()?
            .cast::<ICoreWebView2_7>()?
            .PrintToPdf(&dest, None, &callback)
    }
}
pub fn target(
    h: windows_sys::Win32::Foundation::HWND,
    v: &Value,
) -> Result<Option<PathBuf>, String> {
    let ext = v["format"].as_str().unwrap_or("");
    if !matches!(
        ext,
        "pdf" | "docx" | "rtf" | "txt" | "md" | "zip" | "png" | "html" | "rnote"
    ) {
        return Err("Unsupported format".into());
    }
    let lang = v["language"].as_str().unwrap_or("en");
    let Some((path, _)) = files::dialog(lang, h, ext, None) else {
        return Ok(None);
    };
    if files::ext(&path) != ext {
        return Err(format!("Expected .{ext}"));
    }
    Ok(Some(path))
}
