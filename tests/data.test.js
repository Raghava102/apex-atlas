import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles,classes,derive,measure,cleanTune,torqueShape,bestForce,airPower,RHO} from '../src/sim/vehicles.js'
import {tracks,modesFor,modes} from '../src/sim/tracks.js'
import {buildTrack,place,project,nearestDistance,speedProfile} from '../src/sim/track.js'
import {sanitize,defaults,fmt} from '../src/store.js'

test('roster covers all five requested classes with unique original names',()=>{
  assert.equal(vehicles.length,20);for(const c of ['jdm','super','hyper','formula','bike']){assert.ok(classes[c]);assert.ok(vehicles.filter(v=>v.cls===c).length>=3,c)}
  assert.equal(new Set(vehicles.map(v=>v.id)).size,20);assert.equal(new Set(vehicles.map(v=>v.name)).size,20)
  const real=/toyota|nissan|honda|mazda|subaru|mitsubishi|ferrari|lamborghini|mclaren|porsche|bugatti|koenigsegg|pagani|rimac|mercedes|red bull|ducati|yamaha|suzuki|kawasaki|ktm|aprilia|skyline|supra/i
  for(const v of vehicles)assert.ok(!real.test(v.name+v.note+v.engine),v.name)
})
test('specifications are plausible for each class',()=>{
  const lim={jdm:[200,300,3,6.5],super:[295,350,2.7,4],hyper:[315,480,2,3.3],formula:[320,375,2.2,3],bike:[270,365,2.2,3.2]}
  for(const v of vehicles){const m=measure(derive(v)),[a,b,c,d]=lim[v.cls];assert.ok(m.top>=a&&m.top<=b,`${v.name} top ${m.top}`);assert.ok(m.to100>=c&&m.to100<=d,`${v.name} 0-100 ${m.to100}`);assert.ok(m.stop>15&&m.stop<45)}
})
test('no two vehicles share the same performance',()=>{const k=vehicles.map(v=>{const m=measure(derive(v));return [m.top.toFixed(0),m.to100.toFixed(2),v.kg,m.latG200.toFixed(2)].join()});assert.equal(new Set(k).size,20)})
test('gears descend and torque stays in range',()=>{for(const v of vehicles){const d=derive(v);assert.equal(d.ratios.length,v.gears);for(let i=1;i<d.ratios.length;i++)assert.ok(d.ratios[i]<d.ratios[i-1]);for(let x=0;x<=1.2;x+=.05){const q=torqueShape(v.curve,x);assert.ok(q>=0&&q<=1.0001)}}})
test('each tuning option changes the car in the promised direction',()=>{for(const v of vehicles){const m=t=>measure(derive(v,t)),b=m({});assert.ok(m({engine:1}).hp>b.hp);assert.ok(m({tyre:2}).latG200>b.latG200&&m({tyre:0}).latG200<b.latG200);if(v.cls!=='bike')assert.ok(m({tyre:2}).stop<b.stop&&m({tyre:0}).stop>b.stop);assert.ok(m({aero:1}).latG200>b.latG200&&derive(v,{aero:-1}).cda<derive(v).cda);assert.ok(derive(v,{final:1.15}).ratios[0]>derive(v).ratios[0]);if(!v.race)assert.ok(derive(v,{weight:2}).kg<v.kg)}})
test('tuning input is clamped, including hostile values',()=>{for(const v of vehicles)for(const bad of [NaN,Infinity,-1e9,1e9,'x',null,{}]){const t=cleanTune(v,{engine:bad,weight:bad,tyre:bad,aero:bad,final:bad,bias:bad,balance:bad}),d=derive(v,t);assert.ok(Object.values(t).every(Number.isFinite));assert.ok(d.kg>0&&d.mu>0&&d.kw<=v.kw*1.26)}})
test('thin air costs engines power but not electric motors',()=>{const r=.74*RHO;assert.ok(airPower('na',r)<.76);assert.ok(airPower('turbo',r)>airPower('na',r));assert.equal(airPower('ev',r),1);const d=derive(vehicles.find(v=>v.id==='vespera'));assert.ok(bestForce(d,40,r)<bestForce(d,40)*.78)})

