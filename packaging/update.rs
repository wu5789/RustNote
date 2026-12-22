#![windows_subsystem = "windows"]
use std::{
    fs,
    io::{self, Write},
    os::windows::fs::MetadataExt,
    path::{Path, PathBuf},
    process::Command,
    ptr::null_mut,
};
use windows_sys::{
    core::w,
    Win32::{Storage::FileSystem::*, UI::WindowsAndMessaging::*},
};

const VERSION: &str = env!("RUSTNOTE_RELEASE");
const FILES: &[(&str, usize, &[u8])] = include!(env!("RUSTNOTE_PAYLOAD"));

fn message(text: &str, style: u32) -> i32 {
    let line: Vec<u16> = text.encode_utf16().chain([0]).collect();
    unsafe {
        MessageBoxW(
            null_mut(),
            line.as_ptr(),
            w!("RustNote Updater"),
            style | MB_SETFOREGROUND,
        )
    }
}

fn is_regular(path: &Path, directory: bool) -> io::Result<bool> {
    let info = match fs::symlink_metadata(path) {
        Ok(info) => info,
        Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(false),
        Err(e) => return Err(e),
    };
    if info.file_attributes() & FILE_ATTRIBUTE_REPARSE_POINT != 0 || info.is_dir() != directory {
        return Err(io::Error::other(format!(
            "Update stopped. Check for links or unexpected file types.\n{}",
            path.display()
        )));
    }
    Ok(true)
}

// Check the version resource without loading the local executable.
fn version(path: &Path) -> io::Result<(u32, u32)> {
    use std::os::windows::ffi::OsStrExt;
    let file: Vec<u16> = path.as_os_str().encode_wide().chain([0]).collect();
    let err = || {
        io::Error::other(format!(
            "Cannot verify RustNote version.\n{}",
            path.display()
        ))
    };
    unsafe {
        let n = GetFileVersionInfoSizeW(file.as_ptr(), null_mut());
        if n == 0 || n > 16 * 1024 * 1024 {
            return Err(err());
        }
        let mut buf = vec![0u8; n as usize];
        let mut data = null_mut();
        let mut len = 0;
        if GetFileVersionInfoW(file.as_ptr(), 0, n, buf.as_mut_ptr().cast()) == 0
            || VerQueryValueW(buf.as_ptr().cast(), w!("\\"), &mut data, &mut len) == 0
            || len < std::mem::size_of::<VS_FIXEDFILEINFO>() as u32
            || data.is_null()
        {
            return Err(err());
        }
        let v = data.cast::<VS_FIXEDFILEINFO>().read_unaligned();
        if VerQueryValueW(
            buf.as_ptr().cast(),
            w!("\\StringFileInfo\\040904B0\\ProductName"),
            &mut data,
            &mut len,
        ) == 0
            || data.is_null()
            || len != 9
            || !std::slice::from_raw_parts(data.cast::<u16>(), 9)
                .iter()
                .copied()
                .eq("RustNote".encode_utf16().chain([0]))
        {
            return Err(err());
        }
        Ok((v.dwFileVersionMS, v.dwFileVersionLS))
    }
}
enum ResultState {
    Current,
    Installed,
    Updated(PathBuf),
}

fn install(root: &Path) -> io::Result<ResultState> {
    use std::os::windows::fs::OpenOptionsExt;
    let _lock = fs::OpenOptions::new()
        .create_new(true)
        .write(true)
        .share_mode(0)
        .custom_flags(FILE_FLAG_DELETE_ON_CLOSE)
        .open(root.join(".rustnote-update.lock"))?;
    let mut changes = Vec::new();
    for &(name, size, compressed) in FILES {
        let path = root.join(name);
        let parent = path.parent().unwrap();
        is_regular(parent, true)?;
        let exists = is_regular(&path, false)?;
        let bytes = miniz_oxide::inflate::decompress_to_vec_zlib_with_limit(compressed, size)
            .map_err(|_| io::Error::other("Incomplete update. Please download it again."))?;
        if bytes.len() != size {
            return Err(io::Error::other("Unexpected file size."));
        }
        if !exists || fs::read(&path)? != bytes {
            changes.push((name, path, bytes, exists));
        }
    }
    if changes.is_empty() {
        return Ok(ResultState::Current);
    }
    let time = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let backup = root.join(format!("RustNote-backup-{time}"));
    fs::create_dir(&backup)?;
    let stage = backup.join("staging");
    fs::create_dir(&stage)?;
    // Prepare all changed files and backups before replacing any installed file.
    for (name, path, bytes, exists) in &changes {
        let file = stage.join(name);
        fs::create_dir_all(file.parent().unwrap())?;
        let mut f = fs::File::create_new(&file)?;
        f.write_all(bytes)?;
        f.sync_all()?;
        if *exists {
            let old = backup.join(name);
            fs::create_dir_all(old.parent().unwrap())?;
            fs::copy(path, &old)?;
        } else {
            fs::create_dir_all(path.parent().unwrap())?;
        }
    }
    for (i, (name, path, _, _)) in changes.iter().enumerate() {
        if let Err(e) = fs::rename(stage.join(name), path) {
            let mut ok = true;
            for (prev, dst, _, existed) in changes[..i].iter().rev() {
                let result = if *existed {
                    fs::copy(backup.join(prev), dst).map(|_| ())
                } else {
                    fs::remove_file(dst)
                };
                if result.is_err() {
                    ok = false;
                }
            }
            let state = if ok {
                "Original files restored."
            } else {
                "Some files could not be restored. Recover them from the backup."
            };
            return Err(io::Error::other(format!(
                "Failed to update {name}. {state}\n{e}\nBackup folder\n{}",
                backup.display()
            )));
        }
    }
    // Only the now-empty staging directory and its known empty children.
    for folder in ["licenses"] {
        let _ = fs::remove_dir(stage.join(folder));
    }
    let _ = fs::remove_dir(stage);
    if changes.iter().any(|entry| entry.3) {
        Ok(ResultState::Updated(backup))
    } else {
        let _ = fs::remove_dir(backup);
        Ok(ResultState::Installed)
    }
}

