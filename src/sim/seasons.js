// Six Indian ritus and five Japanese seasons. Each changes light, foliage,
// ground, weather, grip and sound on any route.
// leaf: canopy tints. tex: leaf sheet. wet/rain/snow/fog/haze: 0..1.
const Q=(id,set,name,note,o)=>({id,set,name,note,wet:0,rain:0,snow:0,fog:1,cloud:.45,sun:1,grip:1,fall:null,rate:0,tex:'broad',thin:1,ground:null,mix:0,sky:null,bugs:.3,birds:.5,...o})
export const seasons=[
  Q('clear','base','Route default','The route’s own weather and light.',{bugs:.25}),
  Q('vasanta','india','Vasanta – spring','Flame-of-the-forest in bloom, soft light, petals on the road.',{leaf:[0x6f9a3c,0x86ab45,0xe2561f,0xe8702a,0x5f8d38],tex:'blossom',ground:[0x6d8a3a,0x8a9a48],mix:.55,cloud:.32,fall:'petal',petal:[0xe8602a,0xf0843a],rate:.45,birds:1,sky:0x4a86cc}),
  Q('grishma','india','Grishma – summer','Dry, white heat. Dust, bleached grass and hard shadows.',{leaf:[0x7d7a3a,0x8f8440,0x6f7436],thin:.72,ground:[0xb39a5c,0xc2a868],mix:.8,cloud:.12,sun:1.25,fog:1.15,haze:0xe6d6b0,grip:.98,fall:'dust',rate:.5,bugs:.8,birds:.2,sky:0x6f9cc8}),
  Q('varsha','india','Varsha – monsoon','Heavy rain, standing water, swollen waterfalls and vivid green.',{leaf:[0x2f6a26,0x3c7a2c,0x488634],ground:[0x36692a,0x4a7d30],mix:.8,wet:1,rain:1,fog:2.1,cloud:.98,sun:.34,haze:0x9aa6ab,grip:.8,fall:'leaf',petal:[0x4d7a30,0x6d8a3a],rate:.3,bugs:.7,birds:.1,sky:0x5c6b78}),
  Q('sharad','india','Sharad – autumn','Washed skies after the rains. Lush, clear and bright.',{leaf:[0x4a8232,0x5b913a,0x6d9b40],ground:[0x5b8436,0x779444],mix:.6,wet:.18,cloud:.4,fog:.7,sun:1.08,bugs:.5,birds:.8,sky:0x2466b8}),
  Q('hemant','india','Hemant – early winter','Golden, cool and dewy, with haze in the valleys.',{leaf:[0x64803a,0x7d8c40,0x93933f],ground:[0x80883f,0x98954c],mix:.55,wet:.22,cloud:.28,fog:1.5,haze:0xe0d3b8,sun:.92,fall:'leaf',petal:[0xa8923c,0xc0a04a],rate:.3,birds:.6}),
  Q('shishira','india','Shishira – winter fog','Dense northern-plains fog. Drive to what you can see.',{leaf:[0x5f7044,0x6d7a4a],thin:.82,ground:[0x7b7d50,0x8c885a],mix:.6,wet:.45,cloud:.8,fog:5.2,haze:0xc9cdcb,sun:.42,grip:.92,birds:.3,bugs:0,sky:0x9aa8b2}),
  Q('sakura','japan','Haru – cherry blossom','Pale pink canopies and drifting petals.',{leaf:[0xf4c3d2,0xf8d6e0,0xeeb0c4,0xfbe4ea],tex:'blossom',ground:[0x6f9048,0x8aa35a],mix:.6,cloud:.36,sun:.98,fall:'petal',petal:[0xf8cfdc,0xfbe3ea],rate:1,birds:1,bugs:.1,sky:0x5f9ad6}),
  Q('tsuyu','japan','Tsuyu – rainy season','Steady rain and low mist on dark, glossy leaves.',{leaf:[0x35602f,0x416d36,0x4c7a3e],ground:[0x456a34,0x567a3c],mix:.65,wet:.9,rain:.6,cloud:.95,fog:2.4,haze:0xa9b3b6,sun:.42,grip:.83,birds:.2,bugs:.4,sky:0x6d7a86}),
  Q('natsu','japan','Natsu – summer','Deep green, towering cloud and loud cicadas.',{leaf:[0x2f6428,0x3b7430,0x48823a],ground:[0x4a7a30,0x5f8c3a],mix:.6,cloud:.55,sun:1.16,fog:1.1,bugs:1,birds:.3,sky:0x1f66bf}),
  Q('koyo','japan','Aki – autumn leaves','Red maple and gold ginkgo, with leaves across the tarmac.',{leaf:[0xb8321c,0xd0521e,0xe08a22,0xe6b02e,0x9a2a1c],tex:'maple',ground:[0x8a7a3a,0xa08040],mix:.6,wet:.12,cloud:.34,sun:.96,fall:'leaf',petal:[0xc23a1e,0xe08a22,0xe6b02e],rate:1,grip:.96,birds:.4,sky:0x3a7cc4}),
  Q('fuyu','japan','Fuyu – snow','Ploughed roads between snowbanks. Winter tyres are fitted.',{leaf:[0x5a6a58,0x6c7a68],thin:.45,ground:[0xe8eef2,0xf4f7f9],mix:1,wet:.35,snow:1,cloud:.88,fog:1.9,haze:0xd6dde2,sun:.6,grip:.62,birds:.1,bugs:0,sky:0x8fa2b4})
]
export const seasonById=id=>seasons.find(s=>s.id===id)||seasons[0]
export const sets={base:'Standard',india:'Indian seasons',japan:'Japanese seasons'}
// A track as it is in a season: same shape, different grip and record key.
const view=new Map()
export function seasonTrack(t,id){
  const s=seasonById(id);if(s.id==='clear')return t;const k=t.key+'@'+s.id;if(view.has(k)&&view.get(k).base===t)return view.get(k)
  const o=Object.create(t);o.base=t;o.key=k;o.grip=t.grip*s.grip;o.season=s;view.set(k,o);return o
}
// Shared puddle map: 64 cells across the road by 256 along each 128 m.
let map
export function puddles(){
  if(map)return map;map=new Uint8Array(64*256);let seed=7;const R=()=>((seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296
  for(let i=0;i<34;i++){const x=R()<.7?(R()<.5?6+R()*12:46+R()*12):R()*64,y=R()*256,w=3+R()*7,l=6+R()*20,p=R()*6;for(let b=-l*1.4|0;b<l*1.4;b++)for(let a=-w*1.6|0;a<w*1.6;a++){const X=x+a|0,Y=((y+b|0)+256)%256;if(X<0||X>63)continue;const q=Math.hypot(a/w,b/l)+.16*Math.sin(b*.5+p)+.12*Math.cos(a*1.1+p),v=Math.max(0,Math.min(1,(1-q)*3));map[Y*64+X]=Math.max(map[Y*64+X],v*255)}}
  return map
}
export function puddleAt(s,n,half){const u=Math.floor((.5-n/(2*half))*64),v=Math.floor(((s/128%1)+1)%1*256);return u<0||u>63?0:puddles()[v*64+u]/255}
