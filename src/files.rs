use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::{json, Value};
use std::{
    collections::BTreeSet,
    fs,
    io::{self, Write},
    path::{Path, PathBuf},
};
use windows_sys::{
    core::w,
    Win32::{
        Foundation::HWND,
        Graphics::Gdi::*,
        System::DataExchange::*,
        UI::{Controls::Dialogs::*, Shell::DragQueryFileW},
    },
};

pub fn fonts() -> BTreeSet<String> {
    unsafe extern "system" fn add(
        f: *const LOGFONTW,
        _: *const TEXTMETRICW,
        _: u32,
        p: isize,
    ) -> i32 {
        let name = &(*f).lfFaceName;
        let s = String::from_utf16_lossy(
            &name[..name.iter().position(|&n| n == 0).unwrap_or(name.len())],
        );
        if !s.starts_with('@') {
            (*(p as *mut BTreeSet<String>)).insert(s);
        }
        1
    }
    let mut list = BTreeSet::new();
    unsafe {
        let dc = GetDC(std::ptr::null_mut());
        let font = LOGFONTW {
            lfCharSet: DEFAULT_CHARSET,
            ..Default::default()
        };
        EnumFontFamiliesExW(dc, &font, Some(add), &mut list as *mut _ as isize, 0);
        ReleaseDC(std::ptr::null_mut(), dc);
    }
    list
}
fn dialog(h: HWND, kind: &str, initial: Option<&Path>) -> Option<(PathBuf, u32)> {
    let mut b = vec![0u16; 32768];
    let (filter,ext,title)=match kind{
        "convert"=>(w!("RustNote 圖文筆記 (*.rnote)\0*.rnote\0"),w!("rnote"),w!("加入圖片或 PDF 前，請另存圖文筆記（原文字檔會保留）")),
        "rich"=>(w!("RustNote 圖文筆記 (*.rnote)\0*.rnote\0純文字副本 (*.txt)\0*.txt\0"),w!(""),w!("另存新檔")),
        "markdown"=>(w!("Markdown 檔案 (*.md;*.markdown)\0*.md;*.markdown\0純文字檔 (*.txt)\0*.txt\0所有檔案\0*.*\0"),w!(""),w!("另存新檔")),
        "text"=>(w!("純文字檔 (*.txt)\0*.txt\0RustNote 圖文筆記 (*.rnote)\0*.rnote\0所有檔案\0*.*\0"),w!(""),w!("另存新檔")),
        _=>(w!("支援的檔案\0*.txt;*.md;*.markdown;*.log;*.ini;*.csv;*.tsv;*.json;*.xml;*.yaml;*.yml;*.toml;*.cfg;*.srt;*.ass;*.lrc;*.lic;*.rnote;*.pdf;*.png;*.jpg;*.jpeg;*.gif;*.bmp;*.webp;*.svg;*.tiff;*.tif;*.ico;*.avif\0文字檔 (*.txt)\0*.txt\0所有檔案\0*.*\0"),std::ptr::null(),w!("開啟檔案"))
    };
    if let Some(path) = initial {
        let suggested = if kind == "convert" {
            path.with_extension("rnote")
        } else {
            path.with_extension("")
        };
        let utf: Vec<u16> = suggested.to_string_lossy().encode_utf16().collect();
        if utf.len() < b.len() {
            b[..utf.len()].copy_from_slice(&utf)
        }
    }
    let save = kind != "open";
    let mut ofn = OPENFILENAMEW {
        lStructSize: size_of::<OPENFILENAMEW>() as u32,
        hwndOwner: h,
        lpstrFile: b.as_mut_ptr(),
        nMaxFile: b.len() as u32,
        lpstrFilter: filter,
        nFilterIndex: 1,
        lpstrTitle: title,
        lpstrDefExt: ext,
        Flags: OFN_NOCHANGEDIR
            | OFN_EXPLORER
            | OFN_PATHMUSTEXIST
            | if save {
                OFN_OVERWRITEPROMPT
            } else {
                OFN_FILEMUSTEXIST
            },
        ..Default::default()
    };
    let ok = unsafe {
        if save {
            GetSaveFileNameW(&mut ofn)
        } else {
            GetOpenFileNameW(&mut ofn)
        }
    };
    (ok != 0).then(|| {
        (
            PathBuf::from(String::from_utf16_lossy(
                &b[..b.iter().position(|v| *v == 0).unwrap_or(b.len())],
            )),
            ofn.nFilterIndex,
        )
    })
}
pub fn choose_open(h: HWND) -> Option<PathBuf> {
    dialog(h, "open", None).map(|p| p.0)
}
fn resolve_target(mut path: PathBuf, kind: &str, index: u32) -> Result<PathBuf, String> {
    let suffix = ext(&path);
    match kind {
        "convert" => {
            if suffix == "txt" {
                path.set_extension("rnote");
            } else if suffix != "rnote" {
                path.as_mut_os_string().push(".rnote")
            }
        }
        "rich" if index == 2 => {
            if suffix == "rnote" {
                path.set_extension("txt");
            } else if suffix != "txt" {
                path.as_mut_os_string().push(".txt")
            }
        }
        "rich" if suffix != "rnote" && suffix != "txt" => path.as_mut_os_string().push(".rnote"),
        "text" if index == 2 && suffix != "rnote" => {
            if suffix == "txt" {
                path.set_extension("rnote");
            } else {
                path.as_mut_os_string().push(".rnote")
            }
        }
        "markdown" if suffix.is_empty() && index != 3 => path
            .as_mut_os_string()
            .push(if index == 2 { ".txt" } else { ".md" }),
        "text" if suffix.is_empty() && index != 3 => path.as_mut_os_string().push(".txt"),
        _ => {}
    }
    if mime(&path).is_some() {
        return Err("請選擇文字檔或 .rnote 檔案".into());
    }
    Ok(path)
}
pub fn choose_save(
    h: HWND,
    kind: &str,
    initial: Option<&Path>,
) -> Result<Option<(PathBuf, bool)>, String> {
    let Some((raw, index)) = dialog(h, kind, initial) else {
        return Ok(None);
    };
    let path = resolve_target(raw.clone(), kind, index)?;
    let confirm = raw != path && path.exists();
    Ok(Some((path, confirm)))
}
pub fn encode_text(s: &str, encoding: &str) -> Vec<u8> {
    if !matches!(encoding, "utf16le" | "utf16be") {
        return s.as_bytes().to_vec();
    }
    std::iter::once(0xfeff)
        .chain(s.encode_utf16())
        .flat_map(|u| {
            if encoding == "utf16le" {
                u.to_le_bytes()
            } else {
                u.to_be_bytes()
            }
        })
        .collect()
}
fn decode_text(bytes: Vec<u8>) -> Result<(String, &'static str), String> {
    if bytes.starts_with(&[255, 254]) || bytes.starts_with(&[254, 255]) {
        if bytes.len() % 2 != 0 {
            return Err("UTF-16 文字不完整".into());
        }
        let little = bytes[0] == 255;
        let values: Vec<_> = bytes[2..]
            .chunks_exact(2)
            .map(|p| {
                if little {
                    u16::from_le_bytes([p[0], p[1]])
                } else {
                    u16::from_be_bytes([p[0], p[1]])
                }
            })
            .collect();
        return Ok((
            String::from_utf16(&values).map_err(|_| "無法讀取 UTF-16 文字")?,
            if little { "utf16le" } else { "utf16be" },
        ));
    }
    Ok((
        String::from_utf8(bytes).map_err(|_| "請開啟 UTF-8 或含 BOM 的 UTF-16 文字檔")?,
        "utf8",
    ))
}
pub fn write(path: &Path, data: &[u8]) -> io::Result<()> {
    let t = path.with_file_name(format!(
        ".rustnote-{}-{}.tmp",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_nanos()
    ));
    let mut f = fs::OpenOptions::new()
        .create_new(true)
        .write(true)
        .open(&t)?;
    f.write_all(data)?;
    f.sync_all()?;
    drop(f);
    fs::rename(t, path)
}
pub fn ext(path: &Path) -> String {
    path.extension()
        .unwrap_or_default()
        .to_string_lossy()
        .to_ascii_lowercase()
}
fn mime(path: &Path) -> Option<&'static str> {
    Some(match ext(path).as_str() {
        "pdf" => "application/pdf",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "bmp" => "image/bmp",
        "ico" => "image/x-icon",
        "avif" => "image/avif",
        "svg" => "image/svg+xml",
        "tiff" | "tif" => "image/tiff",
        _ => return None,
    })
}
pub fn media(name: &str, mut bytes: Vec<u8>) -> Result<Value, String> {
    let mut ty = mime(Path::new(name)).ok_or("不支援此格式")?;
    if ty == "image/tiff" {
        let img = image::load_from_memory(&bytes).map_err(|e| e.to_string())?;
        let mut out = io::Cursor::new(Vec::new());
        img.write_to(&mut out, image::ImageFormat::Png)
            .map_err(|e| e.to_string())?;
        bytes = out.into_inner();
        ty = "image/png";
    }
    Ok(json!({"name":name,"data":format!("data:{ty};base64,{}",STANDARD.encode(bytes))}))
}
pub fn read(path: &Path) -> Result<Value, String> {
    let mut b = fs::File::open(path).map_err(|e| e.to_string())?;
    if !b
        .metadata()
        .is_ok_and(|m| m.is_file() && m.len() <= 64 * 1024 * 1024)
        && ext(path) != "rnote"
    {
        return Err("單一檔案上限為 64 MB".into());
    }
    let mut bytes = vec![];
    io::Read::read_to_end(&mut b, &mut bytes).map_err(|e| e.to_string())?;
    if mime(path).is_some() {
        return Ok(
            json!({"attachment":media(&path.file_name().unwrap_or_default().to_string_lossy(),bytes)?}),
        );
    }
    let (s, encoding) = decode_text(bytes)?;
    if ext(path) == "rnote" {
        let v: Value = serde_json::from_str(&s).map_err(|_| "圖文筆記格式錯誤")?;
        if v["rustnote"] != 1 || !v["html"].is_string() {
            return Err("無法讀取此版本的筆記".into());
        }
        return Ok(json!({"path":path,"html":v["html"],"media":v["media"]}));
    }
    if s.contains('\0') {
        return Err("無法當作文字開啟".into());
    }
    Ok(
        json!({"path":path,"encoding":encoding,"text":s.trim_start_matches('\u{feff}'),"bom":s.starts_with('\u{feff}'),"lf":s.contains('\n')&&!s.contains("\r\n")}),
    )
}
pub fn clipboard(h: HWND) -> Result<Vec<Value>, String> {
    let mut paths = Vec::new();
    unsafe {
        if OpenClipboard(h) == 0 {
            return Ok(vec![]);
        }
        let hd = GetClipboardData(15);
        if !hd.is_null() {
            for i in 0..DragQueryFileW(hd, u32::MAX, std::ptr::null_mut(), 0).min(32) {
                let mut buf = vec![0; 32768];
                let n = DragQueryFileW(hd, i, buf.as_mut_ptr(), 32768);
                let p = PathBuf::from(String::from_utf16_lossy(&buf[..n as usize]));
                if mime(&p).is_some() {
                    paths.push(p)
                }
            }
        }
        CloseClipboard();
    }
    paths
        .iter()
        .map(|p| read(p).map(|mut v| v["attachment"].take()))
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn formats() {
        for (input, kind, index, expected) in [
            ("草稿", "rich", 1, "草稿.rnote"),
            ("草稿", "rich", 2, "草稿.txt"),
            ("a.txt", "convert", 1, "a.rnote"),
            ("x.rnote", "rich", 2, "x.txt"),
            ("a", "text", 1, "a.txt"),
            ("a.md", "text", 3, "a.md"),
            ("a.txt", "text", 2, "a.rnote"),
        ] {
            assert_eq!(
                resolve_target(input.into(), kind, index).unwrap(),
                PathBuf::from(expected)
            );
        }
        for enc in ["utf8", "utf16le", "utf16be"] {
            let text = "測試 Test 🌊";
            assert_eq!(
                decode_text(encode_text(text, enc)).unwrap(),
                (text.into(), enc)
            )
        }
    }
}
