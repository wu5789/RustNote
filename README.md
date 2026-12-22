<p align="center">
  <img src="docs/cover.png" width="100%" alt="RustNote — a dark Windows editor with tabs, a mountain illustration and a packing checklist">
</p>

<h1 align="center">RustNote</h1>
<p align="center">
  A Windows notepad built with Rust. Keep text, screenshots, PDFs and checklists in one file.
</p>
<p align="center">
  <strong><a href="https://raw.githubusercontent.com/wu5789/RustNote/eade99551f3831673c8df601f3b77f2c5ba84b77/v0.2.23/RustNote-0.2.23-Windows-x64.zip">Download RustNote 0.2.23 for Windows x64 (ZIP)</a></strong><br>
  <a href="https://raw.githubusercontent.com/wu5789/RustNote/eade99551f3831673c8df601f3b77f2c5ba84b77/v0.2.23/RustNote-Update-0.2.23-x64.exe">Update an existing installation</a> ·
  <a href="docs/guide.md">User guide</a> ·
  <a href="https://github.com/wu5789/RustNote/releases/latest">Release notes</a>
</p>

## Get started

**New to RustNote?** Download only [RustNote-0.2.23-Windows-x64.zip](https://raw.githubusercontent.com/wu5789/RustNote/eade99551f3831673c8df601f3b77f2c5ba84b77/v0.2.23/RustNote-0.2.23-Windows-x64.zip). Right-click the ZIP, choose **Extract All**, then open the extracted `RustNote` folder and run `RustNote.exe`. Keep the folder intact.

Requires Windows 10 or 11 (x64) and the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). The app menus are in Traditional Chinese.

<details>
<summary>Which file should I download? Compare the app, updater, checksums and source code</summary>

| File | When to use it |
| --- | --- |
| [**RustNote-0.2.23-Windows-x64.zip**](https://raw.githubusercontent.com/wu5789/RustNote/eade99551f3831673c8df601f3b77f2c5ba84b77/v0.2.23/RustNote-0.2.23-Windows-x64.zip) | **First download.** Contains the complete Windows app, ready to run after extraction. |
| [RustNote-Update-0.2.23-x64.exe](https://raw.githubusercontent.com/wu5789/RustNote/eade99551f3831673c8df601f3b77f2c5ba84b77/v0.2.23/RustNote-Update-0.2.23-x64.exe) | **Updating an older version.** Close RustNote, run the updater and confirm the folder containing your existing `RustNote.exe`. |
| [SHA256SUMS.txt](https://raw.githubusercontent.com/wu5789/RustNote/eade99551f3831673c8df601f3b77f2c5ba84b77/v0.2.23/SHA256SUMS.txt) | **Optional verification.** Compare the SHA-256 hash of the Windows ZIP or updater with the value in this file. |
| [RustNote-0.2.23.zip](https://github.com/wu5789/RustNote/archive/refs/tags/v0.2.23.zip) | **Source code (zip).** For developers who want to inspect or [build RustNote](docs/development.md). Contains no ready-to-run app. |
| [RustNote-0.2.23.tar.gz](https://github.com/wu5789/RustNote/archive/refs/tags/v0.2.23.tar.gz) | **Source code (tar.gz).** The same source files packaged for tools such as `tar`. Choose either source archive. |

GitHub lists both source archives under **Assets**. Use the Windows x64 ZIP above to run the app.

</details>

## Why RustNote?

RustNote keeps the familiar tabs and plain text editing of Windows Notepad, with a smaller toolbar. When a bug report needs a screenshot or a packing list needs a map, paste it right beside the text. Save as `.rnote` to keep the formatting and attachments together. Export a `.txt` copy when you only need the words.

- **Pick up where you left off.** Close the window to restore its open tabs next time, including unsaved drafts.
- **Keep references in context.** Paste an image or PDF with `Ctrl+V`. Drag its right edge to resize it.
- **Build a checklist.** Type `[]` followed by Space. Use `Tab` to nest tasks under bullets or numbered steps and `Ctrl+Enter` to check them off.
- **Reuse a style with Format Painter.** Select styled text, click the brush, then select the target text. Double-click the brush to repeat and press `Esc` to stop. Use `Ctrl+Shift+C` and `Ctrl+Shift+V` to copy and apply formatting while keeping lists intact.

<details>
<summary>See the editor and try the note from the cover</summary>

![Field notes in the RustNote editor](docs/editor.png)

Download [Field-notes.rnote](https://raw.githubusercontent.com/wu5789/RustNote/main/samples/Field-notes.rnote), then open it with `Ctrl+O`. Drag the illustration’s right edge to resize it, or check off the remaining tasks.

The screenshots use English interface labels for this introduction. The current Windows build uses Traditional Chinese menus.

</details>

## Help and development

- [User guide](docs/guide.md) · [Keyboard shortcuts](docs/guide.md#working-with-tabs) · [Build from source](docs/development.md)
- [Report a bug](https://github.com/wu5789/RustNote/issues/new) with your Windows version, RustNote version and steps to reproduce it. Remove private notes and attachments from examples.
- **Privacy** — RustNote stores drafts and attachments in unencrypted local session files. See [storage and backups](docs/guide.md#storage-and-backups).

Maintained by [@wu5789](https://github.com/wu5789). No open-source license has been specified for RustNote. See [third-party notices](licenses/) for bundled components.
