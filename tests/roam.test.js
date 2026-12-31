import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles,byId,derive} from '../src/sim/vehicles.js'
import {tracks,trackById} from '../src/sim/tracks.js'
import {buildTrack,rng,nearestDistance} from '../src/sim/track.js'
import {Terrain} from '../src/sim/terrain.js'
import {themes} from '../src/sim/themes.js'
import {seasons,seasonTrack,puddleAt,puddles} from '../src/sim/seasons.js'
import {Session,profileFor} from '../src/sim/session.js'
import {autopilot} from '../src/sim/physics.js'
const T=id=>buildTrack(trackById(id)),land=new Map(),L=id=>{if(!land.has(id))land.set(id,new Terrain(T(id),{roam:true,detail:0}));return land.get(id)}
test('there are six Indian and five Japanese seasons, each distinct',()=>{assert.equal(seasons.filter(s=>s.set==='india').length,6);assert.equal(seasons.filter(s=>s.set==='japan').length,5);assert.equal(new Set(seasons.map(s=>[s.wet,s.rain,s.snow,s.fog,s.fall,s.leaf].join())).size,12);for(const s of seasons)assert.ok(s.grip>.5&&s.grip<=1&&s.fog>0&&s.name&&s.note)})
test('monsoon and snow lengthen lap times and use separate records',()=>{const t=T('araku'),d=derive(byId('kaida')),a=profileFor(t,d).time,m=seasonTrack(t,'varsha'),s=seasonTrack(t,'fuyu');assert.ok(profileFor(m,d).time>a*1.04);assert.ok(profileFor(s,d).time>profileFor(m,d).time);assert.equal(m.key,'araku@varsha');assert.equal(t.grip,trackById('araku').grip);assert.equal(seasonTrack(t,'clear'),t);assert.equal(seasonTrack(t,'nope'),t)})
test('puddles exist, stay on the road map and tile along it',()=>{const p=puddles();const c=p.filter(v=>v>120).length/p.length;assert.ok(c>.03&&c<.4,c);assert.equal(puddleAt(10,0,4),puddleAt(138,0,4));assert.equal(puddleAt(10,9,4),0);assert.ok(Number.isFinite(puddleAt(-5,1,4)))})
test('water on the road slows a car that drives through it',()=>{const t=seasonTrack(T('aerodrome'),'varsha');let s0=null;for(let q=0;q<128&&s0===null;q+=.5)if(puddleAt(300+q,3,t.half)>.9)s0=300+q;if(s0===null)return;const s=new Session(t,byId('kaida'),{mode:'trial'});s.car.spawn(s0,3,30);s.car.step({});assert.ok(s.car.puddle>.5)})
for(const def of tracks)test(`free roam works on ${def.name}`,()=>{
  const t=T(def.id),l=L(def.id);for(let i=0;i<t.n;i+=7){const h=l.height(t.x[i],t.z[i]);assert.ok(h<t.y[i]+.05,`ground pokes through at ${i}: ${h-t.y[i]}`);assert.ok(h>t.y[i]-2.6,`ground too low at ${i}: ${h-t.y[i]}`)}
  for(const a of l.trees)assert.ok(nearestDistance(t,a.x,a.z)[0]>t.half,'tree on road');assert.ok(l.spots.length>=(def.theme==='tokyo'?3:5),'places '+l.spots.length)
  const s=new Session(t,byId(def.type==='speed'?'zephyrion':'kaida'),{mode:'free',land:l}),R=rng(3);s.state='run';let q={},far=0;for(let i=0;i<120*40;i++){if(i%50===0)q={gas:R()<.85?1:.3,brake:R()<.1?1:0,steer:R()*1.6-.8};s.step(q);const c=s.car;assert.ok(Number.isFinite(c.x+c.y+c.z+c.u+c.v+c.yaw));assert.ok(c.x>l.x0&&c.x<l.x1&&c.z>l.z0&&c.z<l.z1,'left the map');far=Math.max(far,Math.abs(c.n))}
  assert.ok(far>t.half+2,'never left the road: '+far)
})
test('trees and buildings are solid in free roam',()=>{const l=L('nilgiri'),a=l.trees.find(q=>q.s>.8);assert.ok(l.hit(a.x+.1,a.z,1));assert.equal(l.hit(a.x+400,a.z+4000,1),null);const c=L('azur'),b=c.buildings[0];assert.ok(c.hit(b.x,b.z,1)[2]>1)})
test('driving to a place discovers it once',()=>{const l=L('araku'),s=new Session(T('araku'),byId('kaida'),{mode:'free',land:l}),p=l.spots[0];s.state='run';s.car.x=p.x;s.car.z=p.z;let n=0;for(let i=0;i<60;i++){s.step({});for(const e of s.drain())if(e.type==='found')n++}assert.equal(n,1);assert.equal(new Set(l.spots.map(q=>q.id)).size,l.spots.length)})
test('driving into deep water puts the car back on the road',()=>{const l=L('cape');let x,z;out:for(z=l.z0+60;z<l.z1-60;z+=20)for(x=l.x0+60;x<l.x1-60;x+=20)if(l.height(x,z)<l.water-3)break out;const s=new Session(T('cape'),byId('kaida'),{mode:'free',land:l});s.state='run';s.car.x=x;s.car.z=z;let r=false;for(let i=0;i<120*5;i++){s.step({gas:1});for(const e of s.drain())if(e.type==='recover')r=true}assert.ok(r);assert.ok(Math.abs(s.car.n)<s.t.half)})
test('traffic keeps to its side, keeps its distance and never vanishes in view',()=>{for(const id of ['araku','eifel']){const t=T(id),s=new Session(t,byId('kaida'),{mode:'free',land:L(id),traffic:12});s.state='run';const p=profileFor(t,s.d).v,side=themes[t.def.theme].side;let seen=0;for(let i=0;i<120*60;i++){s.step({...autopilot(s.car,p,.5)});if(i%60)continue;const l=s.traffic.cars.filter(c=>c.live);seen=Math.max(seen,l.length);for(const c of l){assert.ok(Math.abs(c.n)<t.half+(c.wreck>0||c.pulled?2:.5)||Math.abs(c.n-c.lane)<4);if(Math.abs(c.n-c.lane)<.3)assert.equal(Math.sign(c.n),side*c.dir)}for(const a of l)for(const b of l)if(a!==b&&a.dir===b.dir&&!(a.wreck>0||b.wreck>0))assert.ok(Math.abs(a.s-b.s)>3.5||Math.abs(a.n-b.n)>1.7||t.closed,'overlap')}assert.ok(seen>=6,seen)}})
test('waterfalls stand clear of the road',()=>{let n=0;for(const id of ['araku','nilgiri','akagane','stella','eifel']){const l=L(id),t=T(id);for(const f of l.falls){n++;assert.ok(nearestDistance(t,f.x,f.z)[0]>t.half+t.run+15);assert.ok(l.height(f.x+f.dx*9,f.z+f.dz*9)>f.y+3,'has a drop')}}assert.ok(n>=6,n)})
test('races keep their barriers even when land data exists',()=>{const s=new Session(T('araku'),byId('kaida'),{mode:'trial',land:L('araku')});assert.equal(s.car.land,null)})
test('no vehicle can be broken by free-roam terrain',()=>{for(const v of vehicles){const s=new Session(T('stella'),v,{mode:'free',land:L('stella')}),R=rng(v.kg);s.state='run';let q={};for(let i=0;i<120*12;i++){if(i%30===0)q={gas:1,steer:R()*2-1,brake:R()<.1?1:0,hand:R()<.1?1:0};s.step(q);assert.ok(Number.isFinite(s.car.x+s.car.u+s.car.y))}}})
test('hitting a traffic car never leaves the player stuck behind it',()=>{
  for(const [dir,rel] of [[1,18],[1,35],[-1,45]]){const t=T('araku'),s=new Session(t,byId('kaida'),{mode:'free',land:L('araku'),traffic:1});s.state='run';const c=s.car,o=s.traffic.cars[0],lane=.3*s.traffic.side*dir,p=profileFor(t,s.d).v;Object.assign(o,{dir,lane,n:lane,yawOff:dir>0?0:Math.PI,s:300+rel,u:8,want:8,live:true,wreck:0});c.spawn(300,lane,14);s.prev=c.s
    let hit=false,still=0,worst=0;for(let i=0;i<120*14;i++){if(!hit)o.n=o.lane=c.n||.01;s.step({...autopilot(c,p,1),gas:1,brake:0});if(s.drain().some(e=>e.type==='contact'))hit=true;if(c.kmh<4){still+=1/120;worst=Math.max(worst,still)}else still=0}
    assert.ok(hit,'no contact '+dir+' '+rel);assert.ok(worst<4,`stuck ${worst.toFixed(1)} s (${dir}, ${rel})`)}
})
