"""在 macOS、Windows 或 Linux 上用 Python 3.10+ 构建 Windows x64 离线便携包。"""
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from urllib.request import urlopen
from shutil import copyfileobj
import re,json,sys

root=Path(__file__).resolve().parent
project=root.parent
version='45.7.0'
source=root/f'electron-v{version}-win32-x64.zip'
checksum='911cf1d9f6f0af55971f53a3e316b5c22706eaba6c54095f976446932c3cfd82'
out=Path(sys.argv[1]) if len(sys.argv)>1 else root/'StarlightPost-Windows.zip'
def digest(p):
    h=sha256()
    with p.open('rb') as f:
        for block in iter(lambda:f.read(2**20),b''):h.update(block)
    return h.hexdigest()

if not source.exists():
    for base in ['https://npmmirror.com/mirrors/electron/'+version+'/',
                 'https://github.com/electron/electron/releases/download/v'+version+'/']:
        temp=source.with_suffix('.part')
        try:
            with urlopen(base+source.name,timeout=90) as r,temp.open('wb') as f:copyfileobj(r,f)
            if digest(temp)!=checksum:raise ValueError('下载的 Electron 校验不通过')
            temp.rename(source)
            break
        except (OSError,ValueError) as error:print(error)
if not source.exists() or digest(source)!=checksum:
    sys.exit('请检查 windows 目录下的 Electron 版本及 SHA-256。')
html=(project/'game.html').read_text(encoding='utf8')
scripts=re.findall(r'<script>(.*?)</script>',html,re.DOTALL)
if len(scripts)!=6:sys.exit('内联脚本数量不符合预期，请先运行 node build.cjs。')
app=dict(name='starlight-post',productName='StarlightPost',version='1.0.0',main='main.cjs',
    gameScriptHashes=["'sha256-"+b64encode(sha256(x.encode()).digest()).decode()+"'" for x in scripts])
prefix='StarlightPost/'
assets=prefix+'resources/app/'
with ZipFile(source) as release,ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=5) as package:
    for f in release.infolist():
        name=f.filename
        if f.is_dir() or name in {'resources/default_app.asar','electron.d.ts'}:continue
        if name=='electron.exe':name='StarlightPost.exe'
        with release.open(f) as reader,package.open(prefix+name,'w') as writer:copyfileobj(reader,writer,1024*1024)
    package.writestr(assets+'package.json',json.dumps(app,indent=2))
    package.writestr(assets+'game.html',html.encode())
    package.write(root/'main.cjs',assets+'main.cjs')
    package.write(project/'icon.png',assets+'icon.png')
    package.write(project/'NOTICE.txt',prefix+'GAME-NOTICES.txt')
with ZipFile(out) as built:
    assert built.testzip() is None
    assert built.read(prefix+'StarlightPost.exe')[:2]==b'MZ'
    assert built.read(assets+'game.html')==html.encode()
    assert all(prefix+f in built.namelist() for f in ['LICENSE','LICENSES.chromium.html','icudtl.dat','locales/zh-CN.pak'])
print(out,digest(out))
