// Grows the game's trees and shrubs with ez-tree (MIT), then renders the flat
// distant versions. Run through art/grow.mjs.
import * as T from 'three'
import {Tree,TreePreset} from '@dgreenheck/ez-tree'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
const B={broad:['Oak Medium',12.5,{seed:35729}],broad2:['Oak Large',15,{seed:9120}],spread:['Ash Medium',11.5,{seed:36330}],euca:['Aspen Medium',16,{seed:4412}],cedar:['Pine Large',19,{seed:32761}],cedar2:['Pine Medium',14,{seed:5120}],bush:['Bush 1',1.7,{}],bush2:['Bush 2',2.1,{}],bush3:['Bush 3',1.3,{}]}
export const kinds=Object.keys(B)
const thin={broad:{leaves:{count:11,size:3.4}},broad2:{leaves:{count:9,size:4.4}},spread:{leaves:{count:10,size:3.3}},euca:{leaves:{size:3.1}},cedar:{},cedar2:{},bush:{leaves:{count:7,size:3.3}},bush2:{leaves:{count:7,size:3.3}},bush3:{leaves:{count:6,size:3.4}}}
// A fern: arching fronds cut from the ash sprig.
function fern(){const p=[],u=[],n=[],c=[],ix=[];let R=5;const r=()=>(R=(R*16807)%2147483647)/2147483647;for(let i=0;i<15;i++){const a=i/15*6.283+r()*.3,l=.62+r()*.42,w=.17+r()*.05,up=.55+r()*.5;let b=p.length/3;for(let k=0;k<=5;k++){const t=k/5,d=l*t,h=.05+up*l*1.25*(t-t*t*.92),s=Math.sin(a),q=Math.cos(a);for(const e of [-1,1]){p.push(s*d+q*w*e,h-.04*Math.abs(e)*t,q*d-s*w*e);u.push(.5+e*.42,t*.98+.02);const g=.45+.55*t;c.push(g,g,g);n.push(s*.4,1,q*.4)}if(k<5){const o=b+k*2;ix.push(o,o+1,o+2,o+1,o+3,o+2)}}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);return g}
function make(k){
  if(k==='fern'){const f=fern(),b=new T.PlaneGeometry(.001,.001);b.setAttribute('color',new T.Float32BufferAttribute(new Array(12).fill(1),3));return {k,H:.62,b,f,barkRep:new T.Vector2(1,1),tris:[2,f.index.count/3]}}
  const [p,H,o]=B[k],t=new Tree();t.loadPreset(p);const O=t.options;if(o.seed)O.seed=o.seed;const l=thin[k].leaves;if(l)Object.assign(O.leaves,l);for(const q in O.branch.segments)O.branch.segments[q]=Math.max(3,Math.round(O.branch.segments[q]*(q==='0'?1:.7)));for(const q in O.branch.sections)O.branch.sections[q]=Math.max(q==='0'?5:1,Math.round(O.branch.sections[q]*(q==='0'?.8:.45)));t.generate();t.updateMatrixWorld(true)
  const g=[t.branchesMesh,t.leavesMesh].map(m=>{const s=m.geometry,n=new T.BufferGeometry();for(const a of ['position','normal','uv'])n.setAttribute(a,new T.BufferAttribute(Float32Array.from(s.attributes[a].array),s.attributes[a].itemSize));n.setIndex(Array.from(s.index.array));return n}),box=new T.Box3();for(const q of g){q.computeBoundingBox();box.union(q.boundingBox)}
  const s=H/(box.max.y-Math.max(0,box.min.y));for(const q of g)q.scale(s,s,s)
  const [b,f]=g,pos=f.attributes.position,c=new T.Vector3(),v=new T.Vector3();for(let i=0;i<pos.count;i++)c.add(v.fromBufferAttribute(pos,i));c.multiplyScalar(1/pos.count);let R=0;const d=[];for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).sub(c);d.push(v.length())}d.sort((a,b)=>a-b);R=d[Math.floor(d.length*.93)]
  // Round the light over the crown and darken its inside and underside.
  const col=new Float32Array(pos.count*3),pine=k.startsWith('cedar');for(let i=0;i<pos.count;i+=4){v.set(0,0,0);for(let q=0;q<4;q++)v.x+=pos.getX(i+q)/4,v.y+=pos.getY(i+q)/4,v.z+=pos.getZ(i+q)/4;const cy=pine?v.y-H*.12:c.y,e=new T.Vector3((v.x-c.x),(v.y-cy)*.85,(v.z-c.z)),r=pine?Math.min(1,Math.hypot(e.x,e.z)/(R*.55*(1.15-v.y/H)+.4)):Math.min(1,e.length()/R),a=(.3+.7*r**1.5)*(.72+.28*Math.min(1,Math.max(0,(v.y-(c.y-R))/(1.6*R))));e.normalize();e.y+=.28;e.normalize();for(let q=0;q<4;q++){f.attributes.normal.setXYZ(i+q,e.x,e.y,e.z);col.set([a,a,a],(i+q)*3)}}
  f.setAttribute('color',new T.BufferAttribute(col,3));const bp=b.attributes.position,bc=new Float32Array(bp.count*3);for(let i=0;i<bp.count;i++){const a=.45+.55*Math.min(1,bp.getY(i)/ (H*.12)+.35)*(bp.getY(i)>c.y-R*.4?.6:1);bc.set([a,a,a],i*3)}b.setAttribute('color',new T.BufferAttribute(bc,3))
  const bt=t.branchesMesh.material,lt=t.leavesMesh.material;return {k,H,b,f,bark:bt.map,barkRep:bt.map.repeat.clone(),leaf:lt.map,tris:[b.index.count/3,f.index.count/3]}
}
window.grow=async k=>{
  const m=make(k),uv=m.b.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*m.barkRep.x,uv.getY(i)*m.barkRep.y);const g=new T.Group();for(const [n,q] of [['bark',m.b],['leaves',m.f]]){const x=new T.Mesh(q,new T.MeshStandardMaterial({name:n}));x.material.name=n;x.name=n;g.add(x)}
  const buf=await new GLTFExporter().parseAsync(g,{binary:true});let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return {tris:m.tris,glb:btoa(s)}
}
// Eight views per plant, one row each. The colours are flat apart from crown shade.
window.sheet=async(list,S,textures)=>{
  const cv=document.createElement('canvas'),r=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(S*8,S*list.length,false);r.setClearColor(0,0);r.autoClear=false;r.outputColorSpace=T.SRGBColorSpace;r.setScissorTest(true);r.clear();const meta={},L=new T.TextureLoader(),load=async u=>{const t=await L.loadAsync(u);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
  for(let row=0;row<list.length;row++){const m=make(list[row]),uv=m.b.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*m.barkRep.x,uv.getY(i)*m.barkRep.y);const s=new T.Scene(),[bt,lt]=await Promise.all(textures[row].map(load)),g=new T.Group();g.add(new T.Mesh(m.b,new T.MeshBasicMaterial({map:bt,vertexColors:true})),new T.Mesh(m.f,new T.MeshBasicMaterial({map:lt,vertexColors:true,alphaTest:.45,side:T.DoubleSide})));s.add(g)
    const bx=new T.Box3().setFromObject(g),w=Math.max(-bx.min.x,bx.max.x,-bx.min.z,bx.max.z)*1.03,h=m.H*1.02,cam=new T.OrthographicCamera(-w,w,h,0,-60,60);meta[list[row]]=[+w.toFixed(3),+h.toFixed(3)]
    for(let a=0;a<8;a++){g.rotation.y=-a*Math.PI/4;const y=S*(list.length-1-row);r.setViewport(a*S,y,S,S);r.setScissor(a*S,y,S,S);r.render(s,cam)}}
  return {png:cv.toDataURL('image/png').split(',')[1],meta}
}
window.ready=true
