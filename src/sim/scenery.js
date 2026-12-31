import {rng,seedOf,place,nearestDistance,clamp} from './track.js'
const {hypot,floor,abs,min,max,atan2,sin,cos,PI,round}=Math
// What stands beside each road, taken from how the real place looks.
//   line: something repeated along the road       every: metres between
//   solo: one landmark at a fraction of the road   field: scattered over the land
// n is the distance from the road edge. foot is the solid base, [width, length].
export const foot={
  tokyo_sign:0,soundwall:0,lattice:[13,13],wheel:[26,9],crane:[16,12],pylon:[10,10],billboard:[1.4,9],vending:[1.1,3.2],torii:0,lantern:[.7,.7],slopeframe:0,snowpole:0,minka:[9,12],teahouse:[8,11],
  tea:0,chai:[4.6,3.4],hut:[5.4,7.4],temple:[7,7],milestone:[.5,.4],bus:[2.5,10.6],auto:[1.5,2.7],lorry:[2.5,8.6],flags:0,stupa:[5.4,5.4],brosign:[.4,3.4],whitestones:0,mani:[1.4,7],tentcamp:[5,5],yurt:[6,6],
  stand:[14,46],wingstand:[24,86],pits:[13,64],bridge:0,tyrewall:0,marshal:[2.6,2.6],camp:0,flagrow:0,screen:[2,10],ferris:[24,8],medical:[8,14],tower:[8,8],
  buddha:0,domes:[26,40],clock:[7,7],flats:[14,18],shops:[7,22],statuebase:0,
  hangar:[42,34],control:[9,9],windsock:0,rape:0,hedge:0,barn:[12,24],church:[9,20],farmhouse:[8,13],bales:[1.6,1.6],pump:[3.4,3.4],watertower:[8,8],pylonline:[5,5],
  salt:0,salttent:[4.4,4.4],mudhut:[5.4,5.4],camel:0,
  castle:[22,22],timber:[9,12],heather:0,graffiti:0,gantry:0,banking:0,oldstand:[10,40],
  villa:[11,14],terrace:[10,13],yacht:0,awning:[3,4],cypress:[1.6,1.6],balustrade:0,hotel:[13,26],
  stonewall:0,chalet:[9,12],alphut:[5.4,8],chapel:[5.4,10],cow:0,snowbank:0,
  sheep:0,lighthouse:[7,7],windbreak:0,fence:0,gull:0
}
const R0={
  tokyo:{line:[{k:'tokyo_sign',every:620,at:180},{k:'soundwall',every:0},{k:'billboard',every:240,n:[16,34],up:9}],solo:[{k:'lattice',f:.42,n:150,side:1},{k:'wheel',f:.13,n:95,side:-1},{k:'wheel',f:.75,n:130,side:1},{k:'crane',f:.04,n:80,side:-1},{k:'crane',f:.07,n:95,side:-1},{k:'crane',f:.1,n:78,side:-1},{k:'pylon',f:.24,n:9,side:1},{k:'pylon',f:.24,n:9,side:-1}]},
  akagane:{line:[{k:'snowpole',every:36,n:[.35,.35],both:1},{k:'lantern',every:420,n:[3,5]},{k:'vending',every:900,n:[2.6,3]}],solo:[{k:'torii',f:.5,n:9,side:1},{k:'teahouse',f:.12,n:9,side:-1},{k:'minka',f:.2,n:16,side:1},{k:'minka',f:.23,n:22,side:1},{k:'minka',f:.86,n:12,side:-1},{k:'teahouse',f:.93,n:10,side:1}],frame:1},
  nilgiri:{line:[{k:'chai',every:900,n:[3.2,4.2]},{k:'milestone',every:1000,n:[1,1.2]},{k:'hut',every:520,n:[9,34]}],solo:[{k:'temple',f:.31,n:10,side:1},{k:'bus',f:.09,n:1.9,side:1},{k:'lorry',f:.64,n:1.9,side:-1}],field:[{k:'tea',count:15000,n:[4,82]}]},
  araku:{line:[{k:'chai',every:1100,n:[3.2,4.4]},{k:'milestone',every:1000,n:[1,1.2]},{k:'hut',every:560,n:[8,40]}],solo:[{k:'temple',f:.55,n:10,side:-1},{k:'auto',f:.2,n:1.6,side:1},{k:'auto',f:.205,n:1.6,side:1},{k:'lorry',f:.44,n:1.9,side:1}],field:[{k:'tea',count:3600,n:[5,50],coffee:1}]},
  ladakh:{line:[{k:'brosign',every:640,n:[1.6,2]},{k:'flags',every:830,at:300},{k:'mani',every:1400,n:[4,6]},{k:'milestone',every:1000,n:[1,1.2]}],solo:[{k:'stupa',f:.1,n:9,side:1},{k:'stupa',f:.105,n:11,side:1},{k:'stupa',f:.11,n:10,side:1},{k:'tentcamp',f:.5,n:10,side:-1},{k:'tentcamp',f:.504,n:12,side:-1},{k:'stupa',f:.955,n:7,side:1},{k:'lorry',f:.52,n:1.8,side:1},{k:'lorry',f:.525,n:1.8,side:1}]},
  deccan:{solo:[{k:'wingstand',f:.015,n:16,side:-1},{k:'pits',f:.012,n:13,side:1},{k:'tower',f:.03,n:16,side:1},{k:'wingstand',f:.17,n:18,side:1},{k:'stand',f:.42,n:14,side:1},{k:'stand',f:.6,n:14,side:-1},{k:'screen',f:.2,n:12,side:-1},{k:'bridge',f:.93}],line:[{k:'marshal',every:420,n:[1.2,1.4],both:0},{k:'flagrow',every:300,n:[3,3]}],field:[{k:'flats',count:46,n:[330,700],far:1,h:3.4},{k:'bales',count:60,n:[20,240]}]},
  coromandel:{solo:[{k:'stand',f:.02,n:13,side:-1},{k:'pits',f:.015,n:12,side:1},{k:'watertower',f:.3,n:40,side:-1},{k:'stand',f:.35,n:13,side:1},{k:'temple',f:.62,n:70,side:-1},{k:'bridge',f:.9}],line:[{k:'marshal',every:380,n:[1.2,1.4]},{k:'flagrow',every:340,n:[3,3]}],field:[{k:'hut',count:16,n:[60,300]},{k:'windbreak',count:0,n:[0,0]}]},
  hussain:{solo:[{k:'domes',f:.1,n:40,side:1},{k:'clock',f:.55,n:14,side:1},{k:'domes',f:.72,n:60,side:1},{k:'screen',f:.05,n:8,side:-1},{k:'stand',f:.02,n:10,side:-1},{k:'bridge',f:.5}],line:[{k:'flagrow',every:120,n:[1.6,1.6]},{k:'auto',every:210,n:[5,8]},{k:'shops',every:150,n:[9,12]}],centre:'buddha'},
  quarter:{solo:[{k:'tower',f:.034,n:14,side:1},{k:'stand',f:.08,n:12,side:1},{k:'stand',f:.115,n:12,side:1},{k:'stand',f:.15,n:12,side:1},{k:'stand',f:.08,n:12,side:-1},{k:'stand',f:.115,n:12,side:-1},{k:'screen',f:.33,n:16,side:1},{k:'watertower',f:.2,n:130,side:-1},{k:'pump',f:.42,n:90,side:1},{k:'barn',f:.55,n:120,side:-1}],line:[{k:'flagrow',every:80,n:[4,4]},{k:'billboard',every:260,n:[30,60]},{k:'fence',every:0,n:[60,60]}],field:[{k:'camp',count:46,n:[40,85],f:[0,.3]},{k:'bales',count:60,n:[70,260]}]},
  aerodrome:{solo:[{k:'control',f:.07,n:60,side:1},{k:'hangar',f:.12,n:90,side:1},{k:'hangar',f:.15,n:90,side:1},{k:'hangar',f:.2,n:110,side:1},{k:'windsock',f:.1,n:30,side:-1},{k:'windsock',f:.6,n:30,side:1},{k:'church',f:.5,n:260,side:-1},{k:'farmhouse',f:.3,n:210,side:-1},{k:'barn',f:.32,n:230,side:-1}],field:[{k:'bales',count:40,n:[60,125]}]},
  sarre:{solo:[{k:'pits',f:.006,n:12,side:-1},{k:'wingstand',f:.008,n:16,side:1},{k:'ferris',f:.03,n:60,side:1},{k:'bridge',f:.024,arch:1},{k:'stand',f:.05,n:13,side:1},{k:'tower',f:.012,n:14,side:-1},{k:'barn',f:.34,n:60,side:1},{k:'farmhouse',f:.3,n:30,side:-1},{k:'farmhouse',f:.42,n:34,side:1},{k:'stand',f:.55,n:13,side:1},{k:'church',f:.62,n:190,side:1},{k:'bridge',f:.93}],line:[{k:'marshal',every:520,n:[1.2,1.4]},{k:'flagrow',every:700,n:[3,3]}],field:[{k:'camp',count:130,n:[26,90],f:[0,.14]},{k:'bales',count:120,n:[40,260]}]},
  eifel:{solo:[{k:'castle',f:.965,n:150,side:1,hill:46},{k:'pits',f:.006,n:9,side:1},{k:'oldstand',f:.01,n:9,side:-1},{k:'timber',f:.2,n:30,side:1},{k:'timber',f:.205,n:42,side:1},{k:'timber',f:.21,n:33,side:1},{k:'church',f:.215,n:58,side:1},{k:'timber',f:.44,n:26,side:-1},{k:'timber',f:.445,n:36,side:-1},{k:'bridge',f:.08},{k:'bridge',f:.52}],line:[{k:'marshal',every:560,n:[1.1,1.3]},{k:'graffiti',every:140,at:60},{k:'camp',every:420,n:[6,10]}]},
  saxony:{line:[{k:'gantry',every:900,at:300},{k:'pylonline',every:260,n:[70,70],side:1}],solo:[{k:'control',f:.012,n:16,side:1},{k:'hangar',f:.02,n:44,side:1},{k:'watertower',f:.4,n:60,side:-1}],field:[{k:'heather',count:3600,n:[2,46]}]},
  azur:{solo:[{k:'hotel',f:.1,n:12,side:1},{k:'domes',f:.24,n:26,side:1},{k:'clock',f:.32,n:12,side:1},{k:'stand',f:.01,n:9,side:1},{k:'stand',f:.62,n:9,side:1},{k:'screen',f:.7,n:9,side:1},{k:'bridge',f:.97}],line:[{k:'awning',every:46,n:[2.6,3.4]},{k:'cypress',every:60,n:[2.4,5]}],field:[{k:'yacht',count:70,sea:1},{k:'villa',count:60,n:[24,200]}]},
  lombardy:{solo:[{k:'banking',f:.3,n:26,side:1},{k:'pits',f:.006,n:12,side:-1},{k:'wingstand',f:.008,n:16,side:1},{k:'oldstand',f:.13,n:14,side:1},{k:'stand',f:.45,n:14,side:-1},{k:'stand',f:.94,n:14,side:1},{k:'villa',f:.55,n:120,side:1},{k:'bridge',f:.42},{k:'screen',f:.03,n:12,side:-1}],line:[{k:'marshal',every:440,n:[1.2,1.4]},{k:'flagrow',every:260,n:[3,3]}]},
  stella:{line:[{k:'stonewall',every:0},{k:'milestone',every:1000,n:[1,1.2]},{k:'alphut',every:900,n:[10,40]},{k:'snowpole',every:44,n:[.5,.5],both:1}],solo:[{k:'hotel',f:.985,n:12,side:1},{k:'chalet',f:.96,n:12,side:-1},{k:'chapel',f:.9,n:24,side:-1},{k:'chalet',f:.03,n:12,side:1},{k:'chalet',f:.05,n:15,side:-1},{k:'hotel',f:.5,n:13,side:1}],field:[{k:'cow',count:90,n:[7,70]}]},
  cape:{solo:[{k:'pits',f:.01,n:13,side:1},{k:'stand',f:.015,n:14,side:-1},{k:'lighthouse',f:.52,n:120,side:-1},{k:'farmhouse',f:.7,n:130,side:1},{k:'barn',f:.72,n:150,side:1},{k:'watertower',f:.75,n:170,side:1},{k:'bridge',f:.96}],line:[{k:'marshal',every:420,n:[1.2,1.4]},{k:'fence',every:0,n:[34,34]}],field:[{k:'sheep',count:170,n:[40,260]},{k:'bales',count:40,n:[40,200]}]},
  rann:{line:[{k:'flagrow',every:260,n:[70,70]}],solo:[{k:'control',f:.005,n:110,side:1},{k:'mudhut',f:.02,n:130,side:-1},{k:'mudhut',f:.021,n:142,side:-1},{k:'mudhut',f:.0225,n:128,side:-1},{k:'mudhut',f:.32,n:190,side:1},{k:'mudhut',f:.3212,n:200,side:1}],field:[{k:'salttent',count:64,n:[120,190],f:[0,.05]},{k:'salttent',count:40,n:[130,200],f:[.7,.74]},{k:'camel',count:46,n:[104,260]}]}
}
export const recipe=id=>R0[id]
export function scenery(land){
  const t=land.t,r=R0[t.id],o=[];if(!r||land.dem)return o;const R=rng(seedOf(t.id)+9090),W=t.half+t.run,out=(e)=>e.x<land.x0+30||e.x>land.x1-30||e.z<land.z0+30||e.z>land.z1-30
  const add=(k,s,side,n,q={})=>{
    const f=foot[k],F=f?hypot(f[0],f[1])/2:0,d=W+n+(f?max(f[0],f[1]*0)/2:0),p=place(t,((s%t.len)+t.len)%t.len,side*d);if(out(p)&&!q.sea)return null;const near=nearestDistance(t,p.x,p.z,F>30?2:1)[0];if(near<W+(f?min(F,f[0]/2+.6):0)+min(n,.3)-.2&&n>0)return null
    const g=f?land.slope(p.x,p.z):[0,0],sl=hypot(g[0],g[1]);if(f&&sl>(F<4?.45:F<9?.34:.4)*(q.easy?1.7:1))return null;if(land.water!==null&&land.height(p.x,p.z)<land.water+1.2&&!q.sea)return null
    if(F>.6&&o.some(e=>e.F>.6&&!e.over&&hypot(e.x-p.x,e.z-p.z)<(e.F+F)*.86))return null;if(F>1.5&&land.buildings.length){if(q.solo)land.buildings=land.buildings.filter(b=>hypot(b.x-p.x,b.z-p.z)>=hypot(b.w,b.l)/2+F+1);else if(land.buildings.some(b=>hypot(b.x-p.x,b.z-p.z)<hypot(b.w,b.l)/2+F))return null}
    // Sit on the lowest corner so no wall ever hangs in the air.
    let y=land.height(p.x,p.z);const yaw=atan2(-side*cos(p.yaw),side*sin(p.yaw))+(q.turn||0);if(f){let lo=1/0,hi=-1/0;for(const a of [-1,1])for(const b of [-1,1]){const w=b*f[1]/2,l=a*f[0]/2,h=land.height(p.x+cos(yaw)*w+sin(yaw)*l,p.z-sin(yaw)*w+cos(yaw)*l);lo=min(lo,h);hi=max(hi,h)}if(hi-lo>(F<9?2.4:7)*(q.easy?2:1))return null;y=hi-.05;q.sink=hi-lo+.6}
    const e={k,x:p.x,z:p.z,y:y+(q.hill||0),yaw,s,side,i:p.i,F,r:R(),r2:R(),r3:R(),...q};o.push(e);return e}
  for(const q of r.solo||[]){if(q.k==='bridge'||q.k==='gantry'||q.k==='torii'&&0){const p=place(t,q.f*t.len,0);o.push({k:q.k,x:p.x,y:p.y,z:p.z,yaw:p.yaw,i:p.i,F:0,over:1,arch:q.arch,r:R(),r2:R(),r3:R()});continue}for(let k=0;k<24;k++){const s=q.f*t.len+(k?(R()-.5)*k*14:0),e=add(q.k,s,k%6<4?q.side:-q.side,q.n+k*(q.n>40?3:.8),{hill:0,solo:1,easy:k>11});if(e){if(q.hill)e.y+=q.hill,e.hill=q.hill;break}}}
  for(const q of r.line||[]){if(!q.every){o.push({k:q.k,strip:1,n:q.n?.[0]||0,F:0,x:t.x[0],z:t.z[0],y:0,i:0});continue}
    for(let s=(q.at??q.every*.4)+(q.at?0:R()*q.every*.4);s<t.len-15;s+=q.every*(q.at||q.every<70?1:.75+R()*.5)){if(['tokyo_sign','flags','gantry'].includes(q.k)){const p=place(t,s,0);o.push({k:q.k,x:p.x,y:p.y,z:p.z,yaw:p.yaw,i:p.i,F:0,over:1,r:R(),r2:R(),r3:R()});continue}if(q.k==='graffiti'){const p=place(t,s,(R()-.5)*t.half);o.push({k:q.k,x:p.x,y:p.y,z:p.z,yaw:p.yaw,g:p.g,bank:p.bank,i:p.i,F:0,r:R(),r2:R(),r3:R()});continue}
      for(const side of q.both?[1,-1]:[q.side||(q.k==='milestone'||q.k==='brosign'?land.th.side:R()<.5?1:-1)]){const n=q.n[0]+R()*(q.n[1]-q.n[0]);add(q.k,s,side,n,{up:q.up})||(q.both||add(q.k,s+9,-side,n,{up:q.up}))}}}
  for(const q of r.field||[]){const [a,b]=q.n||[0,0],F=q.f||[0,1];if(q.k==='tea'){rows(land,o,q,R);continue}for(let i=0;i<q.count;i++){
    if(q.sea){for(let k=0;k<30;k++){const x=land.x0+R()*(land.x1-land.x0),z=land.z0+R()*(land.z1-land.z0);if(land.water===null||land.height(x,z)>land.water-1.6)continue;o.push({k:q.k,x,z,y:land.water,yaw:R()*6.28,F:0,i:0,r:R(),r2:R(),r3:R()});break}continue}
    let s=(F[0]+(F[1]-F[0])*R())*t.len,side=R()<.5?1:-1,n=a+R()*(b-a),turn=(R()-.5)*(q.far?3:.5)
    if(q.row){s=i/q.count*t.len;side=i&1?1:-1;n=a;turn=0}if(q.patch){const p=place(t,s,side*(W+n));if(land.n(p.x*.0028+3,p.z*.0028)<.5||nearestDistance(t,p.x,p.z)[0]<W+60)continue}
    if(q.k==='heather'){n=a+(b-a)*R()**2;const p=place(t,s,side*(W+n));if(land.n(p.x*.03,p.z*.03)<.5)continue}
    add(q.k,s,side,n,{turn,h:q.h})}}
  if(land.th.look?.field&&land.th.look.crops!=='texas')hedges(land,o,R)
  if(r.centre){const x=(land.x0+land.x1)/2+60,z=(land.z0+land.z1)/2;o.push({k:r.centre,x,z,y:land.water??land.height(x,z),yaw:0,F:14,i:0,r:.5,r2:.5,r3:.5,clear:1})}
  return o
}
void clamp;void abs;void PI;void round

