# python art/sheets.py <grow dir> public/tex   Colour-bleeds and packs the plant sheets.
import sys
exec(open(__file__.replace('sheets.py','leaves.py')).read().split('src=Image')[0].replace("root=sys.argv[1];",""))
for n in('trees','shrubs'):
    im=Image.open(f'{sys.argv[1]}/{n}.png').convert('RGBA')
    if n=='shrubs':im=im.crop((0,0,im.width//2,im.height))
    bleed(im).save(f'{sys.argv[2]}/sheet-{n}.webp',quality=84,exact=True,alpha_quality=85);print(n,im.size)
