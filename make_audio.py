"""星光邮局普通话配音。仅输出压缩音频，无需在游戏内嵌语音模型。

运行环境包括 Node、FFmpeg（含 libmp3lame）、Python 3.11。
Python 依赖包括 numpy、onnxruntime、pypinyin==0.55.0、misaki==0.9.4、ordered-set。
模型 https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX （Apache-2.0）
将 onnx/model_quantized.onnx、tokenizer.json、voices/zf_xiaoxiao.bin 平铺于 audio/build。
源文案来自同目录的 levels.js 和 extra-lines.json，依赖库可安装在 audio/build/deps。

python3 make_audio.py --check    列出语音和音标，不合成
python3 make_audio.py --update   保留已录制行，仅合成新增行
python3 make_audio.py            重新生成 audio/voices.js
"""
from pathlib import Path
import json, subprocess, base64, re, sys

root = Path(__file__).resolve().parent
build = root / 'audio/build'
sys.path.insert(0,str(build / 'deps'))
import numpy as np
from pypinyin import Style,lazy_pinyin
from misaki.transcription import pinyin_to_ipa

# 同步关卡文案，保留每条原文作为音频索引。
lines = json.loads(subprocess.check_output(['node','-e', '''
global.window = global;
require('./levels.js');
const all = require('./extra-lines.json').concat(STOPS.flatMap(stop =>
  [stop.letter, ...stop.levels.flatMap(level => [level.say, level.hint])]));
process.stdout.write(JSON.stringify([...new Set(all)]));
'''], cwd=root))
vocab = json.loads((build/'tokenizer.json').read_text())['model']['vocab']

# 固定台词中用词典标注词边界，使邮差、钥匙、叮当等词的读音更自然。
words = set('''
欢迎 来到 星光 邮局 我们 一起 森林 朋友 送信 一下 发光 哪几 唱歌 轮到 一遍 到了 试一试 没关系
试试 找到 猜对 送到 拆开 回信 六封 谢谢 邮差 星星 起来 格子 休息 看看 远处 这是 收集 邮票
点一点 听听 这里 走不通 方向 换个 跟着 图案 点击 向前 一格 听完 顺序 这两 一样 找找 咱们
开个 点灯会 松果 刺猬 帮忙 灯罩 苹果 接下来 一个 后面 照着 左边 右边 兔子 一根 胡萝卜 橙橙
尖尖 头上 还有 叶子 翻开 两张 找出 记住 刚才 藏在 哪里 回来 箭头 走到 终点 往右 两步 树叶
做好 怎么 一顶 背上 它们 一位 月亮 中间 那朵 紧挨着 绿色 树上 下来 一吹 绕开 石头 起点
往上 一步 蘑菇 留下 红帽子 小桥 叮当 点灯 时候 铃铛 花环 一块 问号 什么 一朵 一片 两片
藏着 最后 白白 软软 天上 还会 下雨 雨滴 云朵 白云 信封 摇摇 送出 满满 一盘 饼干 放心 一颗
两个 两次 有的 第二 回到 第一 一种 红色 水果 身上 好多 点点 红红 草莓 一颗颗 往下 蓝莓 黄黄
蓝蓝 划船 一路 小船 小鱼 贝壳 三个 一组 开始 住在 水里 没有 尾巴 外壳 打开 合在 粉色
太阳 然后 躲进 出来 大家 灯串 每个 两颗 原路 金色 不能 开锁 摇一摇 狐狸 摇铃 三步 往左 钥匙
开门 取出 摇响 点亮 花朵 一封 听一听 唱出 写好 你的 这封
'''.split())
punct = dict(zip('，、。？！', [', ', ', ', '. ', '? ', '! ']))
def ipa(s):
    # 和 Misaki ZHG2P 的 v1.0 词表保持一致。
    parts = ''.join(pinyin_to_ipa(s)[0])
    for a,b in [('˧˩˧','↓'),('˧˥','↗'),('˥˩','↘'),('˥','→'),('ɻ̩','ɨ'),('ɹ̩','ɨ'),('̯','')]:
        parts = parts.replace(a,b)
    return parts