fn choose_program() -> io::Result<Option<PathBuf>> {
    use std::{ffi::OsString, os::windows::ffi::OsStringExt};
    use windows_sys::Win32::UI::Controls::Dialogs::*;
    let mut file = vec![0u16; 32768];
    let mut ofn = OPENFILENAMEW {
        lStructSize: size_of::<OPENFILENAMEW>() as u32,
        lpstrTitle: w!("Select your existing RustNote.exe"),
        lpstrFilter: w!("RustNote (RustNote.exe)\0RustNote.exe\0"),
        nFilterIndex: 1,
        lpstrFile: file.as_mut_ptr(),
        nMaxFile: file.len() as u32,
        Flags: OFN_EXPLORER
            | OFN_NOCHANGEDIR
            | OFN_PATHMUSTEXIST
            | OFN_FILEMUSTEXIST
            | OFN_HIDEREADONLY,
        ..Default::default()
    };
    if unsafe { GetOpenFileNameW(&mut ofn) } == 0 {
        let code = unsafe { CommDlgExtendedError() };
        if code != 0 {
            return Err(io::Error::other(format!(
                "Could not open the file picker ({code})"
            )));
        }
        return Ok(None);
    }
    let len = file.iter().position(|&x| x == 0).unwrap_or(file.len());
    Ok(Some(PathBuf::from(OsString::from_wide(&file[..len]))))
}

fn run() -> io::Result<()> {
    use std::os::windows::fs::OpenOptionsExt;
    let package = std::env::current_exe()?;
    let mut suggested = Vec::new();
    // A downloads folder may contain other RustNote releases. Only suggest
    // adjacent files when the enclosing directory is itself named RustNote.
    if let Some(dir) = package.parent().filter(|d| {
        d.file_name()
            .is_some_and(|n| n.eq_ignore_ascii_case("RustNote"))
    }) {
        suggested.push(dir.join("RustNote.exe"));
    }
    let mut selected = suggested
        .into_iter()
        .find(|p| p.is_file() && version(p).is_ok());
    let exe = loop {
        let choice = match selected.take() {
            Some(path) => path,
            None => match choose_program()? {
                Some(p) => p,
                None => return Ok(()),
            },
        };
        if !choice
            .file_name()
            .is_some_and(|s| s.eq_ignore_ascii_case("RustNote.exe"))
            || !is_regular(&choice, false)?
            || !is_regular(choice.parent().unwrap(), true)?
            || fs::canonicalize(&choice)? == fs::canonicalize(&package)?
        {
            message(
                "Please select your existing RustNote.exe.",
                MB_OK | MB_ICONINFORMATION,
            );
            continue;
        }
        let old = version(&choice)?;
        if old > version(&package)? {
            return Err(io::Error::other(
                "A newer version is installed. Update cancelled.",
            ));
        }
        let prompt=format!("Update RustNote to {VERSION}?\n\n{}\n\nThe updater will back up changed files and keep your notes and tabs.\nChoose No to select another location.",choice.display());
        match message(&prompt, MB_YESNOCANCEL | MB_ICONQUESTION) {
            IDYES => break choice,
            IDNO => continue,
            _ => return Ok(()),
        }
    };
    let root = exe.parent().unwrap();
    // Never force-close editors. Give each window a chance to persist its tabs.
    loop {
        match fs::OpenOptions::new().write(true).share_mode(0).open(&exe) {
            Ok(_) => break,
            Err(e) if matches!(e.raw_os_error(), Some(32 | 33 | 1224)) => {
                if message(
                    "Close all RustNote windows, wait for your notes to save, then select Retry.",
                    MB_RETRYCANCEL | MB_ICONINFORMATION,
                ) != IDRETRY
                {
                    return Ok(());
                }
            }
            Err(e) => return Err(e),
        }
    }
    let status = match install(root)? {
        ResultState::Installed => format!("Restored missing files for RustNote {VERSION}."),
        ResultState::Updated(backup) => format!(
            "Updated to RustNote {VERSION}.\nBackup folder\n{}",
            backup.display()
        ),
        ResultState::Current => format!("RustNote {VERSION} is up to date."),
    };
    if message(
        &format!("{status}\n\nOpen RustNote now?"),
        MB_YESNO | MB_ICONINFORMATION,
    ) == IDYES
    {
        Command::new(&exe).current_dir(root).spawn().map_err(|e| {
            io::Error::other(format!(
                "Update complete. Please start RustNote.exe manually.\n{e}"
            ))
        })?;
    }
    Ok(())
}
fn main() {
    if let Err(e) = run() {
        message(&e.to_string(), MB_OK | MB_ICONERROR);
        std::process::exit(1);
    }
}
