import * as T from 'three'
const {sin,cos,abs,min,max,floor,hypot,PI}=Math,R=Math.random
// Crash damage for one car: crumpled metal, scratched paint and broken-off
// parts. Shared geometry is copied the first time a car is actually hit.
export class Damage{
  constructor(o,fx){this.o=o;this.fx=fx;this.done=0;this.rep=undefined;this.own=null}
  follow(src){
    if(this.rep===undefined)this.rep=src.repaired||0;if((src.repaired||0)!==this.rep){this.rep=src.repaired||0;this.repair();this.done=0}
    const l=src.dents;if(!l)return;if(l.length<this.done)this.done=l.length;while(this.done<l.length)this.hit(l[this.done++])
  }
  prepare(){
    this.own=[];this.o.body.traverse(m=>{if(!m.isMesh||m.geometry.type==='PlaneGeometry')return;for(let q=m;q;q=q.parent)if(this.o.wheels.some(w=>w.hub===q)||q===this.o.rider)return;const old=m.geometry,g=old.clone();g.userData={};m.geometry=g;this.own.push({m,old,g})})
  }
  // Normals across welded seams, so a crease shades as one sheet of metal.
  normals(g,set){
    const p=g.attributes.position,n=g.attributes.normal,ix=g.index,key=i=>Math.round(p.getX(i)*900)+','+Math.round(p.getY(i)*900)+','+Math.round(p.getZ(i)*900),acc=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),cnt=ix?ix.count:p.count
    for(let i=0;i<cnt;i+=3){const A=ix?ix.getX(i):i,B=ix?ix.getX(i+1):i+1,C=ix?ix.getX(i+2):i+2;if(!set[A]&&!set[B]&&!set[C])continue;a.fromBufferAttribute(p,A);b.fromBufferAttribute(p,B).sub(a);c.fromBufferAttribute(p,C).sub(a);b.cross(c);for(const v of [A,B,C]){const k=key(v),e=acc.get(k)||[0,0,0];e[0]+=b.x;e[1]+=b.y;e[2]+=b.z;acc.set(k,e)}}
    for(let i=0;i<p.count;i++)if(set[i]){const e=acc.get(key(i));if(!e)continue;const l=hypot(...e);if(l<1e-9)continue;const d=(e[0]*n.getX(i)+e[1]*n.getY(i)+e[2]*n.getZ(i))/l;if(d<.1)continue;n.setXYZ(i,e[0]/l,e[1]/l,e[2]/l)}n.needsUpdate=true
  }
  hit({f,q,il,fw,d,v}){
    if(!this.own)this.prepare();const y=.38+R()*.3,r=.42+d*2.3,seed=R()*50,bike=this.o.bike,k=bike?.5:1
    for(const {g} of this.own){const p=g.attributes.position,set=new Uint8Array(p.count);let any=false
      for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),dx=X-q,dy=(Y-y)*.72,dz=Z-f,e=hypot(dx,dy,dz)/r;if(e>=1)continue;const w=(1-e*e)**2,cr=sin(X*23+seed)*cos(Y*19+seed*2)*sin(Z*21+seed)+.5*sin(X*47+Y*41+Z*53+seed),m=d*k*w*(1+.32*cr);p.setXYZ(i,X+il*m+cr*d*.05*w,Y-m*.12+cr*d*.07*w,Z+fw*m+cr*d*.05*w);set[i]=1;any=true}
      if(any){p.needsUpdate=true;this.normals(g,set);g.computeBoundingSphere()}}
    this.scratch(f,q,y,r,v);if(v>10)this.tear(f,q,v);if(v>5)this.fx?.shards(this.o,f,q,y,il,fw,v)
  }
  // Paint: bare metal and primer scored into the car's own texture.
  scratch(f,q,y,r,v){
    const mt=this.o.skin;if(!mt)return;const s=this.own.find(e=>e.m.material===mt);if(!s)return;const cv=mt.map.image;if(!this.clean){this.clean=document.createElement('canvas');this.clean.width=cv.width;this.clean.height=cv.height;this.clean.getContext('2d').drawImage(cv,0,0)}
    const c=cv.getContext('2d'),p=s.g.attributes.position,u=s.g.attributes.uv,near=[];for(let i=0;i<p.count;i+=1)if(hypot(p.getX(i)-q,(p.getY(i)-y)*.8,p.getZ(i)-f)<r*.8)near.push(i);if(!near.length)return;const W=cv.width,H=cv.height,S=W/2048,n=min(46,8+v*2.4);c.lineCap='round'
    for(let k=0;k<n;k++){const i=near[floor(R()*near.length)],x=u.getX(i)*W,Y=(1-u.getY(i))*H,L=(14+R()*90*min(1.6,v/9))*S,a=(R()-.5)*.35;c.globalAlpha=.3+R()*.6;c.strokeStyle=['#c9ccd0','#8a8f94','#3a3c40','#ddd9cf','#1b1c1f'][floor(R()*5)];c.lineWidth=(.7+R()*R()*5)*S;c.beginPath();c.moveTo(x-L/2,Y-a*L);c.quadraticCurveTo(x,Y+(R()-.5)*8*S,x+L/2,Y+a*L);c.stroke()}
    if(v>7)for(let k=0;k<3;k++){const i=near[floor(R()*near.length)],x=u.getX(i)*W,Y=(1-u.getY(i))*H,q=(16+R()*34)*S,gr=c.createRadialGradient(x,Y,0,x,Y,q);gr.addColorStop(0,'rgba(24,24,26,.75)');gr.addColorStop(1,'rgba(24,24,26,0)');c.globalAlpha=1;c.fillStyle=gr;c.fillRect(x-q,Y-q,q*2,q*2)}
    c.globalAlpha=1;mt.map.needsUpdate=true
  }
  // Separate pieces of the model (mirrors, wings, splitters, exhausts) near a
  // hard impact come away whole.
  tear(f,q,v){
    if((this.torn||0)>7)return;const c=new T.Vector3()
    for(const e of this.own){if(e.m.material===this.o.skin||!e.g.index)continue;if(!e.comp)e.comp=split(e.g);for(const k of e.comp){if(k.gone||k.size<.1||k.size>2.3)continue;k.box.getCenter(c);const near=k.box.distanceToPoint(new T.Vector3(q,c.y,f));if(near>.28+v*.018)continue;if(R()>.25+v*.03)continue;k.gone=true;this.torn=(this.torn||0)+1;this.fx?.part(this.o,e.g,k,e.m.material,v);const ix=e.g.index;for(const t of k.tris)for(let i=0;i<3;i++)ix.setX(t*3+i,ix.getX(t*3));ix.needsUpdate=true}}
  }
  repair(){if(!this.own)return;for(const {m,old,g} of this.own){m.geometry=old;g.dispose()}this.own=null;this.torn=0;if(this.clean){const mt=this.o.skin,c=mt.map.image.getContext('2d');c.globalAlpha=1;c.drawImage(this.clean,0,0);mt.map.needsUpdate=true;this.clean=null}}
  dispose(){if(this.own)for(const {g} of this.own)g.dispose()}
}
// Connected pieces of an indexed mesh, joined by position.
function split(g){
  const p=g.attributes.position,ix=g.index,n=ix.count/3,id=new Map(),par=[],find=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a},key=i=>{const k=Math.round(p.getX(i)*500)+','+Math.round(p.getY(i)*500)+','+Math.round(p.getZ(i)*500);let v=id.get(k);if(v===undefined){v=par.length;id.set(k,v);par.push(v)}return v}
  const vk=new Int32Array(p.count);for(let i=0;i<p.count;i++)vk[i]=key(i);for(let t=0;t<n;t++){const a=find(vk[ix.getX(t*3)]);for(const o of [1,2])par[find(vk[ix.getX(t*3+o)])]=a}
  const m=new Map(),v=new T.Vector3();for(let t=0;t<n;t++){const r=find(vk[ix.getX(t*3)]);if(!m.has(r))m.set(r,{tris:[],box:new T.Box3()});const c=m.get(r);c.tris.push(t);for(let o=0;o<3;o++)c.box.expandByPoint(v.fromBufferAttribute(p,ix.getX(t*3+o)))}
  return [...m.values()].map(c=>(c.size=c.box.getSize(v).length(),c))
}
// Sparks, shards and torn-off parts in flight, on the real ground.
export class Debris{
  constructor(scene,world){
    this.scene=scene;this.w=world;this.parts=[];const n=this.n=360,g=new T.BufferGeometry();this.p=new Float32Array(n*6).fill(-999);this.c=new Float32Array(n*6);this.v=new Float32Array(n*3);this.x=new Float32Array(n*3).fill(-999);this.l=new Float32Array(n);this.k=0
    g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('color',new T.BufferAttribute(this.c,3));this.lines=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));this.lines.frustumCulled=false;scene.add(this.lines)
    const N=this.N=220,s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute([-.5,0,-.35,.55,.06,-.2,.1,-.04,.5,-.5,0,-.35,.1,-.04,.5,-.2,.12,.3],3));s.computeVertexNormals();this.sh=new T.InstancedMesh(s,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.35,metalness:.4}),N);this.sh.frustumCulled=false;this.sh.castShadow=true;this.sh.setColorAt(0,new T.Color());this.q=Array.from({length:N},()=>({t:0}));this.i=0;this.o=new T.Object3D();this.o.scale.setScalar(0);this.o.updateMatrix();for(let i=0;i<N;i++)this.sh.setMatrixAt(i,this.o.matrix);scene.add(this.sh)
  }
  floor(x,z,i){const t=this.w.t,L=this.w.land;return this.ground?this.ground(x,z):L.height(x,z)}
  spark(x,y,z,vx,vy,vz,hot=1){const i=this.k=(this.k+1)%this.n;this.x.set([x,y,z],i*3);this.v.set([vx,vy,vz],i*3);this.l[i]=.25+R()*.55*hot}
  shards(o,f,q,y,il,fw,v){const m=o.root.matrixWorld,a=new T.Vector3(q,y,f).applyMatrix4(m),d=new T.Vector3(-il,0,-fw).transformDirection(m),n=min(26,4+v*1.2),col=new T.Color(),pc=o.paint?.color||col;for(let k=0;k<n;k++){const e=this.q[this.i=(this.i+1)%this.N];Object.assign(e,{t:9+R()*5,x:a.x,y:a.y+R()*.3,z:a.z,vx:d.x*v*(.1+R()*.35)+(R()-.5)*v*.5,vy:1+R()*v*.28,vz:d.z*v*(.1+R()*.35)+(R()-.5)*v*.5,a:R()*6,b:R()*6,w:(R()-.5)*22,s:.03+R()*R()*.16});this.sh.setColorAt(this.i,R()<.5?pc:col.set([0x101214,0xc9d4da,0x7a7f84,0xb01810][floor(R()*4)]))}this.sh.instanceColor.needsUpdate=true}
  part(o,g,k,mat,v){
    const p=g.attributes.position,nn=g.attributes.normal,cl=g.attributes.color,uv=g.attributes.uv,ix=g.index,c=k.box.getCenter(new T.Vector3()),P=[],N=[],C=[],U=[];for(const t of k.tris)for(let e=0;e<3;e++){const i=ix.getX(t*3+e);P.push(p.getX(i)-c.x,p.getY(i)-c.y,p.getZ(i)-c.z);N.push(nn.getX(i),nn.getY(i),nn.getZ(i));if(cl)C.push(cl.getX(i),cl.getY(i),cl.getZ(i));if(uv)U.push(uv.getX(i),uv.getY(i))}
    const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(P,3));b.setAttribute('normal',new T.Float32BufferAttribute(N,3));if(cl)b.setAttribute('color',new T.Float32BufferAttribute(C,3));if(uv)b.setAttribute('uv',new T.Float32BufferAttribute(U,2));const m=new T.Mesh(b,mat);m.castShadow=true;o.body.updateWorldMatrix(true,false);m.position.copy(c).applyMatrix4(o.body.matrixWorld);m.quaternion.setFromRotationMatrix(o.body.matrixWorld);this.scene.add(m);const z=k.box.getSize(new T.Vector3());this.parts.push({m,h:min(z.x,z.y,z.z)/2+.02,v:[(R()-.5)*v*.5+(o.vx||0)*.75,1.5+R()*v*.22,(R()-.5)*v*.5+(o.vz||0)*.75],w:[(R()-.5)*14,(R()-.5)*9,(R()-.5)*14],t:22});if(this.parts.length>16){const e=this.parts.shift();this.scene.remove(e.m);e.m.geometry.dispose()}
  }
  // Metal on stone throws sparks, for as long as it scrapes.
  scrape(o,t,dt){const y=.18+R()*.5,m=o.root.matrixWorld,a=new T.Vector3(t.q,y,t.f).applyMatrix4(m),n=min(40,(t.v>2?6+t.v*2.2:0)+(t.slide>7?t.slide*dt*7:0));for(let k=0;k<n;k++){const s=.25+R()*.5;this.spark(a.x,a.y+(R()-.5)*.3,a.z,(o.vx||0)*s+t.nx*(1+R()*3)+(R()-.5)*3,1+R()*4,(o.vz||0)*s+t.nz*(1+R()*3)+(R()-.5)*3)}}
  update(dt){
    let any=false;for(let i=0;i<this.n;i++){if(this.l[i]<=0)continue;any=true;this.l[i]-=dt;const a=i*3;this.v[a+1]-=9.8*dt;for(let e=0;e<3;e++)this.x[a+e]+=this.v[a+e]*dt;if(i%3===this.k%3){const g=this.floor(this.x[a],this.x[a+2]);if(this.x[a+1]<g+.02&&this.v[a+1]<0){this.x[a+1]=g+.02;this.v[a+1]*=-.4;this.v[a]*=.7;this.v[a+2]*=.7}}const k=max(0,this.l[i])*3,h=min(1,k);for(let e=0;e<3;e++){this.p[i*6+e]=this.x[a+e];this.p[i*6+3+e]=this.l[i]>0?this.x[a+e]-this.v[a+e]*.022:this.x[a+e]}this.c.set([3*h,1.7*h*h,.6*h*h*h,1.2*h,.35*h*h,.05*h],i*6)}
    if(any||this.was)for(const k of ['position','color'])this.lines.geometry.attributes[k].needsUpdate=true;this.was=any
    let mv=false;const o=this.o;for(let i=0;i<this.N;i++){const e=this.q[i];if(e.t<=0)continue;mv=true;e.t-=dt;if(!e.rest){e.vy-=9.8*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt;e.a+=e.w*dt;e.b+=e.w*.7*dt;const g=this.floor(e.x,e.z)+.012;if(e.y<g){e.y=g;e.vy*=-.3;e.vx*=.55;e.vz*=.55;e.w*=.5;if(abs(e.vy)<.3){e.rest=true;e.a=0;e.b=0}}}o.position.set(e.x,e.y,e.z);o.rotation.set(e.a,e.b*3,e.b);o.scale.setScalar(e.t>1?e.s:max(0,e.t)*e.s);o.updateMatrix();this.sh.setMatrixAt(i,o.matrix);if(e.t<=0)e.rest=false}if(mv)this.sh.instanceMatrix.needsUpdate=true
    for(let i=this.parts.length-1;i>=0;i--){const e=this.parts[i],m=e.m;e.t-=dt;if(!e.rest){e.v[1]-=9.8*dt;m.position.x+=e.v[0]*dt;m.position.y+=e.v[1]*dt;m.position.z+=e.v[2]*dt;m.rotation.x+=e.w[0]*dt;m.rotation.y+=e.w[1]*dt;m.rotation.z+=e.w[2]*dt;const g=this.floor(m.position.x,m.position.z)+e.h;if(m.position.y<g){m.position.y=g;if(abs(e.v[1])>2)this.spark(m.position.x,g,m.position.z,e.v[0]*.5,2,e.v[2]*.5);e.v[1]*=-.34;e.v[0]*=.72;e.v[2]*=.72;for(let k=0;k<3;k++)e.w[k]*=.55;m.rotation.x+=(Math.round(m.rotation.x/PI)*PI-m.rotation.x)*.4;m.rotation.z+=(Math.round(m.rotation.z/PI)*PI-m.rotation.z)*.4;if(abs(e.v[1])<.35&&hypot(e.v[0],e.v[2])<.3)e.rest=true}}if(e.t<=0){this.scene.remove(m);m.geometry.dispose();this.parts.splice(i,1)}}
  }
  dispose(){for(const m of [this.lines,this.sh,...this.parts.map(e=>e.m)]){this.scene.remove(m);m.geometry.dispose()}this.lines.material.dispose();this.sh.material.dispose();this.sh.dispose()}
}
