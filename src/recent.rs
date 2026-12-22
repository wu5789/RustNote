use crate::files;
use std::{
    fs, io,
    path::{Path, PathBuf},
};

// All windows use the same list. Lock a separate file because writes replace
// recent.json atomically. Never accept a path supplied only by the web UI.
pub fn list(session: &Path) -> Vec<PathBuf> {
    fs::read(session.with_file_name("recent.json"))
        .ok()
        .and_then(|b| serde_json::from_slice(&b).ok())
        .unwrap_or_default()
}
pub fn update(session: &Path, file: Option<&Path>) -> io::Result<()> {
    let lock = fs::OpenOptions::new()
        .create(true)
        .truncate(false)
        .write(true)
        .open(session.with_file_name("recent.lock"))?;
    lock.lock()?;
    let mut entries = Vec::new();
    if let Some(path) = file {
        entries = list(session);
        entries.retain(|p| {
            !p.to_string_lossy()
                .eq_ignore_ascii_case(&path.to_string_lossy())
        });
        entries.insert(0, path.to_owned());
        entries.truncate(10);
    }
    files::write(
        &session.with_file_name("recent.json"),
        &serde_json::to_vec(&entries)?,
    )
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn history_is_shared_and_clear_preserves_files() {
        let dir = std::env::temp_dir().join(format!("rustnote-mru-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        let a = dir.join("workspace.json");
        let b = dir.join("window-1.json");
        for n in 0..12 {
            update(&a, Some(&dir.join(format!("第{n}.txt")))).unwrap()
        }
        let saved = dir.join("第5.txt");
        fs::write(&saved, "保留").unwrap();
        update(&b, Some(&saved)).unwrap();
        assert_eq!(list(&a).len(), 10);
        assert_eq!(list(&a)[0], saved);
        assert_eq!(list(&a)[1], dir.join("第11.txt"));
        update(&b, None).unwrap();
        assert!(list(&a).is_empty());
        assert_eq!(fs::read_to_string(saved).unwrap(), "保留");
        fs::remove_dir_all(dir).unwrap()
    }
}
