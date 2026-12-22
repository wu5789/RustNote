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
for cpu in arm64 x86_64; do
  target=$cpu-apple-darwin
  if [[ $cpu == arm64 ]];then target=aarch64-apple-darwin;fi
  cargo build --locked --release --manifest-path macos/Cargo.toml --target "$target"
  xcrun swiftc -swift-version 5 -O -target "$cpu-apple-macosx14.0" -import-objc-header macos/core.h macos/main.swift \
    "macos/target/$target/release/librustnote_mac.a" -o "$out/$cpu"
done
bin="$app/Contents/MacOS/RustNote"
lipo -create "$out/arm64" "$out/x86_64" -output "$bin"
lipo -verify_arch arm64 x86_64 "$bin"
codesign --force -s - "$app"
codesign --verify --strict --verbose "$app"
"$bin" --smoke-test
ditto -c -k --keepParent "$app" dist/RustNote-0.2.25-macOS-Universal.zip
