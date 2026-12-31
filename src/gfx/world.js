import * as T from 'three'
import {rng,seedOf,clamp,mix,smooth,place,nearestDistance} from '../sim/track.js'
const {sin,cos,PI,abs,max,min,floor,hypot}=Math
// hill: relief away from the road   grass/dirt/rock: ground tones
const themes={
  tokyo:{ground:[0x23262b,0x2b2e33],rock:0x2b2e33,hill:0,deck:13,build:'tower',lamps:38,fog:.00115,backdrop:0,wet:.42},
  cedar:{ground:[0x33492a,0x41542f],rock:0x5a5a50,hill:85,tree:'conifer',density:1,fog:.0011,backdrop:260},
  plains:{ground:[0x5d7a38,0x74873f],rock:0x837a58,hill:9,tree:'broad',density:.42,fog:.00055,backdrop:50},
  nilgiri:{ground:[0x3f6a2c,0x5d8434],rock:0x7a5a3c,hill:95,tree:'euca',density:.85,fog:.0013,backdrop:320},
  ghat:{ground:[0x47682f,0x6d7f3b],rock:0x8a5a3a,hill:75,tree:'broad',density:1,fog:.0011,backdrop:260},
  ladakh:{ground:[0x9a8466,0xb09a78],rock:0x7d6a55,hill:150,tree:'rock',density:.4,fog:.00042,backdrop:620,snow:1},
  dust:{ground:[0x9a8a58,0x86904c],rock:0x9c8a60,hill:4,tree:'broad',density:.2,fog:.0009,backdrop:0,low:true},
  coast:{ground:[0x7f8b46,0xa3945a],rock:0xa3945a,hill:4,tree:'palm',density:.4,fog:.0007,backdrop:0,water:1},
  city:{ground:[0x5c6048,0x6c6a58],rock:0x77705f,hill:1,tree:'palm',density:.12,build:'block',lamps:44,fog:.0009,backdrop:60,water:1},
  prairie:{ground:[0x8f8a4c,0xa59a5c],rock:0x9a8a60,hill:5,tree:'broad',density:.1,fog:.0005,backdrop:30,lamps:60},
  salt:{ground:[0xe6e2d8,0xf0ede6],rock:0xe0dace,hill:0,density:0,fog:.00028,backdrop:90,flat:true},
  pine:{ground:[0x3c5a2c,0x4e6a32],rock:0x5b5a4c,hill:32,tree:'conifer',density:1.15,fog:.0009,backdrop:110},
  azur:{ground:[0x7d7a50,0x968a62],rock:0xa89a7c,hill:40,tree:'palm',density:.22,build:'riviera',lamps:60,fog:.0006,backdrop:300,water:1},
  park:{ground:[0x4c7030,0x5f8238],rock:0x7c7458,hill:6,tree:'broad',density:.95,fog:.0006,backdrop:240},
  alps:{ground:[0x62793f,0x7c8850],rock:0x7a766e,hill:170,tree:'conifer',density:.32,fog:.0005,backdrop:700,snow:1},
  cape:{ground:[0x7a8c42,0x93954e],rock:0x9a8a62,hill:12,tree:'broad',density:.14,fog:.00055,backdrop:0,water:1}
}
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
const tex=(c,o={})=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;Object.assign(t,o);return t}
function noise2(seed){const R=rng(seed),p=Array.from({length:4096},R),h=(x,y)=>p[((x*73856093)^(y*19349663))&4095]
  return (x,y)=>{const i=floor(x),j=floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(h(i,j),h(i+1,j),a),mix(h(i,j+1),h(i+1,j+1),a),b)}}