// Clipped rows that follow the contour, in blocks split by picking paths.
function rows(land,o,q,R){
  const t=land.t,W=t.half+t.run,[a,b]=q.n,cut=q.coffee?.6:.5,L=4.3,crop=land.crop=new Set();
  for(let s=20;s<t.len-20;s+=L){if(floor(s/L)%13===0)continue;for(const side of [1,-1])for(let n=a;n<b;n+=q.coffee?3.1:2.15){
    const p=place(t,s,side*(W+n));if(land.n(p.x*.0085+3,p.z*.0085+1)<cut||out(land,p)||land.open[p.i]>.3&&side===land.out[p.i])continue;if(nearestDistance(t,p.x,p.z)[0]<W+a-.6)continue
    const g=land.slope(p.x,p.z);if(hypot(g[0],g[1])>1||land.water!==null&&land.height(p.x,p.z)<land.water+2||o.some(e=>e.F>1&&hypot(e.x-p.x,e.z-p.z)<e.F+2.5))continue
    const c=floor(p.x/3)+','+floor(p.z/3);if(crop.has(c+(floor(p.x/1.5)%2)+(floor(p.z/1.5)%2)))continue;crop.add(c+(floor(p.x/1.5)%2)+(floor(p.z/1.5)%2));crop.add(c)
    o.push({k:'tea',x:p.x,y:land.height(p.x,p.z)-.12,z:p.z,yaw:p.yaw,i:p.i,F:0,r:R(),r2:R(),r3:R(),soft:1,sx:g[0],sz:g[1]})}}
}
const out=(land,p)=>p.x<land.x0+12||p.x>land.x1-12||p.z<land.z0+12||p.z>land.z1-12

