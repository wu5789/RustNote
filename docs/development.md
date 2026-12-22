# Building RustNote

## macOS

See the [macOS build guide](../macos/README.md) for the universal Mac app.

## Windows

Install the [Rust MSVC toolchain](https://rustup.rs/), Visual Studio Build Tools with **Desktop development with C++**, the Windows SDK and WebView2 Runtime. In PowerShell, run

```powershell
git clone https://github.com/wu5789/RustNote.git
cd RustNote
cargo build --release --locked
.\target\release\rustnote.exe
```

The editor assets are embedded at compile time. No Node.js build step is required. To produce the portable ZIP and the updater, run `python packaging/release.py dist` with Python 3.11 or later.

## How it works

| Component | Responsibility |
| --- | --- |
| [Mac host](../macos/) | AppKit, WKWebView and PDFKit linked to the shared Rust core |
| [Windows host](../src/main.rs) | Tao windows, Wry and WebView2 integration, native dialogs and application lifecycle |
| [File handling](../src/files.rs) · [Drafts](../src/drafts.rs) | File I/O, clipboard attachments and session recovery |
| [Editor](../ui/app.js) · [Lists](../ui/lists.js) | Editing, attachment previews, selection, list structure and clipboard serialization |
| [Packaging](../packaging/) | Windows update checks, file replacement and backups |
