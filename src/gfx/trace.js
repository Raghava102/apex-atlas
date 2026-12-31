import * as T from 'three'
import {WebGLPathTracer} from 'three-gpu-pathtracer'
import {loadVehicle} from './vehicles.js'
// Progressive path tracing of the chosen vehicle: every light bounce is
// followed, so it takes seconds rather than milliseconds.
export async function trace(canvas,v,color,{samples=260,onSample=()=>{},angle=.7}={}){
  const r=new T.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true});r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;r.setPixelRatio(1);const w=canvas.width,h=canvas.height;r.setSize(w,h,false)
  const s=new T.Scene(),o=await loadVehicle(v,{color});o.wheels.forEach(q=>{if(q.front&&!o.bike)q.hub.rotation.y=-.35});o.root.children.filter(m=>m.material?.name==='contact').forEach(m=>m.removeFromParent());s.add(o.root);const clone=new Map();o.root.traverse(m=>{if(!m.isMesh)return;const c=q=>{if(!clone.has(q)){const n=q.clone();n.normalMap=null;if(q.name==='window'||q.name==='cover'){n.transparent=false;n.opacity=1;n.transmission=q.name==='cover'?.95:.55;n.thickness=0;n.roughness=.01;n.ior=1.45;n.color.set(q.name==='cover'?0xffffff:0x39424a)}clone.set(q,n)}return clone.get(q)};m.material=Array.isArray(m.material)?m.material.map(c):c(m.material)})
  const f=new T.Mesh(new T.CircleGeometry(26,64),new T.MeshPhysicalMaterial({color:0x8f958f,roughness:.16,metalness:.0,clearcoat:.4}));f.rotation.x=-Math.PI/2;s.add(f);const lamp=(x,y,z,a,b,k)=>{const m=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshStandardMaterial({color:0,emissive:0xffffff,emissiveIntensity:k,side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,.4,0);s.add(m)};lamp(0,6.5,0,8,3,7);lamp(-7,3,3,1.6,5,9);lamp(7,3,-2,1.6,5,6);s.background=new T.Color(0x9aa39c);s.environment=null
  const b=v.cls==='bike',R=b?4.4:v.cls==='formula'?9:7.9,cam=new T.PerspectiveCamera(30,w/h,.1,80);cam.position.set(Math.sin(angle)*R,b?1.15:1.55,Math.cos(angle)*R);cam.lookAt(0,b?.6:.52,0);cam.updateMatrixWorld()
  const p=new WebGLPathTracer(r);p.bounces=7;p.transmissiveBounces=4;p.renderScale=1;p.tiles.set(2,2);p.minSamples=1;p.fadeDuration=0;p.setScene(s,cam);let dead=false,id
  const step=()=>{if(dead)return;p.renderSample();onSample(Math.floor(p.samples),samples);if(p.samples<samples)id=requestAnimationFrame(step)};step()
  return {stop(){dead=true;cancelAnimationFrame(id);p.dispose?.();r.dispose();r.forceContextLoss()},save(){const a=document.createElement('a');a.download=`apex-atlas-${v.id}.png`;a.href=canvas.toDataURL('image/png');a.click()}}
}
