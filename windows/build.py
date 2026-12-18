#!/usr/bin/env python3
"""从经过 SHA-256 验证的官方 Electron 运行时生成 Windows x64 免安装包。"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import shutil
import struct
import subprocess
import tempfile
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent
VERSION = '45.8.1'
RUNTIME = f'electron-v{VERSION}-win32-x64.zip'
# https://github.com/electron/electron/releases/download/v45.8.1/SHASUMS256.txt
EXPECTED_SHA256 = '79952d052efe63056a11e868b1261585222a2bad42591d92ee90e7c0e10d1178'
SOURCES = (
    f'https://npmmirror.com/mirrors/electron/{VERSION}/{RUNTIME}',
    f'https://github.com/electron/electron/releases/download/v{VERSION}/{RUNTIME}'
)
ROOT = 'StarPost/'
APP = ROOT + 'resources/app/'
MIME = {
    '.txt': 'text/plain; charset=utf-8',
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml',
    '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
    '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
    '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.aac': 'audio/aac',
    '.m4a': 'audio/mp4', '.wav': 'audio/wav'
}


def sha256(file):
    digest = hashlib.sha256()
    with file.open('rb') as source:
        for block in iter(lambda: source.read(1024 * 1024), b''):
            digest.update(block)
    return digest.hexdigest()


def runtime(cache):
    cache.mkdir(parents=True, exist_ok=True)
    target = cache / RUNTIME
    if target.is_file():
        if sha256(target) != EXPECTED_SHA256:
            raise SystemExit(f'缓存文件未通过 SHA-256 校验，请检查 {target} 或使用空缓存目录。')
        return target

    with tempfile.TemporaryDirectory(dir=cache) as scratch:
        temp = Path(scratch) / RUNTIME
        for source in SOURCES:
            print('获取', source, flush=True)
            result = subprocess.run([
                'curl', '--fail', '--location', '--proto', '=https', '--retry', '2',
                '--connect-timeout', '15', '--max-time', '600', '-o', str(temp), source
            ], check=False)
            if result.returncode == 0 and sha256(temp) == EXPECTED_SHA256:
                return temp.replace(target)
    raise SystemExit('未能获取校验通过的 Electron 运行时，已中止打包。')


def window_icon():
    # 复用桌面图标已有的 256 像素 PNG，不需要转换工具。
    data = (HERE.parent / 'desktop' / 'StarPost.icns').read_bytes()
    pos = 8
    while pos + 8 <= len(data):
        tag, length = struct.unpack_from('>4sI', data, pos)
        if length < 8 or pos + length > len(data):
            break
        content = data[pos + 8:pos + length]
        if tag == b'ic08' and content.startswith(b'\x89PNG\r\n\x1a\n'):
            return content
        pos += length
    raise SystemExit('未找到桌面图标中的 256 像素 PNG。')


def game_files(web):
    if not (web / 'index.html').is_file() or not (web / 'assets').is_dir():
        raise SystemExit('游戏目录需要 index.html 和 assets。')
    paths = [web / 'index.html', *web.glob('*.js'), *web.glob('*.css')]
    paths.extend(p for p in (web / 'assets').rglob('*') if p.suffix.lower() in MIME and p.suffix.lower() != '.html')
    result = {}
    for path in sorted(paths):
        relative = path.relative_to(web)
        if not path.is_file() or any(part.startswith('.') for part in relative.parts):
            continue
        if path.is_symlink() or not path.resolve().is_relative_to(web.resolve()):
            raise SystemExit(f'不能打包软链接或目录外文件 {relative}')
        result[relative.as_posix()] = path
    return result


def offline_page(path, names):
    # 网页中的可选 CDN 不进入桌面版。只信任本地脚本和已知内联脚本的哈希值。
    html = path.read_text(encoding='utf-8')
    html = re.sub(r"""<script\b[^>]*\bsrc\s*=\s*["'](?:https?:)?//[^>]*>.*?</script\s*>""", '', html, flags=re.I | re.S)
    html = re.sub(r"""<link\b[^>]*\bhref\s*=\s*["'](?:https?:)?//[^>]*>""", '', html, flags=re.I)
    for ref in re.findall(r"""<(?:script|link|img|source)\b[^>]*?\b(?:src|href)\s*=\s*["']([^"']+)["']""", html, re.I):
        if not ref.startswith('data:') and unquote(urlsplit(ref).path).removeprefix('./').lstrip('/') not in names:
            raise SystemExit(f'网页引用的文件缺失 {ref}')
    scripts = ["'self'"]
    for inline in re.findall(r'<script\b[^>]*>(.*?)</script\s*>', html, re.I | re.S):
        if inline.strip():
            digest = hashlib.sha256(inline.encode()).digest()
            scripts.append("'sha256-" + base64.b64encode(digest).decode() + "'")
    policy = ("default-src 'none'; script-src " + ' '.join(scripts) +
              "; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:;"
              " media-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none';"
              " base-uri 'none'; form-action 'none'")
    return html, policy


