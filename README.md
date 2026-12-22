<p align="center">
  <img src="docs/cover.png" width="100%" alt="RustNote — a dark Windows editor with tabs, a mountain illustration and a packing checklist">
</p>

<h1 align="center">RustNote</h1>
<p align="center">
  A desktop notepad built with Rust. Keep text, screenshots, PDFs and checklists in one file.
</p>
<p align="center">
  <strong><a href="https://raw.githubusercontent.com/wu5789/RustNote/downloads/v0.2.25/RustNote-0.2.25-Windows-x64.zip">Download RustNote 0.2.25 for Windows x64 (ZIP)</a></strong><br>
  <a href="https://raw.githubusercontent.com/wu5789/RustNote/downloads/v0.2.25/RustNote-0.2.25-Windows-x64-Update.exe">Update Windows</a> ·
  <a href="docs/guide.md">User guide</a> ·
  <a href="https://github.com/wu5789/RustNote/releases/latest">Release notes</a>
</p>

## Get started

**Windows 10 or 11 (x64)** Download only [RustNote-0.2.25-Windows-x64.zip](https://raw.githubusercontent.com/wu5789/RustNote/downloads/v0.2.25/RustNote-0.2.25-Windows-x64.zip). Right-click the ZIP, choose **Extract All**, then open the extracted `RustNote` folder and run `RustNote.exe`. Keep the folder intact.

Requires the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).

**macOS 14 or later** · [Mac build guide](macos/README.md) · [Build status](https://github.com/wu5789/RustNote/actions/workflows/macos.yml)

The Mac port targets Apple silicon and Intel. The original source archives under the Windows release tag predate this port.

**Language** — English is the default. Open **Settings → Language** to choose English, 简体中文 (Simplified Chinese) or 繁體中文 (Traditional Chinese). The interface changes immediately and remembers your choice.

<details>
<summary>Which file should I download? Compare the app, updater, checksums and source code</summary>

| File | When to use it |
| --- | --- |
| [**RustNote-0.2.25-Windows-x64.zip**](https://raw.githubusercontent.com/wu5789/RustNote/downloads/v0.2.25/RustNote-0.2.25-Windows-x64.zip) | **First download.** Contains the complete Windows app, ready to run after extraction. |
| [RustNote-0.2.25-Windows-x64-Update.exe](https://raw.githubusercontent.com/wu5789/RustNote/downloads/v0.2.25/RustNote-0.2.25-Windows-x64-Update.exe) | **Updating an older version.** Close RustNote, run the updater, select your existing `RustNote.exe` and confirm the destination. |
| [SHA256SUMS.txt](https://raw.githubusercontent.com/wu5789/RustNote/downloads/v0.2.25/SHA256SUMS.txt) | **Optional verification.** Compare the SHA-256 hash of the Windows ZIP or updater with the value in this file. |
| [RustNote-0.2.25.zip](https://github.com/wu5789/RustNote/archive/refs/tags/v0.2.25.zip) | **Source code (zip).** For developers who want to inspect or [build RustNote](docs/development.md). Contains no ready-to-run app. |
| [RustNote-0.2.25.tar.gz](https://github.com/wu5789/RustNote/archive/refs/tags/v0.2.25.tar.gz) | **Source code (tar.gz).** The same source files packaged for tools such as `tar`. Choose either source archive. |

GitHub lists both source archives under **Assets**. Use the Windows x64 ZIP above to run the Windows app.

</details>

## Why RustNote?

RustNote keeps the familiar tabs and plain text editing of Windows Notepad, with a smaller toolbar. When a bug report needs a screenshot or a packing list needs a map, paste it right beside the text. Save as `.rnote` to keep the formatting and attachments together. Use **File → Export a copy** to share a separate file.

- **Pick up where you left off.** Close the window to restore its open tabs next time, including unsaved drafts.
- **Keep references in context.** Paste an image or PDF with `Ctrl+V`. Drag its right edge to resize it.
- **Reuse a style with Format Painter.** Select styled text, click the brush, then select the target text. Double-click the brush to repeat and press `Esc` to stop. Use `Ctrl+Shift+C` and `Ctrl+Shift+V` to copy and apply formatting while keeping lists intact.

### Export a copy

**File → Export a copy** shows the formats that fit the current note. The original stays open with its edits intact. All conversion runs locally.

| Note contents | Available formats |
| --- | --- |
| Text or formatted text | PDF, Word, HTML, PNG, RTF, Markdown, TXT, RustNote |
| Images without PDFs | PDF, Word, HTML, PNG, RTF, Markdown ZIP, RustNote |
| One or more PDFs, with or without images | PDF, Word, HTML, PNG, Markdown ZIP, RustNote |

**Choose the page before exporting.** Each PDF contributes only its visible page as an image. The native `.rnote` copy keeps the full attachments and is the right choice for editing later.

[See how formatting and attachments are handled](docs/guide.md#exporting-a-copy).

### Notion-style lists and indentation

At the start of a line, type a marker and press `Space`. RustNote turns it into a list as you type.

| Type | Result |
| --- | --- |
| `*` + `Space` | Start a bulleted list. |
| `1` + `Space` | Start a numbered list. Try `3` + `Space` to start at 3. |
| `a.` or `i.` + `Space` | Start an alphabetic or Roman numeral list. |
| `[]` + `Space` | Create a checklist. Click a box or press `Ctrl+Enter` to toggle it. |

Press `Enter` for the next item. Use `Tab` to nest an item or a selection and `Shift+Tab` to move it back out. Mix bullets, numbers and tasks in the same outline. Nested numbering cycles through **1. → a. → i. → 1.**

<details>
<summary>See the editor and try the note from the cover</summary>

![Field notes in the RustNote editor](docs/editor.png)

Download [Field-notes.rnote](https://raw.githubusercontent.com/wu5789/RustNote/main/samples/Field-notes.rnote), then open it with `Ctrl+O`. Drag the illustration’s right edge to resize it, or check off the remaining tasks.

</details>

## Help and development

- [User guide](docs/guide.md) · [Keyboard shortcuts](docs/guide.md#working-with-tabs) · [Build from source](docs/development.md)
- [Report a bug](https://github.com/wu5789/RustNote/issues/new) with your Windows version, RustNote version and steps to reproduce it. Remove private notes and attachments from examples.
- **Privacy** — RustNote stores drafts and attachments in unencrypted local session files. See [storage and backups](docs/guide.md#storage-and-backups).

Maintained by [@wu5789](https://github.com/wu5789). No open-source license has been specified for RustNote. See [third-party notices](licenses/) for bundled components.
