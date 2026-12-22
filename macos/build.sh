#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export MACOSX_DEPLOYMENT_TARGET=14.0
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
app=$out/RustNote.app
res=$app/Contents/Resources
mkdir -p "$app/Contents/MacOS" "$res" "$out/RustNote.iconset" dist
cp macos/Info.plist "$app/Contents/"
plutil -lint "$app/Contents/Info.plist"
cp -R ui licenses "$res/"
for sz in 16 32 128 256 512; do
  sips -z "$sz" "$sz" assets/note.png --out "$out/RustNote.iconset/icon_$sz"x"$sz.png" >/dev/null
  sips -z "$((sz*2))" "$((sz*2))" assets/note.png --out "$out/RustNote.iconset/icon_$sz"x"$sz@2x.png" >/dev/null
done
iconutil -c icns "$out/RustNote.iconset" -o "$res/RustNote.icns"
bin="$app/Contents/MacOS/RustNote"
cargo build --locked --release --manifest-path macos/Cargo.toml --target aarch64-apple-darwin
xcrun swiftc -swift-version 5 -O -target arm64-apple-macosx14.0 -import-objc-header macos/core.h macos/main.swift \
  macos/target/aarch64-apple-darwin/release/librustnote_mac.a -o "$bin"
test "$(lipo -archs "$bin")" = arm64
set -x
ls -la "$app/Contents" "$app/Contents/MacOS"
codesign --force --verbose=4 --timestamp=none --sign - "$app"
codesign --verify --all-architectures --verbose=4 "$app"
cp -R "$app" "$out/Test.app"
testbin="$out/Test.app/Contents/MacOS/RustNote"
xcrun swiftc -swift-version 5 -target x86_64-apple-macosx14.0 -import-objc-header macos/core.h macos/main.swift macos/target/x86_64-apple-darwin/debug/librustnote_mac.a -o "$testbin"
codesign --force -s - "$out/Test.app"
"$testbin" --smoke-test
ditto -c -k --keepParent "$app" dist/RustNote-0.2.25-macOS-AppleSilicon.zip
