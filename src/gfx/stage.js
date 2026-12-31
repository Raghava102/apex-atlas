import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {World} from './world.js'
import {buildVehicle,pose,setHeadlights} from './vehicles.js'
import {clamp,mix,place} from '../sim/track.js'
import {ghostAt} from '../sim/session.js'
const {sin,cos,abs,min,max,PI}=Math,V=T.Vector3
export const cameras=['Chase','Far chase','Bonnet','Windscreen']
export class Stage{
  constructor(canvas){
    const r=this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.16;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
    this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(60,1,.12,9000);this.scene.add(this.cam);this.pm=new T.PMREMGenerator(r);this.quality=1;this.scale=1;this.view=0;this.yaw=0;this.shake=0;this.eye=new V();this.look=new V();this.slow=0
    this.garage=this.makeGarage();this.head=new T.SpotLight(0xf2f6ff,0,170,.62,1,1.3);this.head.position.set(0,.75,2.3);this.head.target.position.set(0,-.4,22)
    addEventListener('resize',()=>this.size());this.size()
  }
  setQuality(q){this.quality=q;this.scale=1;this.size()}
  size(){
    const w=innerWidth,h=innerHeight,cap=[1,1.5,2][this.quality],d=min(devicePixelRatio||1,cap)*(this.quality?1:.8)*this.scale;this.r.setPixelRatio(d);this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();this.r.shadowMap.enabled=true
    this.composer?.dispose();this.composer=null
    if(this.quality){const t=new T.WebGLRenderTarget(w*d,h*d,{type:T.HalfFloatType,samples:4}),c=this.composer=new EffectComposer(this.r,t);c.setPixelRatio(d);c.setSize(w,h);this.rp=new RenderPass(this.scene,this.cam);c.addPass(this.rp);this.bloom=new UnrealBloomPass(new T.Vector2(w/2,h/2),.22,.55,1);c.addPass(this.bloom);c.addPass(new OutputPass())}
  }
  // Lower the resolution before the frame rate drops too far.
  adapt(ms){if(this.quality===2)return;this.slow=mix(this.slow||16,ms,.03);if(this.slow>27&&this.scale>.6){this.scale-=.1;this.slow=20;this.size()}else if(this.slow<13&&this.scale<1){this.scale=min(1,this.scale+.1);this.slow=18;this.size()}}
  env(scene){this.envT?.dispose();this.envT=this.pm.fromScene(scene,.02,.1,1000);return this.envT.texture}
  makeGarage(){
    const s=new T.Scene();s.background=new T.Color(0xd9ddd6);s.fog=new T.Fog(0xd9ddd6,24,46);const f=new T.Mesh(new T.CircleGeometry(60,64),new T.MeshStandardMaterial({color:0xd2d6ce,roughness:.42,metalness:.05}));f.rotation.x=-PI/2;f.receiveShadow=true;s.add(f)
    const ring=new T.Mesh(new T.RingGeometry(3.25,3.32,96),new T.MeshBasicMaterial({color:0x16223a}));ring.rotation.x=-PI/2;ring.position.y=.012;s.add(ring);const tk=new T.Group();for(let i=0;i<72;i++){const a=i/72*2*PI,m=new T.Mesh(new T.PlaneGeometry(.02,i%6?.1:.24),ring.material);m.rotation.set(-PI/2,0,-a);m.position.set(sin(a)*(i%6?3.42:3.5),.012,cos(a)*(i%6?3.42:3.5));tk.add(m)}s.add(tk)
    const L=new T.DirectionalLight(0xffffff,1.7);L.position.set(4,8,5);L.castShadow=true;L.shadow.mapSize.set(2048,2048);Object.assign(L.shadow.camera,{left:-4,right:4,top:4,bottom:-4});L.shadow.radius=6;s.add(L,new T.HemisphereLight(0xffffff,0xb9beb4,.7))
    const e=new T.Scene();e.background=new T.Color(0x5c615e);const em=(w,h,x,y,z,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(k,k,k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};em(9,3,0,7,0,3.2);em(2.2,8,-8,3,3,2.4);em(2.2,8,8,3,-3,2.4);em(14,1.2,0,2.4,9,2.2);em(14,1.2,0,2.4,-9,2.2);em(30,30,0,-6,0,.32)
    s.environment=this.pm.fromScene(e,.01).texture;return {scene:s,cam:new T.PerspectiveCamera(32,1,.5,90),spin:.6}
  }
  showVehicle(v,color){const g=this.garage;if(g.o){g.scene.remove(g.o.root);free(g.o.root)}g.o=buildVehicle(v,{color});g.o.wheels.forEach(w=>{if(w.front&&!g.o.bike)w.hub.rotation.y=-.38});g.scene.add(g.o.root);if(v.cls==='bike')g.o.body.rotation.z=.09}
  drawGarage(dt,offset){
    const g=this.garage;if(!g.o)return;g.spin+=dt*.16+(g.push||0)*dt;g.push=(g.push||0)*Math.exp(-3*dt);const w=innerWidth,h=innerHeight,b=g.o.v.cls==='bike',R=b?5.2:g.o.v.cls==='formula'?10.6:9.4,c=g.cam;c.aspect=w/h;c.setViewOffset(w,h,offset?.x||0,offset?.y||0,w,h);const k=max(1,1.12*h/(w>900?w-704:w));c.position.set(sin(g.spin)*R*k,(b?1.35:1.75)*k**.5,cos(g.spin)*R*k);c.lookAt(0,b?.58:.55,0);c.updateProjectionMatrix();this.r.toneMappingExposure=1;this.r.render(g.scene,c);this.r.toneMappingExposure=1.16
  }
  load(session,{color,ghost}){
    this.unload();this.s=session;this.world=new World(this.scene,session.t,{quality:this.quality});this.car=buildVehicle(session.d.v,{color});this.scene.add(this.car.root);this.car.body.add(this.head,this.head.target)
    this.rivals=session.rivals.map(r=>{const o=buildVehicle(r.d.v,{color:[0xc9271f,0x1c4fa8,0xf2f1ec,0xf0b51a,0x1f7a4d,0xe8641b][r.color],lod:true});this.scene.add(o.root);return o})
    if(ghost||session.mode==='trial'){this.ghost=buildVehicle(session.d.v,{color:0x9fd8ff,lod:true});const gm=new T.MeshBasicMaterial({color:0x9fd8ff,transparent:true,opacity:.22,depthWrite:false});this.ghost.root.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(()=>gm):gm;o.castShadow=false}});this.ghost.root.visible=false;this.scene.add(this.ghost.root)}
    this.fx=new Effects(this.scene);this.world.setTime(session.day,true);this.relight();this.yaw=session.car.yaw;this.snap=true;this.r.compile(this.scene,this.cam)
  }
  relight(){const w=this.world,s=new T.Scene(),m=w.skyMesh.clone();s.add(m);const g=new T.Mesh(new T.CircleGeometry(90,24),new T.MeshBasicMaterial({color:w.hemi.groundColor.clone().multiplyScalar(.5+.5*(1-w.night))}));g.rotation.x=-PI/2;g.position.y=-3;s.add(g);this.scene.environment=this.env(s);this.scene.environmentIntensity=mix(1.15,1.5,w.night);const on=w.night>.35;setHeadlights(on);this.head.intensity=on?380:0;this.headOn=on;if(this.bloom)this.bloom.strength=mix(.12,.42,w.night)}
  unload(){if(!this.world)return;this.world.dispose();for(const o of [this.car,this.ghost,...this.rivals])if(o){this.scene.remove(o.root);free(o.root)}this.fx.dispose();this.head.removeFromParent();this.head.target.removeFromParent();this.world=this.car=this.ghost=null;this.rivals=[]}
  draw(dt,{lookBack=false,frozen=false}={}){
    const s=this.s,c=s.car,w=this.world;if(s.dayRate&&w.setTime(s.day))this.relight()
    const r=c.r,rel=c.yaw-r.yaw,night=this.headOn;pose(this.car,{x:c.x,y:c.y,z:c.z,yaw:c.yaw,g:r.g*cos(rel)+r.bank*sin(rel),bank:r.bank*cos(rel),u:frozen?0:c.u,steer:c.steer,lean:c.lean,pitch:c.pitch,roll:c.roll,brakeOn:c.brakeOn,night},dt)
    this.rivals.forEach((o,i)=>{const q=s.rivals[i],p=q.pos;pose(o,{x:p.x,y:p.y,z:p.z,yaw:p.yaw+q.yawOff,g:p.g,bank:p.bank,u:frozen?0:q.u,steer:clamp(p.k*q.d.wb*1.2,-.4,.4),lean:q.lean,pitch:q.brakeOn?-.02:0,roll:clamp(q.ay*.003,-.04,.04),brakeOn:q.brakeOn,night},dt)})
    if(this.ghost){const g=s.ghost&&s.lap>0?ghostAt(s.ghost,s.lapTime):null;this.ghost.root.visible=!!g&&Math.hypot(g.x-c.x,g.z-c.z)>3.5;if(g)pose(this.ghost,{...g,u:0},dt)}
    if(!frozen)this.fx.update(dt,c,this.car,s.t)
    this.camera(dt,c,lookBack);w.update(this.eye,this.car.root.position,dt)
    if(this.composer)this.composer.render(dt);else this.r.render(this.scene,this.cam)
  }
  camera(dt,c,back){
    const cam=this.cam,o=this.car,sp=c.kmh/3.6,v=this.view,hit=c.hit>0?c.hit:0;this.shake=mix(this.shake,min(1,c.rough*.6+hit*1.2+max(0,sp-60)*.0022),min(1,dt*10));const j=()=>(Math.random()-.5)*this.shake*.07
    if(v>=2){const p=v===2?o.hood:o.eye;o.body.updateWorldMatrix(true,false);this.eye.set(p[0],p[1]+(v===2?.1:0),p[2]+(v===2?.1:.35)).applyMatrix4(o.body.matrixWorld);this.look.set(p[0],p[1]-.02,p[2]+(back?-20:20)).applyMatrix4(o.body.matrixWorld);cam.up.set(sin(o.bike?c.lean*.55:0)*cos(c.yaw),1,-sin(o.bike?c.lean*.55:0)*sin(c.yaw)).normalize();o.root.visible=v===2}
    else{
      o.root.visible=true;cam.up.set(0,1,0);const aim=c.yaw+(sp>4?clamp(c.beta,-.6,.6)*.65:0);let d=Math.atan2(sin(aim-this.yaw),cos(aim-this.yaw));this.yaw+=this.snap?d:d*(1-Math.exp(-dt*(5+sp*.05)));const yaw=this.yaw+(back?PI:0),L=c.d.v.long,D=(v?8.6:c.d.bike?4.3:3.1+L*.72)+sp*.013+(c.ax>0?min(.5,c.ax*.03):0),H=(v?3:c.d.bike?1.9:1.42)+(c.d.cls==='formula'?.3:0),g=c.r.g*cos(c.yaw-c.r.yaw)*(back?-1:1)
      this.eye.set(c.x-sin(yaw)*D,c.y+H-g*D*.85,c.z-cos(yaw)*D);const gy=this.world.height(this.eye.x,this.eye.z)+.5;if(this.eye.y<gy&&!this.world.isDeck)this.eye.y=gy;this.look.set(c.x+sin(yaw)*7,c.y+.75+g*6,c.z+cos(yaw)*7)
    }
    this.snap=false;const f=(v===3?64:v===2?66:56)+min(22,sp*.17),fv=cam.aspect<1?min(88,f*1.3):f;if(abs(cam.fov-fv)>.05){cam.fov=mix(cam.fov,fv,min(1,dt*5));cam.updateProjectionMatrix()}
    cam.position.copy(this.eye);cam.position.x+=j();cam.position.y+=j();cam.lookAt(this.look)
  }
}
const free=o=>o.traverse(x=>{if(x.isMesh&&!x.geometry.userData.keep)x.geometry.dispose()})
class Effects{
  constructor(scene){
    this.scene=scene;const n=this.n=150,g=new T.BufferGeometry();this.p=new Float32Array(n*3).fill(-999);this.a=new Float32Array(n);this.sz=new Float32Array(n);this.col=new Float32Array(n*3);this.life=new Float32Array(n);this.vel=new Float32Array(n*3);this.k=0
    g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('a',new T.BufferAttribute(this.a,1));g.setAttribute('s',new T.BufferAttribute(this.sz,1));g.setAttribute('c',new T.BufferAttribute(this.col,3))
    this.pts=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute float a,s;attribute vec3 c;varying float o;varying vec3 k;void main(){o=a;k=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(420.,s*620./max(.5,-m.z));}',fragmentShader:'varying float o;varying vec3 k;void main(){float d=length(gl_PointCoord-.5);float f=smoothstep(.5,.05,d);gl_FragColor=vec4(k,f*o);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));this.pts.frustumCulled=false;scene.add(this.pts)
    const m=this.m=1600,sg=new T.BufferGeometry();this.sp=new Float32Array(m*12);this.sk=0;const idx=[];for(let i=0;i<m;i++)idx.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);sg.setAttribute('position',new T.BufferAttribute(this.sp,3));sg.setIndex(idx);this.skid=new T.Mesh(sg,new T.MeshBasicMaterial({color:0x08080a,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4}));this.skid.frustumCulled=false;scene.add(this.skid);this.prev=[null,null]
  }
  puff(x,y,z,s,a,c){const i=this.k=(this.k+1)%this.n;this.p.set([x,y,z],i*3);this.life[i]=1;this.a[i]=a;this.sz[i]=s;this.col.set(c,i*3);this.vel.set([(Math.random()-.5)*1.4,.5+Math.random()*.7,(Math.random()-.5)*1.4],i*3)}
  update(dt,c,o,t){
    const slide=max(abs(c.slipR)-.15,c.spin*.35,(c.brakeOn>.8&&!c.assists.abs&&c.u>5)?.2:0),dirt=c.off&&c.kmh>20,h=c.d.v.wide/2-.15,rz=-c.d.b;const on=c.u>3&&(slide>.02||dirt)
    for(let q=0;q<(c.d.bike?1:2);q++){const n=c.d.bike?0:q?h:-h,x=c.x+cos(c.yaw)*n+sin(c.yaw)*rz,z=c.z-sin(c.yaw)*n+cos(c.yaw)*rz,y=c.y-(n*c.r.bank)+rz*c.r.g*cos(c.yaw-c.r.yaw)
      if(on&&Math.random()<dt*70)this.puff(x,y+.2,z,dirt?.7:.55,dirt?.34:min(.4,.1+slide*.9),dirt?(t.def.theme==='salt'?[.9,.88,.84]:[.46,.37,.26]):[.78,.78,.8])
      const w=c.d.bike?.07:.11,L=[x+cos(c.yaw)*w,y+.02,z-sin(c.yaw)*w],R=[x-cos(c.yaw)*w,y+.02,z+sin(c.yaw)*w],p=this.prev[q];if(on&&slide>.02&&!dirt){if(p&&Math.hypot(p[0][0]-x,p[0][2]-z)>.35){const i=this.sk=(this.sk+1)%this.m;this.sp.set([...p[0],...p[1],...L,...R],i*12);this.skid.geometry.attributes.position.needsUpdate=true;this.prev[q]=[L,R]}else if(!p)this.prev[q]=[L,R]}else this.prev[q]=null}
    for(let i=0;i<this.n;i++)if(this.life[i]>0){this.life[i]-=dt*.95;const k=max(0,this.life[i]);this.a[i]*=1-dt*1.3;if(k===0)this.a[i]=0;this.sz[i]+=dt*2.1;for(let e=0;e<3;e++)this.p[i*3+e]+=this.vel[i*3+e]*dt}
    for(const k of ['position','a','s','c'])this.pts.geometry.attributes[k].needsUpdate=true
  }
  dispose(){for(const o of [this.pts,this.skid]){this.scene.remove(o);o.geometry.dispose();o.material.dispose()}}
}
void place