// Hedgerows on the same field boundaries the ground is painted with.
function hedges(land,o,R){
  const t=land.t,F=land.th.look.field,H=F/1.35,D=1/(.95*.95+.31*.31),W=t.half+t.run,seen=new Set();
  const put=(u,v,yaw)=>{const x=(.95*u+.31*v)*D,z=(-.31*u+.95*v)*D;if(out(land,{x,z}))return;let d=1e9;for(let i=0;i<t.n;i+=4)d=min(d,hypot(t.x[i]-x,t.z[i]-z));if(d<W+26||d>330||land.water!==null&&land.height(x,z)<land.water+1.5||o.some(e=>e.F>1&&hypot(e.x-x,e.z-z)<e.F+5))return;const g=land.slope(x,z);if(hypot(g[0],g[1])>.4)return;o.push({k:'hedge',x,z,y:land.height(x,z)-.15,yaw,F:0,i:0,r:R(),r2:R(),r3:R()})};void seen
  const c=[[land.x0,land.z0],[land.x1,land.z0],[land.x0,land.z1],[land.x1,land.z1]].map(([x,z])=>[.95*x-.31*z,.31*x+.95*z]),u0=min(...c.map(q=>q[0])),u1=max(...c.map(q=>q[0])),v0=min(...c.map(q=>q[1])),v1=max(...c.map(q=>q[1])),A=atan2(.31,.95),S=11.5
  for(let j=floor(v0/H);j<=v1/H;j++){if(R()<.12)continue;for(let u=u0;u<u1;u+=S)if(land.n(u*.02,j*7.3)>.36)put(u,j*H,A)
    for(let i=floor(u0/F);i<=u1/F+1;i++){if(R()<.3)continue;for(let v=j*H+S/2;v<(j+1)*H;v+=S)put((i-.5*(((j%2)+2)%2))*F,v,A+PI/2)}}
}
