import {G,RHO,wheelForce,airPower} from './vehicles.js'
import {clamp,mix,place,project,smooth,nearestDistance} from './track.js'
import {puddleAt} from './seasons.js'
const {sin,cos,abs,min,max,sqrt,atan2,atan,hypot,sign}=Math
export const TICK=1/120
export const assistsDefault={abs:true,tcs:true,stability:true,auto:true}
// Two-axle vehicle model: slip-angle tyres, load transfer, downforce, engine
// torque through real ratios. No steering is ever added by the road itself.
export class Vehicle{
  constructor(track,spec,assists={},land=null){
    this.t=track;this.land=land;this.splash=0;this.soak=0;this.puddle=0;this.d=spec;this.assists={...assistsDefault,...assists};this.r={};this.wear=0;this.fuel=1;this.spawn(track.start,0)
  }
  spawn(s,n=0,speed=0){
    const p=place(this.t,s,n);this.x=p.x;this.z=p.z;this.y=p.y;this.yaw=p.yaw;this.s=((s%this.t.len)+this.t.len)%this.t.len;this.n=n;this.i=p.i
    this.u=speed;this.v=0;this.w=0;this.ax=0;this.ay=0;this.steer=0;this.rpm=this.d.idle;this.gear=0;this.cut=0;this.boost=0;this.lean=0;this.brakeOn=0;this.gas=0
    this.slipF=this.slipR=0;this.spin=0;this.hit=0;this.off=false;this.rough=0;this.reverse=false;this.health=1;this.dents=[];this.repaired=(this.repaired||0)+1;this.down=0;this.touch=null;this.edge=0;this.over=0;this.pitch=0;this.roll=0;this.launch=false
    if(speed)this.gear=this.idealGear(speed)
    this.sync();return this
  }
  idealGear(u){let g=0;const w=this.d.red*Math.PI/30*this.d.r;while(g<this.d.ratios.length-1&&u*this.d.ratios[g]>w*.9)g++;return g}
  sync(){project(this.t,this.x,this.z,this.i,this.r);const r=this.r;this.i=r.i;this.s=r.s;this.n=r.n;this.y=r.y
    if(this.land)this.ground(r)}
  // Off the road in free roam the car stands on the land itself: the ground is
  // felt under all four corners, so no wheel ever sinks into a slope.
  ground(r){
    const t=this.t,L=this.land;if((this.tk=(this.tk||0)+1)%24===0&&abs(this.n)>t.half+4){const [d,i]=nearestDistance(t,this.x,this.z,3);if(i>=0&&d<abs(this.n)-3)project(t,this.x,this.z,i,r),this.i=r.i,this.s=r.s,this.n=r.n}
    const w=smooth(t.half-.6,t.half+.5,abs(this.n));if(w<=0)return;const a=this.d.wb/2,c=this.d.bike?.12:this.d.v.wide/2-.12,sy=sin(this.yaw),cy=cos(this.yaw),ry=sin(r.yaw),rc=cos(r.yaw),H=(f,l)=>{const dx=sy*f+cy*l,dz=cy*f-sy*l,al=dx*ry+dz*rc,la=dx*rc-dz*ry,n=this.n+la;return L.surface(r.y+al*r.g-la*r.bank,n,this.x+dx,this.z+dz)},A=H(a,c),B=H(a,-c),C=H(-a,c),D=H(-a,-c),m=H(0,0)
    const gf=clamp((A+B-C-D)/(4*a),-1.2,1.2),gl=clamp((A+C-B-D)/(4*c),-1.2,1.2),rel=this.yaw-r.yaw,cr=cos(rel),sr=sin(rel);let y=(A+B+C+D)/4;y=max(y,m,max(A-gf*a-gl*c,B-gf*a+gl*c,C+gf*a-gl*c,D+gf*a+gl*c)-.06)
    // Turn body-axis slopes back into road axes, the form the rest of the model uses.
    r.g=mix(r.g,gf*cr-gl*sr,w);r.bank=mix(r.bank,-(gf*sr+gl*cr),w);r.kv*=1-w;this.y=r.y=mix(r.y,y+.02,w)
  }
  get kmh(){return hypot(this.u,this.v)*3.6}
  get beta(){return abs(this.u)>3?atan2(this.v,abs(this.u)):0}
  shiftUp(){if(this.gear<this.d.ratios.length-1&&this.cut<=0){this.gear++;this.cut=this.d.shift}}
  shiftDown(){if(this.gear>0&&this.cut<=0&&abs(this.u)*this.d.ratios[this.gear-1]/this.d.r*30/Math.PI<this.d.red*1.02){this.gear--;this.cut=this.d.shift*.6}}
  // Grip under the car, from the surface it is standing on.
  surface(){
    const e=abs(this.n)-this.t.half,g=this.t.grip*(1-.24*this.wear)
    this.off=e>.35;if(this.land)return e>.35?g*mix(.86,.66,clamp((e-.35)/2,0,1)):g
    return e>.35?g*(this.t.def.theme==='salt'?.92:mix(.8,.56,clamp((e-.35)/1.5,0,1))):e>0?g*.97:g
  }
  step(input,dt=TICK){
    const d=this.d,t=this.t,r=this.r,A=this.assists,kg=d.kg*(1+.04*this.fuel-.04)
    // A bike that has gone down slides to a stop, then is picked up.
    if(this.down>0){this.down-=dt;input={brake:this.u>1?.5:.2};if(this.down<=0){this.down=0;this.u=min(this.u,3)}}
    let gas=clamp(input.gas||0,0,1),brk=clamp(input.brake||0,0,1),hand=clamp(input.hand||0,0,1)
    const speed=hypot(this.u,this.v),mu=this.surface(),q=.5*t.rho*this.u*abs(this.u),down=abs(q)*d.cla
    // Holding brake at a standstill selects reverse.
    if(this.u<.6&&brk>.1&&gas<.05){this.reverse=true}
    if(gas>.05||this.u>1)this.reverse=false
    let revGas=0;if(this.reverse){revGas=brk;brk=gas}
    if(this.fuel<=0)gas*=.25
    // Load on each axle. Banks and dips press the car into the road.
    const N=max(kg*G*.2,kg*(G+this.u*this.u*clamp(r.kv,-.02,.02))+down),tr=kg*this.ax*d.cg/d.wb
    const Nf=clamp(N*d.b/d.wb-tr,N*.02,N*.98),Nr=N-Nf
    // Steering lock narrows with speed so a key press asks for grip, not a spin.
    const peak=d.bike?.085:.115,geo=atan(d.wb*d.mu*mu*(G+down/kg)/max(16,speed*speed)),lock=min(d.lock,geo+peak)
    let want=-clamp(input.steer||0,-1,1)*lock
    if(A.stability&&this.u>8)want+=clamp(this.beta*.9,-.35,.35)*clamp(abs(this.beta)*9-.25,0,1)
    const rate=d.bike?3.4:4.2;this.steer+=clamp(want-this.steer,-rate*dt,rate*dt)
    const st=this.steer
    // Gearbox and engine.
    if(this.cut>0)this.cut-=dt
    const wheelRpm=abs(this.u)*d.ratios[this.gear]/d.r*30/Math.PI
    if(A.auto&&this.cut<=0&&!this.reverse){
      if(wheelRpm>d.red*.965&&this.gear<d.ratios.length-1)this.shiftUp()
      else if(this.gear>0){const low=wheelRpm*d.ratios[this.gear-1]/d.ratios[this.gear];if(low<d.red*(brk>.2||gas>.7?.84:.6))this.shiftDown()}
    }
    const slipRpm=gas>0?d.idle+(d.red*.55-d.idle)*gas:d.idle
    const target=max(this.gear===0||this.reverse?slipRpm:d.idle,wheelRpm*(1+this.spin*.25))
    this.rpm+=(min(target,d.red*1.01)-this.rpm)*min(1,dt*22)
    this.gas+=(gas-this.gas)*min(1,dt*(gas>this.gas?14:22));this.boost+=((gas>.5?1:0)-this.boost)*min(1,dt*(d.curve==='turbo'?2.2:20))
    let drive=this.cut>0||this.reverse?0:wheelForce(d,max(0,this.u),this.gear,this.gas,t.rho)*(.7+.3*(this.health??1))*(d.curve==='turbo'?.68+.32*this.boost:1)
    if(this.reverse)drive=-min(kg*3.2,d.peak*3/d.r)*revGas*(this.u>-9?1:0)
    if(input.limit&&this.u>input.limit)drive=0
    if(gas<.05&&!this.reverse&&d.curve!=='none')drive-=clamp(this.u,0,1)*kg*(d.cls==='formula'?1.5:.7)*this.rpm/d.red
    // Wheelie and stoppie limits come from the short, tall bike itself.
    if(d.bike){const lim=kg*G*d.b/d.cg*.97+down*.5;if(drive>lim)drive=lim}
    let fxF=drive*d.split,fxR=drive*(1-d.split)
    const capF=d.muF*mu*Nf,capR=d.muR*mu*Nr
    // Driven axle past its grip: traction control trims it, otherwise it spins.
    this.spin=0;let spinF=false,spinR=false
    const lim=(fx,cap,rear)=>{
      if(abs(fx)<=cap*.96)return fx
      if(A.tcs)return sign(fx)*cap*(abs(this.steer)>.03?.8:.93)
      this.spin=clamp(abs(fx)/cap-.9,0,1.5);if(rear)spinR=true;else spinF=true
      return sign(fx)*cap*.86
    }
    if(d.split>0&&d.split<1&&A.tcs){const tot=fxF+fxR,cap=capF+capR;if(abs(tot)>cap*.9){const k=sign(tot)*.9;fxF=capF*k;fxR=capR*k}}
    else{if(fxF)fxF=lim(fxF,capF,false);if(fxR)fxR=lim(fxR,capR,true)}
    // Brakes.
    const roll=clamp(abs(this.u)/.6,0,1)*sign(this.u||1),total=brk*(d.mu*mu*N*1.12)
    let bF=total*(A.abs?Nf/N*.6+d.bias*.4:d.bias),bR=total-bF,lockF=false,lockR=false
    if(d.bike){const m=(kg*G*d.a/d.cg*.95+down*.5)/max(1,bF+bR);if(m<1){bF*=m;bR*=m}}
    if(bF>capF*.94){if(A.abs)bF=capF*.93;else{lockF=true;bF=capF*.8}}
    if(bR>capR*.94){if(A.abs)bR=capR*.9;else{lockR=true;bR=capR*.8}}
    if(hand>.1&&!d.bike){bR=capR*.72*hand;lockR=true}
    fxF-=bF*roll;fxR-=bR*roll
    this.brakeOn=brk
    // Lateral tyre forces, reduced by whatever the tyre spends lengthwise.
    const ul=max(abs(this.u),4.5),aF=atan2(this.v+d.a*this.w,ul)-st*(this.u<-.5?-1:1),aR=atan2(this.v-d.b*this.w,ul)
    this.slipF=aF;this.slipR=aR
    const B=d.cls==='formula'?17:d.bike?15:12.5,C=1.38,curve=a=>-sin(C*atan(B*a)),room=(fx,cap)=>sqrt(max(.04,1-(fx/max(1,cap))**2))
    let fyF=capF*curve(aF)*room(fxF,capF),fyR=capR*curve(aR)*room(fxR,capR)
    if(lockF)fyF*=.3;if(lockR)fyR*=.42;if(spinR)fyR*=.55;if(spinF)fyF*=.45
    // Road shape and air.
    const rel=this.yaw-r.yaw,crossSlope=r.bank,along=-G*(r.g*cos(rel)-0),side=G*(crossSlope*cos(rel)+r.g*sin(rel))
    const wetR=t.season?t.season.wet:0;this.puddle=wetR>.3&&!this.off&&abs(this.n)<t.half?puddleAt(this.s,this.n,t.half)*wetR:0;if(this.water)this.puddle=1
    const drag=q*d.cda+(this.puddle>.2?kg*this.puddle*min(1.6,speed*.045)*sign(this.u):0)+(this.water?kg*2.6*clamp(this.u,-1,1):0)+(this.off&&t.def.theme!=='salt'?kg*(speed>1?(this.land?.55:1.9):0)*sign(this.u):0)+.012*kg*G*clamp(this.u,-1,1)
    const fx=fxR+fxF*cos(st)-fyF*sin(st)-drag,fy=fyR+fyF*cos(st)+fxF*sin(st)
    const ax=fx/kg+along*clamp(speed/.4+gas+revGas,0,1),ay=fy/kg+side*clamp(speed/3,0,1)
    this.ax+=(clamp(fx/kg,-70,40)-this.ax)*min(1,dt*14);this.ay+=(fy/kg-this.ay)*min(1,dt*14)
    let u=this.u+(ax+this.v*this.w)*dt,v=this.v+(ay-this.u*this.w)*dt,w=this.w+(d.a*(fyF*cos(st)+fxF*sin(st))-d.b*fyR)/d.iz*dt
    if(A.stability&&abs(this.beta)>.2)w-=w*min(1,dt*3.2)
    // A rider holds a lean, which ties the bike's yaw rate to its steered arc.
    if(d.bike&&u>3){const cap=d.mu*mu*(G+down/kg)*.97/u,arc=clamp(u*Math.tan(st)/d.wb*.9,-cap,cap);w+=(arc-w)*min(1,dt*9);v-=v*min(1,dt*2.5)}
    // Tyre slip is undefined at walking pace, so steer geometrically there.
    const low=1-clamp((abs(u)-1.5)/3.5,0,1)
    if(low>0){const wk=u*Math.tan(st)/d.wb;w=mix(w,wk,min(1,low*dt*40));v=mix(v,wk*d.b,min(1,low*dt*40))}
    if(brk>.05&&abs(u)<.35&&gas<.05&&!this.reverse){u=0;v=0;w=0}
    if(gas<.02&&brk<.02&&abs(u)<.25&&abs(r.g)<.12&&!this.reverse){u=0;v=0;w=0}
    this.u=u;this.v=v;this.w=clamp(w,-5,5)
    this.yaw+=this.w*dt
    this.x+=(u*sin(this.yaw)+v*cos(this.yaw))*dt;this.z+=(u*cos(this.yaw)-v*sin(this.yaw))*dt
    this.sync();this.land?this.world(dt):this.walls(dt)
    this.lean+=((this.down>.35?1.38*sign(this.lean||1):clamp(atan(this.ay/G),-1.12,1.12))-this.lean)*min(1,dt*7)
    this.pitch+=(clamp(-this.ax*.0032,-.05,.05)-this.pitch)*min(1,dt*9);this.roll+=(clamp(this.ay*.0042,-.06,.06)-this.roll)*min(1,dt*9)
    this.rough=(this.off?1:abs(this.n)>t.half-.2?.5:0)*clamp(speed/25,0,1)
    if(this.hit>0)this.hit-=dt
    if(!Number.isFinite(this.x+this.z+this.u+this.v+this.w+this.yaw))this.spawn(this.s||0,0)
  }
  // Trees, buildings, water and the edge of the map in free roam.
  world(dt){
    const L=this.land,l=this.d.v.long*.32,r=this.d.v.wide*.5;this.water=L.water!==null&&this.y<L.water-.15
    if(this.water){this.soak+=dt;this.y=max(this.y,L.water-.75)}else this.soak=0
    for(const q of this.d.bike?[0]:[l,0,-l]){const h=L.hit(this.x+sin(this.yaw)*q,this.z+cos(this.yaw)*q,r);if(h){this.contact(h[0],h[1],this.x+sin(this.yaw)*q-h[0]*r,this.z+cos(this.yaw)*q-h[1]*r);this.bump(h[0],h[1],h[2],q);}}
// The map ends in a hard line that no speed can cross.
    const m=30,X=clamp(this.x,L.x0+m,L.x1-m),Z=clamp(this.z,L.z0+m,L.z1-m);if(X!==this.x||Z!==this.z){const ox=X-this.x,oz=Z-this.z,n=hypot(ox,oz);this.bump(ox/n,oz/n,n,0);this.sync();this.over=(this.over||0)+dt}else this.over=0
    this.edge=clamp(1-(min(this.x-L.x0,L.x1-this.x,this.z-L.z0,L.z1-this.z)-m)/110,0,1)
  }
  bump(nx,nz,depth,arm){
    this.x+=nx*depth;this.z+=nz*depth;const vx=this.u*sin(this.yaw)+this.v*cos(this.yaw),vz=this.u*cos(this.yaw)-this.v*sin(this.yaw),vn=vx*nx+vz*nz;if(vn>=0)return
    const k=-vn*1.18,ax=vx+nx*k,az=vz+nz*k;this.hit=max(this.hit,min(1,-vn/14));this.lastImpact=-vn;const f=max(.5,1-(-vn)*.015);this.u=(ax*sin(this.yaw)+az*cos(this.yaw))*f;this.v=(ax*cos(this.yaw)-az*sin(this.yaw))*f;this.w=this.w*.6+clamp(arm*(nx*cos(this.yaw)-nz*sin(this.yaw))*-vn*.12,-1.6,1.6)
  }
  // Barriers sit beyond the verge and meet the nearest corner of the car, at
  // whatever angle it arrives. Glancing hits scrape, square hits stop you.
  walls(){
    const t=this.t,r=this.r,rel=this.yaw-r.yaw,l=this.d.v.long*.48,w=this.d.v.wide/2,reach=abs(sin(rel))*l+abs(cos(rel))*w,lim=t.half+t.run-reach
    // A road that ends is closed off across its full width.
    if(!t.closed){const e=this.i<=1?-1:this.i>=t.n-2?1:0;if(e){const q=e<0?0:t.n-1,a=((this.x-t.x[q])*sin(t.yaw[q])+(this.z-t.z[q])*cos(t.yaw[q]))*e+abs(cos(rel))*l+abs(sin(rel))*w;if(a>0){const nx=-sin(t.yaw[q])*e,nz=-cos(t.yaw[q])*e;this.contact(nx,nz,this.x-nx*l,this.z-nz*l);this.bump(nx,nz,a,0);project(t,this.x,this.z,this.i,this.r);this.s=this.r.s;this.n=this.r.n}}}
    if(abs(this.n)<=lim)return
    const side=sign(this.n),vx=this.u*sin(this.yaw)+this.v*cos(this.yaw),vz=this.u*cos(this.yaw)-this.v*sin(this.yaw)
    let tan=vx*sin(r.yaw)+vz*cos(r.yaw),nor=(vx*cos(r.yaw)-vz*sin(r.yaw))
    const over=abs(this.n)-lim;this.x-=cos(r.yaw)*over*side;this.z+=sin(r.yaw)*over*side;this.n=lim*side
    // The corner that touched, in car axes: forward f, left q.
    const f=l*(sign(sin(rel))*side||1),q=w*(sign(cos(rel))*side||1);this.touch={f,q,nx:-cos(r.yaw)*side,nz:sin(r.yaw)*side,v:max(0,nor*side),slide:abs(tan),rail:1}
    if(nor*side<=0)return
    const impact=abs(nor);this.hit=max(this.hit,min(1,impact/14));this.lastImpact=impact;this.harm(f,q,-side*cos(rel),-side*sin(rel),impact)
    nor*=-.22;tan*=max(.35,1-impact*.028)
    const nx=tan*sin(r.yaw)+nor*cos(r.yaw),nz=tan*cos(r.yaw)-nor*sin(r.yaw)
    // Turn the nose along the barrier so the car can drive away.
    const along=abs(Math.atan2(sin(this.yaw-r.yaw),cos(this.yaw-r.yaw)))<Math.PI/2?r.yaw:r.yaw+Math.PI
    const err=Math.atan2(sin(along-this.yaw),cos(along-this.yaw));this.yaw+=err*min(.5,.08+impact*.03)*(1-.8*min(1,over*4));this.w*=.4
    this.u=nx*sin(this.yaw)+nz*cos(this.yaw);this.v=nx*cos(this.yaw)-nz*sin(this.yaw)
  }
  // World-space touch point to car axes, for damage and sparks.
  contact(nx,nz,px,pz){const dx=px-this.x,dz=pz-this.z,sy=sin(this.yaw),cy=cos(this.yaw),l=this.d.v.long/2,w=this.d.v.wide/2;let f=dx*sy+dz*cy,q=dx*cy-dz*sy;f=clamp(f,-l,l);q=clamp(q,-w,w);const vx=this.u*sy+this.v*cy,vz=this.u*cy-this.v*sy,v=max(0,-(vx*nx+vz*nz));this.touch={f,q,nx,nz,v,slide:abs(vx*nz-vz*nx)};this.harm(f,q,nx*cy-nz*sy,nx*sy+nz*cy,v)}
  // Bodywork gives way above about 3 m/s. Heavy damage costs power and grip.
  // il, if: direction the metal is pushed, in car axes (left, forward).
  harm(f,q,il,fw,v){if(v<2.6)return;const d=clamp((v-2.2)*.0125,0,.34);(this.dents||(this.dents=[])).push({f,q,il,fw,d,v});this.health=max(.25,(this.health??1)-(v-2.6)*.0125);if(this.d.bike&&v>9)this.down=1.7}
}
// Overlap of two rectangles on the ground: the shortest push that frees a from b.
export function overlap(ax,az,ay,al,aw,bx,bz,by,bl,bw){
  const dx=ax-bx,dz=az-bz;if(dx*dx+dz*dz>(al+bl+2)**2)return null;let best=null;const S=[sin(ay),cos(ay)],Q=[sin(by),cos(by)]
  for(const [x,z] of [[S[0],S[1]],[S[1],-S[0]],[Q[0],Q[1]],[Q[1],-Q[0]]]){const d=dx*x+dz*z,r=al*abs(S[0]*x+S[1]*z)+aw*abs(S[1]*x-S[0]*z)+bl*abs(Q[0]*x+Q[1]*z)+bw*abs(Q[1]*x-Q[0]*z),p=r-abs(d);if(p<=0)return null;if(!best||p<best[2])best=d<0?[-x,-z,p]:[x,z,p]}
  return best
}
// A driver for tests, the menu backdrop and cool-down laps: steers toward the
// racing line and follows a speed profile using ordinary control inputs.
export function autopilot(car,profile,skill=.9){
  const t=car.t,look=clamp(5+abs(car.u)*.42,6,70),p=place(t,car.s+look,0),i=t.at(Math.round((car.s+look)/t.ds)),n=t.line[i]
  const tx=p.x+cos(p.yaw)*n-car.x,tz=p.z-sin(p.yaw)*n-car.z,ang=atan2(tx,tz)-car.yaw,e=atan2(sin(ang),cos(ang))
  const curv=2*sin(e)/hypot(tx,tz),speed=max(4,car.u),d=car.d,geo=atan(d.wb*curv)+curv*speed*speed*.0009
  const lock=min(d.lock,atan(d.wb*d.mu*t.grip*(G+.5*t.rho*d.cla*speed*speed/d.kg)/max(16,speed*speed))+(d.bike?.085:.115))
  let v=Infinity;for(let q=0;q<=3;q++)v=min(v,profile[t.at(car.i+1+q)])
  v*=skill;const dv=v-car.u
  return {steer:clamp(-geo*1.25/lock,-1,1),gas:clamp(dv*.5+.25,0,1),brake:dv<-1?clamp(-dv*.22,0,1):0}
}
