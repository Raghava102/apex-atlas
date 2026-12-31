# Prepares the photographic textures: leaves, bark, ground, rock and tall grass.
# python art/photo.py <ez-tree src dir> <rock1 dir> <grass dir> public/tex
import sys,numpy as np
from PIL import Image,ImageFilter
sys.argv,A=sys.argv[:1],sys.argv[1:];src,rock,grass,out=A
exec(open(__file__.replace('photo.py','leaves.py')).read().split('src=Image')[0].replace("root=sys.argv[1];",""))
def crop(im):return im
for n in('ash','aspen','oak','pine'):
    im=Image.open(f'{src}/lib/assets/leaves/{n}_color.png').convert('RGBA').resize((512,512),Image.LANCZOS)
    if n=='aspen':
        a=np.asarray(im).astype(np.float32);r,g,b=a[...,0].copy(),a[...,1].copy(),a[...,2].copy();a[...,0]=g*.62;a[...,1]=r*.66;a[...,2]=b*.8;im=Image.fromarray(np.uint8(np.clip(a,0,255)),'RGBA')
    bleed(im).save(f'{out}/leaf-{n}.webp',quality=88,exact=True,alpha_quality=92)
for n in('birch','oak','pine','willow'):
    for t in('color','normal'):Image.open(f'{src}/lib/assets/bark/{n}_{t}_1k.jpg').resize((512,512),Image.LANCZOS).save(f'{out}/bark-{n}{"-n" if t=="normal" else ""}.webp',quality=84)
Image.open(f'{src}/app/public/grass.jpg').save(f'{out}/turf.webp',quality=84)
Image.open(f'{src}/app/public/dirt_color.jpg').save(f'{out}/dirt.webp',quality=84);Image.open(f'{src}/app/public/dirt_normal.jpg').resize((512,512),Image.LANCZOS).save(f'{out}/dirt-n.webp',quality=84)
def tile(im,n=1024):
    # Cross-fade opposite edges so the middle of the scan repeats without seams.
    a=np.asarray(im).astype(np.float32);h,w=a.shape[:2];m=w//5;s=w-m
    for ax in(1,0):
        a=np.moveaxis(a,ax,0);k=np.linspace(0,1,m)[:,None,None];k=k*k*(3-2*k);a=np.concatenate([a[:m]*k+a[s:s+m]*(1-k),a[m:s]],0);a=np.moveaxis(a,0,ax)
    return Image.fromarray(np.uint8(np.clip(a,0,255))).resize((n,n),Image.LANCZOS)
box=(130,150,900,960)
c=Image.open(f'{rock}/baseColor_1.webp').convert('RGB');c.save(f'{out}/stone.webp',quality=86);Image.open(f'{rock}/normal_1.webp').convert('RGB').save(f'{out}/stone-n.webp',quality=86)
tile(c.crop(box)).save(f'{out}/cliff.webp',quality=86);tile(Image.open(f'{rock}/normal_1.webp').convert('RGB').crop(box)).save(f'{out}/cliff-n.webp',quality=86)
bleed(Image.open(f'{grass}/baseColor.webp').convert('RGBA')).save(f'{out}/reeds.webp',quality=88,exact=True,alpha_quality=92)
