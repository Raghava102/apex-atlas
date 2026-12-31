import {rng,seedOf,place,clamp,nearestDistance} from './track.js'
const {sin,cos,abs,hypot,PI,min,max}=Math
// Roadside things that break free when a car runs into them. Sizes in metres,
// mass in kg. Everyone in a room starts with the same set in the same places.
export const kinds={
  cone:{w:.36,h:.7,l:.36,m:4},post:{w:.12,h:1.05,l:.06,m:6},chevron:{w:.1,h:1.7,l:.86,m:26},sign:{w:.1,h:2.6,l:.8,m:34},bin:{w:.6,h:1.05,l:.6,m:24},crate:{w:.62,h:.42,l:.5,m:14},
  barrel:{w:.6,h:.95,l:.6,m:30},bale:{w:1.1,h:.62,l:.72,m:60},tyre:{w:.66,h:.92,l:.66,m:46},board:{w:.12,h:1.0,l:2.2,m:22},drum:{w:.7,h:1.0,l:.7,m:20}
}
export class Loose{
  constructor(t,land,mode){
    this.t=t;this.land=land;this.list=[];const R=rng(seedOf(t.id)+4242),d=t.def,W=t.half,inn=mode==='free'?W+.75:W+t.run-.55,road=d.type==='road',th=land.th,add=(kind,s,n,ry=0,y=0,pic=0)=>{const p=place(t,s,n);if(nearestDistance(t,p.x,p.z)[0]<W+.2)return;const k=kinds[kind];this.list.push({id:this.list.length,kind,...k,x:p.x,z:p.z,y:(mode==='free'?land.surface(p.y,n,p.x,p.z):p.y-.05)+y,yaw:p.yaw+ry,i:p.i,pic,on:false})}
    if(d.type==='speed'||d.type==='drag'){for(let s=t.start-20;s<t.finish+40;s+=d.type==='drag'?24:120)for(const q of [-1,1])add('cone',s,q*(W+.6));this.index();return}
    // Warning signs before bends and chevrons round the tight ones.
    if(road&&th.shrub&&!land.dem){let last=-1e3;for(let q=0;q<t.corners.length;q++){const c=t.corners[q];if(c.r>85||c.a*t.ds-last<95)continue;const s=c.a*t.ds-48;if(s<30)continue;last=c.a*t.ds;const nx=t.corners[q+1],k=nx&&nx.a-c.b<14&&nx.dir!==c.dir?2:c.dir>0?1:0;for(const [S,K] of [[s,k],[s-22,c.r<34?3:4]])if(S>=20)add('sign',S,th.side*(W+t.run+.75),PI/2,0,K)}}
    for(const c of t.corners.filter(c=>c.r<(road?95:70))){const s=-c.dir,st=max(2,Math.floor((c.b-c.a)/6));for(let i=c.a;i<=c.b;i+=st)add('chevron',i*t.ds,s*(W+t.run+.62),PI/2+(s>0?-1:1)*.35,0,c.dir>0?1:0)}
    // Bends get posts on public roads, tyre stacks and boards on circuits.
    for(const c of t.corners){const out=-c.dir,a=c.a*t.ds,b=c.b*t.ds
      if(road){if(t.run>.3)for(let s=a-24;s<b+24;s+=9)if(s>5&&s<t.len-5&&R()<.85)add('post',s,out*(mode==='free'?W+.55:W+t.run-.28))}
      else{if(t.run>2.4&&c.r<140)for(let s=(a+b)/2-14;s<(a+b)/2+16;s+=.74)add('tyre',(s+t.len)%t.len,out*(W+t.run-.42));if(t.run>2.4)for(const [m,q] of [[150,1],[100,1],[50,1]])add('board',(a-m+t.len)%t.len,out*(W+min(t.run-.6,2.6))*q,PI/2)}}
    if(mode==='free')for(let s=30,k=0;s<t.len-30;s+=70+R()*150,k++){const q=R()<.5?-1:1,i=t.at(Math.round(s/t.ds)),n=q*(W+1.5+R()*.8);const set=th.build?['bin','crate','cone','drum']:d.place.includes('India')?['drum','crate','bale','cone']:['bale','crate','barrel','cone'],kd=set[Math.floor(R()*4)];void i;for(let e=0;e<1+Math.floor(R()*3);e++)add(kd,s+e*.95,n+(R()-.5)*.3,R()*.8)}
    this.index()
  }
  index(){this.grid=new Map();for(const o of this.list){const k=Math.floor(o.x/16)+','+Math.floor(o.z/16);if(!this.grid.has(k))this.grid.set(k,[]);this.grid.get(k).push(o)}this.moving=[]}
  near(x,z,f){const a=Math.floor(x/16),b=Math.floor(z/16);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=this.grid.get((a+i)+','+(b+j));if(l)for(const o of l)if(!o.on)f(o)}}
  // Knock an object with a car travelling at (vx,vz).
  strike(o,vx,vz,nx,nz){const sp=hypot(vx,vz),k=1.05-.35*min(1,o.m/60);Object.assign(o,{on:true,y:o.y+o.h/2,vx:vx*k+nx*1.2,vz:vz*k+nz*1.2,vy:1.2+sp*(.1+.1*min(1,12/o.m)),rx:0,rz:0,wx:sp*.35*(1+(o.id%3)*.3),wy:((o.id%5)-2)*.9,wz:((o.id%7)-3)*.5*min(1,sp/12),t:0,py:0});this.moving.push(o)}
  step(s,dt){
    const c=s.car,L=c.d.v.long/2,W=c.d.v.wide/2,cars=[c];void cars
    this.near(c.x,c.z,o=>{const dx=o.x-c.x,dz=o.z-c.z,S=sin(c.yaw),C=cos(c.yaw),f=dx*S+dz*C,q=dx*C-dz*S,r=max(o.w,o.l)*.42;if(abs(f)>L+r||abs(q)>W+r)return
      const vx=c.u*S+c.v*C,vz=c.u*C-c.v*S,sp=hypot(vx,vz);if(sp<.6){return}const n=hypot(dx,dz)||1,vn=(vx*dx+vz*dz)/n;if(vn<.3)return;this.strike(o,vx,vz,dx/n,dz/n);const loss=min(.3,o.m/(c.d.kg+o.m)*1.4);c.u*=1-loss;c.v*=1-loss;if(sp>4){c.hit=max(c.hit,min(.5,sp*o.m/2600));s.emit('knock',{o,v:sp});if(o.m>18&&sp>9){c.touch={f:clamp(f,-L,L),q:clamp(q,-W,W),nx:-dx/n,nz:-dz/n,v:sp*.2,slide:0};c.harm(clamp(f,-L,L),clamp(q,-W,W),abs(f)>L-.4?0:-Math.sign(q),abs(f)>L-.4?-Math.sign(f):0,2.4+min(4,sp*o.m*.004))}}})
    for(const r of s.rivals)if(!r.remote&&r.u>3)this.near(r.pos.x,r.pos.z,o=>{if(hypot(o.x-r.pos.x,o.z-r.pos.z)<1.5){const S=sin(r.pos.yaw),C=cos(r.pos.yaw);this.strike(o,r.u*S,r.u*C,0,0)}})
    for(let i=this.moving.length-1;i>=0;i--){const o=this.moving[i];o.t+=dt;o.vy-=9.81*dt;o.x+=o.vx*dt;o.z+=o.vz*dt;o.y+=o.vy*dt;o.rx+=o.wx*dt;o.yaw+=o.wy*dt;o.rz+=o.wz*dt;const [d,q]=nearestDistance(this.t,o.x,o.z);let g=q>=0?s.land?this.land.surface(this.t.y[q],d,o.x,o.z):d<this.t.half+this.t.run+1?this.t.y[q]-.03:this.land.height(o.x,o.z):this.land.height(o.x,o.z);const lay=min(o.w,o.h,o.l)*.5,rest=g+o.h/2*abs(cos(o.rx))+lay*abs(sin(o.rx))
      if(!s.land&&q>=0){const lim=this.t.half+this.t.run-.2;if(d>lim&&d<lim+3&&o.y<g+1){const nx=(this.t.x[q]-o.x)/d,nz=(this.t.z[q]-o.z)/d,vn=o.vx*nx+o.vz*nz;if(vn<0){o.vx-=1.4*vn*nx;o.vz-=1.4*vn*nz}o.x+=nx*(d-lim);o.z+=nz*(d-lim)}}
      if(o.y<rest){o.y=rest;if(o.vy<0)o.vy*=-.32;const k=Math.exp(-dt*4.2);o.vx*=k;o.vz*=k;o.wx*=Math.exp(-dt*3);o.wy*=k;o.wz*=Math.exp(-dt*4);const flat=Math.round(o.rx/(PI/2))*(PI/2);if(abs(o.wx)<2.5)o.rx+=(flat-o.rx)*min(1,dt*7);o.rz*=1-min(1,dt*3)}
      if(o.t>1.2&&hypot(o.vx,o.vz)<.15&&abs(o.vy)<.4||o.t>14){this.moving.splice(i,1);o.done=true}}
  }
}
