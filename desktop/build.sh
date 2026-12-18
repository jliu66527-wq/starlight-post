#!/bin/bash
# 参数可选。第一个指定游戏网页目录，第二个指定压缩包输出目录。
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
web="$(cd "${1:-$here/..}" && pwd)"
output="${2:-$here/../..}"
archive="星星小邮差-macOS.zip"
if [[ ! -f "$web/index.html" || ! -d "$web/assets" ]]; then
    echo "需要游戏目录下的 index.html 与 assets。" >&2
    exit 1
fi
mkdir -p "$output"
tmp="$(mktemp -d "${TMPDIR:-/tmp}/StarPost.XXXXXXXX")"
trap 'rm -rf -- "$tmp"' EXIT
app="$tmp/星星小邮差.app"
game="$app/Contents/Resources/game"
mkdir -p "$app/Contents/MacOS" "$game/assets"

# 仅复制运行所需内容，不把开发文件和文档放进应用。
cp -X "$here/Info.plist" "$app/Contents/"
cp -X "$here/StarPost.icns" "$app/Contents/Resources/"
for file in "$web"/*.css "$web"/*.js; do
    if [[ -f "$file" ]]; then cp -X "$file" "$game/"; fi
done
(
    cd "$web"
    find assets -type f ! -name '.*' -print0 |
    while IFS= read -r -d '' file; do
        case "$file" in
            *.png|*.webp|*.avif|*.jpg|*.jpeg|*.svg|*.gif|*.ico|*.mp3|*.ogg|*.aac|*.m4a|*.wav|*.woff|*.woff2|*.ttf|*.otf|*.json|*.css|*.js|*.txt)
                mkdir -p "$game/$(dirname "$file")"
                cp -X "$file" "$game/$file"
                ;;
        esac
    done
)

# 网页版可选的 CDN 不进入桌面版。只允许应用内文件与内嵌资源。
export STARPOST_POLICY="default-src 'self' file: data: blob:; script-src 'self' file: 'unsafe-inline'; style-src 'self' file: 'unsafe-inline'; connect-src 'self' file:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
/usr/bin/perl -0777 -pe '
    s{<script\b[^>]*\bsrc\s*=\s*["\x27](?:https?:)?//[^>]*>.*?</script\s*>}{}gis;
    s{<link\b[^>]*\bhref\s*=\s*["\x27](?:https?:)?//[^>]*>}{}gis;
    s{(<head\b[^>]*>)}{$1<meta http-equiv="Content-Security-Policy" content="$ENV{STARPOST_POLICY}">}i or die "Missing HTML head.\n";
' "$web/index.html" > "$game/index.html"

xcrun clang -arch arm64 -arch x86_64 -mmacosx-version-min=12.0 -O2 -Wall -fobjc-arc \
    "$here/main.m" -framework AppKit -framework WebKit -framework AVFoundation \
    -o "$app/Contents/MacOS/StarPost"
plutil -lint "$app/Contents/Info.plist"
codesign --force --sign - --timestamp=none "$app"
codesign --verify --deep --strict --verbose "$app"
ditto -c -k --keepParent "$app" "$tmp/$archive"
mv "$tmp/$archive" "$output/$archive"
echo "本地试玩包已生成：$(cd "$output" && pwd)/$archive"
