<p align="center">
  <img src="docs/cover.png" width="100%" alt="RustNote with tabs, an illustration and a packing checklist">
</p>

<h1 align="center">RustNote</h1>
<p align="center">
  A notepad for macOS and Windows built with Rust.<br>
  Keep text, screenshots, PDFs and checklists together in one file.
</p>
<p align="center">
  <strong><a href="https://github.com/wu5789/RustNote/releases/download/v0.2.25/RustNote-0.2.25-macOS-AppleSilicon.zip">macOS Apple Silicon</a> &nbsp; · &nbsp; <a href="https://github.com/wu5789/RustNote/releases/download/v0.2.25/RustNote-0.2.25-Windows-x64.zip">Windows x64</a></strong><br>
  <a href="docs/guide.md">User guide</a> · <a href="https://github.com/wu5789/RustNote/releases/tag/v0.2.25">Release notes</a>
</p>

## Downloads · 0.2.25

| Platform | Download | Getting started |
| --- | --- | --- |
| macOS 14+ · Apple silicon | [RustNote-0.2.25-macOS-AppleSilicon.zip](https://github.com/wu5789/RustNote/releases/download/v0.2.25/RustNote-0.2.25-macOS-AppleSilicon.zip) | Extract the ZIP and drag `RustNote.app` to Applications. |
| Windows 10 or 11 · x64 | [RustNote-0.2.25-Windows-x64.zip](https://github.com/wu5789/RustNote/releases/download/v0.2.25/RustNote-0.2.25-Windows-x64.zip) | Choose **Extract All** and run `RustNote.exe` from the extracted folder. |
| Windows · Update an older version | [RustNote-0.2.25-Windows-x64-Update.exe](https://github.com/wu5789/RustNote/releases/download/v0.2.25/RustNote-0.2.25-Windows-x64-Update.exe) | Close RustNote, run the updater and select your existing `RustNote.exe`. |

**Mac** · The app is ad hoc signed and has no Apple notarization. macOS may block the first launch. [Mac guide](https://github.com/wu5789/RustNote/tree/main/macos)

**Windows** · Keep the extracted folder intact. Requires [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).

**Language** — English is the default. Choose English, 简体中文 or 繁體中文 under **Settings → Language**. RustNote remembers your choice.

<details>
<summary>Verify a download or build from source</summary>

Compare your file’s SHA-256 hash with the [Windows checksums](https://github.com/wu5789/RustNote/releases/download/v0.2.25/RustNote-0.2.25-Windows-x64.sha256) or the [Mac checksum](https://github.com/wu5789/RustNote/releases/download/v0.2.25/RustNote-0.2.25-macOS-AppleSilicon.zip.sha256).

The **Source code** ZIP and TAR.GZ archives in Assets contain the same developer files from the original Windows release. For both platforms, use the [current source](https://github.com/wu5789/RustNote/archive/refs/heads/main.zip) and [build guide](https://github.com/wu5789/RustNote/blob/main/docs/development.md).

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

On Mac, use `⌘` in place of `Ctrl` for editor shortcuts.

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
- [Report a bug](https://github.com/wu5789/RustNote/issues/new) with your operating system version, RustNote version and steps to reproduce it. Remove private notes and attachments from examples.
- **Privacy** — RustNote stores drafts and attachments in unencrypted local session files. See [storage and backups](docs/guide.md#storage-and-backups).

Maintained by [@wu5789](https://github.com/wu5789). No open-source license has been specified for RustNote. See [third-party notices](licenses/) for bundled components.
