# RustNote user guide

## Language

Open **Settings → Language** and choose **English** (default), **简体中文** or **繁體中文**. The change takes effect immediately and persists across launches. Your notes stay in their original language. Your operating system controls the language of system buttons in native dialogs.

## Working with tabs

On Mac, use Command (⌘) in place of Ctrl and Option (⌥) in place of Alt for editor shortcuts.

Close a window with the red close button on macOS or Alt+F4 on Windows to keep its tabs for the next launch. Ctrl+W closes one tab and asks about unsaved changes. Drag a tab to reorder it.

| Keys | Action |
| --- | --- |
| Ctrl+N · Ctrl+Shift+N | New tab · new window |
| Ctrl+PgUp · Ctrl+PgDn | Previous tab · next tab |
| Ctrl+O · Ctrl+S · Ctrl+Shift+S | Open · save · save as |
| Ctrl+Alt+S | Save all |
| Ctrl+F · Ctrl+H · Ctrl+G | Find · replace · go to line |
| Ctrl+Shift+C · Ctrl+Shift+V | Copy formatting · apply formatting |
| Ctrl+> · Ctrl+< | Increase · decrease font size |
| Ctrl++ · Ctrl+- · Ctrl+0 | Zoom in · zoom out · reset zoom |
| F7 | Show spelling suggestions for a selection |

## Lists

Type a marker at the beginning of a line, then press Space.

| Marker | Result |
| --- | --- |
| `*` | Bulleted item |
| `3` or `3.` | Numbering beginning at 3 |
| `b.` | Alphabetic numbering beginning at b |
| `i.` | Lowercase Roman numerals |
| `[]` | Unchecked task |

Enter continues a list. On an empty item, Enter moves up a level or leaves the list. Use Tab and Shift+Tab on one item or a selection. Numbered lists cycle through decimal, alphabetic and Roman markers.

Click a checkbox or press Ctrl+Enter. With several tasks selected, Ctrl+Enter completes them together or clears them if all are done. Text export represents tasks as `[ ]` and `[x]`.

## Images and PDFs

Paste from the clipboard or drag a file into a note. Each attachment can be up to 64 MB. Drag the right edge to resize, then double-click the handle to reset. PDF previews have page controls. Printing includes the displayed PDF page only.

A saved .rnote is a JSON document with formatted content and embedded attachments. A text copy drops styling and attachments. Keep the .rnote if you need to edit them again.

## Exporting a copy

Open **File → Export a copy** and choose a new file name. The choices depend on the contents of the active tab. Saving an exported copy leaves the tab, original path and unsaved edits alone.

- **PDF** preserves the printed layout. **PNG** creates one long image. Use PDF if the page exceeds the PNG height limit of 32,000 CSS pixels.
- **Word (.docx)** keeps editable text and embeds images. **RTF** supports text and images in notes without PDFs. List markers and task states become text in both formats.
- **HTML** embeds the images in one file. **Markdown** uses plain `.md` for text or a ZIP with `note.md` and an `images` folder for media. Extract the entire ZIP before opening the note. Markdown omits font sizes.
- **TXT** is available for notes without attachments. It keeps list markers and drops styling. To intentionally discard attachments, use **Save as → Plain text copy** and confirm the warning.
- **RustNote (.rnote)** keeps formatting, editable tasks, and complete original attachments.

For every PDF attachment, select the page to share and wait for it to finish rendering. All non-native exports include just that page as an image. To keep other pages private, share the exported document and keep the native file to yourself.

## Storage and backups

Close all windows and back up `~/Library/Application Support/RustNote/` on macOS or `%LOCALAPPDATA%\RustNote` on Windows. This keeps the workspace files, media directories and recent file history together. Session files are unencrypted. Back up your saved documents separately.
