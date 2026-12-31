// Private rooms. One player hosts and relays; every message is checked before
// use, because any peer can send anything.
import {byId,cleanTune,vehicles,derive} from '../sim/vehicles.js'
import {trackById,modesFor} from '../sim/tracks.js'
import {buildTrack} from '../sim/track.js'
import {seasonFor,seasons,seasonTrack} from '../sim/seasons.js'
export const MAX=10,VERSION=3,ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export function makeCode(rand=n=>crypto.getRandomValues(new Uint8Array(n))){let o='';while(o.length<6)for(const b of rand(12))if(b<ABC.length*8&&o.length<6)o+=ABC[b%ABC.length];return o}
export const cleanCode=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6)
export const validCode=s=>s.length===6&&[...s].every(c=>ABC.includes(c))
export const cleanName=s=>String(s??'').normalize('NFKC').replace(/[^\p{L}\p{N} ._-]/gu,'').replace(/\s+/g,' ').trim().slice(0,16)||'Driver'
export const phrases=['Ready when you are','Good race','Sorry','Follow me','Nice driving','One more']
const num=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)?Math.min(b,Math.max(a,x)):null
const N=15 // x y z yaw u steer lean brake rpm gear lap total n s flags
const lim=[[-3e4,3e4],[-2e3,9e3],[-3e4,3e4],[-1e3,1e3],[-30,160],[-1,1],[-1.3,1.3],[0,1],[0,3e4],[0,9],[0,999],[-1e6,1e6],[-9e3,9e3],[0,1e5],[0,7]]
export function cleanState(a){if(!Array.isArray(a)||a.length!==N)return null;const o=new Array(N);for(let i=0;i<N;i++){const v=num(a[i],...lim[i]);if(v===null)return null;o[i]=v}return o}
export function packState(s){const c=s.car,r=(v,k)=>Math.round(v*k)/k;return [r(c.x,100),r(c.y,100),r(c.z,100),r(c.yaw%(2*Math.PI),1e3),r(c.u,100),r(c.steer,1e3),r(c.lean,1e3),c.brakeOn>.05?1:0,Math.round(c.rpm),c.gear,s.lap,r(s.total,10),r(c.n,100),r(c.s,10),(c.reverse?1:0)|(s.state==='done'?2:0)]}
export const defaults=()=>({name:'Private room',track:'araku',rev:false,mode:'race',laps:3,season:'clear',clock:'',cls:'any',max:MAX,contact:true,locked:false})
export function cleanSettings(raw,was=defaults()){
  const d={...was},r=raw&&typeof raw==='object'?raw:{},t=trackById(r.track);if('name' in r)d.name=cleanName(r.name).slice(0,16);if(t&&t.id!=='real'&&!t.real)d.track=t.id;const def=trackById(d.track),two=def.type==='road'
  if(typeof r.rev==='boolean')d.rev=r.rev;d.rev=d.rev&&two;if(['race','free'].includes(r.mode))d.mode=r.mode
  const l=num(r.laps,1,20);if(l!==null)d.laps=Math.round(l);if(seasons.some(s=>s.id===r.season))d.season=r.season;d.season=seasonFor(def,d.season);if(['','6.6','12.5','17.7','23'].includes(r.clock))d.clock=r.clock
  if(['any',...new Set(vehicles.map(v=>v.cls))].includes(r.cls))d.cls=r.cls;const m=num(r.max,2,MAX);if(m!==null)d.max=Math.round(m);for(const k of ['contact','locked'])if(typeof r[k]==='boolean')d[k]=r[k]
  return d
}
export const trackFor=o=>seasonTrack(buildTrack(trackById(o.track),o.rev),o.season)
const cleanCar=(m,cls)=>{let v=byId(m.veh);if(!v||cls!=='any'&&v.cls!==cls)v=cls==='any'?vehicles[0]:vehicles.find(q=>q.cls===cls);const c=num(m.color,0,0xffffff);return {veh:v.id,color:c===null?v.color:Math.round(c),tune:cleanTune(v,m.tune&&typeof m.tune==='object'?m.tune:{})}}
// Host: owns the player list, the settings, the clock and the results.
export class Host{
  constructor(me,settings,{now=()=>performance.now(),onChange=()=>{},onEvent=()=>{}}={}){
    this.now=now;this.onChange=onChange;this.onEvent=onEvent;this.set=cleanSettings(settings);this.players=new Map();this.links=new Map();this.banned=new Set();this.phase='lobby';this.round=0;this.next=1
    this.me=this.add({name:me.name,...cleanCar(me,this.set.cls)},null);this.me.host=true;this.me.ready=true
  }
  add(p,link){const id=this.next++,names=[...this.players.values()].map(q=>q.name);let n=cleanName(p.name),k=2;while(names.includes(n))n=cleanName(p.name).slice(0,13)+' '+k++;const q={id,name:n,veh:p.veh,color:p.color,tune:p.tune,ready:false,host:false,ping:0,state:null,at:this.now(),fin:null,in:false};this.players.set(id,q);if(link){link.id=id;this.links.set(id,link)}return q}
  // A new connection: {send(obj), close(), key}. Returns its message handler.
  connect(link){let hello=false,quota=60,last=this.now();return raw=>{
    const t=this.now();quota=Math.min(90,quota+(t-last)*.05);last=t;if(--quota<0){this.drop(link,'Too many messages');return}
    if(!raw||typeof raw!=='object'||typeof raw.t!=='string')return
    if(!hello){if(raw.t!=='hello')return;const why=raw.v!==VERSION?'Different game version. Reload the page':this.banned.has(link.key)?'You were removed from this room':this.set.locked?'This room is locked':this.players.size>=this.set.max?'This room is full':this.phase==='race'&&this.set.mode==='race'?'A race is in progress. Try again when it ends':null
      if(why){link.send({t:'refuse',why});setTimeout(()=>link.close(),200);return}hello=true;const p=this.add({name:raw.name,...cleanCar(raw,this.set.cls)},link);link.send({t:'welcome',id:p.id});this.push();if(this.phase==='race')this.sendStart(p);this.onEvent('join',p);return}
    const p=this.players.get(link.id);if(!p)return;p.at=t
    if(raw.t==='state'){const s=cleanState(raw.s);if(s&&p.in)p.state=s}
    else if(raw.t==='ping')link.send({t:'pong',a:num(raw.a,0,1e12)??0,b:t}),p.ping=Math.round(num(raw.r,0,9999)??0)
    else if(raw.t==='ready'&&this.phase==='lobby'){p.ready=raw.on===true;this.push()}
    else if(raw.t==='car'&&this.phase==='lobby'){Object.assign(p,cleanCar(raw,this.set.cls));this.push()}
    else if(raw.t==='finish')this.finished(p,raw.time)
    else if(raw.t==='say')this.say(p,raw.i)
    else if(raw.t==='bye')this.drop(link)
  }}
  drop(link,why){const p=this.players.get(link.id);if(why)link.send({t:'refuse',why});setTimeout(()=>link.close(),150);if(p){this.players.delete(p.id);this.links.delete(p.id);this.all({t:'left',id:p.id});this.onEvent('left',p);this.push();this.over()}}
  kick(id){const l=this.links.get(id);if(l){this.banned.add(l.key);this.drop(l,'The host removed you from the room')}}
  say(p,i){const k=num(i,0,phrases.length-1);if(k===null||this.now()-(p.said||-9e9)<1200)return;p.said=this.now();this.all({t:'say',id:p.id,i:Math.round(k)});this.onEvent('say',{p,i:Math.round(k)})}
  view(){return [...this.players.values()].map(({id,name,veh,color,tune,ready,host,ping,fin,in:on})=>({id,name,veh,color,tune,ready,host,ping,fin,in:on}))}
  all(m){for(const l of this.links.values())l.send(m)}
  push(){this.all({t:'room',set:this.set,players:this.view(),phase:this.phase});this.onChange()}
  change(s){if(this.phase!=='lobby')return;const c=this.set.cls;this.set=cleanSettings(s,this.set);this.set.max=Math.max(this.set.max,this.players.size);if(c!==this.set.cls)for(const p of this.players.values())Object.assign(p,cleanCar(p,this.set.cls));for(const p of this.players.values())if(!p.host)p.ready=false;this.push()}
  myCar(m){Object.assign(this.me,cleanCar(m,this.set.cls));this.push()}
  get canStart(){return this.phase==='lobby'&&[...this.players.values()].every(p=>p.ready)&&(this.set.mode==='free'||this.players.size>1)}
  start(delay=6500){if(!this.canStart)return null;this.phase='race';this.round++;this.t0=this.now()+delay;let i=0;for(const p of this.players.values()){p.slot=i++;p.fin=null;p.in=true;p.state=null}for(const p of this.players.values())if(!p.host)this.sendStart(p);this.push();return this.startMsg(this.me)}
  startMsg(p){if(p.slot===undefined||!p.in){p.slot=[...this.players.values()].filter(q=>q.in).length;p.in=true;p.fin=null}return {t:'start',at:this.t0,slot:p.slot,round:this.round,set:this.set}}
  sendStart(p){this.links.get(p.id)?.send(this.startMsg(p))}
  // Finish times are checked against distance covered and a physical minimum.
  finished(p,time){if(this.phase!=='race'||this.set.mode!=='race'||p.fin!==null||!p.in)return false;const t=num(time,0,36000),tr=trackFor(this.set);if(t===null)return false;const d=derive(byId(p.veh),p.tune),laps=tr.closed?this.set.laps:1,len=tr.closed?tr.len*laps:tr.finish-tr.start,floor=len/Math.min(150,d.v.vt/3.6*1.12),gone=p.host||p.state&&p.state[11]>(tr.closed?laps*tr.len:tr.finish)-260,real=(this.now()-this.t0)/1000;if(t<floor||t>real+3||!gone){this.onEvent('reject',p);return false}p.fin=+t.toFixed(3);this.push();this.over();return true}
  over(){if(this.phase!=='race'||this.set.mode!=='race')return;if([...this.players.values()].filter(p=>p.in).every(p=>p.fin!==null)&&this.players.size)this.end()}
  end(){if(this.phase!=='race')return;this.phase='lobby';for(const p of this.players.values()){p.ready=!!p.host;p.in=false}this.all({t:'end'});this.push();this.onEvent('end')}
  tick(){const t=this.now();for(const [id,l] of this.links){if(t-this.players.get(id).at>9000)this.drop(l,'Connection lost')}if(this.phase==='race'){const list=[];for(const p of this.players.values())if(p.state&&p.in)list.push([p.id,p.state]);this.all({t:'snap',at:t,l:list});return list}return null}
  close(){this.all({t:'closed'});for(const l of this.links.values())setTimeout(()=>l.close(),150)}
}
// Guest: mirrors what the host sends, again checking everything.
export class Guest{
  constructor(me,send,{now=()=>performance.now(),onChange=()=>{},onEvent=()=>{}}={}){Object.assign(this,{now,send,onChange,onEvent});this.id=null;this.set=defaults();this.players=[];this.phase='join';this.rtt=1/0;this.off=0;this.car=me;send({t:'hello',v:VERSION,name:cleanName(me.name),veh:me.veh,color:me.color,tune:me.tune})}
  ping(){this.send({t:'ping',a:this.now(),r:Number.isFinite(this.rtt)?this.rtt:0})}
  toLocal(t){return t-this.off}
  take(m){
    if(!m||typeof m!=='object')return
    if(m.t==='welcome'){this.id=num(m.id,1,1e6);this.phase='lobby';this.ping()}
    else if(m.t==='refuse'||m.t==='closed'){this.phase='closed';this.onEvent('closed',m.t==='closed'?'The host closed the room':String(m.why||'').slice(0,80))}
    else if(m.t==='pong'){const t=this.now(),r=t-(num(m.a,0,1e12)??t);if(r>=0&&r<=this.rtt*1.1+5){this.rtt=Math.min(r,this.rtt);this.off=(num(m.b,0,1e12)??t)-(t-r/2)}}
    else if(m.t==='room'){this.set=cleanSettings(m.set);if(Array.isArray(m.players))this.players=m.players.slice(0,MAX).map(p=>({...cleanCar(p||{},'any'),id:num(p?.id,1,1e6)??0,name:cleanName(p?.name),ready:p?.ready===true,host:p?.host===true,ping:num(p?.ping,0,9999)??0,fin:num(p?.fin,0,36000),in:p?.in===true}));if(this.phase!=='closed'&&m.phase==='lobby')this.phase='lobby';this.onChange()}
    else if(m.t==='start'){this.set=cleanSettings(m.set);this.phase='race';this.onEvent('start',{at:this.toLocal(num(m.at,0,1e12)??0),slot:num(m.slot,0,MAX-1)??0,round:num(m.round,0,1e6)??0})}
    else if(m.t==='snap'&&Array.isArray(m.l))this.onEvent('snap',{at:this.toLocal(num(m.at,0,1e12)??0),l:m.l.slice(0,MAX).map(q=>Array.isArray(q)?[num(q[0],1,1e6),cleanState(q[1])]:[null]).filter(q=>q[0]!==null&&q[1]&&q[0]!==this.id)})
    else if(m.t==='left')this.onEvent('left',{id:num(m.id,1,1e6)});else if(m.t==='say'){const p=this.players.find(q=>q.id===m.id),i=num(m.i,0,phrases.length-1);if(p&&i!==null)this.onEvent('say',{p,i:Math.round(i)})}else if(m.t==='end'){this.phase='lobby';this.onEvent('end')}
  }
}
// A remote car, drawn a moment in the past so movement stays smooth.
export class Remote{
  constructor(p,track,solid){this.remote=true;this.id=p.id;this.name=p.name;this.d=derive(byId(p.veh),p.tune);this.paint=p.color;this.t=track;this.solid=solid;this.buf=[];this.pos={x:NaN,y:0,z:0,yaw:0,g:0,bank:0,k:0};this.s=0;this.n=0;this.u=0;this.total=-1e5;this.lap=0;this.finished=null;this.steer=0;this.lean=0;this.brakeOn=0;this.yawOff=0;this.ay=0;this.rpm=1000;this.stops=0;this.gone=false}
  push(at,s){const l=this.buf[this.buf.length-1];if(l&&at<=l.at)return;this.buf.push({at,s});if(this.buf.length>30)this.buf.shift()}
  step(){}
  view(now,delay=130){
    const b=this.buf,t=now-delay;if(!b.length)return;let i=b.length-1;while(i>0&&b[i].at>t)i--;const A=b[i],B=b[i+1],p=this.pos;let a=A.s,q=0,c=a
    if(B){c=B.s;q=Math.min(1,Math.max(0,(t-A.at)/(B.at-A.at)))}else{const e=Math.min(.35,Math.max(0,(t-A.at)/1000));c=a.slice();c[0]+=Math.sin(a[3])*a[4]*e;c[2]+=Math.cos(a[3])*a[4]*e;q=1}
    const m=k=>a[k]+(c[k]-a[k])*q,dy=Math.atan2(Math.sin(c[3]-a[3]),Math.cos(c[3]-a[3]));p.x=m(0);p.y=m(1);p.z=m(2);p.yaw=a[3]+dy*q;this.u=m(4);this.steer=m(5);this.lean=m(6);this.brakeOn=a[7];this.rpm=m(8);this.lap=a[10];this.total=m(11);this.n=m(12);this.s=a[13];this.stale=now-b[b.length-1].at>3000
  }
}
