"""以游戏内原创插画导出 Steam 商店与库图。"""
from PIL import Image,ImageOps,ImageFilter,ImageDraw
from pathlib import Path
import random
random.seed(231)
root=Path('steam')
for d in ['商店图','库图']: (root/d).mkdir(parents=True,exist_ok=True)
a={p.stem:Image.open(p).convert('RGBA') for p in Path('images').glob('*.webp')}
resize=Image.Resampling.LANCZOS
def start(w,h,bg=True):
 global im,W,H
 W,H=w,h
 im=ImageOps.fit(a['forest'],(w,h),method=resize,centering=(.56,.53)) if bg else Image.new('RGBA',(w,h))
def layer(what,x,y,width,shadow=True):
 obj=a[what]
 w=round(width*W);h=round(w*obj.height/obj.width)
 item=obj.resize((w,h),resize)
 left=round(x*W-w/2);top=round(y*H-h/2)
 if shadow:
  shade=Image.new('RGBA',(w,h),(1,8,28))
  shade.putalpha(item.getchannel('A').point(lambda z:int(z*.59)))
  sh=Image.new('RGBA',im.size);sh.alpha_composite(shade,(left,top+round(H*.014)))
  im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(max(2,H*.013))))
 im.alpha_composite(item,(left,top))
def logo(x,y,width):
 layer('title',x,y,width)
 layer('charm',x,y-.178*width*W/H,width*.36)
def shine():
 for x,y,k in [(.142,.247,.035),(.525,.29,.026),(.467,.71,.019),(.082,.62,.03),(.858,.15,.026),(.613,.157,.015),(.923,.646,.023),(.347,.275,.014),(.905,.745,.013)]:
  star(x,y,H*k)
def star(x,y,s):
 draw=ImageDraw.Draw(im)
 u,v=x*W,y*H
 draw.polygon([(u+.76*s*i,v+s*j) for i,j in [(0,-1),(.22,-.21),(1,0),(.22,.2),(0,1),(-.23,.19),(-1,0),(-.2,-.21)]],fill=(255,233,146))
def finish(folder,file):
 im.save(root/folder/(file+'.png'),optimize=True)
start(920,430);shine();layer('box',.905,.62,.22);layer('bunny',.708,.555,.385);logo(.285,.56,.511)
finish('商店图','header-920x430');finish('库图','header-920x430')
start(1232,706);shine();layer('box',.88,.611,.22);layer('bunny',.681,.529,.439);logo(.272,.544,.495)
finish('商店图','main-1232x706')
start(462,174);layer('title',.5,.474,.938);finish('商店图','small-462x174')
for w,h,folder,x in [(748,896,'商店图',.68),(600,900,'库图',.80)]:
 start(w,h);shine()
 layer('box',.787,.694,.384 if w==748 else .485)
 layer('bunny',.406,.668,x)
 logo(.5,.223,.90 if w==748 else .98)
 finish(folder,f'vertical-{w}x{h}')
start(3840,1240);shine();layer('box',.73,.604,.189);layer('bunny',.534,.491,.287)
im.convert('RGB').save(root/'库图'/'hero-3840x1240.jpg',quality=96,subsampling=0)
start(1280,670,False);logo(.5,.634,.98);finish('库图','logo-1280x670')
start(1438,810);im.convert('RGB').save(root/'商店图'/'background-1438x810.jpg',quality=94)
Image.open('icon.png').save(root/'库图'/'icon.ico',sizes=[(16,16),(32,32),(48,48),(64,64),(128,128),(256,256)])