const fbm=(n,x,y,o=4)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*n(x,y);x=x*2.03+7.1;y=y*2.03+3.7;a*=.5}return s}
class Batch{ // merged boxes and quads with colour and metre-scaled UVs
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
  quad(a,b,c,d,col,uv=[0,0,1,1]){const k=this.p.length/3,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=hypot(nx,ny,nz)||1
    for(const q of [a,b,c,d]){this.p.push(...q);this.n.push(nx/l,ny/l,nz/l);this.c.push(col.r,col.g,col.b)}
    this.u.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3]);this.i.push(k,k+1,k+2,k,k+2,k+3)}
  box(x,y,z,w,h,l,yaw,col,us=0,off=0){const c=cos(yaw),s=sin(yaw),P=(a,b,e)=>[x+c*a+s*e,y+b,z-s*a+c*e],W=w/2,D=l/2,f=(a,b,len)=>this.quad(P(...a,D*b[1]>0?1:1),0)
    void f;const v=(i,j,k)=>P(i*W,j*h,k*D),uv=len=>us?[off,0,off+len/us,h/us]:[0,0,1,1]
    this.quad(v(-1,0,1),v(1,0,1),v(1,1,1),v(-1,1,1),col,uv(w));this.quad(v(1,0,-1),v(-1,0,-1),v(-1,1,-1),v(1,1,-1),col,uv(w));this.quad(v(1,0,1),v(1,0,-1),v(1,1,-1),v(1,1,1),col,uv(l));this.quad(v(-1,0,-1),v(-1,0,1),v(-1,1,1),v(-1,1,-1),col,uv(l));this.quad(v(-1,1,1),v(1,1,1),v(1,1,-1),v(-1,1,-1),col,us?[0,0,.001,.001]:[0,0,1,1])}
  mesh(mat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return new T.Mesh(g,mat)}
}
const C=(h,k=1)=>new T.Color(h).multiplyScalar(k)
function roadTexture(t,R){
  const d=t.def,pub=d.type==='road',conc=d.id==='quarter'||d.id==='aerodrome',salt=d.theme==='salt',W=d.width,px=512/W
  return tex(canvas(512,1024,(g,w,h)=>{
    g.fillStyle=salt?'#e9e6de':conc?'#8b8a84':d.theme==='tokyo'?'#3b3d41':pub?'#4b4b4a':'#434447';g.fillRect(0,0,w,h)
    for(let i=0;i<26000;i++){const v=R()*255|0;g.fillStyle=`rgba(${v},${v},${v},${salt?.05:.1})`;g.fillRect(R()*w,R()*h,1+R()*2,1+R()*2)}
    if(pub&&d.theme!=='tokyo'){for(let i=0;i<9;i++){g.fillStyle=`rgba(${R()<.5?'20,20,20':'110,106,100'},.13)`;g.fillRect(R()*w,R()*h,40+R()*120,60+R()*220)}
      g.strokeStyle='rgba(18,18,18,.5)';g.lineWidth=1.5;for(let i=0;i<7;i++){g.beginPath();let x=R()*w,y=R()*h;g.moveTo(x,y);for(let q=0;q<9;q++){x+=(R()-.5)*50;y+=R()*36;g.lineTo(x,y)}g.stroke()}}
    if(conc){g.strokeStyle='rgba(30,30,30,.5)';g.lineWidth=2;for(let y=0;y<h;y+=256){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}if(d.id==='quarter')for(const x of [.25,.75]){const q=g.createLinearGradient((x-.13)*w,0,(x+.13)*w,0);q.addColorStop(0,'rgba(10,10,10,0)');q.addColorStop(.5,'rgba(10,10,10,.72)');q.addColorStop(1,'rgba(10,10,10,0)');g.fillStyle=q;g.fillRect(0,0,w,h)}}
    const line=(m,a,b,c='#e8e6de')=>{g.fillStyle=c;g.globalAlpha=.88;g.fillRect(m*px-.07*px,a*h,.14*px,(b-a)*h);g.globalAlpha=1}
    if(salt){line(.5,0,1,'#26282c');line(W-.5,0,1,'#26282c');line(W/2,0,.5,'#26282c');return}
    line(.32,0,1);line(W-.32,0,1)
    if(d.id==='quarter'){line(W/2,0,1,'#f0b51a')}
    else if(d.id==='aerodrome')line(W/2,0,.4)
    else if(d.theme==='tokyo'||d.id==='saxony')for(const q of [1/3,2/3]){line(W*q,0,.24);line(W*q,.5,.74)}
    else if(pub&&d.id!=='stella')line(W/2,0,.3),line(W/2,.5,.8)
  }))
}
const faceTex=(R,kind)=>{const n=8,wx=canvas(256,256,(g,w)=>{g.fillStyle='#fff';g.fillRect(0,0,w,w);for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.fillStyle=kind==='tower'?'#59636d':'#6d7378';kind==='tower'?g.fillRect(i*32+2,j*32+7,28,19):g.fillRect(i*32+9,j*32+7,14,19)}})
  const seed=[...Array(64)].map(()=>R()),em=canvas(256,256,(g,w)=>{g.fillStyle='#000';g.fillRect(0,0,w,w);for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=seed[i*8+j];if(q<(kind==='tower'?.3:.34)){g.fillStyle=q<.1?'#cfe2ff':q<.3?'#ffd59a':'#ffeccb';g.globalAlpha=.45+q;kind==='tower'?g.fillRect(i*32+2,j*32+7,28,19):g.fillRect(i*32+9,j*32+7,14,19);g.globalAlpha=1}}})
  return [tex(wx),tex(em)]}
