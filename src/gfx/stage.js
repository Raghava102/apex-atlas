import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {AOPass} from './ao.js'
import {FilmPass,GRADE} from './film.js'
import {World} from './world.js'
import {Damage,Debris} from './damage.js'
import {LooseView} from './loose.js'
import {nearestDistance} from '../sim/track.js'
import {loadVehicle,pose,setHeadlights} from './vehicles.js'
import {levels,detect} from './quality.js'
import {clamp,mix,place} from '../sim/track.js'
import {ghostAt} from '../sim/session.js'
const {sin,cos,abs,min,max,PI}=Math,V=T.Vector3
export const cameras=['Chase','Far chase','Bonnet','Windscreen']
// Smooth tent-filtered shadows. The stock filter spins its samples per pixel,
// which shows as a dot pattern on glossy paint.
{const k='shadowmap_pars_fragment',c=T.ShaderChunk[k],a=c.indexOf('vec2 radius = shadowRadius * texelSize;'),b=c.indexOf(') * 0.2;',a);if(a>0&&b>0)T.ShaderChunk[k]=c.slice(0,a)+`vec2 sU=shadowCoord.xy*shadowMapSize+.5,sB=floor(sU)-.5,sF=sU-floor(sU);sB*=texelSize;
  vec3 wu=vec3(4.-3.*sF.x,7.,1.+3.*sF.x),wv=vec3(4.-3.*sF.y,7.,1.+3.*sF.y),pu=vec3((3.-2.*sF.x)/wu.x-2.,(3.+sF.x)/wu.y,sF.x/wu.z+2.)*texelSize.x,pv=vec3((3.-2.*sF.y)/wv.x-2.,(3.+sF.y)/wv.y,sF.y/wv.z+2.)*texelSize.y;
  #define SH(i,j) wu[i]*wv[j]*texture(shadowMap,vec3(sB+vec2(pu[i],pv[j]),shadowCoord.z))
  shadow=(SH(0,0)+SH(1,0)+SH(2,0)+SH(0,1)+SH(1,1)+SH(2,1)+SH(0,2)+SH(1,2)+SH(2,2))/144.;
  #undef SH
`+c.slice(b+8)}
export class Stage{
  constructor(canvas){
    const r=this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
    this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(60,1,.12,9000);this.scene.add(this.cam);this.pm=new T.PMREMGenerator(r);this.gpu=detect(r.getContext());this.quality=this.gpu.level;this.q=levels[this.quality];this.scale=1;this.token=0;this.view=0;this.yaw=0;this.shake=0;this.eye=new V();this.look=new V();this.slow=0
    this.garage=this.makeGarage();this.head=new T.SpotLight(0xf2f6ff,0,170,.62,1,1.3);this.head.position.set(0,.75,2.3);this.head.target.position.set(0,-.4,22)
    addEventListener('resize',()=>this.size());this.size()
  }
  // 'auto' uses the level detected for this device.
  setQuality(q){const n=q==='auto'?this.gpu.level:q;this.quality=n;this.q=levels[n];this.scale=1;this.size()}
  size(){
    const w=innerWidth,h=innerHeight,Q=this.q,d=min(devicePixelRatio||1,Q.px)*Q.scale*this.scale;this.r.setPixelRatio(d);this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();const W=max(1,Math.floor(w*d)),H=max(1,Math.floor(h*d))
    this.composer?.dispose();this.composer=null;this.mir?.dispose();this.mir=null;this.cube?.renderTarget.dispose();this.cube=null
    if(Q.bloom){const t=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:Q.msaa,depthTexture:new T.DepthTexture(W,H,T.UnsignedIntType)}),c=this.composer=new EffectComposer(this.r,t);c.setPixelRatio(d);c.setSize(w,h);c.addPass(new RenderPass(this.scene,this.cam));if(Q.ao){const g=this.ao=new AOPass(this.cam,W,H,this.quality>2?16:9);c.addPass(g)}this.film=new FilmPass(this.cam,[12,14,20,30][this.quality],[8,8,11,18][this.quality]);c.addPass(this.film);this.bloom=new UnrealBloomPass(new T.Vector2(w/2,h/2),.22,.55,1);c.addPass(this.bloom);this.speedPass=new ShaderPass(rush);if(Q.msaa>=4)c.addPass(this.speedPass);const op=new OutputPass();op.material.fragmentShader=op.material.fragmentShader.replace(/}\s*$/,GRADE+'}');c.addPass(op)}else this.bloom=this.speedPass=this.ao=this.film=null
    if(Q.mirror){this.mir=new T.WebGLRenderTarget(Math.floor(W*.5*Q.mirror+W*.2),Math.floor(H*.5*Q.mirror+H*.2),{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,samples:Q.mirror===1?2:0});this.mcam=new T.PerspectiveCamera()}
    if(Q.live){this.cube=new T.CubeCamera(.6,900,new T.WebGLCubeRenderTarget(Q.live,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}));this.face=0}
    if(this.world)this.world.u.mirrorOn.value=0
  }
  // Render the scene mirrored in the road plane under the car.
  reflect(){
    const w=this.world,on=!!this.mir&&w.u.wet.value>.25;w.u.mirrorOn.value=on?1:0;if(!on)return
    const c=this.s.car.r,o=this.car.root,n=new V(-(c.g*sin(c.yaw)-c.bank*cos(c.yaw)),1,-(c.g*cos(c.yaw)+c.bank*sin(c.yaw))).normalize(),p=o.position,cam=this.cam,m=this.mcam,pl=new T.Plane().setFromNormalAndCoplanarPoint(n,p);cam.updateMatrixWorld()
    const R=new T.Matrix4().set(1-2*n.x*n.x,-2*n.x*n.y,-2*n.x*n.z,-2*pl.constant*n.x,-2*n.x*n.y,1-2*n.y*n.y,-2*n.y*n.z,-2*pl.constant*n.y,-2*n.x*n.z,-2*n.y*n.z,1-2*n.z*n.z,-2*pl.constant*n.z,0,0,0,1)
    // Mirror position and axes. The road shader flips the image back.
    const e=new V().setFromMatrixPosition(cam.matrixWorld).applyMatrix4(R),f=new V(0,0,-1).transformDirection(cam.matrixWorld),u=new V(0,1,0).transformDirection(cam.matrixWorld),N3=new T.Matrix3().setFromMatrix4(R);f.applyMatrix3(N3);u.applyMatrix3(N3);m.position.copy(e);m.up.copy(u);m.lookAt(e.clone().add(f));m.updateMatrixWorld();m.projectionMatrix.copy(cam.projectionMatrix)
    const cp=pl.clone().applyMatrix4(m.matrixWorldInverse),v=new T.Vector4(cp.normal.x,cp.normal.y,cp.normal.z,cp.constant-.02),P=m.projectionMatrix,q=new T.Vector4((Math.sign(v.x)*Math.sign(P.elements[0])+P.elements[8])/P.elements[0],(Math.sign(v.y)+P.elements[9])/P.elements[5],-1,(1+P.elements[10])/P.elements[14]);v.multiplyScalar(2/v.dot(q));P.elements[2]=v.x;P.elements[6]=v.y;P.elements[10]=v.z+1;P.elements[14]=v.w;m.projectionMatrixInverse.copy(P).invert()
    const r=this.r,old=r.getRenderTarget(),sh=r.shadowMap.autoUpdate,hide=[w.roadMesh,...w.weather.items.map(i=>i.mesh)].filter(Boolean),vis=this.car.root.visible;for(const h of hide)h.visible=false;this.car.root.visible=true;r.shadowMap.autoUpdate=false;const tm=r.toneMapping;r.toneMapping=T.NoToneMapping;
    w.flora?.simple(true);r.setRenderTarget(this.mir);r.clear();this.scene.scale.set(1,1,1);r.render(this.scene,m);w.flora?.simple(false);r.setRenderTarget(old);r.toneMapping=tm;r.shadowMap.autoUpdate=sh;for(const h of hide)h.visible=true;this.car.root.visible=vis
    w.u.mirror.value=this.mir.texture;r.getDrawingBufferSize(w.u.res.value)
  }
  // One face of a small cube map per frame keeps the paintwork alive.
  gleam(){
    const c=this.cube;if(!c||!this.car.paint||this.quality<3&&(this.gt=(this.gt||0)+1)%3)return;if(!c.ready){c.coordinateSystem=this.r.coordinateSystem;c.updateCoordinateSystem();c.ready=true}const p=this.car.root.position;c.position.set(p.x,p.y+1,p.z);c.updateMatrixWorld(true);const r=this.r,old=r.getRenderTarget(),v=this.car.root.visible,sh=r.shadowMap.autoUpdate,wx=this.world.weather.items;this.car.root.visible=false;for(const i of wx)i.mesh.visible=false;r.shadowMap.autoUpdate=false;const tm=r.toneMapping;r.toneMapping=T.NoToneMapping;this.world.flora?.simple(true);r.setRenderTarget(c.renderTarget,this.face);r.render(this.scene,c.children[this.face]);this.world.flora?.simple(false);r.toneMapping=tm;r.setRenderTarget(old);r.shadowMap.autoUpdate=sh;this.car.root.visible=v;for(const i of wx)i.mesh.visible=true
    this.face=(this.face+1)%6;if(this.face===0){c.renderTarget.texture.needsPMREMUpdate=true;if(!this.gleamed){this.gleamed=true;this.car.body.traverse(m=>{if(m.isMesh)for(const q of [].concat(m.material))if(q===this.car.paint||q===this.car.two||q===this.car.skin){q.envMap=c.renderTarget.texture;q.envMapIntensity=.85;q.needsUpdate=true}})}}
  }
  // Lower the resolution before the frame rate drops too far.
  adapt(ms){if(this.quality===3)return;this.slow=mix(this.slow||16,ms,.03);if(this.slow>27&&this.scale>.5){this.scale-=.1;this.slow=20;this.size()}else if(this.slow<13&&this.scale<1){this.scale=min(1,this.scale+.1);this.slow=18;this.size()}}
  env(scene){this.envT?.dispose();this.envT=this.pm.fromScene(scene,.02,.1,1000);return this.envT.texture}
  makeGarage(){
    const s=new T.Scene();s.background=new T.Color(0xd9ddd6);s.fog=new T.Fog(0xd9ddd6,24,46);const f=new T.Mesh(new T.CircleGeometry(60,64),new T.MeshStandardMaterial({color:0xd2d6ce,roughness:.42,metalness:.05}));f.rotation.x=-PI/2;f.receiveShadow=true;s.add(f)
    const ring=new T.Mesh(new T.RingGeometry(3.25,3.32,96),new T.MeshBasicMaterial({color:0x16223a}));ring.rotation.x=-PI/2;ring.position.y=.012;s.add(ring);const tk=new T.Group();for(let i=0;i<72;i++){const a=i/72*2*PI,m=new T.Mesh(new T.PlaneGeometry(.02,i%6?.1:.24),ring.material);m.rotation.set(-PI/2,0,-a);m.position.set(sin(a)*(i%6?3.42:3.5),.012,cos(a)*(i%6?3.42:3.5));tk.add(m)}s.add(tk)
    const L=new T.DirectionalLight(0xffffff,2.4);L.position.set(4,8,5);L.castShadow=true;L.shadow.mapSize.set(2048,2048);Object.assign(L.shadow.camera,{left:-4,right:4,top:4,bottom:-4});L.shadow.radius=6;s.add(L,new T.HemisphereLight(0xffffff,0xb9beb4,.7))
    const e=new T.Scene();e.background=new T.Color(0x5c615e);const em=(w,h,x,y,z,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(k,k,k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};em(9,3,0,7,0,9);em(2.2,8,-8,3,3,6);em(2.2,8,8,3,-3,6);em(14,1.2,0,2.4,9,2.2);em(14,1.2,0,2.4,-9,2.2);em(30,30,0,-6,0,.32)
    s.environment=this.pm.fromScene(e,.01).texture;return {scene:s,cam:new T.PerspectiveCamera(32,1,.5,90),spin:.6}
  }
  async showVehicle(v,color){const g=this.garage,k=g.k=(g.k||0)+1,n=await loadVehicle(v,{color});if(k!==g.k)return;if(g.o){g.scene.remove(g.o.root);free(g.o.root)}g.o=n;g.o.wheels.forEach(w=>{if(w.front&&!g.o.bike)w.hub.rotation.y=-.38});g.scene.add(g.o.root);if(v.cls==='bike')g.o.body.rotation.z=.09}
  drawGarage(dt,offset){
    const g=this.garage;if(!g.o)return;g.spin+=dt*.16+(g.push||0)*dt;g.push=(g.push||0)*Math.exp(-3*dt);const w=innerWidth,h=innerHeight,b=g.o.v.cls==='bike',R=b?5.2:g.o.v.cls==='formula'?10.6:9.4,c=g.cam;c.aspect=w/h;c.setViewOffset(w,h,offset?.x||0,offset?.y||0,w,h);const k=max(1,1.12*h/(w>900?w-704:w));c.position.set(sin(g.spin)*R*k,(b?1.35:1.75)*k**.5,cos(g.spin)*R*k);c.lookAt(0,b?.58:.55,0);c.updateProjectionMatrix();this.r.toneMappingExposure=1;this.r.render(g.scene,c);this.r.toneMappingExposure=1.12
  }
  async load(session,land,{color,photo,note=()=>{}}){
    this.unload();const k=++this.token;this.s=session;note('Loading vehicles');const pal=[0xc9271f,0x1c4fa8,0xf2f1ec,0xf0b51a,0x1f7a4d,0xe8641b],own=await loadVehicle(session.d.v,{color,lod:this.q.lod});const rs=await Promise.all(session.rivals.filter(r=>!r.remote).map(r=>loadVehicle(r.d.v,{color:pal[r.color],lod:true}))),tr=session.traffic?await Promise.all(session.traffic.cars.map(c=>loadVehicle(c.d.v,{color:[...pal,0x8f979e,0x15171a][c.color],lod:true}))):[],gh=session.mode==='trial'?await loadVehicle(session.d.v,{color:0x9fd8ff,lod:true}):null
    if(k!==this.token)return false;note('Building the landscape');await new Promise(r=>setTimeout(r,0));this.world=new World(this.scene,session.t,land,{q:this.q,photo});note('Growing the forest');await this.world.grow();if(k!==this.token)return false
    this.car=own;this.scene.add(own.root);if(land.th.void){const l=new T.PointLight(0xc4d8ff,34,30,1.35);l.position.set(0,5.2,.8);own.root.add(l)}own.body.add(this.head,this.head.target);this.rivals=rs;this.cars=tr;this.remote=new Map();for(const o of [...rs,...tr])this.scene.add(o.root)
    if(gh){this.ghost=gh;const gm=new T.MeshBasicMaterial({color:0x9fd8ff,transparent:true,opacity:.22,depthWrite:false});gh.root.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(()=>gm):gm;o.castShadow=false}});gh.root.visible=false;this.scene.add(gh.root)}
    this.fx=new Effects(this.scene,this.world);this.bits=new Debris(this.scene,this.world);this.bits.ground=(x,z)=>{const [d,i]=nearestDistance(session.t,x,z),h=land.height(x,z);return i>=0&&d<session.t.half+1.5?Math.max(h,session.t.y[i]):h};this.wounds=new Map();this.looseView=session.loose?new LooseView(this.world,session.loose):null;this.world.setTime(session.day,true);this.relight();this.yaw=session.car.yaw;this.snap=true;this.gleamed=false;this.r.compile(this.scene,this.cam);return true
  }
  // Other players come and go, so their cars load on demand.
  sync(list){for(const p of list)if(!this.remote.has(p)){const h={o:null};this.remote.set(p,h);loadVehicle(p.d.v,{color:p.paint,lod:true}).then(o=>{if(this.remote?.get(p)!==h)return;h.o=o;h.tag=label(p.name);o.root.add(h.tag);this.scene.add(o.root)})}
    for(const [p,h] of this.remote)if(!list.includes(p)){if(h.o){this.scene.remove(h.o.root);free(h.o.root)}this.remote.delete(p)}}
  // Under a closed canopy the open sky counts for less, so sunbeams and the
  // light at the end of the trees stand out. Eased, as eyes would.
  woods(dt,c){
    const w=this.world,L=w.land,i=c.r?.i??0,q=(L.shade?.[i]||0)*(1-w.night)*(w.season.thin??1);this.wood=this.snap||this.wood===undefined||this.fresh!==w?q:this.wood+(q-this.wood)*Math.min(1,dt*.9);this.fresh=w;const k=this.wood
    w.hemi.intensity=w.sky0*(1-.4*k);this.scene.environmentIntensity=mix(.8,1.4,w.night)*(1-.28*k);if(this.film)this.film.uniforms.mist.value=this.mist0*(1+.55*k)
  }
  relight(){const w=this.world;this.r.toneMappingExposure=mix(1.22,1.75,Math.min(1,Math.max(0,1-w.skyU.sun.value.y*2.2)))*(w.night>.6?.72:1)*(w.season.rain?1.12:1);if(this.film){const u=this.film.uniforms,S=w.season,d=1-w.night;u.sun.value.copy(w.skyU.sun.value);u.sunC.value.copy(w.sun.color).multiplyScalar(w.night>.7?0:Math.min(2.6,w.sun.intensity*.55));u.airC.value.copy(w.scene.fog.color).multiplyScalar(.92);u.mist.value=(w.isDeck||w.th.flat?.0003:w.th.shrub>.8?.0042:.002)*Math.min(2.2,.55+.45*S.fog);this.mist0=u.mist.value;u.base.value=w.lo;u.fall.value=w.th.hill>50?46:26;u.shaft.value=(w.isDeck||w.night>.6?0:w.th.shrub?1:.45)*(S.rain?.25:S.fog>3?.8:1);u.rays.value=S.rain?.12:S.fog>3?.25:w.isDeck?.25:2.1*d}const s=new T.Scene(),m=w.skyMesh.clone();s.add(m);const g=new T.Mesh(new T.CircleGeometry(90,24),new T.MeshBasicMaterial({color:w.hemi.groundColor.clone().multiplyScalar(.5+.5*(1-w.night))}));g.rotation.x=-PI/2;g.position.y=-3;s.add(g);this.scene.environment=this.env(s);this.scene.environmentIntensity=mix(.8,1.4,w.night);const on=w.night>.35||w.season.fog>2;setHeadlights(on);this.head.intensity=on?380:0;this.headOn=on;if(this.bloom)this.bloom.strength=mix(.12,.42,w.night)}
  unload(){this.token++;if(!this.world)return;if(!this.car){this.world.dispose();this.world=null;return}this.bits.dispose();for(const d of this.wounds.values())d.dispose();this.world.dispose();for(const o of [this.car,this.ghost,...this.rivals,...(this.cars||[]),...[...(this.remote||new Map()).values()].map(h=>h.o)])if(o){this.scene.remove(o.root);free(o.root)}this.fx.dispose();this.head.removeFromParent();this.head.target.removeFromParent();this.world=this.car=this.ghost=null;this.rivals=[];this.cars=[];this.remote=new Map()}
  draw(dt,{lookBack=false,frozen=false}={}){
    const s=this.s,c=s.car,w=this.world;if(s.dayRate&&w.setTime(s.day))this.relight()
    const r=c.r,rel=c.yaw-r.yaw,night=this.headOn;pose(this.car,{x:c.x,y:c.y,z:c.z,yaw:c.yaw,g:r.g*cos(rel)+r.bank*sin(rel),bank:r.bank*cos(rel),u:frozen?0:c.u,steer:c.steer,lean:c.lean,pitch:c.pitch,roll:c.roll,brakeOn:c.brakeOn,night},dt)
    const ai=s.rivals.filter(r=>!r.remote);this.rivals.forEach((o,i)=>{const q=ai[i],p=q.pos;pose(o,{x:p.x,y:p.y,z:p.z,yaw:p.yaw+q.yawOff,g:p.g,bank:p.bank,u:frozen?0:q.u,steer:clamp(p.k*q.d.wb*1.2,-.4,.4),lean:q.lean,pitch:q.brakeOn?-.02:0,roll:clamp(q.ay*.003,-.04,.04),brakeOn:q.brakeOn,night},dt)})
    this.cars.forEach((o,i)=>{const q=s.traffic.cars[i],p=q.pos;o.root.visible=q.live&&Number.isFinite(p.x);if(!o.root.visible)return;pose(o,{x:p.x,y:p.y,z:p.z,yaw:p.yaw+q.yawOff,g:p.g*q.dir,bank:p.bank*q.dir,u:frozen?0:q.u,steer:clamp(p.k*q.dir*2.8,-.4,.4),roll:clamp(q.ay*.004,-.04,.04),brakeOn:q.brakeOn,night},dt)})
    for(const [q,{o,tag}] of this.remote)if(o){const p=q.pos;o.root.visible=Number.isFinite(p.x)&&!q.gone;if(!o.root.visible)continue;const e=place(s.t,q.s,0,this.tmp||(this.tmp={})),road=abs(q.n)<s.t.half+3;pose(o,{x:p.x,y:p.y,z:p.z,yaw:p.yaw,g:road?e.g*cos(p.yaw-e.yaw):0,bank:road?e.bank*cos(p.yaw-e.yaw):0,u:frozen?0:q.u,steer:q.steer,lean:q.lean,brakeOn:q.brakeOn,night},dt);const d=o.root.position.distanceTo(this.eye);tag.visible=d>7&&d<220;tag.scale.setScalar(clamp(d*.035,.6,4)).multiply(tag.userData.k)}
    if(this.ghost){const g=s.ghost&&s.lap>0?ghostAt(s.ghost,s.lapTime):null;this.ghost.root.visible=!!g&&Math.hypot(g.x-c.x,g.z-c.z)>3.5;if(g)pose(this.ghost,{...g,u:0},dt)}
    if(!frozen){this.fx.update(dt,c,this.car,s.t);this.crashes(dt,c,s,ai)}
    this.camera(dt,c,lookBack);const vx=this.vel||(this.vel=new V());vx.set(sin(c.yaw)*c.u+cos(c.yaw)*c.v,0,cos(c.yaw)*c.u-sin(c.yaw)*c.v);w.update(this.eye,this.car.root.position,dt,vx);if(this.speedPass){this.speedPass.enabled=this.view<4&&c.kmh>150;this.speedPass.uniforms.k.value=clamp((c.kmh-150)/250,0,1)*.03}
    this.woods(dt,c);this.gleam();this.reflect()
    if(this.film){const h=w.sun.shadow,u=this.film.uniforms;u.sMap.value=h.map?.depthTexture||null;u.sMat.value=h.matrix;u.lit.value=h.map?u.shaft.value*(1+1.1*(this.wood||0)):0;u.lamp.value.copy(w.dir)}
    if(this.composer)this.composer.render(dt);else this.r.render(this.scene,this.cam)
  }
  // Dents follow each car's list of hits; sparks follow whatever is touching.
  crashes(dt,c,s,ai){
    const B=this.bits,set=(o,q,u,yaw)=>{o.vx=u*sin(yaw);o.vz=u*cos(yaw);if(q.dents?.length||this.wounds.has(o)){let d=this.wounds.get(o);if(!d)this.wounds.set(o,d=new Damage(o,B));o.root.updateMatrixWorld();d.follow(q)}}
    set(this.car,c,c.u,c.yaw);this.rivals.forEach((o,i)=>set(o,ai[i],ai[i].u,ai[i].pos.yaw));this.cars.forEach((o,i)=>{const q=s.traffic.cars[i];if(q.live)set(o,q,q.u*q.dir,q.pos.yaw)})
    if(c.touch){if((c.touch.v>2||c.touch.slide>7)&&!c.water)B.scrape(this.car,c.touch,dt);if(c.touch.slide>9&&c.touch.rail&&(this.scr=(this.scr||0)-dt)<=0){this.scr=.35;let d=this.wounds.get(this.car);if(!d)this.wounds.set(this.car,d=new Damage(this.car,B));if(!d.own)d.prepare();d.scratch(c.touch.f*(.4+Math.random()*.6),c.touch.q,.5,.5,4)}c.touch=null}
    if((c.health??1)<.55&&Math.random()<dt*(c.health<.38?26:11)){const k=c.health<.38?.12:.55,f=c.d.v.long*.32;this.fx.puff(c.x+sin(c.yaw)*f,c.y+.95,c.z+cos(c.yaw)*f,.4,.22,[k,k,k],[sin(c.yaw)*c.u*.5,1.6,cos(c.yaw)*c.u*.5],-.6,.6)}
    B.update(dt);this.looseView?.update()
  }
  camera(dt,c,back){
    const cam=this.cam,o=this.car,sp=c.kmh/3.6,v=this.view,hit=c.hit>0?c.hit:0;this.shake=mix(this.shake,min(1,c.rough*.6+hit*1.2+max(0,sp-60)*.0022),min(1,dt*10));const j=()=>(Math.random()-.5)*this.shake*.07
    if(v>=2){const p=v===2?o.hood:o.eye;o.body.updateWorldMatrix(true,false);this.eye.set(p[0],p[1]+(v===2?.1:0),p[2]+(v===2?.1:.35)).applyMatrix4(o.body.matrixWorld);this.look.set(p[0],p[1]-.02,p[2]+(back?-20:20)).applyMatrix4(o.body.matrixWorld);cam.up.set(sin(o.bike?c.lean*.55:0)*cos(c.yaw),1,-sin(o.bike?c.lean*.55:0)*sin(c.yaw)).normalize();o.root.visible=v===2}
    else{
      o.root.visible=true;cam.up.set(0,1,0);const aim=c.yaw+(sp>4?clamp(c.beta,-.6,.6)*.65:0);let d=Math.atan2(sin(aim-this.yaw),cos(aim-this.yaw));this.yaw+=this.snap?d:d*(1-Math.exp(-dt*(5+sp*.05)));const yaw=this.yaw+(back?PI:0),L=c.d.v.long,D=(v?8.6:c.d.bike?4.3:1.9+L*.6)+sp*.008+(c.ax>0?min(.5,c.ax*.03):0),H=(v?3:c.d.bike?1.75:1.5)+(c.d.cls==='formula'?.3:0),g=c.r.g*cos(c.yaw-c.r.yaw)*(back?-1:1)
      this.eye.set(c.x-sin(yaw)*D,c.y+H-g*D*.85,c.z-cos(yaw)*D);const gy=this.world.height(this.eye.x,this.eye.z)+.7;if(this.eye.y<gy&&!this.world.isDeck)this.eye.y=gy;this.look.set(c.x+sin(yaw)*7,c.y+.68+g*6,c.z+cos(yaw)*7)
    }
    this.snap=false;const f=(v===3?64:v===2?66:51)+min(20,sp*.13),fv=cam.aspect<1?min(88,f*1.3):f;if(abs(cam.fov-fv)>.05){cam.fov=mix(cam.fov,fv,min(1,dt*5));cam.updateProjectionMatrix()}
    cam.position.copy(this.eye);cam.position.x+=j();cam.position.y+=j();cam.lookAt(this.look)
  }
}
// Slight radial streaking toward the edges at high speed.
const rush={uniforms:{tDiffuse:{value:null},k:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D tDiffuse;uniform float k;void main(){vec2 d=v-vec2(.5,.47);float e=smoothstep(.12,.7,length(d))*k;vec3 c=vec3(0.);for(int i=0;i<8;i++)c+=texture2D(tDiffuse,v-d*e*float(i)*.36).rgb;gl_FragColor=vec4(c/8.,1.);}'}
function label(name){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.font='700 34px Overpass Variable, sans-serif';const w=Math.min(244,g.measureText(name).width+28);g.fillStyle='rgba(16,24,42,.78)';g.beginPath();g.roundRect(128-w/2,8,w,48,10);g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(name,128,35,232);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:t,depthWrite:false,toneMapped:false}));s.position.y=2.1;s.userData.k=new V(2,.5,1);s.renderOrder=9;return s}
const free=o=>o.traverse(x=>{if(x.isMesh&&!x.geometry.userData.keep)x.geometry.dispose()})
class Effects{
  constructor(scene,world){
    this.scene=scene;this.w=world;this.S=world.season;const n=this.n=420,g=new T.BufferGeometry();this.p=new Float32Array(n*3).fill(-999);this.a=new Float32Array(n);this.sz=new Float32Array(n);this.col=new Float32Array(n*3);this.life=new Float32Array(n);this.vel=new Float32Array(n*3);this.k=0;this.fall=new Float32Array(n);this.dec=new Float32Array(n).fill(.95);this.lit=1
    g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('a',new T.BufferAttribute(this.a,1));g.setAttribute('s',new T.BufferAttribute(this.sz,1));g.setAttribute('c',new T.BufferAttribute(this.col,3))
    this.pts=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute float a,s;attribute vec3 c;varying float o;varying vec3 k;void main(){o=a;k=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(420.,s*620./max(.5,-m.z));}',fragmentShader:'varying float o;varying vec3 k;void main(){float d=length(gl_PointCoord-.5);float f=smoothstep(.5,.05,d);gl_FragColor=vec4(k,f*o);if(o<.004)discard;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));this.pts.frustumCulled=false;scene.add(this.pts)
    const m=this.m=1600,sg=new T.BufferGeometry();this.sp=new Float32Array(m*12);this.sk=0;const idx=[];for(let i=0;i<m;i++)idx.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);sg.setAttribute('position',new T.BufferAttribute(this.sp,3));sg.setIndex(idx);this.skid=new T.Mesh(sg,new T.MeshBasicMaterial({color:0x08080a,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4}));this.skid.frustumCulled=false;scene.add(this.skid);this.prev=[null,null]
  }
  puff(x,y,z,s,a,c,v,g=0,l=.95){const i=this.k=(this.k+1)%this.n;this.p.set([x,y,z],i*3);this.life[i]=1;this.a[i]=a;this.sz[i]=s;this.col.set(c,i*3);this.vel.set(v||[(Math.random()-.5)*1.4,.5+Math.random()*.7,(Math.random()-.5)*1.4],i*3);this.fall[i]=g;this.dec[i]=l}
  update(dt,c,o,t){
    const slide=(1-.75*this.S.wet)*max(abs(c.slipR)-.15,c.spin*.35,(c.brakeOn>.8&&!c.assists.abs&&c.u>5)?.2:0),dirt=c.off&&c.kmh>20,h=c.d.v.wide/2-.15,rz=-c.d.b;const on=c.u>3&&(slide>.02||dirt)
    for(let q=0;q<(c.d.bike?1:2);q++){const n=c.d.bike?0:q?h:-h,x=c.x+cos(c.yaw)*n+sin(c.yaw)*rz,z=c.z-sin(c.yaw)*n+cos(c.yaw)*rz,y=c.y-(n*c.r.bank)+rz*c.r.g*cos(c.yaw-c.r.yaw)
      if(on&&Math.random()<dt*70)this.puff(x,y+.2,z,dirt?.7:.55,dirt?.34:min(.4,.1+slide*.9),dirt?(t.def.theme==='salt'||this.S.snow?[.9,.92,.95]:this.S.wet>.5?[.2,.15,.1]:[.46,.37,.26]):[.78,.78,.8])
      const w=c.d.bike?.07:.11,L=[x+cos(c.yaw)*w,y+.02,z-sin(c.yaw)*w],R=[x-cos(c.yaw)*w,y+.02,z+sin(c.yaw)*w],p=this.prev[q];if(on&&slide>.02&&!dirt){if(p&&Math.hypot(p[0][0]-x,p[0][2]-z)>.35){const i=this.sk=(this.sk+1)%this.m;this.sp.set([...p[0],...p[1],...L,...R],i*12);this.skid.geometry.attributes.position.needsUpdate=true;this.prev[q]=[L,R]}else if(!p)this.prev[q]=[L,R]}else this.prev[q]=null}
    // Spray from wet tarmac, sheets of water from puddles, and leaves or petals
    // lifted by the car's wake.
    const li=1-.85*this.w.night,wet=this.S.wet,R=()=>Math.random(),sy=sin(c.yaw),cy=cos(c.yaw);if(!c.off&&wet>.3&&c.u>9)for(const n of c.d.bike?[0]:[h,-h])if(R()<dt*c.u*1.5*wet)this.puff(c.x+cy*n-sy*2,c.y+.25,c.z-sy*n-cy*2,.5,.1*wet+.05,[.8*li,.84*li,.88*li],[sy*c.u*.45+(R()-.5)*2,1.1+R()*1.4,cy*c.u*.45+(R()-.5)*2],1.5,1.5)
    if((c.puddle>.3||c.water)&&abs(c.u)>4){const k=min(1,abs(c.u)/28);for(let i=0;i<dt*340*(.4+k);i++){const sd=R()<.5?1:-1,n=sd*(h+.15),f=c.d.a*(R()<.6?1:-1);this.puff(c.x+cy*n+sy*f,c.y+.12,c.z-sy*n+cy*f,.09+R()*.2,.5+R()*.35,[.82*li,.88*li,.92*li],[sy*c.u*.55+cy*sd*(2+R()*5*k),1.8+R()*4.5*k,cy*c.u*.55-sy*sd*(2+R()*5*k)],9.8,1.1)}}
    if(this.S.petal&&c.u>11&&!c.off&&R()<dt*c.u*this.S.rate*.7){const q=this.S.petal[Math.floor(R()*this.S.petal.length)],n=(R()-.5)*2;this.puff(c.x+cy*n-sy*2.2,c.y+.15,c.z-sy*n-cy*2.2,.05,.95,[((q>>16)&255)/300*li,((q>>8)&255)/300*li,(q&255)/300*li],[sy*c.u*.4+(R()-.5)*4,1.6+R()*2.4,cy*c.u*.4+(R()-.5)*4],3.2,.55)}
    for(const f of this.w.spouts||[]){if(R()<dt*26*f.flow&&Math.hypot(f.x-c.x,f.z-c.z)<240)this.puff(f.x+(R()-.5)*5,f.y+.3,f.z+(R()-.5)*5,1.4+R(),.13,[.85*li,.9*li,.93*li],[(R()-.5)*2,1.2+R()*1.6,(R()-.5)*2],.2,.45)}
    for(let i=0;i<this.n;i++)if(this.life[i]>0){this.life[i]-=dt*this.dec[i];this.vel[i*3+1]-=this.fall[i]*dt;const k=max(0,this.life[i]);this.a[i]*=1-dt*(this.fall[i]>3?.6:1.3);if(k===0)this.a[i]=0;if(this.fall[i]<2)this.sz[i]+=dt*2.1;for(let e=0;e<3;e++)this.p[i*3+e]+=this.vel[i*3+e]*dt}
    for(const k of ['position','a','s','c'])this.pts.geometry.attributes[k].needsUpdate=true
  }
  dispose(){for(const o of [this.pts,this.skid]){this.scene.remove(o);o.geometry.dispose();o.material.dispose()}}
}
void place
