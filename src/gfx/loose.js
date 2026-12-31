import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {PI,sin,cos,min,max,floor,abs}=Math
const C=h=>new T.Color(h)
const part=(g,col,x=0,y=0,z=0,f)=>{g=g.index?g.toNonIndexed():g;g.translate(x,y,z);const n=g.attributes.position.count,c=new Float32Array(n*3),k=C(col);for(let i=0;i<n;i++){const q=f?C(f(g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i),floor(i/3))):k;c.set([q.r,q.g,q.b],i*3)}g.setAttribute('color',new T.BufferAttribute(c,3));if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));return g}
const cyl=(a,b,h,n=14,s=1)=>new T.CylinderGeometry(a,b,h,n,s),box=(w,h,l,a=1,b=1,c=1)=>new T.BoxGeometry(w,h,l,a,b,c)
const soft=(g,k,s=1)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=k*(sin(x*31*s+z*17)+cos(y*27*s+x*13)+sin(z*23*s+y*11));p.setXYZ(i,x+q,y+q*.6,z+q)}g.computeVertexNormals();return g}
// Every shape sits with its base at y=0 and its flat face along x.
function shapes(india){
  const ring=(y,r,t,col)=>part(new T.TorusGeometry(r,t,9,22).rotateX(PI/2),col,0,y,0)
  return {
    cone:[part(box(.4,.035,.4),0x17181a,0,.018),part(new T.LatheGeometry([[.15,.03],[.135,.16],[.105,.32]].map(p=>new T.Vector2(...p)),18),0xe8481a),part(new T.LatheGeometry([[.105,.32],[.078,.46]].map(p=>new T.Vector2(...p)),18),0xf2f1ec),part(new T.LatheGeometry([[.078,.46],[.035,.69],[.026,.7],[0,.7]].map(p=>new T.Vector2(...p)),18),0xe8481a)],
    post:[part(box(.055,1.02,.12,1,6,1),0xf1f0ea,0,.51,0,(x,y)=>y>.7&&y<.86?0x16181b:0xf1f0ea),part(box(.062,.11,.05),0xd2170c,0,.78)],
    bin:[part(cyl(.28,.24,.9,18),0x2f5a3c,0,.45),part(cyl(.3,.3,.07,18),0x20402b,0,.93),part(cyl(.2,.29,.1,18),0x20402b,0,1.01)],
    crate:[...[0,1,2,3].map(i=>part(box(.6,.09,.02),0xa57a48,0,.06+i*.105,.24)),...[0,1,2,3].map(i=>part(box(.6,.09,.02),0x97703f,0,.06+i*.105,-.24)),...[0,1,2,3].map(i=>part(box(.02,.09,.48),0xad8350,.29,.06+i*.105)),...[0,1,2,3].map(i=>part(box(.02,.09,.48),0x8f6838,-.29,.06+i*.105)),part(box(.58,.02,.46),0x7b5930,0,.03),...[-.18,-.02,.14].map((x,i)=>part(soft(new T.SphereGeometry(.1,10,8),.004),india?[0xe08a1c,0xd6b01c,0x5f8d2a][i]:[0xb8261a,0x8fae3a,0xd6a01c][i],x,.36,.02*i)),...[-.1,.07,.2].map((x,i)=>part(soft(new T.SphereGeometry(.1,10,8),.004),india?[0xd6b01c,0xe08a1c,0xc8461a][i]:[0x8fae3a,0xb8261a,0xb8261a][i],x,.35,-.13))],
    barrel:[part(new T.LatheGeometry([[0,0],[.25,0],[.29,.2],[.3,.45],[.29,.7],[.25,.9],[.23,.9],[.23,.86],[0,.86]].map(p=>new T.Vector2(...p)),20),0x7a5530),...[.14,.32,.58,.77].map(y=>part(cyl(.305,.305,.04,20,1),0x33363a,0,y))],
    drum:[part(cyl(.29,.3,.95,20,5),0xd9571c,0,.475,0,(x,y)=>floor((y+.02)/.19)%2?0xf0efe9:0xd9571c),part(cyl(.27,.29,.04,20),0x8a3410,0,.97)],
    bale:[part(soft(box(1.05,.58,.68,8,5,6),.012,2),0xc2a052,0,.3,0,(x,y,z,i)=>[0xc9a858,0xb8934a,0xd2b468,0xa8843e][(i*7+floor(x*9))&3]),part(box(1.07,.6,.012),0x6b4a22,0,.3,.17),part(box(1.07,.6,.012),0x6b4a22,0,.3,-.17)],
    tyre:[...[.12,.35,.58,.81].map((y,i)=>part(new T.TorusGeometry(.225,.105,10,22).rotateX(PI/2).scale(1,1.08,1),i===1?0xb8231a:i===2?0xe6e4de:0x17181a,0,y,0))],
    board:[part(box(.05,.95,2.15),0xf2f1ec,0,.62,0),part(box(.05,.62,.06),0x4b5055,0,.3,.9),part(box(.05,.62,.06),0x4b5055,0,.3,-.9)],
    chevron:[part(cyl(.035,.035,1.2,8),0x8d9296,-.045,.6)],sign:[part(cyl(.035,.035,2.55,8),0x8d9296,-.045,1.27)]
  }
}
const face=(w,h,y,x,u0,u1,v0=0,v1=1)=>{const g=new T.PlaneGeometry(w,h).rotateY(-PI/2);g.translate(x,y,0);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u0+u.getX(i)*(u1-u0),v0+u.getY(i)*(v1-v0));return part(g,0xffffff)}
function atlas(jp){
  const c=document.createElement('canvas');c.width=1280;c.height=512;const g=c.getContext('2d'),pic=(x,kind)=>{g.save();g.translate(x,0);g.lineJoin='round';if(kind<3){if(jp){g.beginPath();g.moveTo(128,10);g.lineTo(246,128);g.lineTo(128,246);g.lineTo(10,128);g.closePath();g.fillStyle='#f6bd12';g.fill();g.lineWidth=9;g.strokeStyle='#16181b';g.stroke()}else{g.beginPath();g.moveTo(128,16);g.lineTo(244,222);g.lineTo(12,222);g.closePath();g.fillStyle='#f4f2ec';g.fill();g.lineWidth=26;g.strokeStyle='#c62318';g.stroke()}g.translate(0,jp?-32:0);g.strokeStyle='#141414';g.lineWidth=17;g.lineCap='round';g.beginPath();if(kind===0){g.moveTo(118,196);g.quadraticCurveTo(112,140,150,112)}else if(kind===1){g.moveTo(138,196);g.quadraticCurveTo(144,140,106,112)}else{g.moveTo(118,200);g.bezierCurveTo(92,170,164,158,140,128);g.lineTo(128,108)}g.stroke()}else{g.beginPath();g.arc(128,128,108,0,7);g.fillStyle='#f4f2ec';g.fill();g.lineWidth=26;g.strokeStyle='#c62318';g.stroke();g.fillStyle='#141414';g.font='800 104px Overpass Variable, Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(kind===3?'40':'60',128,138)}g.restore()}
  for(let i=0;i<5;i++)pic(i*256,i);for(const [i,f] of [[0,1],[1,-1]]){g.save();g.translate(i*256+128,384);g.scale(f,1);g.fillStyle=jp?'#d8261c':'#f5b400';g.fillRect(-128,-128,256,256);g.fillStyle=jp?'#fff':'#111';g.beginPath();g.moveTo(-56,-104);g.lineTo(16,-104);g.lineTo(88,0);g.lineTo(16,104);g.lineTo(-56,104);g.lineTo(16,0);g.fill();g.restore()}
  g.fillStyle='#f2f1ec';g.fillRect(512,256,768,256);g.fillStyle='#111';g.textAlign='center';g.textBaseline='middle';g.font='800 190px Overpass Variable, Arial, sans-serif';g.fillText('100',896,396)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
// Draws every knock-over object, following it once it moves.
export class LooseView{
  constructor(world,loose){
    this.l=loose;this.g=new T.Group();this.sets=[];const d=world.t.def,jp=d.place.includes('Japan'),S=shapes(d.place.includes('India')),mat=world.dress(new T.MeshStandardMaterial({vertexColors:true,roughness:.62})),pm=new T.MeshStandardMaterial({map:atlas(jp),vertexColors:true,alphaTest:.5,roughness:.45,side:T.DoubleSide});pm.emissive.set(0xffffff);pm.emissiveMap=pm.map;pm.emissiveIntensity=.1;this.pm=pm;this.mat=mat;this.o=new T.Object3D();this.o.rotation.order='YXZ'
    const groups=new Map();for(const e of loose.list){const cell=floor(e.x/160)+','+floor(e.z/160),k=e.kind+'|'+e.pic+'|'+cell;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(e)}const cache=new Map()
    for(const [k,l] of groups){const [kind,pic]=k.split('|');const id=kind+pic;if(!cache.has(id)){const geo=[mergeGeometries(S[kind].map(g=>g.clone()))];if(kind==='chevron')geo.push(face(.84,.84,1.2,0,(pic==='1'?0:1)/5,((pic==='1'?0:1)+1)/5,0,.5));if(kind==='sign')geo.push(face(.88,.88,2.18,0,+pic/5,(+pic+1)/5,.5,1));if(kind==='board')geo.push(mergeGeometries([face(2.1,.9,.62,-.03,.4,1,0,.5),face(2.1,.9,.62,.03,1,.4,0,.5)]));cache.set(id,geo)}
      cache.get(id).forEach((g,i)=>{const m=new T.InstancedMesh(g,i?pm:mat,l.length);m.castShadow=true;m.receiveShadow=true;l.forEach((e,j)=>{e.at=e.at||[];e.at.push([m,j]);this.put(e,m,j)});m.computeBoundingSphere();m.userData.at=[l[0].x,l[0].z,kind==='sign'||kind==='chevron'||kind==='board'?320:kind==='post'||kind==='tyre'?200:130];world.chunks.push(m);this.g.add(m)})}
    world.g.add(this.g)
  }
  put(e,m,j){const o=this.o,h=e.h/2;o.position.set(e.x,e.y,e.z);if(e.on){o.rotation.set(e.rx,e.yaw,e.rz);o.updateMatrix();o.position.y+=0;const c=new T.Vector3(0,-h,0).applyEuler(o.rotation);o.position.add(c)}else o.rotation.set(0,e.yaw,0);o.updateMatrix();m.setMatrixAt(j,o.matrix);m.instanceMatrix.needsUpdate=true}
  update(){for(const e of this.l.moving)this.draw(e);for(const e of this.last||[])if(!this.l.moving.includes(e))this.draw(e);this.last=this.l.moving.slice()}
  draw(e){for(const [m,j] of e.at){this.put(e,m,j);if(!m.userData.wide){m.userData.wide=true;m.boundingSphere.radius+=80}}}
}
