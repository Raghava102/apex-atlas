import {derive,vehicles,byId} from './vehicles.js'
import {clamp,mix,place,speedProfile,rng,seedOf,smooth} from './track.js'
import {Vehicle,TICK} from './physics.js'
import {Traffic} from './traffic.js'
const {abs,min,max,sign}=Math
const names=['R. Iyer','M. Sato','L. Moreau','K. Rao','E. Lindqvist','T. Okafor','J. Marchetti','A. Reddy','S. Novak','D. Whitlock']
export const DAY=86400
export const raceLen={race:3,trial:Infinity,free:Infinity}
const profiles=new Map()
export function profileFor(t,d){const k=t.key+JSON.stringify(d.tune)+d.id;if(!profiles.has(k))profiles.set(k,speedProfile(t,d));return profiles.get(k)}
export const medalFor=(time,ref)=>time<=ref*1.12?'gold':time<=ref*1.25?'silver':time<=ref*1.45?'bronze':null
export const targets=ref=>({gold:ref*1.12,silver:ref*1.25,bronze:ref*1.45})
class Rival{
  constructor(t,d,name,skill,s,n,color){Object.assign(this,{t,d,name,skill,s,n,home:n,color,u:0,lap:0,total:s,finished:null,p:profileFor(t,d).v,steer:0,brakeOn:0,yawOff:0,lean:0,ay:0,fuel:1,stop:0,stops:0});this.pos=place(t,s,n)}
  step(dt,go,others,endless){
    const t=this.t,i=t.at(Math.round(this.s/t.ds)+1);let v=go?this.p[i]*this.skill:0
    if(this.finished!==null)v=min(v,endless?v:18)
    if(this.stop>0){this.stop-=dt;v=0;if(this.stop<=0)this.fuel=1}
    let want=t.line[i];if(t.def.type==='drag'||t.def.type==='speed')want=this.home
    // Lift for a car ahead, and look for the free side to pass.
    for(const o of others){
      if(o===this)continue;let gap=o.s-this.s;if(t.closed){if(gap>t.len/2)gap-=t.len;if(gap<-t.len/2)gap+=t.len}
      const wide=(o.d.v.wide+this.d.v.wide)/2+.5
      if(gap>-4&&gap<7+this.u*.55&&abs(o.n-this.n)<wide+.8){
        const side=o.n>0?-1:1;want=clamp(o.n+side*(wide+.7),-t.half+1.1,t.half-1.1)
        if(gap>0&&gap<5.5+this.u*.16&&abs(o.n-this.n)<wide)v=min(v,max(0,o.u-1))
      }
    }
    const top=this.d.kg,dv=v-this.u;let a=clamp(dv*3,-28,18)
    if(dv>0){const f=max(.8,(this.p[t.at(i+1)]**2-this.p[i]**2)/(2*t.ds));a=min(a,this.u<this.p[i]*.8?max(f,launch(this.d,this.u)):max(f+1,2))}
    this.u=max(0,this.u+a*dt);this.brakeOn=a<-3?1:0
    const slide=clamp((want-this.n)*1.1,-1,1)*min(3.4,.6+this.u*.09)
    if(this.u>1)this.n+=slide*dt
    this.yawOff=this.u>3?Math.atan2(slide,this.u):0
    const ds=this.u*dt/max(.3,1-this.n*this.pos.k);this.s+=ds;this.total+=ds
    if(t.closed&&this.s>=t.len)this.s-=t.len
    if(!t.closed)this.s=min(this.s,t.len-3)
    place(t,this.s,this.n,this.pos);this.ay=this.u*this.u*this.pos.k;this.lean+=(clamp(Math.atan(this.ay/9.81),-1.1,1.1)-this.lean)*min(1,dt*6)
    void top
  }
}
const launch=(d,u)=>{const P=d.kw*900/d.kg/max(8,u);return min(P,d.mu*9.81*(d.split>0&&d.split<1?.95:.72))}
export class Session{
  constructor(track,vehicle,{mode='trial',tune,assists,laps,difficulty=1,ghost=null,color,minutes=12,land=null,traffic=0,slot=null,field=0}={}){
    this.t=track;this.mode=mode;this.d=derive(vehicle,tune);this.land=mode==='free'?land:null;this.car=new Vehicle(track,this.d,assists,this.land);this.net=slot!==null;this.found=new Set();this.traffic=mode==='free'&&traffic?new Traffic(track,traffic):null;this.color=color
    this.difficulty=difficulty;this.events=[];this.time=0;this.clock=0;this.state='grid';this.count=mode==='free'?0:mode==='drag'?2.6+rng(Date.now())()*1.2:3.2
    const type=track.def.type;this.laps=mode==='race'?(laps||(track.len>9000?2:3)):Infinity
    this.lap=0;this.lapTime=0;this.valid=true;this.best=null;this.last=null;this.total=0;this.results=null;this.peak=0;this.wrong=0;this.penalty=0
    this.ref=profileFor(track,this.d).time;this.ghost=ghost;this.rec=[];this.recAt=0;this.stuck=0;this.react=null;this.foul=false
    this.day0=track.def.time*3600;this.dayRate=mode==='endurance'?DAY/(minutes*60):0;this.duration=minutes*60;this.pit=null;this.stops=0
    this.rivals=[];const start=track.start
    if(slot!==null&&mode==='race'){const [s,n]=this.slot(slot);this.car.spawn(s,n)}
    else if(slot!==null){const s=(track.closed?track.len-60:start)-0+(track.closed?-1:1)*slot*9;this.car.spawn(s,(slot%2?1:-1)*min(track.half*.45,2.6))}
    else if(mode==='race'||mode==='endurance')this.grid(7)
    else if(mode==='duel'){this.grid(1)}
    else if(mode==='drag'){this.lane=-track.half/2;this.car.spawn(start,this.lane);this.addRivals(1,()=>[start,track.half/2])}
    else this.car.spawn(track.closed?(track.len-60):start-30,track.closed?track.line[0]:0)
    this.car.gear=0
    this.total=track.closed?this.car.s-track.len:this.car.s;this.prev=this.car.s
    void type
  }
  addRivals(k,where){
    const pool=vehicles.filter(v=>v.cls===this.d.cls),R=rng(seedOf(this.t.id+this.d.id)),base=[.8,.88,.955][this.difficulty]
    // Rivals on slower machinery drive harder so the grid stays close.
    const mine=profileFor(this.t,this.d).time
    for(let i=0;i<k;i++){
      const v=this.mode==='drag'||this.mode==='duel'?pool[Math.floor(R()*pool.length)]:pool[(i+1)%pool.length],d=derive(v),own=profileFor(this.t,d).time
      const [s,n]=where(i),spread=k>1?.05*(1-i/(k-1)):.03
      const r=new Rival(this.t,d,names[(i+Math.floor(R()*3))%names.length],clamp((base+spread)*mix(1,own/mine,.8),.6,1.12),((s%this.t.len)+this.t.len)%this.t.len,n,Math.floor(R()*6))
      r.name=names[i];r.total=this.t.closed?s:s;r.react=.18+R()*.25;this.rivals.push(r)
    }
  }
  slot(i){const t=this.t,off=min(t.half*.45,2.6);return t.closed?[-12-i*9,i%2?off:-off]:[t.start-8-(i>>1)*6.5,i%2?off:-off]}
  grid(k){this.addRivals(k,i=>this.slot(i));const [s,n]=this.slot(k);this.car.spawn(s,n)}
  emit(type,data){this.events.push({type,...data})}
  drain(){const e=this.events;this.events=[];return e}
  get day(){return (this.day0+this.time*this.dayRate)%DAY}
  get place(){const me=this.finishTime??Infinity;let p=1;for(const r of this.rivals){if(r.finished!==null||me<Infinity){if((r.finished??Infinity)<me)p++}else if(r.total>this.total)p++}return p}
  get progress(){const t=this.t;return t.closed?clamp((this.total-(max(1,this.lap)-1)*t.len)/t.len,0,1):clamp((this.car.s-t.start)/(t.finish-t.start),0,1)}
  step(input,dt=TICK){
    const t=this.t,c=this.car
    if(this.state==='done'){c.step({steer:input.steer,brake:c.u>14?.5:0,gas:c.u>14||t.closed===false?0:.12},dt);if(t.closed===false&&c.u<14&&c.u>.5)c.step({brake:.3},dt);this.clock+=dt;for(const r of this.rivals)r.step(dt,true,[],true);if(this.net)this.results.list=this.table();return}
    this.clock+=dt
    if(this.state==='grid'){
      const before=Math.ceil(this.count);this.count-=dt
      if(this.mode==='drag'){
        // Staged on the line: rolling before green is a red light.
        c.step(input,dt);if(abs(c.s-t.start)>.35&&this.count>0&&!this.foul){this.foul=true;this.emit('foul')}
      }else c.step({hand:1},dt),this.revs=(this.revs||0)+((input.gas||0)-(this.revs||0))*min(1,dt*8),c.rpm=mix(this.d.idle,this.d.red*.8,this.revs)
      if(this.count>0&&Math.ceil(this.count)<before)this.emit('count',{n:Math.ceil(this.count)})
      if(this.count<=0){this.state='run';this.green=this.clock;this.emit('go');if(this.mode!=='free'&&!t.closed&&this.mode!=='trial'&&this.mode!=='speed'){this.lap=1}}
      this.prev=c.s;return
    }
    this.time+=dt
    if(this.mode==='endurance')this.pitwork(input,dt)
    c.step(this.pit?{hand:1}:input,dt)
    if(this.traffic){this.traffic.step(dt,c);this.bumpTraffic()}
    if(this.land){for(const q of this.land.spots)if(!this.found.has(q.id)&&Math.hypot(q.x-c.x,q.z-c.z)<11){this.found.add(q.id);this.emit('found',{spot:q,count:this.found.size})}if(c.soak>2.2){c.soak=0;this.recover()}}
    const others=[{s:c.s,n:c.n,u:c.u,d:this.d},...this.rivals]
    for(const r of this.rivals){
      const go=this.mode!=='drag'||this.time>r.react
      if(this.mode==='endurance'){r.fuel-=dt/ (this.duration/4.2);if(r.fuel<=0&&r.stop<=0&&r.s<60){r.stop=7;r.stops++}}
      r.step(dt,go,others,this.mode==='endurance')
      if(r.finished===null&&this.mode!=='endurance'){
        const end=t.closed?this.laps*t.len:t.finish
        if(r.total>=end)r.finished=this.time-(r.total-end)/max(5,r.u)
      }
    }
    this.collide()
    // Distance covered, counting backwards driving as negative.
    let ds=c.s-this.prev;if(t.closed){if(ds>t.len/2)ds-=t.len;if(ds<-t.len/2)ds+=t.len}
    const before=this.total;this.total+=ds;this.prev=c.s
    this.wrong=ds<-.02?this.wrong+dt:max(0,this.wrong-dt*3)
    if(this.running()){this.lapTime+=dt;this.peak=max(this.peak,c.kmh)
      if(c.off&&abs(c.n)>t.half+this.d.v.wide*.55&&this.valid&&this.mode==='trial'){this.valid=false;this.emit('invalid')}
      if(this.time>=this.recAt){this.rec.push(+this.lapTime.toFixed(3),+c.x.toFixed(2),+c.y.toFixed(2),+c.z.toFixed(2),+c.yaw.toFixed(3),+c.lean.toFixed(2));this.recAt=this.time+.1}
    }
    this.gates(before,dt)
    if(c.fuel>0&&this.mode==='endurance'){c.fuel=max(0,c.fuel-dt*(.35+.65*c.gas)/(this.duration/3.6));c.wear=min(1,c.wear+dt*(abs(c.slipF)+abs(c.slipR)+.03)*clamp(c.u/30,0,1)/(this.duration*.055))}
    if(this.mode==='endurance'&&this.time>=this.duration)this.finish()
    // Beached or wedged cars get an offer to reset.
    this.stuck=abs(c.u)<1&&(input.gas||0)>.5?this.stuck+dt:0
  }
  running(){return this.mode==='race'||this.mode==='endurance'||this.mode==='drag'?true:this.lap>0}
  gates(before){
    const t=this.t
    if(t.closed){
      const a=Math.floor(before/t.len),b=Math.floor(this.total/t.len)
      if(b>a&&b>=this.lap){
        const over=(this.total-b*t.len)/max(1,this.car.u)
        if(this.lap>0){this.closeLap(this.lapTime-over)}
        if(this.state!=='done'){this.lap=b+1;this.lapTime=over;this.valid=true;this.rec=[];this.recAt=0}
      }
    }else{
      if(this.lap===0&&this.total>=t.start&&before<t.start){this.lap=1;this.lapTime=0;this.rec=[];this.valid=true}
      if(this.mode==='drag'&&this.react===null&&this.total-t.start>.35){this.react=this.time;this.et0=this.time}
      if(this.mode!=='free'&&this.total>=t.finish&&before<t.finish){
        const over=(this.total-t.finish)/max(1,this.car.u);this.trap=this.car.kmh
        if(this.mode==='trial'||this.mode==='speed')this.closeLap(this.lapTime-over)
        this.finishTime=this.time-over;this.finish()
      }
    }
  }
  closeLap(time){
    const ok=this.valid;this.last=time;this.lastValid=ok;const record=ok&&(this.best===null||time<this.best)
    if(record){this.best=time;this.bestRec=this.rec.slice()}
    this.emit('lap',{time,valid:ok,record,lap:this.lap,rec:record?this.bestRec:null})
    if(this.mode==='race'&&this.lap>=this.laps){this.finishTime=this.time-(this.lapTime-time);this.finish()}
  }
  // Standings from what each driver has done so far.
  table(){
    const t=this.t,row=(name,r)=>({name,...r}),list=[],end=t.closed?this.laps*t.len:t.finish
    list.push(row('You',{you:true,veh:this.d.v.name,time:this.finishTime??null,dist:this.total,stops:this.stops}))
    for(const r of this.rivals){const left=max(0,end-r.total),pace=this.mode==='endurance'?null:r.remote?(r.gone&&r.finished===null?Infinity:r.finished??1e6+left):r.finished??this.time+left/max(8,this.total>0?r.total/max(1,this.time):20);list.push(row(r.name,{veh:r.d.v.name,time:pace,dist:r.total,stops:r.stops}))}
    if(this.mode==='endurance')list.sort((a,b)=>b.dist-a.dist);else list.sort((a,b)=>a.time-b.time)
    if(this.mode==='drag'&&this.foul){const me=list.find(r=>r.you);list.splice(list.indexOf(me),1);list.push(me)}
    return list
  }
  finish(){
    if(this.state==='done')return
    this.state='done';const t=this.t,list=this.table()
    const pos=list.findIndex(r=>r.you)+1
    this.results={mode:this.mode,pos,list,time:this.mode==='trial'?this.last:this.finishTime,valid:this.mode==='trial'?this.lastValid:true,best:this.best,peak:this.peak,foul:this.foul,
      react:this.react,et:this.mode==='drag'?this.finishTime-this.et0:null,trap:this.trap,laps:t.closed?max(0,Math.floor(this.total/t.len)):null,dist:this.total,stops:this.stops,
      medal:this.mode==='trial'?(this.lastValid?medalFor(this.last,this.ref):null):this.rivals.length?(this.foul?null:['gold','silver','bronze'][pos-1]||null):null}
    if(this.mode==='duel'||this.mode==='drag')this.results.medal=pos===1&&!this.foul?'gold':null
    this.emit('finish',{results:this.results})
  }
  // The pit box is the marked bay on the right of the start straight.
  get inBox(){const t=this.t,c=this.car,s=c.s>t.len/2?c.s-t.len:c.s;return s>-20&&s<90&&c.n<-(t.half-3.2)}
  pitwork(input,dt){
    const c=this.car
    if(this.pit){this.pit.left-=dt;if(this.pit.left<=0){c.fuel=1;c.wear=0;this.stops++;this.pit=null;this.pitted=this.time;this.emit('pitout')}return}
    if(this.inBox&&c.u<1.2&&this.time-(this.pitted??-99)>12){this.pit={left:6,total:6};this.emit('pitin')}
  }
  bumpTraffic(){const c=this.car;for(const o of this.traffic.cars){if(!o.live)continue;const dx=c.x-o.pos.x,dz=c.z-o.pos.z;if(Math.abs(dx)>6||Math.abs(dz)>6)continue;const s=Math.sin(o.pos.yaw),k=Math.cos(o.pos.yaw),a=dx*s+dz*k,b=dx*k-dz*s,L=(o.d.v.long+this.d.v.long)/2,W=(o.d.v.wide+this.d.v.wide)/2,px=L-abs(a),pz=W-abs(b);if(px<=0||pz<=0)continue;const m=pz<px?[k*sign(b),-s*sign(b),pz]:[s*sign(a),k*sign(a),px],h=c.u;
    // Running into the back of a car shoves it along; a hard hit makes it pull over.
    if(px<=pz&&a*o.dir<0&&h>=0&&Math.cos(c.yaw-o.pos.yaw-o.yawOff)>.7){c.x+=m[0]*m[2];c.z+=m[1]*m[2];const rel=h-o.u;if(rel>0){const u=(h*this.d.kg+o.u*o.d.kg)/(this.d.kg+o.d.kg);c.u=u-rel*.06;o.u=u+rel*.06;c.hit=max(c.hit,min(1,rel/14));c.lastImpact=rel*.6;if(rel>1.5)this.emit('contact',{v:rel});if(rel>4&&o.wreck<=0)o.wreck=5}c.sync();continue}
    c.bump(m[0],m[1],m[2],0);if(abs(h)>3&&o.wreck<=0)o.wreck=5;if(abs(h)>3)this.emit('contact',{v:abs(h)});c.sync()}}
  collide(){
    const c=this.car,t=this.t
    for(const r of this.rivals){
      if(r.remote){this.nudge(r);continue}
      let gap=r.s-c.s;if(t.closed){if(gap>t.len/2)gap-=t.len;if(gap<-t.len/2)gap+=t.len}
      const L=(r.d.v.long+this.d.v.long)/2,W=(r.d.v.wide+this.d.v.wide)/2,dn=r.n-c.n
      if(abs(gap)>=L||abs(dn)>=W)continue
      const px=L-abs(gap),pn=W-abs(dn),mr=r.d.kg/(r.d.kg+this.d.kg)
      if(pn<px){
        const push=pn*sign(dn||1);c.x-=Math.cos(c.r.yaw)*push*mr;c.z+=Math.sin(c.r.yaw)*push*mr;r.n=clamp(r.n+push*(1-mr),-t.half-t.run+1,t.half+t.run-1);c.v-=sign(dn)*.5*mr;c.sync()
      }else{
        const rel=c.u-r.u,j=rel*sign(gap)
        if(j>0){const imp=rel*1.15;c.u-=imp*mr;r.u=max(0,r.u+imp*(1-mr));c.hit=max(c.hit,min(1,abs(rel)/12));if(abs(rel)>1.5)this.emit('contact',{v:abs(rel)})}
        r.s+=sign(gap)*px*.3;r.total+=sign(gap)*px*.3
      }
    }
  }
  // Another player's car: each machine moves only its own.
  nudge(o){const c=this.car,p=o.pos;if(!o.solid||!Number.isFinite(p.x))return;const dx=c.x-p.x,dz=c.z-p.z;if(Math.abs(dx)>6||Math.abs(dz)>6)return;const s=Math.sin(p.yaw),k=Math.cos(p.yaw),a=dx*s+dz*k,b=dx*k-dz*s,px=(o.d.v.long+this.d.v.long)/2-abs(a),pz=(o.d.v.wide+this.d.v.wide)/2-abs(b);if(px<=0||pz<=0)return;const m=pz<px?[k*sign(b),-s*sign(b),pz*.5]:[s*sign(a),k*sign(a),px*.5],ov=o.u*(a===0?0:1),vx=c.u*Math.sin(c.yaw)-ov*s,vz=c.u*Math.cos(c.yaw)-ov*k,vn=vx*m[0]+vz*m[1];c.x+=m[0]*m[2];c.z+=m[1]*m[2];if(vn<0){const j=-vn*.6;c.u+=j*(m[0]*Math.sin(c.yaw)+m[1]*Math.cos(c.yaw));c.v+=j*(m[0]*Math.cos(c.yaw)-m[1]*Math.sin(c.yaw));if(vn<-1.5)this.emit('contact',{v:-vn});c.hit=max(c.hit,min(1,-vn/12))}c.sync()}
  // Put the car back on the road where it left it. Costs time, never distance.
  recover(){
    if(this.state!=='run'||this.pit)return false
    const c=this.car,w=c.wear,f=c.fuel;c.spawn(max(this.t.closed?-1e9:0,c.s-6),clamp(this.t.line[c.i],-this.t.half+1.5,this.t.half-1.5),0);c.soak=0;c.wear=w;c.fuel=f
    let ds=c.s-this.prev;if(this.t.closed&&abs(ds)>this.t.len/2)ds-=sign(ds)*this.t.len;this.total+=ds;this.prev=c.s
    if(this.mode==='trial'&&this.lap>0&&this.valid){this.valid=false;this.emit('invalid')}
    this.emit('recover');return true
  }
}
// Where the ghost was at a given lap time.
export function ghostAt(rec,time){
  const n=rec.length/6;if(n<2)return null
  let a=0,b=n-1;if(time>=rec[b*6])return null
  while(b-a>1){const m=a+b>>1;rec[m*6]<=time?a=m:b=m}
  const q=clamp((time-rec[a*6])/max(1e-4,rec[b*6]-rec[a*6]),0,1),f=e=>mix(rec[a*6+e],rec[b*6+e],q),dy=Math.atan2(Math.sin(rec[b*6+4]-rec[a*6+4]),Math.cos(rec[b*6+4]-rec[a*6+4]))
  return {x:f(1),y:f(2),z:f(3),yaw:rec[a*6+4]+dy*q,lean:f(5)}
}
// Sun height drives every light in the scene: -1 midnight, 1 noon.
export const sunHeight=sec=>Math.sin((sec/DAY-.25)*2*Math.PI)
export const nightness=sec=>1-smooth(-.1,.16,sunHeight(sec))
export {byId}
