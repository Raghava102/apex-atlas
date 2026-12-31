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
  Q('fuyu','japan','Fuyu – snow','Ploughed roads between snowbanks. Winter tyres are fitted.',{leaf:[0x5a6a58,0x6c7a68],thin:.45,ground:[0xe8eef2,0xf4f7f9],mix:1,wet:.35,snow:1,cloud:.88,fog:1.9,haze:0xd6dde2,sun:.6,grip:.62,birds:.1,bugs:0,sky:0x8fa2b4}),
  // Temperate Europe.
  Q('spring','europe','Spring','New leaves, blossom on the wild cherries and wet meadows full of dandelions.',{leaf:[0x7fae3c,0x93bd4c,0xa6c95c,0xeed9de],ground:[0x5f9034,0x7aa840],mix:.55,wet:.15,cloud:.42,flowers:[0xf2d21c,0xf6efe0,0xc9a0d8],bloom:.55,birds:1,bugs:.2,fall:'petal',petal:[0xf4e4e6,0xfaf3ee],rate:.3,sky:0x4a8bd0}),
  Q('summer','europe','Summer','Long warm light, deep green woods and pale cut hay.',{leaf:[0x3f7029,0x4d7f30,0x5b8c38],ground:[0x7d8c3e,0xa39a50],mix:.5,cloud:.26,sun:1.12,bugs:.7,birds:.6,flowers:[0xd8443a,0xf0e6d2],bloom:.25,sky:0x2f77c8}),
  Q('autumn','europe','Autumn','Beech and oak turn copper. Low sun, damp leaves on the racing line.',{leaf:[0xb8641c,0xcf8a24,0x9a4a1a,0xd9a838,0x7f7a2c],tex:'maple',ground:[0x7f7a38,0x94803e],mix:.6,wet:.3,cloud:.48,fog:1.5,haze:0xd8cdb8,sun:.86,fall:'leaf',petal:[0xb8641c,0xcf8a24,0x8a4a1a],rate:.85,grip:.94,birds:.3,sky:0x5a8cbc}),
  Q('winter','europe','Winter snow','Snow over the fields and laden spruce. The road is ploughed and gritted.',{leaf:[0x5c5a48,0x6b6650],thin:.36,ground:[0xe9eff3,0xf5f8fa],mix:1,wet:.4,snow:1,cloud:.8,fog:1.7,haze:0xd3dbe1,sun:.66,grip:.63,birds:.1,bugs:0,sky:0x8ea4b8}),
  Q('bare','europe','Winter','Bare branches, brown verges and cold drizzle that never quite stops.',{leaf:[0x6a5f48,0x7a6d50],thin:.38,ground:[0x6c7040,0x827a4c],mix:.6,wet:.75,rain:.28,cloud:.94,fog:2.1,haze:0xb4bbc0,sun:.44,grip:.86,birds:.2,bugs:0,sky:0x8492a0}),
  Q('padana','europe','Winter fog','The Po plain fog: grey, silent, and thick enough to hide the next corner.',{leaf:[0x6d6550,0x7d7358],thin:.4,ground:[0x757a4a,0x8a8656],mix:.55,wet:.5,cloud:.9,fog:4.6,haze:0xc4c9cb,sun:.36,grip:.9,birds:.1,bugs:0,sky:0x9aa5ae}),
  Q('larch','europe','Golden October','Larches burn gold under the first fresh snow on the peaks.',{leaf:[0xd9a41c,0xe6b52e,0xc88a18],ground:[0x9a8240,0xb09650],mix:.65,cloud:.2,sun:1,fog:.7,flowers:null,fall:'leaf',petal:[0xe0b030],rate:.35,grip:.97,birds:.2,sky:0x1f5fb0}),
  Q('meltwater','europe','June opening','The pass has just opened: snow walls, streaming rock and gentians.',{leaf:[0x6d9a3c,0x86ad48],ground:[0x8aa05a,0xd8dfd8],mix:.55,wet:.55,snow:.32,cloud:.5,fog:1.1,sun:1.02,grip:.88,flowers:[0x3a4fc0,0xf4efe2],bloom:.4,birds:.6,sky:0x3b7ccc}),
  Q('riviera','europe','High summer','White heat, cicadas and a hard blue sea.',{leaf:[0x6f7f3c,0x7f8a48],ground:[0xb3a068,0xc2ae78],mix:.65,cloud:.08,sun:1.22,fog:.8,bugs:1,birds:.2,sky:0x1f6fc8}),
  Q('mistral','europe','Mistral winter','A cold clean wind, low sun and mimosa in flower.',{leaf:[0xe2b81c,0x6f7f3c,0x5f7038],ground:[0x8c8a58,0x9c9664],mix:.4,cloud:.18,sun:.86,fog:.55,birds:.4,bugs:0,fall:'petal',petal:[0xe8c42c],rate:.2,sky:0x2a72c8}),
  // The high Himalaya.
  Q('apricot','himalaya','Apricot spring','Blossom in the villages, streams running hard with snowmelt.',{leaf:[0xf6dfe4,0xf2c8d2,0xfaf0f0],tex:'blossom',ground:[0xa08c6c,0xb8a686],mix:.3,wet:.2,cloud:.4,fall:'petal',petal:[0xfae6ea],rate:.4,birds:.6,bugs:0,sky:0x2a66b8}),
  Q('ladsummer','himalaya','Open-road summer','Dry gold slopes, stacked white cloud and a sky close to black-blue.',{leaf:[0x6f8f3a,0x84a044],ground:[0xa88f68,0xbfa67c],mix:.4,cloud:.42,sun:1.2,fog:.6,grip:.98,birds:.2,bugs:0,sky:0x123f8f}),
  Q('ladautumn','himalaya','Poplar gold','Poplars and willows turn yellow along the river below.',{leaf:[0xe8b81c,0xf0c838,0xd89a18],ground:[0x98805c,0xac946e],mix:.35,cloud:.16,sun:1.04,fog:.55,fall:'leaf',petal:[0xecc030],rate:.4,birds:.1,bugs:0,sky:0x1a4ea6}),
  Q('ladwinter','himalaya','Deep winter','The pass at minus twenty: packed snow, blown powder, blue shadows.',{leaf:[0x6a5c4c,0x7a6a58],thin:.35,ground:[0xe6edf2,0xf6f9fb],mix:1,wet:.2,snow:1,cloud:.34,fog:1,haze:0xd9e3ec,sun:.92,grip:.56,birds:0,bugs:0,sky:0x2a62ae}),
  // Southern India has two rains a year.
  Q('nemonsoon','south','North-east monsoon','October to December brings Tamil Nadu its real rain: warm, grey and heavy.',{leaf:[0x37702c,0x458034],ground:[0x4a7834,0x668c40],mix:.6,wet:.85,rain:.8,fog:1.7,cloud:.96,sun:.4,haze:0xa3adb0,grip:.82,birds:.1,bugs:.5,sky:0x65737f}),
  Q('jacaranda','south','Hill-station April','Jacarandas in violet flower over bright new tea.',{leaf:[0x9a7fd0,0xb09ae0,0x8468c0],tex:'blossom',ground:[0x5d8f34,0x78a63e],mix:.5,cloud:.4,fog:.9,sun:1.02,fall:'petal',petal:[0xa88fdc,0x9378cc],rate:.6,birds:.9,sky:0x4c8ace}),
  Q('valisa','south','Valley in flower','November: niger fields turn the valley floor yellow under morning mist.',{leaf:[0x568a34,0x6a9a3c],ground:[0x8f9a34,0xd6b81c],mix:.7,wet:.12,cloud:.3,fog:1.7,haze:0xe2dcc6,sun:.96,flowers:[0xf2c81c,0xe8b810],bloom:1,birds:.7,sky:0x3f84c8}),
  // The Rann of Kutch.
  Q('flooded','salt','Flooded Rann','The monsoon sea lies ankle-deep over the salt and doubles the sky.',{ground:[0x9fb0b8,0xb4c2c8],mix:.8,wet:1,rain:.1,cloud:.7,fog:1.3,haze:0xc6d2d8,sun:.8,grip:.74,flood:1,birds:.6,bugs:0,sky:0x5a8cb8}),
  Q('saltsummer','salt','Forty-eight degrees','Heat shimmer, dust devils and a horizon that will not hold still.',{ground:[0xe8dcc0,0xf2e8d0],mix:.6,cloud:.04,sun:1.3,fog:1.9,haze:0xeadcc0,grip:.97,fall:'dust',rate:.7,birds:0,bugs:0,sky:0x86a8c4}),
  // Central Texas.
  Q('bluebonnet','texas','Bluebonnet spring','Roadsides solid with blue and paintbrush red.',{leaf:[0x7fa63e,0x92b44a],ground:[0x7f9a44,0x93a850],mix:.6,cloud:.4,flowers:[0x3f4fc4,0x5566d8,0xe04a2a],bloom:1,birds:.9,bugs:.3,sky:0x4a8cd4}),
  Q('drysummer','texas','Drought summer','Cracked earth, bleached grass and thunderheads that never break.',{leaf:[0x7f7f3c,0x8f8a44],thin:.7,ground:[0xc0a466,0xd0b678],mix:.8,cloud:.3,sun:1.26,fog:1,bugs:1,birds:.1,fall:'dust',rate:.35,grip:.98,sky:0x5a94cc}),
  Q('norther','texas','Blue norther','A cold front: brown pasture, bare mesquite, hard dry air.',{leaf:[0x7a6a4a,0x8a7a58],thin:.4,ground:[0x9a8250,0xac9260],mix:.75,cloud:.1,sun:.9,fog:.5,birds:.2,bugs:0,grip:.96,sky:0x2468c0}),
  // The Bass Strait coast.
  Q('ausummer','australia','Dry summer','Gold grass, dark cypress windbreaks and a north wind off the land.',{leaf:[0x5f7038,0x6f7a40],ground:[0xc2a860,0xd0b870],mix:.8,cloud:.18,sun:1.2,fog:.6,bugs:.7,birds:.5,sky:0x1f6ecb}),
  Q('auautumn','australia','Still autumn','Glassy bays, long shadows and the best grip of the year.',{leaf:[0x6f7a3c,0x7d8444],ground:[0x9a9450,0xaaa25c],mix:.5,cloud:.36,sun:1,fog:.8,grip:1.02,birds:.6,sky:0x3a80cc}),
  Q('auwinter','australia','Southerly winter','Squalls straight off Bass Strait, green paddocks and white water.',{leaf:[0x3f5f30,0x4c6a36],ground:[0x4f8a34,0x629a3e],mix:.75,wet:.9,rain:.7,cloud:.95,fog:1.6,sun:.42,haze:0xa9b4ba,grip:.82,birds:.3,bugs:0,sky:0x6c7c8a}),
  // Tokyo's dry, clear winter.
  Q('fuyubare','japan','Fuyubare – clear winter','Dry north wind, sharp city lights and Fuji on the horizon.',{leaf:[0x7a6a50,0x8a785c],thin:.45,ground:[0x7a7450,0x8a8058],mix:.5,cloud:.06,sun:.92,fog:.45,birds:.2,bugs:0,grip:.98,sky:0x2a6cc0})
]
export const seasonById=id=>seasons.find(s=>s.id===id)||seasons[0]
// The seasons each place really has, in calendar order.
const local={
  tokyo:['sakura','tsuyu','natsu','koyo','fuyubare'],akagane:['sakura','tsuyu','natsu','koyo','fuyu'],nilgiri:['jacaranda','varsha','nemonsoon','hemant'],araku:['grishma','varsha','sharad','valisa'],ladakh:['apricot','ladsummer','ladautumn','ladwinter'],
  deccan:['vasanta','grishma','varsha','sharad','hemant','shishira'],hussain:['vasanta','grishma','varsha','sharad','hemant'],coromandel:['grishma','nemonsoon','hemant'],rann:['saltsummer','flooded'],
  quarter:['bluebonnet','drysummer','norther'],aerodrome:['spring','summer','autumn','bare'],sarre:['spring','summer','autumn','bare'],saxony:['spring','summer','autumn','winter'],eifel:['spring','summer','autumn','winter'],lombardy:['spring','summer','autumn','padana'],azur:['spring','riviera','mistral'],stella:['meltwater','summer','larch','winter'],cape:['ausummer','auautumn','auwinter']
}
export function seasonsFor(def){
  let l=local[def.id];if(!l){const {lat=45,lon=0}=def;l=lat>30&&lat<46&&lon>129&&lon<146?local.akagane:lat>30&&lat<37&&lon>74&&lon<80?local.ladakh:lat>6&&lat<33&&lon>68&&lon<98?local.deccan:lat<-10&&lon>110?local.cape:['spring','summer','autumn',Math.abs(lat)>42?'winter':'bare']}
  return [seasons[0],...l.map(seasonById)]
}
// A saved season only applies where that season exists.
export const seasonFor=(def,id)=>seasonsFor(def).some(s=>s.id===id)?id:'clear'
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
