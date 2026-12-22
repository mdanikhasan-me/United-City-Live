"""Bake the shoreline, an estimated flow tangent and reflected silhouettes.
No surveyed depth or current data is available for these waterways.
"""
from pathlib import Path
import base64,io,json
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt as distance, gaussian_filter as blur
p=Path('assets')
data=json.loads((p/'data.json').read_text())
def pack(im):
    f=io.BytesIO()
    im.save(f,format='PNG',optimize=True)
    return base64.b64encode(f.getvalue()).decode()
# Metres, north increases with row. flipY is disabled in the viewer.
size=(1856,1856)
water=Image.new('L',size)
draw=ImageDraw.Draw(water)
def px(x,y):return round(x+624),round(y+1056)
for tri in data['water']:
    draw.polygon([px(x,y) for x,y in zip(tri[::2],tri[1::2])],255)
mask=np.array(water)>0
depth=blur(np.minimum(18,distance(mask)),.78)
# Smooth the structure tensor to follow bends even down the centre line.
dy,dx=np.gradient(blur(mask.astype(float),3))
theta=.5*np.arctan2(blur(2*dx*dy,9),blur(dx*dx-dy*dy,9))
angle=(theta+np.pi/2+.33)%np.pi-.33
angle=np.where(angle>.6,angle-np.pi,angle)
direction=np.where(depth>.01,np.clip((angle+2.6)/3.3,0,1),0)
height=Image.new('L',size)
draw=ImageDraw.Draw(height)
for x,y,h,code in data['trees']:
    u,v=px(x,y);r=max(1,h*.33)
    draw.ellipse((u-r,v-r,u+r,v+r),round(h*3.5))
def block(x,y,w,d,a,h):
    u=np.exp(1j*np.deg2rad(a))
    points=[complex(x,y)+u*complex(i*w/2,j*d/2) for i,j in [(-1,-1),(-1,1),(1,1),(1,-1)]]
    draw.polygon([px(z.real,z.imag) for z in points],round(h*3.5))
for x,y,w,d,a,n,*_ in data['blocks']+data['village']+data['towers']:block(x,y,w,d,a,n*3.1)
for args in [(19,-104,89,79,12.95,48),(-156,95,52,52,-6.67,25),(-158,95,20,20,-6.67,44),(-283,-75,86,56,10,39)]:block(*args)
for args in [(557,354,42,23,8,20),(848,352,36,54,-13,23),(889,336,25,19,-12,17),(900,383,27,20,6,17),(-252,-295,17,59,11,39),(-191,-282,17,59,11,40),(-76,-144,24,32,11,7)]:block(*args)
atlas=np.stack([np.round(depth*14),np.round(direction*255),np.array(height)],axis=2)
assert depth[1056,694]>6 and depth[1056,650]<.01
# Tileable slopes from multiple scales of wind chop.
rng=np.random.default_rng(141)
n=192
slopes=np.zeros((n,n,2))
for sigma,w in [(1.3,.22),(3,.38),(6,.28),(12,.12)]:
    f=blur(rng.normal(size=(n,n)),[sigma,sigma*2.1],mode='wrap')
    grad=np.stack([(np.roll(f,1,i)-np.roll(f,-1,i)) for i in [1,0]],axis=-1)
    slopes+=grad*w/grad.std()
normal=np.full((n,n,3),128,dtype=np.uint8)
normal[:,:,:2]=np.clip(128+slopes*83,0,255)
(p/'canal.json').write_text(json.dumps([pack(Image.fromarray(atlas.astype('uint8'))),pack(Image.fromarray(normal))]))
