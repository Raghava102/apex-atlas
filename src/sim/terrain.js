import {rng,seedOf,clamp,mix,smooth,place,nearestDistance} from './track.js'
import {themes} from './themes.js'
import {scenery,foot} from './scenery.js'
const {sin,cos,PI,abs,max,min,floor,hypot}=Math
export function noise2(seed){const R=rng(seed),p=Array.from({length:4096},R),h=(x,y)=>p[((x*73856093)^(y*19349663))&4095]
  return (x,y)=>{const i=floor(x),j=floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(h(i,j),h(i+1,j),a),mix(h(i,j+1),h(i+1,j+1),a),b)}}
export const fbm=(n,x,y,o=4)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*n(x,y);x=x*2.03+7.1;y=y*2.03+3.7;a*=.5}return s}
const sights={india:['Chai stall','Hill temple','Coffee grove','Old milestone','Banyan circle','Valley view','Stone well','Prayer flags'],japan:['Small shrine','Vending lay-by','Stone lantern','Torii gate','Tea terrace','Bridge view','Hot-spring steam','Bamboo stand'],world:['Viewpoint','Old barn','Picnic ground','Marker stone','Chapel ruin','Quiet lay-by','Orchard','Radio mast']}
// The land around a road, shared by physics and drawing.
export class Terrain{
  constructor(track,{roam=false,detail=1,dem=null}={}){
    const t=this.t=track,th=this.th=themes[t.def.theme];this.roam=roam;this.deck=roam?0:th.deck||0;this.R=rng(seedOf(t.id)+(t.reverse?0:0));this.n=noise2(seedOf(t.id)+9);this.dem=dem
    const m=th.flat?1500:this.th.deck?420:dem?460:620;let x0=1/0,x1=-1/0,z0=1/0,z1=-1/0,lo=1/0,hi=-1/0;for(let i=0;i<t.n;i++){x0=min(x0,t.x[i]);x1=max(x1,t.x[i]);z0=min(z0,t.z[i]);z1=max(z1,t.z[i]);lo=min(lo,t.y[i]);hi=max(hi,t.y[i])}
    x0-=m;x1+=m;z0-=m;z1+=m;Object.assign(this,{x0,x1,z0,z1,lo,hi,water:th.water?lo-5.5:null})
    const cell=this.cell=max(6,Math.sqrt((x1-x0)*(z1-z0)/[42000,80000,110000][detail])),nx=this.nx=Math.ceil((x1-x0)/cell)+1,nz=this.nz=Math.ceil((z1-z0)/cell)+1,h=this.h=new Float32Array(nx*nz),near=this.near=new Float32Array(nx*nz)
    const st=max(1,floor(t.n/220)),P=[];for(let i=0;i<t.n;i+=st)P.push(t.x[i],t.y[i],t.z[i]);const edge=this.edge=t.half+t.run+cell*1.25,cx=(x0+x1)/2
    // Open views: stretches where the valley side drops away and stays clear.
    this.open=new Float32Array(t.n);this.out=new Int8Array(t.n);if(th.view&&!dem)for(let i=0;i<t.n;i++){const f=-sin(t.yaw[i]);this.open[i]=smooth(.45,.52,fbm(this.n,i*t.ds*.0048+3,7.7,2)*1.33)*smooth(.12,.4,abs(f));this.out[i]=f>0?1:-1}
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const x=x0+i*cell,z=z0+j*cell,[d,q]=nearestDistance(t,x,z);let y
      if(dem)y=dem(x,z);else{let s=0,w=0;for(let k=0;k<P.length;k+=3){const e=(P[k]-x)**2+(P[k+2]-z)**2+60,v=1/(e*e);s+=v*P[k+1];w+=v}y=s/w}
      if(q>=0)y=mix(t.y[q],y,smooth(edge,edge+34,d));const on=q>=0&&d<220?clamp(((x-t.x[q])*cos(t.yaw[q])-(z-t.z[q])*sin(t.yaw[q]))/9,-1,1)*this.out[q]:0,vw=on?this.open[q]*(1-smooth(130,220,d)):0
      let lk=0;if(th.view&&!dem){const A=(z-(z0+z1)/2)/(z1-z0)*2,B=(x-cx)/(x1-x0)*2;lk=smooth(-.34,.16,A/(hypot(A,B)+.42)+.34*(fbm(this.n,x*.0042+3,z*.0042+8)-.45));lk=max(lk,vw*max(0,on))}
      if(th.bank&&!dem){const sd=max(vw*max(0,-on),smooth(-.04,.05,fbm(this.n,x*.006+40,z*.006+11,2)-.375)*(1-vw*max(0,on)))*(1-.85*lk*(on<0&&vw>.5?.3:1));y+=th.bank*sd*smooth(edge-cell*.3,edge+9,d)*(.75+.6*this.n(x*.05,z*.05))}
      y-=vw*max(0,on)*22*smooth(edge-1,edge+48,d);const far=smooth(edge+2,edge+170,d)*(1-vw*max(0,on))*(1-.93*lk);y+=far*th.hill*(fbm(this.n,x*.0036,z*.0036)-.36)*1.5
      if(th.view&&!dem){const k=lk*smooth(14,230+90*this.n(x*.006,z*.006),d);y=mix(y,lo-14,k)}else if(th.water){const u=th===themes.city?1-smooth(60,150,hypot(x-cx-60,z-(z0+z1)/2)):smooth(80,260,(z-(z0+z1)/2)*(t.id==='cape'?-1:1)-(z1-z0)/2+m*.95);y=mix(y,lo-14,u*smooth(edge,edge+70,d))}
      h[j*nx+i]=y-this.deck-.35-(d<edge?.35:0);near[j*nx+i]=d
    }
    // Weather the land: material slides off slopes steeper than soil can hold,
    // more freely away from the road where nobody has cut a bank.
    if(th.hill>8&&!dem)for(let k=0,mv=1;mv&&k<[50,75,90][detail];k++){mv=0;for(let j=1;j<nz-1;j++){const J=k&1?nz-1-j:j;for(let I=1;I<nx-1;I++){const i=k&1?nx-1-I:I,a=J*nx+i,d=near[a];if(d<edge){for(const o of [a-1,a+1,a-nx,a+nx])if(near[o]>=edge&&h[a]-h[o]>cell*1.05){h[o]=h[a]-cell*1.05;mv=1}continue}const lim=cell*(d<edge+16?1.25:.72);let g=0,b=0;for(const o of [a-1,a+1,a-nx,a+nx]){const e=h[a]-h[o];if(e>g){g=e;b=o}}if(g>lim){const m=(g-lim)*.5;mv=1;h[a]-=m;if(near[b]>=edge)h[b]+=m}}}}
    // Gullies and buttresses: spurs run downhill, strongest where land is steep.
    if(th.hill>8&&!dem&&!th.flat){const o=h.slice();for(let j=1;j<nz-1;j++)for(let i=1;i<nx-1;i++){const a=j*nx+i,d=near[a];if(d<edge+9||h[a]<lo-6)continue;const x=x0+i*cell,z=z0+j*cell,gx=(o[a+1]-o[a-1])/(2*cell),gz=(o[a+nx]-o[a-nx])/(2*cell),g=hypot(gx,gz);let r=1-abs(2*this.n(x*.0135+31,z*.0135+4)-1);r=r*r*.7+.3*(1-abs(2*this.n(x*.034+5,z*.034+60)-1));h[a]+=(r-.42)*min(1,g*1.7)*44*smooth(edge+9,edge+75,d)}}
    // Waterfall cliffs go in last so weathering leaves them sharp.
    this.falls=this.pickFalls();if(this.falls.length)for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*cell,z=z0+j*cell,q=j*nx+i,d=near[q];let y=h[q];if(!this.falls.some(f=>hypot(x-f.x,z-f.z)<175))continue;
      for(const f of this.falls){const a=(x-f.x)*f.dx+(z-f.z)*f.dz,b=(x-f.x)*-f.dz+(z-f.z)*f.dx,B=abs(b)+26*(this.n(x*.045,z*.045)-.5),w=smooth(-30,-10,a)*(1-smooth(30,150,a+14*(B/40)**2))*(1-smooth(16,84,B))*smooth(t.half+t.run+5,t.half+t.run+16,d);if(w<=0)continue;y=mix(y,max(y*(a>7?1:0)+(a>7?0:-1e4),f.y+f.h*smooth(-1,7,a)*(1-.55*smooth(8,70,B))*(1-.35*smooth(20,120,a))+5*(this.n(x*.06+9,z*.06)-.5)*smooth(9,24,B)),w);if(hypot(a+7,b)<9)y=min(y,f.y-.9)}
      h[q]=y}
    this.clearRoad();this.trees=[];this.buildings=[];this.grid=new Map();this.plant(detail);this.grove();if(th.build)this.build(detail);this.decor=scenery(this);this.gate=roam&&!this.dem&&!th.void?this.portal():null;if(this.gate)this.trees=this.trees.filter(a=>hypot(a.x-this.gate.x,a.z-this.gate.z)>15);if(th.void){const p=place(t,t.len-34);this.prize={x:p.x,y:p.y,z:p.z,yaw:p.yaw}}this.dressTrees();this.collide();this.spots=roam&&!th.void?this.discover():[];this.rails();this.outcrops();this.canopy()
  }
  // Height of the land exactly as it is drawn: each cell is two triangles.
  height(x,z){const u=clamp((x-this.x0)/this.cell,0,this.nx-1.001),v=clamp((z-this.z0)/this.cell,0,this.nz-1.001),i=floor(u),j=floor(v),a=u-i,b=v-j,h=this.h,q=j*this.nx+i,A=h[q+1],B=h[q+this.nx];if(a+b<=1)return h[q]+(A-h[q])*a+(B-h[q])*b;const C=h[q+this.nx+1];return C+(B-C)*(1-a)+(A-C)*(1-b)}
  // Drivable surface near road index i, at offset n: verge first, then land.
  surface(y,n,x,z){const t=this.t,W=t.half,out=W+min(t.run,1.4)+1,e=abs(n)-W;if(e<=0)return y;const h=e<out-W?-.012-.058*e/(out-W):-.07-1.03*min(1,(abs(n)-out)/2.6);return abs(n)>out+2.6?this.height(x,z):max(y+h,this.height(x,z))}
  // Land never shows through the tarmac or the verge.
  clearRoad(){const t=this.t,W=t.half+t.run+1,h=this.h,nx=this.nx;for(let k=0;k<3;k++)for(let s=0;s<t.len;s+=min(3,this.cell/2))for(let q=-W;q<=W+.01;q+=W/5){const p=place(t,s,q),e=this.height(p.x,p.z)-(p.y-this.deck-.24);if(e<=0)continue;const i=floor(clamp((p.x-this.x0)/this.cell,0,nx-1.001)),j=floor(clamp((p.z-this.z0)/this.cell,0,this.nz-1.001))*nx+i;for(const a of [j,j+1,j+nx,j+nx+1])h[a]-=e+.02}}
  slope(x,z,o=[0,0]){const e=2.2;o[0]=(this.height(x+e,z)-this.height(x-e,z))/(2*e);o[1]=(this.height(x,z+e)-this.height(x,z-e))/(2*e);return o}
  pickFalls(){
    const t=this.t,o=[],k=this.th.falls||0;if(this.dem||!k)return o
    for(let q=0;q<k;q++)for(let tr=0;tr<600;tr++){const s=t.len*(tr<120?(q+.35+.4*this.R())/k:.04+.92*this.R()),side=this.R()<.5?1:-1,d=t.half+t.run+24+this.R()*8,p=place(t,s,side*d);if(nearestDistance(t,p.x,p.z)[0]<d-3)continue;const far=place(t,s,side*(d+45));if(this.th.view&&-sin(p.yaw)*side>-.05&&tr<9e3)continue;if(nearestDistance(t,far.x,far.z)[0]<d+25||o.some(f=>hypot(f.x-p.x,f.z-p.z)<320))continue;const y=t.y[p.i]-1;if([[45,0],[85,0],[60,45],[60,-45]].some(([a,b])=>{const g=place(t,s,side*(d+a));return this.height(g.x+sin(p.yaw)*b,g.z+cos(p.yaw)*b)<y-(a>60?9:4)}))continue
      o.push({x:p.x,z:p.z,y:t.y[p.i]-1,h:15+this.R()*11,dx:cos(p.yaw)*side,dz:-sin(p.yaw)*side,s,w:4+this.R()*3});break}
    return o
  }
  plant(detail){
    const t=this.t,th=this.th,R=this.R;if(!th.density)return;const circuit=['circuit','street','endurance'].includes(t.def.type),W=t.half+t.run,clear=W+(circuit?6:2.2),n=floor(min(16000,t.len*.42*th.density*[.5,1,1.35][detail]))
    for(let i=0;i<n;i++){const s=R()*t.len,side=R()<.5?-1:1,o=clear+R()**1.75*(circuit?130:95),p=place(t,s,side*o),r=[R(),R(),R(),R()],[q,qi]=nearestDistance(t,p.x,p.z);if(q<clear-1)continue;if(this.open[p.i]>.35&&side===this.out[p.i]&&(o<75||R()<.6)||qi>=0&&this.open[qi]>.5&&q<70&&((p.x-t.x[qi])*cos(t.yaw[qi])-(p.z-t.z[qi])*sin(t.yaw[qi])>0?1:-1)===this.out[qi])continue;if(this.falls.some(f=>hypot(p.x-f.x+f.dx*5,p.z-f.z+f.dz*5)<13))continue;const y=this.height(p.x,p.z);if(th.water&&y<this.lo-3.5)continue
      const rock=th.tree==='rock',sc=rock?.4+r[0]*1.6:.75+r[0]*.75;this.trees.push({x:p.x,y:y-.15,z:p.z,s:sc,a:r[1]*6.28,c:r[2],kind:th.mixTree&&r[3]<.3?th.mixTree:th.tree})}
  }
  build(detail){
    const t=this.t,R=this.R,kind=this.th.build,W=t.half+t.run,placed=[]
    for(let i=0;i<[600,1100,1400][detail];i++){const s=R()*t.len,side=R()<.5?-1:1,w=9+R()*(kind==='tower'?20:12),l=9+R()*(kind==='tower'?20:12),o=W+4+max(w,l)*.72+R()**2*(kind==='tower'?190:150),p=place(t,s,side*o),rad=hypot(w,l)/2,h=kind==='tower'?18+R()**2.2*125:kind==='riviera'?9+R()*17:8+R()**2*42,q=[R(),R(),R(),R(),R()];if(nearestDistance(t,p.x,p.z)[0]<W+2.5+rad)continue
      if(placed.some(q=>hypot(q[0]-p.x,q[1]-p.z)<(q[2]+rad)*.82))continue;const y=this.height(p.x,p.z);if(this.th.water&&y<this.lo-3)continue;placed.push([p.x,p.z,rad]);this.buildings.push({x:p.x,y,z:p.z,w,h,l,yaw:p.yaw,side,road:t.y[p.i],q})}
    this.trees=this.trees.filter(a=>!this.buildings.some(b=>hypot(a.x-b.x,a.z-b.z)<hypot(b.w,b.l)/2+2))
  }
  // Trees that lean in over the road, in stretches, so woods close overhead.
  grove(){
    const t=this.t,th=this.th;if(!(th.shrub>=.9)||this.dem||t.def.type!=='road')return;const R=rng(seedOf(t.id)+505),W=t.half+t.run,n=floor(t.len*.2)
    for(let i=0;i<n;i++){const s=R()*t.len,side=R()<.5?-1:1,p=place(t,s,side*(W+2.3+R()*5.5)),r=[R(),R(),R(),R()];if(this.n(s*.0062+9,2.5)<.42)continue;const [q,qi]=nearestDistance(t,p.x,p.z);if(q<W+2.2||this.open[p.i]>.3&&side===this.out[p.i])continue;void qi
      if(this.falls.some(f=>hypot(p.x-f.x,p.z-f.z)<20)||this.trees.some(a=>abs(a.x-p.x)<2.6&&abs(a.z-p.z)<2.6))continue;const y=this.height(p.x,p.z);if(th.water&&y<this.lo-3.5)continue
      this.trees.push({x:p.x,y:y-.15,z:p.z,s:.95+r[0]*.6,a:r[1]*6.28,c:r[2],kind:th.mixTree&&r[3]<.45?th.mixTree:th.tree})}
  }
  // Clear trees from every building's plot, and make its walls solid.
  dressTrees(){if(this.crop?.size)this.trees=this.trees.filter(a=>!this.inCrop(a.x,a.z)||this.n(a.x*1.7,a.z*1.7)>.66);const big=this.decor.filter(e=>e.F>.5);if(big.length)this.trees=this.trees.filter(a=>!big.some(e=>abs(a.x-e.x)<e.F+2.5&&abs(a.z-e.z)<e.F+2.5));for(const e of this.decor)if(foot[e.k]&&!e.hill){const [w,l]=foot[e.k];this.put(e.x,e.z,hypot(w,l)/2,{x:e.x,z:e.z,w:l,l:w,yaw:e.yaw})}}
  // One quiet gap in the edge of every free-roam map, near enough to find.
  portal(){
    const m=37,o=[];for(let q=0;q<4;q++){const h=q<2,a0=h?this.x0:this.z0,a1=h?this.x1:this.z1;for(let a=a0+90;a<a1-90;a+=22){const x=h?a:q===2?this.x0+m:this.x1-m,z=h?q===0?this.z0+m:this.z1-m:a,y=this.height(x,z);if(this.water!==null&&y<this.water+1.2)continue;const g=this.slope(x,z),sl=hypot(g[0],g[1]);if(sl>.32)continue;let d=1e9;for(let i=0;i<this.t.n;i+=6)d=min(d,hypot(this.t.x[i]-x,this.t.z[i]-z));o.push({x,z,y,yaw:[0,PI,PI/2,-PI/2][q],score:d+sl*500})}}
    return o.sort((a,b)=>a.score-b.score)[0]||null
  }
  inCrop(x,z){const c=this.crop;if(!c)return false;const i=floor(x/3),j=floor(z/3);return c.has(i+','+j)||c.has(i-1+','+j)||c.has(i+1+','+j)||c.has(i+','+(j-1))||c.has(i+','+(j+1))}
  // Free roam: solid barriers where the land falls away beside the road.
  rails(){
    const t=this.t,W=t.half+.72;this.rail=[new Uint8Array(t.n),new Uint8Array(t.n)];if(!this.roam||t.def.type!=='road'||t.def.barrier==='none'||this.dem)return
    for(const [e,side] of [[0,1],[1,-1]]){const r=this.rail[e];for(let i=2;i<t.n-3;i++){const p=place(t,i*t.ds,side*(t.half+15)),q=place(t,i*t.ds,side*(t.half+26)),drop=max(t.y[i]-this.height(p.x,p.z),(t.y[i]-this.height(q.x,q.z))*.6);r[i]=(drop>4.2||this.open[i]>.5&&this.out[i]===side)&&!(nearestDistance(t,p.x,p.z)[0]<9)?1:0}
      for(let k=0;k<2;k++){const o=r.slice();for(let i=3;i<t.n-3;i++)r[i]=o[i-1]+o[i]+o[i+1]>=2?1:0}
      for(const s of this.spots){const [d,i]=nearestDistance(t,s.x,s.z,6);if(i>=0&&d<160)for(let k=-5;k<=5;k++)r[t.at(i+k)]=0}
      let a=-1;for(let i=0;i<=t.n;i++){if(i<t.n&&r[i]){if(a<0)a=i}else if(a>=0){if(i-a<6)r.fill(0,a,i);a=-1}}
      for(let i=0;i<t.n-1;i++)if(r[i]&&r[i+1]){const p=place(t,(i+.5)*t.ds,side*(W+.12));this.put(p.x,p.z,t.ds,{x:p.x,z:p.z,w:.3,l:t.ds*1.12,yaw:p.yaw,rail:1})}}
  }
  // Rock faces beside the road wherever the hill climbs straight from the verge.
  outcrops(){
    const t=this.t,th=this.th,o=this.crags=[];if(!(th.stone>.3)||this.dem||!th.bank||t.def.type!=='road')return;const R=rng(seedOf(t.id)+606),W=t.half+t.run+.55
    for(const side of [1,-1])for(let s=20;s<t.len-20;s+=1.6+R()*.6){
      const a=place(t,s,side*(W+2.5)),y0=t.y[a.i],up=this.height(...(b=>[b.x,b.z])(place(t,s,side*(W+19))))-y0,m=this.n(s*.0125+side*20,6.1)*.7+this.n(s*.047+side*9,1.7)*.3,k=smooth(.44,.62,m+.05*th.stone)*smooth(2.2,5.5,up);if(k<.12)continue
      if(this.decor.some(e=>e.F>.3&&abs(a.x-e.x)<e.F+5&&abs(a.z-e.z)<e.F+5)||this.spots.some(q=>hypot(a.x-q.x,a.z-q.z)<16)||this.falls.some(f=>hypot(a.x-f.x,a.z-f.z)<26))continue
      const top=min(up*1.12,1.2+k*6.2*(.75+.5*this.n(s*.09,side*4)));let y=-.35,q=0;while(y<top&&q<7){const z=(1.7+R()*1.5)*(1-.04*q)*(.72+.28*k),sy=z*(.62+R()*.3),n=W+z*.46+q*(.7+R()*.45)+R()*.4+(q?0:.05),p=place(t,s+(R()-.5)*.9,side*n);if(nearestDistance(t,p.x,p.z)[0]>=t.half+t.run+z*.42+.1)o.push({x:p.x,y:y0+y+sy*.42,z:p.z,s:z,h:sy,a:p.yaw+PI/2+(R()-.5)*.7,t:R(),k:floor(R()*5),i:p.i,low:q===0});y+=sy*.62;q++}}
    for(const c of o)if(c.low)this.put(c.x,c.z,c.s*.44,{x:c.x,z:c.z,r:c.s*.44})
  }
  // How closed the canopy is over each point of the road, 0 to 1.
  canopy(){
    const t=this.t,n=t.n,a=new Float32Array(n),W=t.half+t.run,o=this.shade=new Float32Array(n);if(this.th.shrub>=.3)for(const e of this.trees){if(e.kind==='rock'||e.kind==='palm')continue;const [d,i]=nearestDistance(t,e.x,e.z);if(i>=0&&d<W+11)a[i]+=e.s*(1-.055*max(0,d-W))}
    const w=max(1,floor(26/t.ds));let sum=0;for(let i=-w;i<n+w;i++){const g=j=>t.closed?a[(j+n*2)%n]:a[j]||0;sum+=g(i+w)-(i>-w?g(i-w-1):0);if(i>=0&&i<n)o[i]=clamp(sum/(w*2+1)/t.ds/.26,0,1)}
  }
  put(x,z,r,o){for(let i=floor((x-r)/20);i<=floor((x+r)/20);i++)for(let j=floor((z-r)/20);j<=floor((z+r)/20);j++){const k=i+','+j;if(!this.grid.has(k))this.grid.set(k,[]);this.grid.get(k).push(o)}}
  collide(){const put=this.put.bind(this)
    for(const a of this.trees){const r=(a.kind==='rock'?.85:.34)*a.s;put(a.x,a.z,r,{x:a.x,z:a.z,r})}for(const b of this.buildings)put(b.x,b.z,hypot(b.w,b.l)/2,b)}
  // Deepest contact between a circle and trees or buildings: [nx, nz, depth].
  hit(x,z,r){
    let best=null;const l=this.grid.get(floor(x/20)+','+floor(z/20));if(!l)return null
    for(const o of l){if(o.r){const dx=x-o.x,dz=z-o.z,d=hypot(dx,dz)||.01,p=o.r+r-d;if(p>0&&(!best||p>best[2]))best=[dx/d,dz/d,p]}
      else{const c=cos(o.yaw),s=sin(o.yaw),dx=x-o.x,dz=z-o.z,a=dx*c-dz*s,b=dx*s+dz*c,px=o.w/2+r-abs(a),pz=o.l/2+r-abs(b);if(px>0&&pz>0){const m=px<pz?[Math.sign(a)*c,-Math.sign(a)*s,px]:[Math.sign(b)*s,Math.sign(b)*c,pz];if(!best||m[2]>best[2])best=m}}}
    return best
  }
  discover(){
    const t=this.t,R=rng(seedOf(t.id)+77),set=t.def.place.includes('India')?sights.india:t.def.place.includes('Japan')?sights.japan:sights.world,o=this.falls.map((f,i)=>({id:'w'+i,name:'Waterfall',x:f.x-f.dx*12,z:f.z-f.dz*12,kind:'fall'}));let k=0
    for(let tr=0;tr<900&&o.length<8;tr++){const s=t.len*((k+R())/8),d=(t.half+t.run+14+R()*(tr>500?60:110))*(R()<.5?-1:1),p=place(t,s,d);if(p.x<this.x0+60||p.x>this.x1-60||p.z<this.z0+60||p.z>this.z1-60)continue;const g=this.slope(p.x,p.z),y=this.height(p.x,p.z);if(hypot(...g)>.3||this.water!==null&&y<this.water+1||this.hit(p.x,p.z,4)||nearestDistance(t,p.x,p.z)[0]<t.half+8||o.some(q=>hypot(q.x-p.x,q.z-p.z)<60))continue;o.push({id:'s'+k,name:set[k%set.length],x:p.x,z:p.z,kind:'sight',n:k});k++}
    for(const q of o)q.y=this.height(q.x,q.z);return o
  }
}
