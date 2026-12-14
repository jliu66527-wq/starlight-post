import numpy as np
from PIL import Image
from pathlib import Path
import sys
np.random.seed(57)
Path('images').mkdir(exist_ok=True)
for name in sys.argv[1:]:
 im=Image.open(name+'.png').convert('RGBA')
 w,h=im.size
 def noise(k):
  a=np.random.randn(max(3,h//k),max(3,w//k)).astype(np.float32)
  if k==1:return a
  return np.array(Image.fromarray(a).resize((w,h),Image.Resampling.BICUBIC))
 bg=name in ['forest','village']
 light=noise(1)*3.6+noise(2)*1.6+noise(6)*1.1+noise(30)*1.28+noise(128)*1.5
 if bg:
  light+=noise(360)*2
  yi,xi=np.mgrid[0:h,0:w].astype(np.float32)
  light-=np.clip(((xi/w-.5)**2+(yi/h-.5)**2-.09)*85,0,29)
  del yi,xi
 rgba=np.asarray(im).copy()
 for i in range(3):
  rgba[:,:,i]=np.clip(rgba[:,:,i].astype(np.float32)+light,0,255).astype('uint8')
 im=Image.fromarray(rgba)
 im.save('images/'+name+'.webp',quality=87 if bg else 93,method=5)