test('all requested kinds of map exist',()=>{
  const has=(f,n=1)=>assert.ok(tracks.filter(f).length>=n);has(t=>t.id==='tokyo'&&t.time>20&&t.type==='road');has(t=>t.type==='endurance');has(t=>t.place.includes('India')&&t.type==='road',3);has(t=>t.place.includes('India')&&(t.type==='circuit'||t.type==='street'),3);has(t=>t.type==='drag',2);has(t=>t.type==='speed',2);assert.ok(new Set(tracks.map(t=>t.place.split(', ').pop())).size>=7);assert.equal(tracks.length,18)
  for(const t of tracks)for(const m of modesFor(t))assert.ok(modes[m])
})
for(const def of tracks)test(`route is realistic: ${def.name}`,()=>{
  const t=buildTrack(def),road=def.type==='road'
  assert.ok(def.width>=(road?6.5:9),'width');if(def.len)assert.ok(Math.abs(t.len-def.len)<def.len*.01,'length')
  assert.ok(t.minR>=(road?12.5:18),`radius ${t.minR}`);assert.ok(t.maxG<=(road?.1:.12),`gradient ${t.maxG}`)
  for(let i=0;i<t.n;i++){assert.ok(Number.isFinite(t.x[i]+t.y[i]+t.z[i]+t.k[i]+t.g[i]));assert.ok(Math.abs(t.line[i])<=t.half-.9||t.half<2.4,'line on road')}
  if(t.closed){assert.ok(Math.hypot(t.x[0]-t.x[t.n-1],t.z[0]-t.z[t.n-1])<t.ds*1.6,'closed');assert.ok(Math.abs(t.y[0]-t.y[t.n-1])<1)}
  if(t.closed||road)for(let i=0;i<t.n;i+=2)for(let j=i+16;j<t.n;j+=2){if(t.closed&&t.n-j+i<16)continue;const q=Math.hypot(t.x[i]-t.x[j],t.z[i]-t.z[j]);assert.ok(q>=def.width+2*def.run+.5,`overlap at ${i}/${j}`)}
  if(!t.closed){assert.ok(t.finish>t.start+300&&t.finish<t.len);assert.ok(def.surface&&def.safety&&def.about)}
  assert.ok(def.time>=0&&def.time<24)
})
test('downhill is the exact reverse of uphill',()=>{for(const def of tracks.filter(t=>t.type==='road')){const a=buildTrack(def),b=buildTrack(def,true);assert.ok(Math.abs(a.len-b.len)<.5);assert.ok(a.y[a.n-1]>a.y[0]+30&&b.y[b.n-1]<b.y[0]-30);assert.ok(Math.abs(a.gain-b.drop)<.01);assert.ok(Math.abs(a.x[0]-b.x[b.n-1])<1e-6)}})
test('facts stated in route descriptions are true',()=>{
  const st=t=>{let b=0,c=0;for(let i=0;i<2*t.n;i++){Math.abs(t.k[i%t.n])<1/700?c+=t.ds:c=0;b=Math.max(b,c)}return b},g=id=>buildTrack(tracks.find(t=>t.id===id))
  assert.equal(g('nilgiri').corners.filter(c=>c.angle>2.3).length,36);assert.equal(g('stella').corners.filter(c=>c.angle>2.3).length,20);assert.ok(g('akagane').corners.filter(c=>c.angle>2.3).length>=5)
  const d=g('deccan');assert.ok(st(d)>1000&&st(d)<1300,'deccan '+st(d));assert.ok(Math.max(...d.y)-Math.min(...d.y)>18);assert.ok(g('ladakh').rho/1.225<.61);assert.ok(Math.max(...g('eifel').y)-Math.min(...g('eifel').y)>140);assert.ok(Math.max(...g('azur').y)-Math.min(...g('azur').y)>38)
})
test('placing then projecting a point returns the same coordinates',()=>{for(const def of tracks){const t=buildTrack(def);for(let q=0;q<60;q++){const s=t.len*(.02+.95*q/60),n=(q%7-3)/3*(t.half-.5),p=place(t,s,n),r=project(t,p.x,p.z,p.i);assert.ok(Math.abs(r.n-n)<.35,`${def.id} n ${n} ${r.n}`);let e=Math.abs(r.s-s);if(t.closed)e=Math.min(e,t.len-e);assert.ok(e<1.6,`${def.id} s ${e}`);assert.ok(nearestDistance(t,p.x,p.z)[0]<=Math.abs(n)+2.5)}}})
test('speed profile is finite, positive and slower with less grip',()=>{const t=buildTrack(tracks[1]);for(const v of vehicles){const a=speedProfile(t,derive(v)),b=speedProfile(t,derive(v),.7);assert.ok(a.v.every(x=>x>0&&x<=150));assert.ok(b.time>a.time)}})

test('damaged or hostile saves fall back safely',()=>{
  for(const bad of [null,5,'x',[],{veh:'__proto__',track:'nope',mode:9,tunes:{kaida:{engine:99,aero:'<b>'}},colors:{kaida:'"><img onerror=1>'},best:{'<img>|a|b':{v:1},'araku|trial|kaida':{v:'9'}},settings:{quality:9,volume:7,units:'<b>'}}]){const d=sanitize(bad);assert.ok(vehicles.some(v=>v.id===d.veh));assert.ok(tracks.some(t=>t.id===d.track));assert.deepEqual(d.settings,defaults().settings);assert.equal(Object.keys(d.best).length,0);assert.ok(!JSON.stringify(d).includes('<'))}
  const ok=defaults();ok.best['araku-r|trial|kaida']={v:201.5,m:'gold'};ok.track='sarre';ok.mode='endurance';assert.deepEqual(sanitize(JSON.parse(JSON.stringify(ok))),ok)
})
test('times are formatted correctly at the minute boundary',()=>{assert.equal(fmt(0),'0:00.000');assert.equal(fmt(59.9996),'1:00.000');assert.equal(fmt(125.4),'2:05.400');assert.equal(fmt(null),'–');assert.equal(fmt(undefined),'–')})
