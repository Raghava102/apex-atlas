import {G,RHO,bestForce,tractionLimit,brakeLimit,dragForce} from './vehicles.js'
export const clamp=(x,a,b)=>x<a?a:x>b?b:x
export const mix=(a,b,t)=>a+(b-a)*t
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const seedOf=s=>[...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)

function blur(a,win,closed){
  const n=a.length,o=new Float64Array(n)
  for(let i=0;i<n;i++){
    let s=0,c=0
    for(let j=-win;j<=win;j++){
      const k=closed?(i+j+n)%n:clamp(i+j,0,n-1),w=win+1-Math.abs(j)
      s+=a[k]*w;c+=w
    }
    o[i]=s/c
  }
  return o
}
// Segment lists become curvature and gradient signals. Blurring them adds the
// easing curves that real roads have between straights and bends.
function fromSegments(segs,ds){
  const k=[],g=[]
  let carry=0
  for(const s of segs){
    const straight=s[0]==='S',len=straight?s[1]:s[1]*Math.PI/180*s[2]
    const exact=len/ds+carry,c=Math.max(1,Math.round(exact));carry=exact-c
    const kv=straight?0:(s[0]==='L'?1:-1)*s[1]*Math.PI/180/(c*ds),gr=(straight?s[2]:s[3])||0
    for(let i=0;i<c;i++){k.push(kv);g.push(gr/100)}
  }
  const K=blur(k,2,false),Gd=blur(g,14,false),n=k.length+1
  const x=new Float64Array(n),y=new Float64Array(n),z=new Float64Array(n)
  let yaw=0
  for(let i=1;i<n;i++){
    const m=yaw+K[i-1]*ds/2
    x[i]=x[i-1]+Math.sin(m)*ds;z[i]=z[i-1]+Math.cos(m)*ds;y[i]=y[i-1]+Gd[i-1]*ds
    yaw+=K[i-1]*ds
  }
  return {x,y,z}
}
function resample(px,pz,n){
  const m=px.length,c=[0]
  for(let i=1;i<=m;i++)c.push(c[i-1]+Math.hypot(px[i%m]-px[i-1],pz[i%m]-pz[i-1]))
  const x=new Float64Array(n),z=new Float64Array(n),L=c[m]
  let j=0
  for(let i=0;i<n;i++){
    const t=i/n*L
    while(c[j+1]<t)j++
    const f=(t-c[j])/(c[j+1]-c[j]);x[i]=mix(px[j],px[(j+1)%m],f);z[i]=mix(pz[j],pz[(j+1)%m],f)
  }
  return {x,z,L}
}
// Circuits are straights joined by arcs. A point is [x,z,radius?]; gentle
// kinks get a wider arc than tight corners.
function fromPoints(def,ds){
  const p=def.pts,m=p.length,n=Math.round(def.len/ds);let k=def.len/p.reduce((l,a,i)=>l+Math.hypot(a[0]-p[(i+1)%m][0],a[1]-p[(i+1)%m][1]),0),r
  for(let pass=0;pass<4;pass++){
    const px=[],pz=[]
    for(let i=0;i<m;i++){
      const a=p[(i+m-1)%m],b=p[i],c=p[(i+1)%m];let ux=(b[0]-a[0])*k,uz=(b[1]-a[1])*k,wx=(c[0]-b[0])*k,wz=(c[1]-b[1])*k
      const lu=Math.hypot(ux,uz),lw=Math.hypot(wx,wz);ux/=lu;uz/=lu;wx/=lw;wz/=lw
      const th=Math.acos(clamp(ux*wx+uz*wz,-1,1)),tan=Math.tan(th/2)
      if(th<.004){px.push(b[0]*k);pz.push(b[1]*k);continue}
      const want=b[2]||(def.r||45)*(1+6*Math.max(0,1-th/1.25)**1.5),T=Math.min(want*tan,.48*Math.min(lu,lw)),R=T/tan,s=Math.sign(ux*wz-uz*wx)
      const x0=b[0]*k-ux*T,z0=b[1]*k-uz*T,ox=x0-uz*s*R,oz=z0+ux*s*R,c0=Math.max(3,Math.ceil(R*th/2))
      for(let q=0;q<=c0;q++){const h=s*th*q/c0,dx=x0-ox,dz=z0-oz;px.push(ox+dx*Math.cos(h)-dz*Math.sin(h));pz.push(oz+dx*Math.sin(h)+dz*Math.cos(h))}
    }
    r=resample(px,pz,n);k*=def.len/r.L
  }
  const w=def.smooth||2,q=resample(Array.from(blur(r.x,w,true)),Array.from(blur(r.z,w,true)),n),sc=def.len/q.L,x=q.x.map(v=>v*sc),z=q.z.map(v=>v*sc)
  const e=def.elev,y=new Float64Array(n)
  for(let i=0;i<n;i++){
    const f=i/n;let j=e.length-1;while(j&&e[j][0]>f)j--
    const b=e[(j+1)%e.length],end=b[0]<=e[j][0]?b[0]+1:b[0]
    y[i]=mix(e[j][1],b[1],smooth(e[j][0],end,f))
  }
  return {x,y:blur(y,10,true),z}
}
const cache=new Map()
export const forget=id=>{for(const k of [...cache.keys()])if(k===id||k===id+'-r')cache.delete(k)}
export function buildTrack(def,reverse=false){
  const key=def.id+(reverse?'-r':'');if(cache.has(key))return cache.get(key)
  const closed=!!def.pts,ds0=4,raw=closed?fromPoints(def,ds0):def.path?{x:def.path.x.slice(),y:def.path.y.slice(),z:def.path.z.slice()}:fromSegments(def.segs,ds0)
  let {x,y,z}=raw;const n=x.length
  if(reverse){x=x.slice().reverse();y=y.slice().reverse();z=z.slice().reverse()
    if(closed)for(const a of [x,y,z]){const l=a[n-1];a.copyWithin(1,0,n-1);a[0]=l}}
  const t={def,id:def.id,key,reverse,closed,n,x,y,z,ds:ds0,half:def.width/2,run:def.run,rho:def.rho?def.rho*RHO:RHO,grip:def.grip||1}
  const at=i=>closed?(i+n)%n:clamp(i,0,n-1)
  t.at=at
  let len=0;for(let i=0;i<(closed?n:n-1);i++)len+=Math.hypot(x[at(i+1)]-x[i],z[at(i+1)]-z[i])
  t.len=len;t.ds=len/(closed?n:n-1)
  const yaw=new Float64Array(n),g=new Float64Array(n),k=new Float64Array(n)
  for(let i=0;i<n;i++){
    const a=at(i-1),b=at(i+1),dx=x[b]-x[a],dz=z[b]-z[a]
    yaw[i]=Math.atan2(dx,dz);g[i]=(y[b]-y[a])/Math.hypot(dx,dz)
  }
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  for(let i=0;i<n;i++){const a=at(i-1),b=at(i+1);k[i]=wrap(yaw[b]-yaw[a])/((b===i||a===i?1:2)*t.ds)}
  t.yaw=yaw;t.g=blur(g,2,closed);t.k=blur(k,1,closed)
  t.bank=blur(t.k.map(v=>Math.sign(v)*Math.min(def.type==='street'?.03:.075,Math.abs(v)*(closed?7:2.6))),5,closed)
  t.kv=blur(t.g.map((v,i)=>(t.g[at(i+2)]-t.g[at(i-2)])/(4*t.ds)),2,closed)
  // Start and finish, in metres along the centreline.
  t.start=closed?0:def.type==='drag'?60:def.type==='speed'?40:60
  t.finish=closed?len:def.dist?t.start+def.dist:len-150
  // Spatial hash for fast nearest-road queries.
  const cell=t.cell=40,h=t.hash=new Map()
  for(let i=0;i<n;i++){const q=Math.floor(x[i]/cell)+','+Math.floor(z[i]/cell);if(!h.has(q))h.set(q,[]);h.get(q).push(i)}
  t.line=racingLine(t)
  t.gain=0;t.drop=0;for(let i=1;i<n;i++){const d=y[i]-y[i-1];d>0?t.gain+=d:t.drop-=d}
  t.minR=1/Math.max(1e-6,...t.k.map(Math.abs));t.maxG=Math.max(...t.g.map(Math.abs))
  t.corners=countCorners(t)
  cache.set(key,t);return t
}
function countCorners(t){
  const c=[];let i=0
  while(i<t.n){
    if(Math.abs(t.k[i])<1/330){i++;continue}
    const s=Math.sign(t.k[i]),a=i;let ang=0,peak=0
    while(i<t.n&&Math.sign(t.k[i])===s&&Math.abs(t.k[i])>=1/330){ang+=Math.abs(t.k[i])*t.ds;peak=Math.max(peak,Math.abs(t.k[i]));i++}
    if(ang>.3)c.push({a,b:i,dir:s,angle:ang,r:1/peak})
  }
  return c
}
export function nearestDistance(t,x,z,reach=1){
  let b=Infinity,bi=-1;const cx=Math.floor(x/t.cell),cz=Math.floor(z/t.cell)
  for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++){
    const l=t.hash.get((cx+i)+','+(cz+j));if(!l)continue
    for(const q of l){const d=(t.x[q]-x)**2+(t.z[q]-z)**2;if(d<b){b=d;bi=q}}
  }
  return [Math.sqrt(b),bi]
}
// Position and road properties at s metres, n metres left of centre.
export function place(t,s,n=0,o={}){
  let f=s/t.ds;if(t.closed)f=((f%t.n)+t.n)%t.n;else f=clamp(f,0,t.n-1.001)
  const i=Math.floor(f),j=t.at(i+1),q=f-i
  const dy=Math.atan2(Math.sin(t.yaw[j]-t.yaw[i]),Math.cos(t.yaw[j]-t.yaw[i]))
  o.i=i;o.yaw=t.yaw[i]+dy*q;o.k=mix(t.k[i],t.k[j],q);o.g=mix(t.g[i],t.g[j],q);o.kv=mix(t.kv[i],t.kv[j],q);o.bank=mix(t.bank[i],t.bank[j],q)
  o.x=mix(t.x[i],t.x[j],q)+Math.cos(o.yaw)*n;o.z=mix(t.z[i],t.z[j],q)-Math.sin(o.yaw)*n;o.y=mix(t.y[i],t.y[j],q)-n*o.bank
  return o
}
// Follow the car along the road from its last known index.
export function project(t,x,z,hint,o={}){
  let b=Infinity,bi=hint
  for(let j=-14;j<=14;j++){const i=t.at(hint+j),d=(t.x[i]-x)**2+(t.z[i]-z)**2;if(d<b){b=d;bi=i}}
  if(b>90000){const [,i]=nearestDistance(t,x,z,4);if(i>=0)bi=i}
  const dx=x-t.x[bi],dz=z-t.z[bi],along=dx*Math.sin(t.yaw[bi])+dz*Math.cos(t.yaw[bi])
  let s=bi*t.ds+along;s=t.closed?(s+t.len)%t.len:clamp(s,0,t.len-.01)
  place(t,s,0,o);o.s=s;o.n=(x-o.x)*Math.cos(o.yaw)-(z-o.z)*Math.sin(o.yaw);o.y-=o.n*o.bank
  o.i=bi;return o
}
// Minimum-curvature line, relaxed from coarse to fine spacing.
function racingLine(t){
  const n=t.n,o=new Float64Array(n),lim=Math.max(.2,t.half-1.5),cx=new Float64Array(n),cz=new Float64Array(n)
  if(t.def.type==='drag'||t.def.type==='speed')return o
  for(let i=0;i<n;i++){cx[i]=Math.cos(t.yaw[i]);cz[i]=-Math.sin(t.yaw[i])}
  for(const [st,it] of [[12,60],[6,60],[3,60],[2,40],[1,24]])for(let p=0;p<it;p++)for(let i=0;i<n;i++){
    const X=j=>{const q=t.at(i+j*st);return t.x[q]+cx[q]*o[q]},Z=j=>{const q=t.at(i+j*st);return t.z[q]+cz[q]*o[q]}
    const mx=(4*(X(-1)+X(1))-X(-2)-X(2))/6-X(0),mz=(4*(Z(-1)+Z(1))-Z(-2)-Z(2))/6-Z(0)
    o[i]=clamp(o[i]+(mx*cx[i]+mz*cz[i])*.7,-lim,lim)
  }
  return blur(o,2,t.closed)
}
// Speed a given vehicle can carry at each point of the racing line.
export function speedProfile(t,d,mu=1){
  const n=t.n,v=new Float64Array(n),m=t.grip*mu,X=new Float64Array(n),Z=new Float64Array(n)
  for(let i=0;i<n;i++){X[i]=t.x[i]+Math.cos(t.yaw[i])*t.line[i];Z[i]=t.z[i]-Math.sin(t.yaw[i])*t.line[i]}
  let kl=new Float64Array(n)
  for(let i=0;i<n;i++){
    const a=t.at(i-2),b=t.at(i+2),ux=X[i]-X[a],uz=Z[i]-Z[a],wx=X[b]-X[i],wz=Z[b]-Z[i],c=ux*wz-uz*wx,l=Math.hypot(ux,uz)*Math.hypot(wx,wz)*Math.hypot(X[b]-X[a],Z[b]-Z[a])
    kl[i]=l>0?2*Math.abs(c)/l:0
  }
  kl=blur(kl,1,t.closed)
  const aero=.5*t.rho*d.cla/d.kg
  for(let i=0;i<n;i++){
    const q=kl[i]-d.mu*m*aero-t.kv[i]*d.mu*m*.5
    v[i]=q<=1e-5?150:Math.min(150,Math.sqrt((d.mu*m*.95+Math.abs(t.bank[i]))*G/q))
  }
  const lat=(i,u)=>clamp(u*u*kl[i]/(d.mu*m*(G+aero*u*u)),0,1),loops=t.closed?2:1
  for(let p=0;p<loops;p++)for(let i=n-1;i>=0;i--){
    if(!t.closed&&i===n-1)continue
    const j=t.at(i+1),u=v[j],a=(brakeLimit(d,u,m,t.rho)*Math.sqrt(1-lat(j,u)**2)*.92+dragForce(d,u,t.rho))/d.kg+G*t.g[i]
    v[i]=Math.min(v[i],Math.sqrt(u*u+2*Math.max(.5,a)*t.ds))
  }
  if(!t.closed)v[0]=Math.min(v[0],4)
  for(let p=0;p<loops;p++)for(let i=0;i<n;i++){
    const j=t.at(i+1);if(j<=i&&!t.closed)continue
    const u=v[i],f=Math.min(bestForce(d,u,t.rho),tractionLimit(d,u,m,t.rho)*Math.sqrt(1-lat(i,u)**2)),a=(f-dragForce(d,u,t.rho))/d.kg-G*t.g[i]
    v[j]=Math.min(v[j],Math.sqrt(Math.max(4,u*u+2*a*t.ds)))
  }
  const a=Math.round(t.start/t.ds),b=Math.min(n-1,Math.round(t.finish/t.ds));let time=0
  for(let i=a;i<(t.closed?n:b);i++)time+=t.ds/Math.max(2,(v[i]+v[t.at(i+1)])/2)
  return {v,time}
}