def pronunciation(clause):
    pins = lazy_pinyin(clause,style=Style.TONE3, neutral_tone_with_five=True)
    assert len(clause)==len(pins)
    for word,phone in {
        '谁':'shei2', '朋友':'peng2 you5', '谢谢':'xie4 xie5', '关系':'guan1 xi5', '蘑菇':'mo2 gu5',
        '时候':'shi2 hou5', '刺猬':'ci4 wei5','狐狸':'hu2 li5','尾巴':'wei3 ba5', '月亮':'yue4 liang5',
        '休息':'xiu1 xi5','星星':'xing1 xing5','铃铛':'ling2 dang5','哦':'o5',
        '看看':'kan4 kan5','听听':'ting1 ting5','找找':'zhao3 zhao5','试试':'shi4 shi5',
        '摇摇':'yao2 yao5','哪':'na3','藏':'cang2','绿':'lv4','背':'bei4'
    }.items():
        for found in re.finditer(word,clause):
            pins[found.start():found.end()] = phone.split()
    for i in range(len(pins)-1):
        if clause[i]=='一' and (not i or clause[i-1]!='第'):
            pins[i] = 'yi5' if i and clause[i-1]==clause[i+1] else ('yi2' if pins[i+1][-1]=='4' else 'yi4')
        if clause[i]=='不' and pins[i+1][-1]=='4':
            pins[i]='bu2'
        if pins[i][-1]=='3' and pins[i+1][-1]=='3':
            pins[i] = pins[i][:-1]+'2'
    i=0
    chunks = []
    while i<len(clause):
        n = next((n for n in (3,2) if i+n<=len(clause) and clause[i:i+n] in words),1)
        chunks.append(''.join(ipa(p) for p in pins[i:i+n]))
        i+=n
    return ' '.join(chunks)

def phonemes(text):
    text = text.replace('哪儿','哪里').replace('花儿','花')
    ph = ''.join(punct.get(x) or pronunciation(x) for x in re.findall(r'[，、。？！]|[一-龥]+',text)).strip()
    assert set(ph)<=vocab.keys(),(text,ph,set(ph)-set(vocab))
    return ph

phones = [phonemes(t) for t in lines]
if '--check' in sys.argv:
    for i,(line,ph) in enumerate(zip(lines,phones)): print(i,line,ph)
    sys.exit(0)

import onnxruntime as ort
opts=ort.SessionOptions()
opts.intra_op_num_threads=2
opts.inter_op_num_threads=1
model = build/'model.onnx'
if not model.exists():model=build/'model_quantized.onnx'
synth=ort.InferenceSession(str(model),sess_options=opts,providers=['CPUExecutionProvider'])
voice=np.fromfile(build/'zf_xiaoxiao.bin',dtype=np.float32).reshape(-1,1,256)
print('Inputs: ',[(n.name,n.shape,n.type) for n in synth.get_inputs()],flush=True)

def render(ph):
    ids=[vocab[p] for p in ph]
    params={
        'input_ids':np.array([[0,*ids,0]],dtype='int64'),
        'style':voice[len(ids)-1],
        'speed':np.array([0.84],dtype='float32')
    }
    wave=synth.run(None,params)[0].reshape(-1)
    assert np.all(np.isfinite(wave)) and np.max(np.abs(wave))>0.02
    # 不切字头和尾音，只去掉模型的空白首尾
    above=np.flatnonzero(np.abs(wave)>0.0045)
    wave = wave[max(0,above[0]-1200):above[-1]+1800]
    wave[:240]*=np.linspace(0,1,240)
    wave[-240:]*=np.linspace(1,0,240)
    mp3 = subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-f','f32le','-ar','24000','-ac','1','-i','pipe:0',
        '-af','highpass=f=75,loudnorm=I=-17:LRA=8:TP=-2.0','-ar','24000','-c:a','libmp3lame','-b:a','56k',
        '-write_xing','0','-map_metadata','-1','-f','mp3','pipe:1'],input=wave.tobytes(),capture_output=True,check=True)
    return mp3.stdout, len(wave)/24000

audio={}
destination=root/'audio/voices.js'
existing={}
if '--update' in sys.argv and destination.exists():
    existing=json.loads(destination.read_text().split('window.GAME_VOICES=')[1].strip().rstrip(';'))
for i,(line,ph) in enumerate(zip(lines,phones)):
    if line in existing:
        audio[line]=existing[line]
        continue
    encoded,duration=render(ph)
    print(i,line,f'{duration:.2f}s',round(len(line)/duration,1),flush=True)
    audio[line]=base64.b64encode(encoded).decode()
    if '--sample' in sys.argv:
        (build/'sample.mp3').write_bytes(encoded)
        sys.exit(0)

(build/'voices.js').write_text('// 普通话配音由 Kokoro-82M 1.0 离线合成，单声道 MP3。\nwindow.GAME_VOICES='+json.dumps(audio,ensure_ascii=False,indent=1)+';\n')
(build/'voices.js').replace(destination)
