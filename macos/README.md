# RustNote 0.2.25 for macOS

The Mac app uses AppKit and WKWebView with the same editor and Rust file, draft, history and spelling code as the Windows app. It targets macOS 14 or later on Apple silicon and Intel.

## Using the Mac build

The universal archive contains `RustNote.app`. Extract it and drag the app into Applications. The build is ad hoc signed. It has no Apple Developer ID signature or Apple notarization. macOS may block the first launch. Review the [Apple guidance on opening apps](https://support.apple.com/en-us/102445) before deciding whether to open it.

Use **Command** in place of **Control** for note shortcuts. Try **⌘N** for a new tab, **⌘O** to open a file, **⌘S** to save or **⌘⇧S** to save a copy under a new name. The gear opens language and font settings. For attachments and formatting, choose the native `.rnote` format. File → Export a copy produces a separate document.

Open notes on another computer by copying the saved `.rnote` file. Unsaved drafts and their attachments stay in `~/Library/Application Support/RustNote/` and are unencrypted. Close the app before backing up this folder. Save your documents separately.

## Building locally

Install Xcode with the macOS SDK and a current stable Rust toolchain from [rustup](https://rustup.rs/). In the repository root, run

```sh
rustup target add aarch64-apple-darwin x86_64-apple-darwin
cargo test --locked --manifest-path macos/Cargo.toml
bash macos/build.sh
```

The build links the Rust library into a Swift host for each architecture, combines the binaries with `lipo`, checks the signature and starts the editor with an isolated test session. Run it in a graphical login session. The finished archive is `dist/RustNote-0.2.25-macOS-Universal.zip`.

The original `v0.2.25` tag predates the Mac port. Use the Mac source from this repository's main branch when building for macOS.
