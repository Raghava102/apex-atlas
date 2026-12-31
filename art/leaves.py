# Denser leaf sheets: small rotated copies of each rendered cluster, with colour
# spread into the transparent area so edges never show a light fringe.
import sys,random,math
import numpy as np
from PIL import Image,ImageFilter
root=sys.argv[1];random.seed(4)
def bleed(im):
    a=np.asarray(im).astype(np.float32);al=a[...,3:]/255;out=np.zeros_like(a[...,:3]);w=np.zeros(al.shape,np.float32)
    for r in(1,3,8,24,70):
        pm=Image.fromarray(np.uint8(np.clip(a[...,:3]*al,0,255))).filter(ImageFilter.GaussianBlur(r));m=Image.fromarray(np.uint8(al[...,0]*255)).filter(ImageFilter.GaussianBlur(r));p=np.asarray(pm).astype(np.float32);q=np.asarray(m).astype(np.float32)[...,None]/255
        ok=(w==0)&(q>.03);out=np.where(ok,p/np.maximum(q,.03),out);w=np.where(ok,1,w)
    out=np.where(w==0,150,out);rgb=np.where(al>.6,a[...,:3],out);return Image.fromarray(np.uint8(np.clip(np.concatenate([rgb,a[...,3:]],2),0,255)),'RGBA')
src=Image.open(root+'/leaves-src.png').convert('RGBA');A=Image.new('RGBA',(1024,1024))
for x,y,k,n in((0,0,.3,46),(512,0,.32,46),(512,512,.32,42),(0,512,1,1)):
    c=src.crop((x,y,x+512,y+512));o=Image.new('RGBA',(512,512))
    if n==1:o=c
    else:
        for i in range(n):
            s=int(512*k*random.uniform(.8,1.15));t=c.resize((s,s),Image.LANCZOS).rotate(random.uniform(0,360),Image.BICUBIC);f=.5+.5*i/n;b=np.asarray(t).astype(np.float32);b[...,:3]*=f;t=Image.fromarray(np.uint8(b),'RGBA');r=(256-s*.42)*random.random()**.72;a=random.uniform(0,2*math.pi);o.alpha_composite(t,(int(np.clip(256+r*math.cos(a)-s/2,0,512-s)),int(np.clip(256+r*math.sin(a)-s/2,0,512-s))))
    A.paste(o,(x,y))
bleed(A).save(root+'/leaves.webp',quality=86,exact=True,alpha_quality=90)
t=Image.open(root+'/tuft.webp').convert('RGBA');bleed(t).save(root+'/tuft.webp',quality=86,exact=True,alpha_quality=90)