def info(name):
    # 使用固定时间和权限，避免将宿主机的文件系统元数据写入免安装包。
    entry = ZipInfo(name)
    entry.compress_type = ZIP_DEFLATED
    entry.create_system = 0
    entry.external_attr = 0x20
    return entry


def build(runtime_zip, target, files):
    html, policy = offline_page(files['index.html'], files)
    manifest = {'policy': policy, 'files': {name: MIME[path.suffix.lower()] for name, path in files.items()}}
    rename = {'electron.exe': 'StarPost.exe', 'electron_wer.dll': 'StarPost_wer.dll'}
    with ZipFile(runtime_zip) as source, ZipFile(target, 'w') as out:
        if source.read('version').decode().strip() != VERSION:
            raise SystemExit('运行时版本与预期不符。')
        for name in sorted(source.namelist()):
            if name == 'resources/default_app.asar':
                continue
            with source.open(name) as src, out.open(info(ROOT + rename.get(name, name)), 'w') as dst:
                shutil.copyfileobj(src, dst, 1024 * 1024)
        for name in ('main.cjs', 'preload.cjs', 'package.json'):
            out.writestr(info(APP + name), (HERE / name).read_bytes())
        notices = files['index.html'].parent / 'THIRD_PARTY_NOTICES.txt'
        if notices.is_file() and not notices.is_symlink():
            out.writestr(info(ROOT + notices.name), notices.read_bytes())
        out.writestr(info(APP + 'icon.png'), window_icon())
        out.writestr(info(APP + 'manifest.json'), json.dumps(manifest, ensure_ascii=False))
        for name, file in files.items():
            out.writestr(info(APP + 'game/' + name), html if name == 'index.html' else file.read_bytes())


def verify(target, files):
    with ZipFile(target) as archive:
        bad = archive.testzip()
        if bad:
            raise SystemExit(f'压缩包 CRC 检查失败 {bad}')
        names = set(archive.namelist())
        required = {ROOT + n for n in ('StarPost.exe', 'StarPost_wer.dll', 'LICENSE', 'LICENSES.chromium.html',
                                       'resources.pak', 'locales/zh-CN.pak', 'icudtl.dat', 'ffmpeg.dll')}
        required |= {APP + n for n in ('main.cjs', 'package.json', 'preload.cjs', 'manifest.json', 'icon.png')}
        required |= {APP + 'game/' + n for n in files}
        if required - names or ROOT + 'resources/default_app.asar' in names:
            raise SystemExit(f'归档结构检查失败 {required - names}')
        with archive.open(ROOT + 'StarPost.exe') as exe:
            header = exe.read(4096)
            pe_at = struct.unpack_from('<I', header, 60)[0]
            if header[:2] != b'MZ' or header[pe_at:pe_at + 6] != b'PE\0\0\x64\x86':
                raise SystemExit('未识别出 Windows x64 可执行文件。')
        if json.loads(archive.read(APP + 'package.json'))['main'] != 'main.cjs':
            raise SystemExit('Electron 入口不正确。')
        print(f'已验证 {len(names)} 个归档条目，包含 {len(files)} 个游戏资源。')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=Path(tempfile.gettempdir()) / 'starpost-cache')
    parser.add_argument('--web', type=Path, default=HERE.parent)
    parser.add_argument('--output', type=Path, default=HERE.parent.parent / '星星小邮差-Windows-x64.zip')
    args = parser.parse_args()
    if args.output.suffix.lower() != '.zip':
        parser.error('--output 需要 .zip 文件名。')
    files = game_files(args.web)
    source = runtime(args.cache)
    if source.resolve() == args.output.resolve():
        parser.error('不能覆盖 Electron 运行时缓存。')
    print('已通过运行时校验，正在打包……', flush=True)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=args.output.parent) as scratch:
        temp = Path(scratch) / 'game.zip'
        build(source, temp, files)
        verify(temp, files)
        temp.replace(args.output)
    print(args.output)
    print('SHA-256', sha256(args.output))


if __name__ == '__main__':
    main()
