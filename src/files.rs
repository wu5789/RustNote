use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::{json, Value};
#[cfg(windows)]
use std::collections::BTreeSet;
use std::{
    fs,
    io::{self, Write},
    path::{Path, PathBuf},
};
#[cfg(windows)]
use windows_sys::{
    core::w,
    Win32::{
        Foundation::HWND,
        Graphics::Gdi::*,
        System::DataExchange::*,
        UI::{Controls::Dialogs::*, Shell::DragQueryFileW},
    },
};

#[cfg(windows)]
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
#[cfg(windows)]
pub fn dialog(lang: &str, h: HWND, kind: &str, initial: Option<&Path>) -> Option<(PathBuf, u32)> {
    let mut b = vec![0u16; 32768];
    macro_rules! localized {
        ($en:literal,$cn:literal,$tw:literal) => {
            match lang {
                "zh-Hans" => w!($cn),
                "zh-Hant" => w!($tw),
                _ => w!($en),
            }
        };
    }
    let export_title = localized!("Export a copy", "导出副本", "匯出副本");
    let (filter,ext,title)=match kind{
        "rnote"=>(w!("RustNote (*.rnote)\0*.rnote\0"),w!("rnote"),export_title),
        "html"=>(w!("HTML (*.html)\0*.html\0"),w!("html"),export_title),
        "png"=>(w!("PNG (*.png)\0*.png\0"),w!("png"),export_title),
        "rtf"=>(w!("RTF (*.rtf)\0*.rtf\0"),w!("rtf"),export_title),
        "zip"=>(w!("Markdown ZIP (*.zip)\0*.zip\0"),w!("zip"),export_title),
        "md"=>(w!("Markdown (*.md)\0*.md\0"),w!("md"),export_title),
        "txt"=>(w!("TXT (*.txt)\0*.txt\0"),w!("txt"),export_title),
        "docx"=>(w!("Word (*.docx)\0*.docx\0"),w!("docx"),export_title),
        "pdf"=>(w!("PDF (*.pdf)\0*.pdf\0"),w!("pdf"),export_title),
        "convert"=>(localized!("RustNote notes (*.rnote)\0*.rnote\0", "RustNote 图文笔记 (*.rnote)\0*.rnote\0", "RustNote 圖文筆記 (*.rnote)\0*.rnote\0"),w!("rnote"),localized!("Save as a RustNote file to add images or PDFs (the original file is kept)", "加入图片或 PDF 前，请另存图文笔记（原文本文件会保留）", "加入圖片或 PDF 前，請另存圖文筆記（原文字檔會保留）")),
        "rich"=>(localized!("RustNote notes (*.rnote)\0*.rnote\0Plain text copy (*.txt)\0*.txt\0", "RustNote 图文笔记 (*.rnote)\0*.rnote\0纯文本副本 (*.txt)\0*.txt\0", "RustNote 圖文筆記 (*.rnote)\0*.rnote\0純文字副本 (*.txt)\0*.txt\0"),w!(""),localized!("Save as", "另存为", "另存新檔")),
        "markdown"=>(localized!("Markdown files (*.md;*.markdown)\0*.md;*.markdown\0Plain text files (*.txt)\0*.txt\0All files\0*.*\0", "Markdown 文件 (*.md;*.markdown)\0*.md;*.markdown\0纯文本文件 (*.txt)\0*.txt\0所有文件\0*.*\0", "Markdown 檔案 (*.md;*.markdown)\0*.md;*.markdown\0純文字檔 (*.txt)\0*.txt\0所有檔案\0*.*\0"),w!(""),localized!("Save as", "另存为", "另存新檔")),
        "text"=>(localized!("Plain text files (*.txt)\0*.txt\0RustNote notes (*.rnote)\0*.rnote\0All files\0*.*\0", "纯文本文件 (*.txt)\0*.txt\0RustNote 图文笔记 (*.rnote)\0*.rnote\0所有文件\0*.*\0", "純文字檔 (*.txt)\0*.txt\0RustNote 圖文筆記 (*.rnote)\0*.rnote\0所有檔案\0*.*\0"),w!(""),localized!("Save as", "另存为", "另存新檔")),
        _=>(localized!("Supported files\0*.txt;*.md;*.markdown;*.log;*.ini;*.csv;*.tsv;*.json;*.xml;*.yaml;*.yml;*.toml;*.cfg;*.srt;*.ass;*.lrc;*.lic;*.rnote;*.pdf;*.png;*.jpg;*.jpeg;*.gif;*.bmp;*.webp;*.svg;*.tiff;*.tif;*.ico;*.avif\0Text files (*.txt)\0*.txt\0All files\0*.*\0", "支持的文件\0*.txt;*.md;*.markdown;*.log;*.ini;*.csv;*.tsv;*.json;*.xml;*.yaml;*.yml;*.toml;*.cfg;*.srt;*.ass;*.lrc;*.lic;*.rnote;*.pdf;*.png;*.jpg;*.jpeg;*.gif;*.bmp;*.webp;*.svg;*.tiff;*.tif;*.ico;*.avif\0文本文件 (*.txt)\0*.txt\0所有文件\0*.*\0", "支援的檔案\0*.txt;*.md;*.markdown;*.log;*.ini;*.csv;*.tsv;*.json;*.xml;*.yaml;*.yml;*.toml;*.cfg;*.srt;*.ass;*.lrc;*.lic;*.rnote;*.pdf;*.png;*.jpg;*.jpeg;*.gif;*.bmp;*.webp;*.svg;*.tiff;*.tif;*.ico;*.avif\0文字檔 (*.txt)\0*.txt\0所有檔案\0*.*\0"),std::ptr::null(),localized!("Open", "打开文件", "開啟檔案"))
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
#[cfg(windows)]
pub fn choose_open(h: HWND, lang: &str) -> Option<PathBuf> {
    dialog(lang, h, "open", None).map(|p| p.0)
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
        return Err("Choose a text or .rnote file.".into());
    }
    Ok(path)
}
#[cfg(windows)]
pub fn choose_save(
    lang: &str,
    h: HWND,
    kind: &str,
    initial: Option<&Path>,
) -> Result<Option<(PathBuf, bool)>, String> {
    let Some((raw, index)) = dialog(lang, h, kind, initial) else {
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
            return Err("Incomplete UTF-16 text".into());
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
            String::from_utf16(&values).map_err(|_| "Could not read UTF-16 text")?,
            if little { "utf16le" } else { "utf16be" },
        ));
    }
    Ok((
        String::from_utf8(bytes)
            .map_err(|_| "Choose a UTF-8 file or a UTF-16 file with a byte order mark.")?,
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
    let mut ty = mime(Path::new(name)).ok_or("Unsupported format")?;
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
        return Err("Each file must be 64 MB or smaller.".into());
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
        let v: Value = serde_json::from_str(&s).map_err(|_| "Invalid RustNote file")?;
        if v["rustnote"] != 1 || !v["html"].is_string() {
            return Err("Unsupported note version".into());
        }
        return Ok(json!({"path":path,"html":v["html"],"media":v["media"]}));
    }
    if s.contains('\0') {
        return Err("Could not open as text".into());
    }
    Ok(
        json!({"path":path,"encoding":encoding,"text":s.trim_start_matches('\u{feff}'),"bom":s.starts_with('\u{feff}'),"lf":s.contains('\n')&&!s.contains("\r\n")}),
    )
}
#[cfg(windows)]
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
