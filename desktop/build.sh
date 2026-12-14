#!/bin/sh
# 在 work 目录运行 sh desktop/build.sh。可选参数依次为 HTML、图标和输出目录。
set -eu

root=$(cd "$(dirname "$0")" && pwd)
html=${1:-"$root/../game.html"}
icon=${2:-"$root/../icon.png"}
out=${3:-"$root"}

if [ ! -s "$html" ] || [ ! -s "$icon" ]; then
    printf '%s\n' "请先生成完整的 game.html 和 1024 × 1024 的 icon.png。" >&2
    exit 1
fi
plutil -lint "$root/Info.plist"
mkdir -p "$out"
destination="$out/星光邮局.app"
if [ -e "$destination" ] && [ "$(plutil -extract CFBundleIdentifier raw "$destination/Contents/Info.plist")" != games.starlightpost.forest ]; then
    printf '%s\n' "同名文件或应用已经存在，未覆盖。" >&2
    exit 1
fi

stage=$(mktemp -d "$out/.starlight-build.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
bundle="$stage/星光邮局.app"
contents="$bundle/Contents"
mkdir -p "$contents/MacOS" "$contents/Resources"
cp -X "$root/Info.plist" "$contents/Info.plist"
cp -X "$html" "$contents/Resources/game.html"
printf '%s\n' "正在编译 Apple 芯片版星光邮局…"
xcrun --sdk macosx swift -module-cache-path "$stage/modules" \
    "$root/Icon.swift" "$icon" "$contents/Resources/AppIcon.icns"
xcrun --sdk macosx swiftc -target arm64-apple-macosx13.0 \
    -module-cache-path "$stage/modules" -parse-as-library -O \
    -framework WebKit -framework AppKit "$root/main.swift" \
    -o "$contents/MacOS/StarlightPost"
codesign --force --sign - --timestamp=none "$bundle"
codesign --verify --strict --verbose=2 "$bundle"

# 新包签名通过后才替换旧产物。
if [ -e "$destination" ]; then
    mv "$destination" "$stage/old.app"
fi
if ! mv "$bundle" "$destination"; then
    if [ -e "$stage/old.app" ]; then mv "$stage/old.app" "$destination"; fi
    exit 1
fi
printf '已生成 %s\n' "$destination"
