import {derive,vehicles,byId} from './vehicles.js'
import {clamp,mix,place,speedProfile,rng,seedOf,smooth} from './track.js'
import {Vehicle,TICK,overlap} from './physics.js'
import {Loose} from './loose.js'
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
    if(this.shove){this.n=clamp(this.n+this.shove*dt,-t.half-t.run+1.1,t.half+t.run-1.1);this.shove*=Math.exp(-3*dt)}
    this.yawOff=this.u>3?Math.atan2(slide,this.u):0
    if(this.slide){this.slide*=Math.exp(-2*dt);if(this.slide>-.05)this.slide=0}const ds=(this.u+(this.slide||0))*dt/max(.3,1-this.n*this.pos.k);this.s+=ds;this.total+=ds
    if(t.closed&&this.s>=t.len)this.s-=t.len
    if(!t.closed)this.s=min(this.s,t.len-3)
    place(t,this.s,this.n,this.pos);this.ay=this.u*this.u*this.pos.k;this.lean+=(clamp(Math.atan(this.ay/9.81),-1.1,1.1)-this.lean)*min(1,dt*6)
    void top
  }
}
const launch=(d,u)=>{const P=d.kw*900/d.kg/max(8,u);return min(P,d.mu*9.81*(d.split>0&&d.split<1?.95:.72))}
export class Session{
  constructor(track,vehicle,{mode='trial',tune,assists,laps,difficulty=1,ghost=null,color,minutes=12,land=null,traffic=0,slot=null,field=0,scenery=null}={}){
    this.t=track;this.mode=mode;this.d=derive(vehicle,tune);this.land=mode==='free'?land:null;this.car=new Vehicle(track,this.d,assists,this.land);this.net=slot!==null;this.loose=scenery?new Loose(track,scenery,mode):null;this.found=new Set();this.traffic=mode==='free'&&traffic?new Traffic(track,traffic):null;this.color=color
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
    if(this.land){for(const q of this.land.spots)if(!this.found.has(q.id)&&Math.hypot(q.x-c.x,q.z-c.z)<11){this.found.add(q.id);this.emit('found',{spot:q,count:this.found.size})}{const g=this.land.gate,k=this.land.prize;if(g&&!this.net&&!this.gone&&Math.hypot(g.x-c.x,g.z-c.z)<9){this.gone=true;this.emit('gate',{})}if(k&&!this.gone&&Math.hypot(k.x-c.x,k.z-c.z)<5.5){this.gone=true;this.emit('key',{})}}if(c.soak>2.2){c.soak=0;this.recover()}}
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
    this.collide();if(this.loose)this.loose.step(this,dt)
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
  bumpTraffic(){for(const o of this.traffic.cars)if(o.live)this.crash(o,true)}
  // Two solid cars. Both are moved clear and share the momentum of the hit.
  crash(o,traffic){
    const c=this.car,p=o.pos,t=this.t,oy=p.yaw+(o.yawOff||0),h=overlap(c.x,c.z,c.yaw,this.d.v.long*.49,this.d.v.wide*.49,p.x,p.z,oy,o.d.v.long*.49,o.d.v.wide*.49);if(!h)return
    const [nx,nz,depth]=h,dir=o.dir||1,m1=this.d.kg,m2=o.d.kg,share=m2/(m1+m2),sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),along=nx*sy+nz*cy,left=nx*cy-nz*sy
    c.x+=nx*depth*share;c.z+=nz*depth*share;const back=depth*(1-share);const wide=traffic?t.half+2.2:t.half+t.run-1;o.n=clamp(o.n-left*back,-wide,wide);const ds=-along*back;o.s=t.closed?(o.s+ds+t.len)%t.len:clamp(o.s+ds,0,t.len-1);if(o.total!==undefined)o.total+=ds
    const S=Math.sin(c.yaw),C=Math.cos(c.yaw),vx=c.u*S+c.v*C,vz=c.u*C-c.v*S,ou=(o.u+(o.slide||0))*dir,vn=(vx-ou*sy)*nx+(vz-ou*cy)*nz
    if(vn<0){const j=-1.14*vn/(1/m1+1/m2),dv=j/m1,e=-vn;c.contact(nx,nz,(c.x+p.x)/2,(c.z+p.z)/2);c.hit=max(c.hit,min(1,e/12));c.lastImpact=max(c.lastImpact||0,e*.6)
      const ax=vx+nx*dv,az=vz+nz*dv;c.u=ax*S+az*C;c.v=(ax*C-az*S)*.8;c.w+=clamp(((p.x-c.x)*nz-(p.z-c.z)*nx)*e*.05,-1,1);const nu=(o.u+(o.slide||0))-j/m2*along*dir;o.u=max(0,nu);o.slide=min(0,nu);o.shove=clamp((o.shove||0)-left*j/m2,-5,5)
      if(e>2.6){const f=(c.x-p.x)*Math.sin(oy)+(c.z-p.z)*Math.cos(oy),q=(c.x-p.x)*Math.cos(oy)-(c.z-p.z)*Math.sin(oy),L=o.d.v.long/2,W=o.d.v.wide/2;(o.dents||(o.dents=[])).push({f:clamp(f,-L,L),q:clamp(q,-W,W),il:-(nx*Math.cos(oy)-nz*Math.sin(oy)),fw:-(nx*Math.sin(oy)+nz*Math.cos(oy)),d:clamp((e-2.2)*.0125,0,.34),v:e})}
      if(e>1.5)this.emit('contact',{v:e});if(traffic&&e>4&&o.wreck<=0)o.wreck=5}
    place(t,o.s,o.n,p);c.sync()
  }
  // Rivals are solid to each other too: the one behind lifts, both make room.
  separate(){
    const l=this.rivals,t=this.t;for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j];if(a.remote||b.remote)continue;const h=overlap(a.pos.x,a.pos.z,a.pos.yaw+a.yawOff,a.d.v.long*.5,a.d.v.wide*.5,b.pos.x,b.pos.z,b.pos.yaw+b.yawOff,b.d.v.long*.5,b.d.v.wide*.5);if(!h)continue
      const sy=Math.sin(a.pos.yaw),cy=Math.cos(a.pos.yaw),al=h[0]*sy+h[1]*cy,lf=h[0]*cy-h[1]*sy,lim=t.half+t.run-1.1;for(const [o,k] of [[a,.5],[b,-.5]]){o.n=clamp(o.n+lf*h[2]*k,-lim,lim);const ds=al*h[2]*k;o.s+=ds;o.total+=ds;if(t.closed)o.s=(o.s+t.len)%t.len}
      if(Math.abs(al)>.6){const [f,r]=al>0?[a,b]:[b,a];r.u=min(r.u,f.u)}for(const o of [a,b])place(t,o.s,o.n,o.pos)}
  }
  collide(){for(const r of this.rivals)r.remote?this.nudge(r):this.crash(r);this.separate()}
  // Another player's car: each machine moves only its own.
  nudge(o){const c=this.car,p=o.pos;if(!o.solid||!Number.isFinite(p.x))return;const m=overlap(c.x,c.z,c.yaw,this.d.v.long*.49,this.d.v.wide*.49,p.x,p.z,p.yaw,o.d.v.long*.49,o.d.v.wide*.49);if(!m)return;const S=Math.sin(c.yaw),C=Math.cos(c.yaw),vx=c.u*S+c.v*C-o.u*Math.sin(p.yaw),vz=c.u*C-c.v*S-o.u*Math.cos(p.yaw),vn=vx*m[0]+vz*m[1];c.x+=m[0]*m[2]*.55;c.z+=m[1]*m[2]*.55;if(vn<0){const j=-vn*.6;c.contact(m[0],m[1],(c.x+p.x)/2,(c.z+p.z)/2);c.u+=j*(m[0]*S+m[1]*C);c.v+=j*(m[0]*C-m[1]*S);if(vn<-1.5)this.emit('contact',{v:-vn});c.hit=max(c.hit,min(1,-vn/12))}c.sync()}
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
