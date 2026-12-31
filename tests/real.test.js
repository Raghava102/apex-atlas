import test from 'node:test'
import assert from 'node:assert/strict'
import {realRoute,projector,presets,MAXKM,relax} from '../src/sim/real.js'
import {buildTrack,forget} from '../src/sim/track.js'
import {Terrain} from '../src/sim/terrain.js'
import {Session,profileFor} from '../src/sim/session.js'
import {autopilot,TICK} from '../src/sim/physics.js'
import {byId} from '../src/sim/vehicles.js'
// A made-up mountain road with sharp map corners.
const P=projector(83.03,18.22),line=[];for(let i=0;i<160;i++)line.push(P.from(i*18,140*Math.sin(i*.16)+(i%9===0?6:0)))
const hill=(x,z)=>800+x*.05+12*Math.sin(x*.01)+z*.04
test('projection round-trips to within a centimetre',()=>{for(const [x,z] of [[0,0],[5000,-3000],[-8000,2500]]){const [a,b]=P.from(x,z),[u,v]=P.to(a,b);assert.ok(Math.hypot(u-x,v-z)<.01)}})
test('a mapped road becomes a smooth, driveable route',()=>{forget('real');const d=realRoute({name:'T',place:'T',coords:line,ground:hill}),t=buildTrack(d);assert.ok(t.len>3000&&t.len<4500);for(let i=0;i<t.n;i++){assert.ok(Number.isFinite(t.x[i]+t.y[i]+t.z[i]+t.k[i]));assert.ok(Math.abs(t.k[i])<1/7,'corner too tight '+1/t.k[i]);assert.ok(Math.abs(t.g[i])<.2)}})
test('the road sits on the terrain it was built from',()=>{const d=realRoute({name:'T',place:'T',coords:line,ground:hill});forget('real');const t=buildTrack(d),land=new Terrain(t,{roam:true,detail:0,dem:(x,z)=>hill(x,z)-d.base});for(let i=0;i<t.n;i+=25)assert.ok(Math.abs(land.height(t.x[i],t.z[i])-t.y[i])<2.5)})
test('the autopilot can drive a real road without leaving it',()=>{const d=realRoute({name:'T',place:'T',coords:line,ground:hill});forget('real');const t=buildTrack(d),s=new Session(t,byId('kaida'),{mode:'trial'}),p=profileFor(t,s.d).v;let off=0;for(let i=0;i<120*60&&!s.finishTime;i++){s.step(s.state==='grid'?{}:autopilot(s.car,p,.8),TICK);if(Math.abs(s.car.n)>t.half+1)off++}assert.ok(s.car.s>900,'only reached '+s.car.s);assert.ok(off<60)})
test('roads that are too short, too long or missing are refused',()=>{assert.throws(()=>realRoute({coords:[],ground:hill}),/No road/);assert.throws(()=>realRoute({coords:line.slice(0,20),ground:hill}),/too short/);const far=[];for(let i=0;i<900;i++)far.push(P.from(i*25,0));assert.throws(()=>realRoute({coords:far,ground:hill}),new RegExp('up to '+MAXKM))})
test('presets have valid coordinates',()=>{for(const p of presets)for(const c of [p.from,p.to])assert.ok(Math.abs(c[0])<=180&&Math.abs(c[1])<=85)})
test('contour bands become a smooth slope close to the true ground',()=>{const w=120,h=100,f=(x,y)=>500+x*1.1+18*Math.sin(y*.06)+14*Math.cos(x*.07),idx=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)idx[y*w+x]=Math.floor((f(x,y)-470)/10);const v=relax(idx,w,h,470,10);let sum=0,worst=0;for(let y=8;y<h-8;y++)for(let x=8;x<w-8;x++){const e=Math.abs(v[y*w+x]-f(x,y));sum+=e;worst=Math.max(worst,e)}assert.ok(sum/((w-16)*(h-16))<2.5,'mean '+sum/((w-16)*(h-16)));assert.ok(worst<10)})
test('level ground stays level',()=>{const v=relax(new Uint8Array(400).fill(3),20,20,0,10);assert.ok(v.every(q=>q===35))})
test('tight hairpins on a steep hillside keep a believable gradient',()=>{const c=[];for(let k=0;k<14;k++){const d=k%2?-1:1;for(let i=0;i<=20;i++)c.push(P.from(d*(i*16-160),k*34+(i>18?(i-18)*8:0)))}const g=(x,z)=>900+z*.62+9*Math.sin(x*.05),d=realRoute({name:'T',place:'T',coords:c,ground:g});forget('real');const t=buildTrack(d);let m=0;for(const q of t.g)m=Math.max(m,Math.abs(q));assert.ok(m<.15,'steepest '+(m*100).toFixed(0)+'%');assert.ok(Math.max(...t.y)-Math.min(...t.y)>150)})
