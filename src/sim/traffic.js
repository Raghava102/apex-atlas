import {vehicles,derive} from './vehicles.js'
import {clamp,place,rng} from './track.js'
import {themes} from './themes.js'
const pool=vehicles.filter(v=>v.cls==='jdm').map(v=>derive(v))
// Everyday traffic in both directions, kept near the player.
export class Traffic{
  constructor(t,count=12){this.t=t;this.R=rng(Date.now());this.side=themes[t.def.theme].side;this.cars=[];for(let i=0;i<count;i++)this.cars.push(this.make(i%2?1:-1))}
  make(dir){const d=pool[Math.floor(this.R()*pool.length)],lane=Math.min(this.t.half*.5,3);return {d,dir,lane:lane*this.side*dir,name:'',s:0,n:0,u:0,color:Math.floor(this.R()*6),pos:{},lean:0,ay:0,steer:0,brakeOn:0,yawOff:dir>0?0:Math.PI,want:11+this.R()*7,wreck:0,live:false}}
  step(dt,car){
    const t=this.t,wrap=x=>t.closed?((x%t.len)+t.len)%t.len:x
    for(const c of this.cars){
      let gap=c.s-car.s;if(t.closed){if(gap>t.len/2)gap-=t.len;if(gap<-t.len/2)gap+=t.len}
      if(!c.live||Math.abs(gap)>430){const off=(c.live?330+this.R()*90:60+this.R()*360)*(c.dir<0||this.R()<.6?1:-1),s=wrap(car.s+off);if(s<30||!t.closed&&s>t.len-30){c.live=false;c.pos.x=1e6;continue}if(this.cars.some(o=>o!==c&&o.live&&o.dir===c.dir&&Math.abs(o.s-s)<48))continue;c.s=s;c.n=c.lane;c.u=c.want;c.live=true;c.wreck=0;c.slide=c.shove=0;c.dents=[];c.repaired=(c.repaired||0)+1;gap=off}
      let v=Math.min(c.want,Math.sqrt(4.2*t.grip/Math.max(.0008,Math.abs(place(t,c.s+c.dir*c.u,0,{}).k))));const pull=c.wreck>0;if(pull){c.wreck-=dt;v=c.wreck>3?4:0}
      let stop=99;const see=(s,n,u)=>{let g=(s-c.s)*c.dir;if(t.closed){if(g>t.len/2)g-=t.len;if(g<-t.len/2)g+=t.len}if(g>0&&g<9+c.u*1.6&&Math.abs(n-c.n)<2.2)v=Math.min(v,Math.max(0,g<8?0:Math.max(0,u*c.dir)+(g-8)*.55));if(g>0&&g<60&&Math.abs(n-c.n)<2.2){const o=Math.max(0,u*c.dir);stop=Math.min(stop,Math.sqrt(o*o+13*Math.max(0,g-6)))}}
      for(const o of this.cars)if(o!==c&&o.live)see(o.s,o.n,o.u*o.dir);see(car.s,car.n,car.u*Math.cos(car.yaw-car.r.yaw))
      const a=c.u>stop?-9.5:clamp((v-c.u)*1.4,-7,1.8);c.u=Math.max(0,c.u+a*dt);c.brakeOn=a<-1.5?1:0;const back=!pull&&Math.abs(c.n-c.lane)>.4&&this.cars.some(o=>o!==c&&o.live&&o.dir===c.dir&&Math.abs(o.s-c.s)<11&&Math.abs(o.n-c.lane)<2);if(back)c.u=Math.max(0,c.u-6*dt);else c.n+=((pull?Math.sign(c.lane)*(Math.max(1.2,t.half-.55)):c.lane)-c.n)*Math.min(1,dt*(pull?1.3:.8));if(c.slide){c.slide*=Math.exp(-1.2*dt);if(c.slide>-.05)c.slide=0}if(c.shove){c.n+=c.shove*dt;c.shove*=Math.exp(-3*dt)}c.jam=c.u<.4&&Math.abs(gap)<8?(c.jam||0)+dt:0;if(c.jam>2&&Math.abs(c.n-car.n)<2.3)c.n=clamp(c.n+(c.n>=car.n?1:-1)*1.4*dt,-t.half-.4,t.half+.4);c.s=wrap(c.s+(c.u+(c.slide||0))*c.dir*dt);if(!t.closed&&(c.s<12||c.s>t.len-12))c.live=false
      place(t,c.s,c.n,c.pos);c.ay=c.u*c.u*c.pos.k*c.dir
    }
    // Traffic is solid to itself: shunts pass down the queue.
    for(let k=0;k<3;k++)for(const a of this.cars)for(const b of this.cars){if(a===b||!a.live||!b.live)continue;let g=a.s-b.s;if(t.closed){if(g>t.len/2)g-=t.len;if(g<-t.len/2)g+=t.len}const L=(a.d.v.long+b.d.v.long)/2+.15,W=(a.d.v.wide+b.d.v.wide)/2+.05,dn=a.n-b.n;if(g<0||g>=L||Math.abs(dn)>=W)continue
      if(W-Math.abs(dn)<.35){const q=(W-Math.abs(dn))/2*Math.sign(dn||1);a.n+=q;b.n-=q}else{const q=(L-g)/2;a.s=wrap(a.s+q);b.s=wrap(b.s-q);if(a.dir===b.dir){const r=a.dir>0?b:a,f=a.dir>0?a:b;r.u=Math.min(r.u,f.u);if((f.slide||0)<0){r.slide=Math.min(r.slide||0,f.slide*.6)}}else a.u=b.u=0}
      place(t,a.s,a.n,a.pos);place(t,b.s,b.n,b.pos)}
  }
}
