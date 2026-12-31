import * as T from 'three'
const {sin,cos,PI,abs,min,max,floor,hypot,sqrt}=Math
const K=new T.Color()
// A small modelling kit. Everything is built in metres with its front facing
// +z, its length along x and its base at y=0, then merged by material.
export class Kit{
  constructor(){this.s={};this.st=[new T.Matrix4()];this.mat='m'}
  get top(){return this.st[this.st.length-1]}
  push(x=0,y=0,z=0,ry=0,s=1){const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),typeof s==='number'?new T.Vector3(s,s,s):new T.Vector3(...s));this.st.push(this.top.clone().multiply(m));return this}
  pop(){this.st.pop();return this}
  on(m){this.mat=m;return this}
  add(g,col,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const b=this.s[this.mat]||(this.s[this.mat]={p:[],n:[],c:[],u:[]}),q=g.index?g.toNonIndexed():g,m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z).premultiply(this.top);q.applyMatrix4(m);const P=q.attributes.position,N=q.attributes.normal,U=q.attributes.uv,f=typeof col==='function';if(!f)K.set(col);const c=f?null:[K.r,K.g,K.b]
    for(let i=0;i<P.count;i++){b.p.push(P.getX(i),P.getY(i),P.getZ(i));b.n.push(N.getX(i),N.getY(i),N.getZ(i));if(f){K.set(col(i));b.c.push(K.r,K.g,K.b)}else b.c.push(...c);b.u.push(U?U.getX(i):0,U?U.getY(i):0)}g.dispose();return this}
  box(w,h,l,col,x=0,y=0,z=0,ry=0,rx=0,rz=0){return this.add(new T.BoxGeometry(w,h,l),col,x,y+(rx||rz?0:h/2),z,rx,ry,rz)}
  cyl(a,b,h,col,x=0,y=0,z=0,n=16){return this.add(new T.CylinderGeometry(a,b,h,n),col,x,y+h/2,z)}
  ball(r,col,x=0,y=0,z=0,sx=1,sy=1,sz=1,n=14){const g=new T.SphereGeometry(r,n,floor(n*.7));g.scale(sx,sy,sz);g.computeVertexNormals();return this.add(g,col,x,y,z)}
  lathe(pts,col,x=0,y=0,z=0,n=24){return this.add(new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n),col,x,y,z)}
  // Straight bar between two points.
  bar(a,b,r,col,n=6){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),L=d.length(),g=new T.CylinderGeometry(r,r,L,n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));return this.add(g,col,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2)}
  tri(a,b,c,col){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3));g.computeVertexNormals();return this.add(g,col)}
  quad(a,b,c,d,col,uv){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));if(uv){const [u,v,U,V]=uv;g.setAttribute('uv',new T.Float32BufferAttribute([u,v,U,v,U,V,u,v,U,V,u,V],2))}g.computeVertexNormals();return this.add(g,col)}
  // Pitched roof over w (depth) x l (length): ridge along x, with thickness.
  gable(l,w,h,col,y,over=.5,wall){const a=l/2+over,b=w/2+over,t=.16,e=-over*h/(w/2);for(const s of [1,-1]){this.quad([-a*s,y+e+t,b*s],[a*s,y+e+t,b*s],[a*s,y+h+t,0],[-a*s,y+h+t,0],col);this.quad([a*s,y+e,b*s],[-a*s,y+e,b*s],[-a*s,y+h,0],[a*s,y+h,0],0x4a3a2c);this.quad([-a*s,y+e,b*s],[a*s,y+e,b*s],[a*s,y+e+t,b*s],[-a*s,y+e+t,b*s],0x5a4a3a);if(wall!==undefined)this.tri([s*l/2,y,w/2*s],[s*l/2,y,-w/2*s],[s*l/2,y+h,0],wall)}return this}
  hip(l,w,h,col,y,over=.6){const a=l/2+over,b=w/2+over,r=max(.2,(l-w)/2);for(const s of [1,-1]){this.quad([-a*s,y,b*s],[a*s,y,b*s],[r*s,y+h,0],[-r*s,y+h,0],col);this.tri([a*s,y,b*s],[a*s,y,-b*s],[r*s,y+h,0],col)}this.on(this.mat);return this.box(2*a,.14,2*b,0x5a4a3a,0,y-.12,0)}
  // Window: recessed dark glass that glows after dusk, with frame and sill.
  win(x,y,z,w,h,{ry=0,frame=0xe8e4d8,shut,sill=1}={}){const m=this.mat;this.push(x,y,z,ry);this.box(w+.16,h+.16,.08,frame,0,-.08,0);if(sill)this.box(w+.3,.07,.22,frame,0,-.14,.06);this.on('g').box(w,h,.05,0x2a333c,0,0,.03).on(m);this.box(.05,h,.04,frame,0,0,.06);this.box(w,.05,.04,frame,0,h*.55,.06);if(shut!==undefined)for(const s of [1,-1])this.box(w*.5,h,.05,shut,s*(w*.76+.05),0,.05);this.pop();return this}
  door(x,y,z,w,h,col,ry=0){this.push(x,y,z,ry);this.box(w+.2,h+.1,.08,0xd8d2c4,0,0,0).box(w,h,.05,col,0,0,.04).ball(.04,0xb89a4a,w*.36,h*.46,.1,1,1,1,6);this.pop();return this}
  // Storeys of windows on all four sides.
  storeys(l,w,n,h0,step,{ww=1.1,wh=1.4,gap=2.6,sides=1,...o}={}){for(let k=0;k<n;k++){const y=h0+k*step;for(const [L,D,ry] of [[l,w,0],[l,w,PI],...(sides?[[w,l,PI/2],[w,l,-PI/2]]:[])]){const c=max(1,floor((L-.8)/gap));for(let i=0;i<c;i++){const u=(i-(c-1)/2)*gap;this.push(0,0,0,ry);this.win(u,y,D/2,ww,wh,o);this.pop()}}}return this}
  build(){const o={};for(const k in this.s){const b=this.s[k],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));o[k]=g}return o}
}
void abs;void min;void hypot;void sqrt;void sin;void cos