function treeGeo(kind,R,det){
  const b={p:[],c:[],i:[]},add=(g,m,col,j=0)=>{if(g.index)g=g.toNonIndexed();g.applyMatrix4(m);const a=g.attributes.position;for(let i=0,f=1;i<a.count;i++){if(j&&i%3===0)f=.8+R()*.38;b.p.push(a.getX(i),a.getY(i),a.getZ(i));const k=(1+(a.getY(i)-3)*j)*f;b.c.push(col.r*k,col.g*k,col.b*k)}}
  const Mx=(x,y,z,s=1,sy=s,ry=0,rx=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,0)),new T.Vector3(s,sy,s)),bark=C(0x4a3a2a)
  const blob=(r,x,y,z,sy,col)=>{const g=new T.IcosahedronGeometry(r,det),a=g.attributes.position,h=new Map();for(let i=0;i<a.count;i++){const k=a.getX(i).toFixed(2)+a.getY(i).toFixed(2)+a.getZ(i).toFixed(2);if(!h.has(k))h.set(k,.84+R()*.3);const q=h.get(k);a.setXYZ(i,a.getX(i)*q,a.getY(i)*q,a.getZ(i)*q)}add(g,Mx(x,y,z,1,sy),col,.035)}
  if(kind==='conifer'){add(new T.CylinderGeometry(.12,.2,2,5),Mx(0,1,0),bark);for(let i=0;i<4;i++)add(new T.ConeGeometry(1.9-i*.42,3.1,8,1),Mx(0,2.5+i*1.75,0,1,1,i),C([0x27452a,0x2e5030,0x355a34,0x3f673a][i]))}
  else if(kind==='palm'){add(new T.CylinderGeometry(.12,.2,7,5),Mx(0,3.5,0),C(0x7b6a50));for(let i=0;i<9;i++){const a=i/9*2*PI,g=new T.BoxGeometry(.55,.04,2.9,1,1,3),q=g.attributes.position;for(let k=0;k<q.count;k++){const z=q.getZ(k)+1.45;q.setZ(k,z);q.setY(k,q.getY(k)+.35*z-.2*z*z);q.setX(k,q.getX(k)*(1.15-z*.33))}add(g,Mx(0,7,0,1,1,a),C(i%2?0x4c7a30:0x5d8a38))}}
  else if(kind==='euca'){add(new T.CylinderGeometry(.13,.24,8,5),Mx(0,4,0),C(0xb0a48e));blob(1.5,.3,8,0,1.3,C(0x4f7340));blob(1.2,-.6,9.8,.3,1.2,C(0x5e8449));blob(.9,.7,10.8,-.2,1.1,C(0x6a9050))}
  else if(kind==='rock'){blob(1,0,.3,0,.65,C(0x8d7a62))}
  else{add(new T.CylinderGeometry(.18,.3,3,6),Mx(0,1.5,0),bark);blob(2,0,4.3,0,.85,C(0x3f6428));blob(1.5,1.3,5,.5,.85,C(0x4c7430));blob(1.45,-1.1,5.1,-.5,.9,C(0x587f36));blob(1.1,.1,6.2,0,.9,C(0x668c3e))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.computeVertexNormals()
  if(kind!=='palm'&&kind!=='rock'){const n=g.attributes.normal,p=g.attributes.position,v=new T.Vector3(),o=new T.Vector3();for(let i=0;i<n.count;i++){v.fromBufferAttribute(n,i);o.set(p.getX(i),(p.getY(i)-4)*.5+1.2,p.getZ(i)).normalize();v.lerp(o,p.getY(i)>2.4?.93:.2).normalize();n.setXYZ(i,v.x,v.y,v.z)}}
  return g
}
const brands=['MERIDIAN OIL','KAVERI TYRES','NOVA BRAKES','ORBIT TELECOM','SUTRA BANK','HALO WATCHES','PINE & CO','VOLTLINE'],brandCol=[['#c8102e','#fff'],['#f5b400','#16223a'],['#16223a','#fff'],['#0b6e4f','#fff'],['#fff','#1c4fa8'],['#111','#e9d9a8'],['#e8e4d8','#1f4d36'],['#5a2d82','#fff']]
export class World{
  constructor(scene,track,{quality=1}={}){
    this.scene=scene;this.t=track;this.th=themes[track.def.theme];this.g=new T.Group();scene.add(this.g);this.R=rng(seedOf(track.id));this.quality=quality;this.chunks=[];this.lampMats=[];this.nightMats=[]
    this.n=noise2(seedOf(track.id)+9);this.isDeck=!!this.th.deck
    this.heights();this.road();this.barriers();this.ground();this.water();this.props();this.sky()
  }
  // Ground follows nearby road levels, then grows its own relief.
  heights(){
    const t=this.t,th=this.th,m=th.flat?1500:th.deck?420:620;let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity,lo=Infinity;for(let i=0;i<t.n;i++){x0=min(x0,t.x[i]);x1=max(x1,t.x[i]);z0=min(z0,t.z[i]);z1=max(z1,t.z[i]);lo=min(lo,t.y[i])}
    x0-=m;x1+=m;z0-=m;z1+=m;this.lo=lo;const cell=max(6,Math.sqrt((x1-x0)*(z1-z0)/(this.quality?80000:42000))),nx=Math.ceil((x1-x0)/cell)+1,nz=Math.ceil((z1-z0)/cell)+1,h=new Float32Array(nx*nz),near=new Float32Array(nx*nz)
    const st=max(1,floor(t.n/220)),P=[];for(let i=0;i<t.n;i+=st)P.push(t.x[i],t.y[i],t.z[i])
    const edge=t.half+t.run+cell*1.25,cx=(x0+x1)/2
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const x=x0+i*cell,z=z0+j*cell,[d,q]=nearestDistance(t,x,z);let s=0,w=0
      for(let k=0;k<P.length;k+=3){const e=(P[k]-x)**2+(P[k+2]-z)**2+60,v=1/(e*e);s+=v*P[k+1];w+=v}
      let y=s/w;if(q>=0)y=mix(t.y[q],y,smooth(edge,edge+34,d))
      const far=smooth(edge+2,edge+170,d);y+=far*th.hill*(fbm(this.n,x*.0036,z*.0036)-.36)*1.5
      if(th.water){const u=th===themes.city?1-smooth(60,150,hypot(x-cx-60,z-(z0+z1)/2)):smooth(80,260,(z-(z0+z1)/2)*(t.id==='cape'?-1:1)-(z1-z0)/2+m*.95)
        y=mix(y,this.lo-14,u*smooth(edge,edge+70,d))}
      h[j*nx+i]=y-(th.deck||0)-.35-(d<edge?.35:0);near[j*nx+i]=d
    }
    Object.assign(this,{x0,z0,cell,nx,nz,h,near})
  }
  height(x,z){const u=clamp((x-this.x0)/this.cell,0,this.nx-1.001),v=clamp((z-this.z0)/this.cell,0,this.nz-1.001),i=floor(u),j=floor(v),a=u-i,b=v-j,h=this.h,n=this.nx;return mix(mix(h[j*n+i],h[j*n+i+1],a),mix(h[(j+1)*n+i],h[(j+1)*n+i+1],a),b)}
  ground(){
    const {nx,nz,cell,h,th}=this,p=new Float32Array(nx*nz*3),c=new Float32Array(nx*nz*3),idx=[],a=C(th.ground[0]),b=C(th.ground[1]),r=C(th.rock),k=new T.Color(),snow=C(0xe9eef2),lo=this.lo
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const q=j*nx+i,x=this.x0+i*cell,z=this.z0+j*cell;p.set([x,h[q],z],q*3)
      const sx=(h[j*nx+min(nx-1,i+1)]-h[j*nx+max(0,i-1)])/(2*cell),sz=(h[min(nz-1,j+1)*nx+i]-h[max(0,j-1)*nx+i])/(2*cell),sl=hypot(sx,sz)
      k.copy(a).lerp(b,fbm(this.n,x*.02,z*.02,3)*1.5-.2).lerp(r,smooth(.45,1,sl+fbm(this.n,x*.05,z*.05,2)*.25));if(th.snow)k.lerp(snow,smooth(200,330,h[q]-lo+fbm(this.n,x*.01,z*.01)*120));k.multiplyScalar(.82+.36*this.n(x*.11,z*.11));c.set([k.r,k.g,k.b],q*3)
      if(i<nx-1&&j<nz-1)idx.push(q,q+nx,q+1,q+1,q+nx,q+nx+1)
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals()
    const uv=new Float32Array(nx*nz*2);for(let i=0;i<nx*nz;i++){uv[i*2]=(p[i*3]+p[i*3+1]*.7)/9;uv[i*2+1]=(p[i*3+2]+p[i*3+1]*.7)/9}g.setAttribute('uv',new T.BufferAttribute(uv,2))
    const R=this.R,grain=tex(canvas(256,256,(x,w)=>{x.fillStyle='#d8d8d8';x.fillRect(0,0,w,w);for(let i=0;i<9000;i++){const v=120+R()*135|0;x.fillStyle=`rgba(${v},${v},${v},.5)`;x.fillRect(R()*w,R()*w,1+R()*2,1+R()*4)}}))
    const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.97,map:grain}));m.receiveShadow=true;this.g.add(m)
    if(th.backdrop)this.ridges()
  }
  ridges(){
    const th=this.th,cx=this.x0+this.nx*this.cell/2,cz=this.z0+this.nz*this.cell/2,r0=hypot(this.nx,this.nz)*this.cell*.5,b=[],c=[],idx=[],N=150,far=C(th.rock).lerp(C(th.ground[0]),.4),sn=C(0xeef2f6)
    for(let l=0;l<2;l++){const base=b.length/3;for(let i=0;i<=N;i++){const a=i/N*2*PI,r=r0*(1.02+l*.45)+200,h=th.backdrop*(.35+l*.45)*(.35+1.5*fbm(this.n,cos(a)*4+l*9+20,sin(a)*4+20)),x=cx+cos(a)*r,z=cz+sin(a)*r;b.push(x,this.lo-90,z,x-cos(a)*40,this.lo+h*.55,z-sin(a)*40,x,this.lo+h,z);for(const q of [0,.35,1]){const k=far.clone();if(th.snow&&q===1)k.lerp(sn,.85);c.push(k.r,k.g,k.b)}
      if(i<N){const o=base+i*3;for(const e of [0,1])idx.push(o+e,o+e+1,o+e+3,o+e+1,o+e+4,o+e+3)}}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));m.frustumCulled=false;this.g.add(m)
  }
  water(){if(!this.th.water)return;const m=new T.Mesh(new T.PlaneGeometry(9000,9000),new T.MeshStandardMaterial({color:0x1d4a5c,roughness:.12,metalness:.35}));m.rotation.x=-PI/2;m.position.set(this.x0+this.nx*this.cell/2,this.lo-5.5,this.z0+this.nz*this.cell/2);this.g.add(m)}
  // Sweep a cross-section of [offset, height] points along the road.
  ribbon(cols,mat,{colour,vs=16,skip,side}={}){
    const t=this.t,N=t.closed?t.n+1:t.n,m=cols.length,p=[],u=[],c=[],idx=[]
    for(let q=0;q<N;q++){const i=q%t.n,cx=cos(t.yaw[i]),cz=-sin(t.yaw[i]);cols.forEach(([n,h,uu],j)=>{const f=typeof n==='function'?n(i):n,e=clamp(f,-t.half-t.run-1,t.half+t.run+1);p.push(t.x[i]+cx*f,t.y[i]-e*t.bank[i]+(typeof h==='function'?h(i):h),t.z[i]+cz*f);u.push(uu??j/(m-1),q*t.ds/vs);if(colour)c.push(...colour(i,f,j))})
      if(q<N-1&&!(skip&&skip(i)))for(let j=0;j<m-1;j++){const a=q*m+j;idx.push(a,a+1,a+m,a+1,a+m+1,a+m)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));if(colour)g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals();if(side)mat.side=side
    const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;this.g.add(mesh);return mesh
  }
  road(){
    const t=this.t,d=t.def,W=t.half,cross=[],circuit=['circuit','street','endurance'].includes(d.type),th=this.th
    for(let j=0;j<=12;j++)cross.push([W-j/12*2*W,0])
    this.roadMat=new T.MeshStandardMaterial({map:roadTexture(t,this.R),vertexColors:true,roughness:th.wet||(d.grip&&d.grip<1&&d.type==='road'?.72:.86),metalness:0})
    const line=t.line;this.ribbon(cross,this.roadMat,{colour:(i,n)=>{const k=circuit?1-.36*Math.exp(-(((n-line[i])/1.7)**2)):1-.1*Math.exp(-(((abs(n)-W*.5)/.8)**2)),v=k*(.93+.14*this.n(i*.13,n*.4));return [v,v,v]}})
    // Verge: grass, gravel, dirt or walkway out to the barrier.
    const vt={tokyo:0x55585c,city:0x8a8780,azur:0x9a9488,salt:0xe8e4da,ladakh:0xa08c6e}[d.theme]||(d.type==='road'?0x6f6348:th.ground[0]),k0=C(vt),k1=C(d.theme==='tokyo'?vt:d.type==='road'?vt:0xb7a47a)
    const verge=new T.MeshStandardMaterial({vertexColors:true,roughness:.96}),col=(i,n)=>{const gravel=circuit&&t.run>4&&abs(t.k[t.at(i+6)])>1/260&&abs(n)>W+2&&abs(n)<W+t.run?1:0,k=k0.clone().lerp(k1,gravel).multiplyScalar(.85+.3*this.n(i*.6,n));return [k.r,k.g,k.b]}
    const out=W+t.run+(this.isDeck?.35:1),sk=this.isDeck?0:5.5
    for(const s of [1,-1]){const a=[[W,-.012],[W+t.run*.35,-.03],[W+t.run*.7,-.05],[out,-.07],[out+sk,this.isDeck?-1.6:-3.4]].map(([n,h])=>[n*s,h]);if(s>0)a.reverse();this.ribbon(a,verge,{colour:col})}
    if(this.isDeck){this.ribbon([[-out,-1.6],[out,-1.6]],new T.MeshStandardMaterial({color:0x3a3d42,roughness:.9}));const b=new Batch(),cc=C(0x5a5e63);for(let i=0;i<t.n;i+=11){const g=this.height(t.x[i],t.z[i]);b.box(t.x[i],g-1,t.z[i],2.4,t.y[i]-g-.4,2.4,t.yaw[i],cc);b.box(t.x[i],t.y[i]-2.9,t.z[i],W*1.7,1.4,2.2,t.yaw[i],cc)}this.g.add(b.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.9})))}
    if(circuit){const kt=tex(canvas(8,64,(g)=>{g.fillStyle='#d8261c';g.fillRect(0,0,8,32);g.fillStyle='#f0eee8';g.fillRect(0,32,8,32)})),km=new T.MeshStandardMaterial({map:kt,roughness:.6}),no=i=>max(abs(t.k[t.at(i-3)]),abs(t.k[i]),abs(t.k[t.at(i+3)]))<1/230
      for(const s of [1,-1]){const a=[[W-.05,.012],[W+.5,.05],[W+1,-.005]].map(([n,h])=>[n*s,h]);if(s>0)a.reverse();this.ribbon(a,km,{vs:4,skip:no})}}
    this.lines()
  }
  lines(){ // start and finish markings
    const t=this.t,ck=tex(canvas(128,32,(g)=>{for(let i=0;i<16;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)%2?'#111':'#f4f2ec';g.fillRect(i*8,j*8,8,8)}})),mk=(s,m,l)=>{const p=place(t,s,0),q=new T.Mesh(new T.PlaneGeometry(t.half*2-.7,l),m);q.rotation.order='YXZ';q.rotation.set(-PI/2-Math.atan(p.g),p.yaw,0);q.position.set(p.x,p.y+.025,p.z);q.receiveShadow=true;this.g.add(q)}
    const m=new T.MeshStandardMaterial({map:ck,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2}),w=new T.MeshStandardMaterial({color:0xf0eee8,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2})
    if(t.closed)mk(0,m,2.2);else{mk(t.start,w,.5);mk(t.finish,m,2.2)}
    if(t.def.pit){const box=new T.Mesh(new T.PlaneGeometry(2.9,108),new T.MeshStandardMaterial({color:0xf5b400,transparent:true,opacity:.34,polygonOffset:true,polygonOffsetFactor:-2,roughness:.8})),p=place(t,35,-(t.half-1.6));box.rotation.order='YXZ';box.rotation.set(-PI/2,p.yaw,0);box.position.set(p.x,p.y+.06,p.z);this.g.add(box)}
  }
  barriers(){
    const t=this.t,d=t.def,W=t.half+t.run,k=d.barrier;if(k==='none')return
    if(k==='concrete'){const m=new T.MeshStandardMaterial({color:d.theme==='tokyo'?0x8d9196:0xb9b6ae,roughness:.85,side:T.DoubleSide});for(const s of [1,-1])this.ribbon([[W*s,-.1],[(W+.12)*s,.32],[(W+.2)*s,.95],[(W+.42)*s,.95],[(W+.5)*s,-.5]],m)
      if(d.type==='street'){const f=tex(canvas(64,64,(g)=>{g.strokeStyle='rgba(60,64,70,.9)';g.lineWidth=2;for(let i=0;i<=64;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i,64);g.moveTo(0,i);g.lineTo(64,i);g.stroke()}})),fm=new T.MeshStandardMaterial({map:f,transparent:true,alphaTest:.3,side:T.DoubleSide});f.repeat.set(3,1);for(const s of [1,-1])this.ribbon([[(W+.3)*s,.95,0],[(W+.3)*s,2.9,1]],fm,{vs:1.3})}return}
    if(k==='armco'){const m=new T.MeshStandardMaterial({color:0xb4b9bd,roughness:.42,metalness:.65,side:T.DoubleSide});const rows=d.type==='road'?[.42]:[.3,.68]
      for(const s of [1,-1]){for(const y of rows)this.ribbon([[(W+.06)*s,y],[(W)*s,y+.08],[(W+.08)*s,y+.16],[W*s,y+.24],[(W+.06)*s,y+.32]],m);this.along(new T.BoxGeometry(.1,1,.12),new T.MeshStandardMaterial({color:0x6d7276,roughness:.6,metalness:.4}),1,(i)=>[(W+.16)*s,.4])}return}
    // Painted parapets on Indian ghats, whitewashed stones in the high passes.
    const g=new T.BoxGeometry(.38,.62,k==='parapet'?2.7:1.1,1,1,k==='parapet'?3:1),c=[],pos=g.attributes.position,ni=g.toNonIndexed(),pp=ni.attributes.position;void pos
    for(let i=0;i<pp.count;i+=3){const z=(pp.getZ(i)+pp.getZ(i+1)+pp.getZ(i+2))/3,v=k==='parapet'?(abs(z)<.45?.045:.86):.8;for(let q=0;q<3;q++)c.push(v,v,k==='parapet'&&v>.5?v*.92:v)}
    ni.setAttribute('color',new T.Float32BufferAttribute(c,3));for(const s of [1,-1])this.along(ni,new T.MeshStandardMaterial({vertexColors:true,roughness:.85}),1,()=>[(W+.25)*s,.22],true)
  }
  along(geo,mat,step,f,cast){const t=this.t,per=60;for(let a=0;a<t.n;a+=per){const list=[];for(let i=a;i<min(t.n,a+per);i+=step){const q=f(i);if(q)list.push([i,q])}if(!list.length)continue;const m=new T.InstancedMesh(geo,mat,list.length),o=new T.Object3D();o.rotation.order='YXZ';list.forEach(([i,[n,h,s=1,ry=0]],k)=>{o.position.set(t.x[i]+cos(t.yaw[i])*n,t.y[i]-n*t.bank[i]+h,t.z[i]-sin(t.yaw[i])*n);o.rotation.set(-Math.atan(t.g[i]),t.yaw[i]+ry,0);o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(k,o.matrix)});m.computeBoundingSphere();m.castShadow=!!cast;m.receiveShadow=true;this.chunk(m,t.x[a],t.z[a],420)}}
  chunk(m,x,z,far){m.userData.at=[x,z,far];this.chunks.push(m);this.g.add(m)}
  props(){
    const t=this.t,d=t.def,th=this.th,R=this.R,W=t.half+t.run,circuit=['circuit','street','endurance'].includes(d.type)
    // Trees and rocks, scattered beside the road and thinned with distance.
    if(th.tree&&th.density){
      const geo=treeGeo(th.tree,R,this.quality>1?2:1),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:th.tree==='palm'?T.DoubleSide:T.FrontSide}),cells=new Map(),count=floor(t.len*.42*th.density*(this.quality?1:.5)),clear=W+(circuit?6:2.2)
      for(let i=0;i<count;i++){const s=R()*t.len,side=R()<.5?-1:1,o=clear+R()**1.9*(circuit?130:95),p=place(t,s,side*o);const [q]=nearestDistance(t,p.x,p.z);if(q<clear-1)continue;const y=this.height(p.x,p.z);if(th.water&&y<this.lo-3.5)continue
        const key=floor(p.x/220)+','+floor(p.z/220);if(!cells.has(key))cells.set(key,[]);cells.get(key).push([p.x,y-.15,p.z,(th.tree==='rock'?.4+R()*1.6:.75+R()*.75),R()*6.28,.75+R()*.45])}
      const o=new T.Object3D(),col=new T.Color();for(const l of cells.values()){const m=new T.InstancedMesh(geo,mat,l.length);l.forEach((a,k)=>{o.position.set(a[0],a[1],a[2]);o.rotation.y=a[4];o.scale.set(a[3],a[3]*(.9+a[5]*.2),a[3]);o.updateMatrix();m.setMatrixAt(k,o.matrix);m.setColorAt(k,col.setRGB(a[5]*1.05,a[5],a[5]*.9))});m.castShadow=true;m.receiveShadow=true;m.computeBoundingSphere();this.chunk(m,l[0][0],l[0][2],this.quality?900:480)}
    }
    if(th.build)this.city()
    if(th.lamps)this.lamps()
    const b=new Batch(),grey=C(0xc9ccd0),dark=C(0x2a2d33),red=C(0xd8322a),seat=[0x1c4fa8,0xf2f1ec,0xc9271f,0xf0b51a]
    const gantry=(s,col)=>{const p=place(t,s,0),w=t.half+t.run*.4+1.2,P=(n)=>[p.x+cos(p.yaw)*n,p.z-sin(p.yaw)*n];for(const q of [w,-w]){const [x,z]=P(q);b.box(x,p.y-.4,z,.5,7,.5,p.yaw,dark)}b.box(p.x,p.y+6,p.z,w*2+.5,1.15,.6,p.yaw,col)}
    if(d.type!=='speed'||true){gantry(t.closed?0:t.start,red);if(!t.closed)gantry(t.finish,dark)}
    if(circuit||d.type==='drag'){ // stands, pit building, sponsor boards
      const nst=d.type==='street'?4:7,spots=[[70,1],[130,1]];for(let i=0;i<nst;i++){const c=t.corners[floor(i/nst*t.corners.length)];if(c)spots.push([(c.a-4)*t.ds,c.dir>0?-1:1])}
      if(d.type==='drag'){spots.length=0;for(let i=0;i<6;i++)spots.push([60+i*62,i%2?1:-1],[60+i*62,i%2?-1:1])}
      for(const [s,side] of spots){const n=side*(W+13),p=place(t,s,n);if(nearestDistance(t,p.x,p.z)[0]<W+11)continue;const y=Math.min(p.y,this.height(p.x,p.z)+1),a=p.yaw+(side>0?PI/2:-PI/2);for(let r=0;r<8;r++){const o=-5+r*1.35;b.box(p.x+sin(a)*o,y-1,p.z+cos(a)*o,52,1.8+r*.72,1.35,a,C(seat[(r+floor(s/40))%4],.8))}b.box(p.x+sin(a)*3,y+10,p.z+cos(a)*3,54,.3,11,a,grey);for(const q of [-25,0,25])b.box(p.x+sin(a)*6+cos(a)*q,y,p.z+cos(a)*6-sin(a)*q,.4,10,.4,a,dark)}
      if(circuit&&d.type!=='street')for(let i=0;i<6;i++){const p=place(t,-60+i*31,-(W+11));if(nearestDistance(t,p.x,p.z)[0]<W+8)continue;b.box(p.x,p.y-1,p.z,12,8.5,30,p.yaw,C(0xe4e5e6));b.box(p.x+cos(p.yaw)*6.05,p.y+4.2,p.z-sin(p.yaw)*6.05,.15,2.4,29,p.yaw,dark)}
      const atlas=tex(canvas(1024,512,(g)=>{brands.forEach((n,i)=>{const y=i*64;g.fillStyle=brandCol[i][0];g.fillRect(0,y,1024,64);g.fillStyle=brandCol[i][1];g.font='800 44px Overpass Variable, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n,512,y+35)})})),ad=new Batch(),wht=C(0xffffff)
      for(let i=6;i<t.n-8;i+=9){if(R()<.45)continue;const k=floor(R()*8);for(const s of R()<.5?[1]:[-1]){const n=s*(W+(d.type==='street'?-.03:.9)),h=d.type==='street'?.05:.1,A=place(t,i*t.ds,n),B=place(t,(i+4)*t.ds,n),v=1-(k+1)/8,q=[[A.x,A.y+h,A.z],[B.x,B.y+h,B.z],[B.x,B.y+h+.95,B.z],[A.x,A.y+h+.95,A.z]];if(s<0)ad.quad(q[1],q[0],q[3],q[2],wht,[0,v+.004,1,v+.121]);else ad.quad(q[0],q[1],q[2],q[3],wht,[0,v+.004,1,v+.121])}}
      if(ad.p.length)this.g.add(ad.mesh(new T.MeshStandardMaterial({map:atlas,roughness:.7,side:T.DoubleSide})))
    }
    if(b.p.length){const m=b.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.7}));m.castShadow=true;m.receiveShadow=true;this.g.add(m)}
    // Chevrons outside tight bends; numbered boards at ghat hairpins.
    const chev=tex(canvas(64,64,(g)=>{g.fillStyle=d.theme==='cedar'||d.theme==='tokyo'?'#d8261c':'#f5b400';g.fillRect(0,0,64,64);g.fillStyle=d.theme==='cedar'||d.theme==='tokyo'?'#fff':'#111';g.beginPath();g.moveTo(18,6);g.lineTo(36,6);g.lineTo(54,32);g.lineTo(36,58);g.lineTo(18,58);g.lineTo(36,32);g.fill()})),cb=new Batch(),nb=new Batch(),wh=C(0xffffff);let no=0
    const tight=t.corners.filter(c=>c.r<(d.type==='road'?95:70)),pins=t.corners.filter(c=>c.angle>2.3)
    for(const c of tight){const s=-c.dir,n=s*(W+.55),len=c.b-c.a,st=max(2,floor(len/6));for(let i=c.a;i<=c.b;i+=st){const p=place(t,i*t.ds,n),a=p.yaw+(s>0?-1:1)*.35,rx=cos(a),rz=-sin(a),y=p.y+.75,q=(o,h)=>[p.x+rx*o,y+h,p.z+rz*o],l=c.dir>0;cb.quad(q(.42,0),q(-.42,0),q(-.42,.84),q(.42,.84),wh,l?[1,0,0,1]:[0,0,1,1])}}
    if(cb.p.length)this.g.add(cb.mesh(new T.MeshStandardMaterial({map:chev,roughness:.6,side:T.DoubleSide,emissive:0xffffff,emissiveMap:chev,emissiveIntensity:.12})))
    if((d.id==='nilgiri'||d.id==='stella')&&pins.length){const N=pins.length,at=tex(canvas(1024,1024,(g)=>{for(let i=0;i<N;i++){const x=i%8*128,y=floor(i/8)*128;g.fillStyle='#f5b400';g.fillRect(x,y,128,128);g.fillStyle='#111';g.textAlign='center';g.font='800 62px Overpass Variable, sans-serif';g.fillText(i+1,x+64,y+66);g.font='700 26px Overpass Variable, sans-serif';g.fillText('/ '+N,x+64,y+106)}}))
      for(const c of pins){const p=place(t,max(0,(c.a-5))*t.ds,-(W+.7)),u=no%8/8,v=1-(floor(no/8)+1)/8,rx=cos(p.yaw),rz=-sin(p.yaw),q=(o,h)=>[p.x+rx*o,p.y+1+h,p.z+rz*o];nb.quad(q(.5,0),q(-.5,0),q(-.5,1),q(.5,1),wh,[u,v,u+.125,v+.125]);no++}
      this.g.add(nb.mesh(new T.MeshStandardMaterial({map:at,roughness:.6,side:T.DoubleSide,emissive:0xffffff,emissiveMap:at,emissiveIntensity:.1})))}
  }
  city(){
    const t=this.t,R=this.R,th=this.th,W=t.half+t.run,kind=th.build,[map,em]=faceTex(R,kind==='tower'?'tower':'block'),mat=new T.MeshStandardMaterial({map,emissiveMap:em,emissive:0xffffff,emissiveIntensity:0,vertexColors:true,roughness:.7});this.nightMats.push([mat,kind==='tower'?.95:.9])
    const cols=kind==='tower'?[0x6c747c,0x4f565e,0x868b90,0x5b5550,0x3f4852]:kind==='riviera'?[0xe9d3a8,0xe6b893,0xf0e4cc,0xd99a7a,0xe8dcc0]:[0xd9cdb8,0xc9b79a,0xb9c0c4,0xd8c0a4,0xa9b4b0],cells=new Map(),placed=[]
    const neon=[0xff3b5c,0x2ee6ff,0xffb52e,0x7dff6a,0xff6ae0];const sign=new Map()
    for(let i=0;i<(this.quality?1100:600);i++){const s=R()*t.len,side=R()<.5?-1:1,w=9+R()*(kind==='tower'?20:12),l=9+R()*(kind==='tower'?20:12),o=W+4+max(w,l)*.72+R()**2*(kind==='tower'?190:150),p=place(t,s,side*o),rad=hypot(w,l)/2;if(nearestDistance(t,p.x,p.z)[0]<W+2.5+rad)continue
      if(placed.some(q=>hypot(q[0]-p.x,q[1]-p.z)<(q[2]+rad)*.82))continue;const y=this.height(p.x,p.z);if(th.water&&y<this.lo-3)continue;placed.push([p.x,p.z,rad])
      const h=kind==='tower'?18+R()**2.2*125:kind==='riviera'?9+R()*17:8+R()**2*42,key=floor(p.x/300)+','+floor(p.z/300);if(!cells.has(key)){cells.set(key,new Batch());sign.set(key,new Batch())}
      const col=C(cols[floor(R()*5)],.8+R()*.35);cells.get(key).box(p.x,y-2,p.z,w,h+2,l,p.yaw,col,26,floor(R()*8)/8);if(kind!=='tower'&&R()<.6)cells.get(key).box(p.x,y+h,p.z,w*.4,2.2,l*.4,p.yaw,col,400)
      if(kind==='tower'&&R()<.5){const c=C(neon[floor(R()*5)]),q=side>0?-1:1;sign.get(key).box(p.x+cos(p.yaw)*q*(w/2+.35),y+min(h*.55,t.y[p.i]-y+6+R()*12),p.z-sin(p.yaw)*q*(w/2+.35),.4,3+R()*8,1.4+R()*3,p.yaw,c)}}
    const nm=new T.MeshBasicMaterial({vertexColors:true,toneMapped:true});for(const [k,b] of cells){const m=b.mesh(mat);m.receiveShadow=true;m.castShadow=kind!=='tower';m.geometry.computeBoundingSphere();const c=m.geometry.boundingSphere.center;this.chunk(m,c.x,c.z,1500);const s=sign.get(k);if(s.p.length)this.chunk(s.mesh(nm),c.x,c.z,1100)}
  }
  lamps(){
    const t=this.t,W=t.half+t.run,st=max(4,Math.round(this.th.lamps/t.ds)),b=new Batch(),hb=new Batch(),dk=C(0x5b6066),wt=C(0xffffff),pool=[];for(let i=2,k=0;i<t.n;i+=st,k++){const s=k%2?1:-1,p=place(t,i*t.ds,s*(W+.7)),ix=-s*cos(p.yaw),iz=s*sin(p.yaw);b.box(p.x,p.y-.4,p.z,.16,8.6,.16,p.yaw,dk);b.box(p.x+ix*1.3,p.y+8.1,p.z+iz*1.3,2.8,.1,.12,p.yaw,dk);hb.box(p.x+ix*2.4,p.y+7.98,p.z+iz*2.4,.9,.1,.3,p.yaw,wt);pool.push(place(t,i*t.ds,s*(W+.7-3.4)))}
    this.g.add(b.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.6})));const col=this.t.def.theme==='tokyo'?0xffd9a0:0xffe6c0,hm=new T.MeshStandardMaterial({color:0x888888,emissive:col,emissiveIntensity:0});this.g.add(hb.mesh(hm));this.nightMats.push([hm,9])
    const gl=tex(canvas(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)})),pm=new T.MeshBasicMaterial({map:gl,color:col,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),im=new T.InstancedMesh(new T.PlaneGeometry(1,1),pm,pool.length),o=new T.Object3D();o.rotation.order='YXZ';pool.forEach((p,i)=>{o.position.set(p.x,p.y+.04,p.z);o.rotation.set(-PI/2-Math.atan(p.g),p.yaw,0);o.scale.set(min(17,t.half*2.2),26,1);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.frustumCulled=false;this.g.add(im);this.pool=pm
  }
  sky(){
    this.skyU={top:{value:new T.Color()},hor:{value:new T.Color()},sun:{value:new T.Vector3(0,1,0)},glow:{value:new T.Color()},night:{value:0},cloud:{value:this.t.def.theme==='nilgiri'||this.t.def.theme==='ghat'?.62:.46},time:{value:0},city:{value:this.isDeck?1:0}}
    const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:this.skyU,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader:`varying vec3 d;uniform vec3 top,hor,sun,glow;uniform float night,cloud,time,city;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.07+3.1;a*=.5;}return s;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);float s=max(dot(v,sun),0.);
        vec3 c=mix(hor,top,pow(y,.48));c+=glow*(pow(s,6.)*.32+pow(s,48.)*.6)*(1.-night);
        c+=vec3(1.,.93,.8)*smoothstep(.99955,.9998,s)*9.*(1.-night);
        vec2 q=v.xz/(v.y+.16);float f=fb(q*1.15+time*.004);float k=smoothstep(1.-cloud,1.-cloud+.34,f)*smoothstep(.015,.2,v.y);
        vec3 lit=mix(hor*1.05+glow*.22,vec3(1.),.38*(1.-night))*mix(1.,.16,night);lit*=.72+.42*fb(q*2.3+7.);c=mix(c,lit,k*.82);
        vec2 sp=vec2(atan(v.x,v.z)*90.,v.y*140.);float st=step(.9972,h(floor(sp)))*smoothstep(.5,.1,length(fract(sp)-.5));c+=st*night*(1.-k)*smoothstep(.05,.3,v.y)*.8;
        c+=vec3(.95,.55,.3)*city*night*pow(1.-y,9.)*.16;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})
    this.skyMesh=new T.Mesh(new T.SphereGeometry(100,40,24),m);this.skyMesh.frustumCulled=false;this.skyMesh.renderOrder=-1;this.g.add(this.skyMesh)
    this.sun=new T.DirectionalLight(0xffffff,3);this.sun.castShadow=true;const s=this.sun.shadow;s.mapSize.set(this.quality>1?3072:this.quality?2048:1024,this.quality>1?3072:this.quality?2048:1024);const e=this.quality?70:48;Object.assign(s.camera,{left:-e,right:e,top:e,bottom:-e,near:10,far:520});s.bias=-.0004;s.normalBias=.05;s.intensity=.92
    this.hemi=new T.HemisphereLight(0xbfd4ff,0x55503f,1);this.g.add(this.sun,this.sun.target,this.hemi);this.scene.fog=new T.FogExp2(0xffffff,this.th.fog);this.dir=new T.Vector3(0,1,0)
  }
  // Set the scene to a clock time in seconds.
  setTime(sec,force){
    const a=(sec/86400-.25)*2*PI,h=sin(a);if(!force&&this.last!==undefined&&abs(this.last-sec)<240)return false;this.last=sec
    const day=smooth(-.04,.42,h),dusk=smooth(-.24,.04,h)*(1-smooth(.1,.5,h)),night=1-smooth(-.16,.1,h),u=this.skyU,az=this.t.id==='sarre'?.7:.9
    const dirv=new T.Vector3(cos(a)*.86,h,.52*az).normalize();u.sun.value.copy(dirv)
    const salt=this.th.flat;u.top.value.set(0x05080f).lerp(C(0x3d4c78),dusk).lerp(C(this.th.snow?0x1f5fb8:0x2f6fc0),day);u.hor.value.set(0x10151f).lerp(C(0xe08a58),dusk*.9).lerp(C(this.th.low?0xd9cba8:salt?0xdfe6ea:0xbfd3e2),day);u.glow.value.set(0xff8a3c).lerp(C(0xfff0d0),day).multiplyScalar(mix(.9,.5,day));u.night.value=night
    // Below the horizon the same lamp becomes moonlight.
    const moon=night>.7;this.dir.copy(moon?new T.Vector3(-.4,.75,.35).normalize():dirv);if(this.dir.y<.07)this.dir.y=.07,this.dir.normalize()
    this.sun.color.set(moon?0x9db8e8:0xff9a55).lerp(C(0xfff3e0),moon?0:smooth(.05,.5,h));this.sun.intensity=moon?.38:mix(.05,3.5,smooth(-.05,.34,h))
    this.hemi.color.copy(u.top.value).lerp(u.hor.value,.55).lerp(C(0xffffff),.15);this.hemi.groundColor.copy(C(this.th.ground[0])).multiplyScalar(mix(.25,.7,day));this.hemi.intensity=mix(1.5,1.55,day)+(this.isDeck?3.2*night:.4*night)
    this.scene.fog.color.copy(u.hor.value).lerp(u.top.value,.16);if(this.isDeck)this.scene.fog.color.lerp(C(0x2a2530),night*.6);this.night=night
    for(const [m,k] of this.nightMats)m.emissiveIntensity=k*smooth(.15,.7,night+dusk*.5);if(this.pool)this.pool.opacity=.2*smooth(.2,.8,night+dusk*.35)
    return true
  }
  update(eye,focus,dt){
    this.skyU.time.value+=dt;const s=this.sun,g=(this.quality?140:96)/s.shadow.mapSize.x*4;s.target.position.set(Math.round(focus.x/g)*g,focus.y,Math.round(focus.z/g)*g);s.position.copy(s.target.position).addScaledVector(this.dir,240)
    if((this.tick=(this.tick||0)+1)%12===1)for(const m of this.chunks){const [x,z,f]=m.userData.at;m.visible=hypot(x-eye.x,z-eye.z)<f+200}
  }
  dispose(){this.g.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of [].concat(o.material)){for(const k of ['map','emissiveMap'])m[k]?.dispose();m.dispose()}if(o.isInstancedMesh)o.dispose()}});this.scene.remove(this.g);this.sun.shadow.map?.dispose()}
}
