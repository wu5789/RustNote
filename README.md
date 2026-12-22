<p align="center">
  <img src="docs/cover.png" width="100%" alt="RustNote — a dark Windows editor with tabs, a mountain illustration and a packing checklist">
</p>

<h1 align="center">RustNote</h1>
<p align="center"><strong>A compact Windows notepad built with Rust.</strong><br>
Keep a screenshot, a checklist and the text that explains them in one file.</p>
<p align="center">
  <a href="https://raw.githubusercontent.com/wu5789/RustNote/eade99551f3831673c8df601f3b77f2c5ba84b77/v0.2.23/RustNote-0.2.23-Windows-x64.zip"><strong>Download RustNote 0.2.23 for Windows x64 (ZIP)</strong></a> ·
  <a href="https://github.com/wu5789/RustNote/releases/latest">Release notes</a> ·
  <a href="samples/Field-notes.rnote">Sample note</a> ·
  <a href="docs/guide.md">User guide</a> ·
  <a href="#build-from-source">Build from source</a>
</p>

## Which file should I download?

**First time using RustNote?** You only need the [Windows x64 ZIP](https://raw.githubusercontent.com/wu5789/RustNote/eade99551f3831673c8df601f3b77f2c5ba84b77/v0.2.23/RustNote-0.2.23-Windows-x64.zip). Right-click it, choose **Extract All**, then open the extracted `RustNote` folder and run `RustNote.exe`. Keep the files together, including `WebView2Loader.dll`.

Requires Windows 10 or 11 (x64) and the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). Menus are in Traditional Chinese.

| File | When to use it |
| --- | --- |
| [**RustNote-0.2.23-Windows-x64.zip**](https://raw.githubusercontent.com/wu5789/RustNote/eade99551f3831673c8df601f3b77f2c5ba84b77/v0.2.23/RustNote-0.2.23-Windows-x64.zip) | **First download.** Contains the complete Windows app, ready to run after extraction. |
| [RustNote-Update-0.2.23-x64.exe](https://raw.githubusercontent.com/wu5789/RustNote/eade99551f3831673c8df601f3b77f2c5ba84b77/v0.2.23/RustNote-Update-0.2.23-x64.exe) | **Updating an older version.** Close RustNote, run the updater and confirm the folder containing your existing `RustNote.exe`. |
| [SHA256SUMS.txt](https://raw.githubusercontent.com/wu5789/RustNote/eade99551f3831673c8df601f3b77f2c5ba84b77/v0.2.23/SHA256SUMS.txt) | **Optional verification.** Compare the SHA-256 hash of the Windows ZIP or updater with the value in this file. |
| [RustNote-0.2.23.zip](https://github.com/wu5789/RustNote/archive/refs/tags/v0.2.23.zip) | **Source code (zip).** For developers who want to inspect or [build RustNote](#build-from-source). Contains no ready-to-run app. |
| [RustNote-0.2.23.tar.gz](https://github.com/wu5789/RustNote/archive/refs/tags/v0.2.23.tar.gz) | **Source code (tar.gz).** The same source files packaged for tools such as `tar`. Choose either source archive. |

## Why RustNote?

Windows Notepad is where I start when I need to write something down quickly. I wanted to keep that familiar editing experience, trim the toolbar, and fix the moment when a plain text file stops being enough.

That moment is usually a paste. A bug report needs a screenshot. A trip plan needs a map. A meeting note needs a PDF and three things to do before Friday. RustNote lets you keep those pieces beside the words they belong to.

## From text to a working note

1. **Start with a text file.** Open a log, a Markdown source file or a blank tab. Drag tabs to reorder them. Close the window and your open tabs return the next time you launch RustNote.
2. **Paste the evidence.** Paste an image or PDF with `Ctrl+V`. If you started in a text file, RustNote asks where to save a new `.rnote` file before inserting the attachment. Your original stays intact.
3. **Turn a line into a task.** Type `[]` and a space. Press Enter for the next task or Tab to nest it under a numbered step. Click the box or press `Ctrl+Enter` to mark it done.
4. **Reuse a style with Format Painter.** Select text with the formatting you want, click the brush in the toolbar, then select the text to style. Double-click the brush to format several passages and press `Esc` to stop. You can also copy formatting with `Ctrl+Shift+C` and apply it with `Ctrl+Shift+V`. Existing lists keep their structure.
5. **Share the right file.** Send the `.rnote` to another RustNote user, or export a UTF-8 text copy with list markers and check states intact.

<details>
<summary>See the editor and try the note from the cover</summary>

![Field notes in the RustNote editor](docs/editor.png)

Download [Field-notes.rnote](https://raw.githubusercontent.com/wu5789/RustNote/main/samples/Field-notes.rnote), then open it with `Ctrl+O`. Drag the illustration’s right edge to resize it, or check off the remaining tasks.

The screenshots use English interface labels for this introduction. The current Windows build uses Traditional Chinese menus.

</details>

## Session storage

RustNote exits when you close the last window. It restores tabs from local session files. **These files are unencrypted**, including drafts and attachments. See [storage and backups](docs/guide.md#storage-and-backups) before using a shared computer.

## Build from source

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
| [Rust host](src/main.rs) | Tao windows, Wry and WebView2 integration, native dialogs and application lifecycle |
| [File handling](src/files.rs) · [Drafts](src/drafts.rs) | File I/O, clipboard attachments and session recovery |
| [Editor](ui/app.js) · [Lists](ui/lists.js) | Editing, attachment previews, selection, list structure and clipboard serialization |
| [Packaging](packaging/) | Windows update checks, file replacement and backups |

Found a problem? [Open an issue](https://github.com/wu5789/RustNote/issues/new) with your Windows version, RustNote version and the shortest steps that reproduce it. Please remove private text and attachments from examples.

Third-party notices are in [licenses/](licenses/).
