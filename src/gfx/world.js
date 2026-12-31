import * as T from 'three'
import {Flora,grown} from './flora.js'
import {vista} from './vista.js'
import {rng,seedOf,clamp,mix,smooth,place,nearestDistance} from '../sim/track.js'
import {noise2,fbm} from '../sim/terrain.js'
import {seasons,puddles} from '../sim/seasons.js'
import {texture,model,parts} from './assets.js'
import {Weather} from './weather.js'
const {sin,cos,PI,abs,max,min,floor,hypot}=Math
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
const tex=(c,o={})=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;Object.assign(t,o);return t}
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
const brands=['MERIDIAN OIL','KAVERI TYRES','NOVA BRAKES','ORBIT TELECOM','SUTRA BANK','HALO WATCHES','PINE & CO','VOLTLINE'],brandCol=[['#c8102e','#fff'],['#f5b400','#16223a'],['#16223a','#fff'],['#0b6e4f','#fff'],['#fff','#1c4fa8'],['#111','#e9d9a8'],['#e8e4d8','#1f4d36'],['#5a2d82','#fff']]
export class World{
  constructor(scene,track,land,{q,photo=null}={}){
    this.scene=scene;this.t=track;this.land=land;this.th=land.th;this.season=track.season||seasons[0];this.photo=photo;this.g=new T.Group();scene.add(this.g);this.R=rng(seedOf(track.id));this.q=q;this.quality=q.detail;this.chunks=[];this.nightMats=[]
    this.n=land.n;this.isDeck=!!land.deck;this.lo=land.lo;for(const k of ['x0','z0','cell','nx','nz','h'])this[k]=land[k]
    this.u={time:{value:0},snow:{value:this.season.snow},wind:{value:.6+this.season.rain*.9},wet:{value:this.season.id==='grishma'?0:max(this.season.wet,this.th.wet||0)},rain:{value:this.season.rain},mirror:{value:null},mirrorOn:{value:0},res:{value:new T.Vector2(1,1)}}
    this.airU={value:new T.Color(.5,.55,.6)};this.road();if(!land.roam)this.barriers();this.ground();this.water();this.props();this.sky();this.falls();if(land.roam)this.places();this.weather=new Weather(this.g,this.season,q,this.u)
  }
  height(x,z){return this.land.height(x,z)}
  // Trees and grass arrive when their models have loaded.
  async grow(){this.flora=new Flora(this);await Promise.all([this.forest(),this.flora.grow()]);if(!this.dead)this.grass()}
  // Snow settles on faces that point up; leaves and grass move in the wind.
  dress(m,{sway=0,snow=true}={}){const u=this.u;m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTime:u.time,uSnow:u.snow,uWind:u.wind});if(sway)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\nfloat thru=max(0.,dot(-normal,directionalLights[0].direction));reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*thru*.1;\n#endif');if(sway)s.vertexShader='uniform float uTime,uWind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 ip=instanceMatrix[3].xyz;float sw=max(0.,position.y'+(sway>1?'':'-1.5')+')*'+(sway>1?'.16':'.012')+'*uWind;transformed.x+=sin(uTime*1.7+ip.x*.13+position.y*.4)*sw+sin(uTime*4.3+ip.z+position.x*2.)*sw*.35;transformed.z+=cos(uTime*1.3+ip.z*.11+position.y*.3)*sw;\n#endif')
      if(snow&&u.snow.value>0){s.vertexShader='varying vec3 vUpN;\n'+s.vertexShader.replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\nvUpN=objectNormal;\n#ifdef USE_INSTANCING\nvUpN=mat3(instanceMatrix)*vUpN;\n#endif\nvUpN=normalize(mat3(modelMatrix)*vUpN);');s.fragmentShader='varying vec3 vUpN;uniform float uSnow;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.94),uSnow*smoothstep(.15,.7,normalize(vUpN).y)*.92);')}}
    m.customProgramCacheKey=()=>'d'+sway+(snow&&u.snow.value>0);return m}
  ground(){
    const {nx,nz,cell,h,th}=this,S=this.season,p=new Float32Array(nx*nz*3),c=new Float32Array(nx*nz*3),st=new Float32Array(nx*nz),idx=[],m=S.ground&&!th.flat&&!th.build?S.mix*(th.snow&&!S.snow?.25:1):0,a=C(th.ground[0]),b=C(th.ground[1]),r=C(th.rock),k=new T.Color(),snow=C(0xe9eef2),lo=this.lo;if(m){a.lerp(C(S.ground[0]),m);b.lerp(C(S.ground[1]),m)}if(S.snow&&!th.flat){a.copy(C(0xdfe7ec));b.copy(C(0xeef3f6));r.lerp(snow,.35)}
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const q=j*nx+i,x=this.x0+i*cell,z=this.z0+j*cell;p.set([x,h[q],z],q*3)
      const sx=(h[j*nx+min(nx-1,i+1)]-h[j*nx+max(0,i-1)])/(2*cell),sz=(h[min(nz-1,j+1)*nx+i]-h[max(0,j-1)*nx+i])/(2*cell),sl=hypot(sx,sz),e=smooth(.45,1,sl+fbm(this.n,x*.05,z*.05,2)*.25);st[q]=e
      k.copy(a).lerp(b,fbm(this.n,x*.02,z*.02,3)*1.5-.2).lerp(r,e);if(th.snow)k.lerp(snow,smooth(200,330,h[q]-lo+fbm(this.n,x*.01,z*.01)*120));k.multiplyScalar(.82+.36*this.n(x*.11,z*.11));c.set([k.r,k.g,k.b],q*3)
      if(i<nx-1&&j<nz-1)idx.push(q,q+nx,q+1,q+1,q+nx,q+nx+1)
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('rocky',new T.BufferAttribute(st,1));g.setIndex(idx);g.computeVertexNormals()
    const uv=new Float32Array(nx*nz*2);for(let i=0;i<nx*nz;i++){uv[i*2]=(p[i*3]+p[i*3+1]*.7)/5;uv[i*2+1]=(p[i*3+2]+p[i*3+1]*.7)/5}g.setAttribute('uv',new T.BufferAttribute(uv,2))
    const sn=S.snow&&!th.build,mt=new T.MeshStandardMaterial({vertexColors:true,roughness:sn?.8:.96-.25*S.wet,map:texture(sn||th.flat?'snow-n':'turf',{srgb:!(sn||th.flat)}),normalMap:texture(sn||th.flat?'snow-n':'dirt-n'),normalScale:new T.Vector2(.9,.9)}),ph=this.photo,plain=sn||th.flat
    mt.onBeforeCompile=s=>{s.uniforms.rockT={value:texture('cliff',{srgb:true})};if(ph){s.uniforms.photoT={value:ph.map};s.uniforms.photoB={value:ph.box}}
      s.vertexShader='attribute float rocky;varying float vRock;varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRock=rocky;vW=position;')
      s.uniforms.dirtT={value:texture('dirt',{srgb:true})};s.uniforms.cliffN={value:texture('cliff-n')};s.uniforms.uLit={value:th.shrub?min(1,th.shrub*.9):.12};
      s.fragmentShader='varying float vRock;varying vec3 vW;uniform sampler2D rockT,dirtT,cliffN;uniform float uLit;float gRock=0.;vec2 gRv=vec2(0.);'+(ph?'uniform sampler2D photoT;uniform vec4 photoB;':'')+'\n'+s.fragmentShader.replace('#include <map_fragment>',plain?'vec3 ga=vec3(.5);diffuseColor.rgb*=.93+.14*texture2D(map,vMapUv*.11).r;':`
        vec3 wn=normalize(cross(dFdx(vW),dFdy(vW)));wn*=sign(wn.y);float nz=texture2D(dirtT,vW.xz*.013).g*3.2+texture2D(dirtT,vW.xz*.0031+.4).g*3.;
        vec3 ga=texture2D(map,vW.xz*.42).rgb,gb=texture2D(map,vW.xz*.047+.31).rgb;vec3 tf=mix(ga,gb,.35)*(.6+gb.g*9.)*1.75;vec3 dt=mix(texture2D(dirtT,vW.xz*.27).rgb*1.05,tf*.8,.35);
        gRv=abs(wn.x)>abs(wn.z)?vW.zy:vW.xy;gRv*=.17;vec3 ca=texture2D(rockT,gRv).rgb;float cl=dot(ca,vec3(.33));vec3 ck=mix(vec3(.15,.145,.135),vec3(.42,.39,.35),clamp(cl*4.2+texture2D(rockT,gRv*.21).g*2.-.35,0.,1.));ck*=.9+1.2*texture2D(rockT,gRv*.063).g;ck=mix(ck,vec3(.09,.115,.045),smoothstep(.0,.03,ca.g-max(ca.r,ca.b))*.55);
        float litter=smoothstep(.7,1.05,nz*.62)*uLit*.8;float st=1.-wn.y;gRock=smoothstep(.16,.34,st+(nz-1.)*.05+vRock*.12);
        vec3 tone=diffuseColor.rgb/max(.02,dot(diffuseColor.rgb,vec3(.3,.6,.1)));float lm=min(.17,dot(diffuseColor.rgb,vec3(.3,.6,.1)));
        vec3 gd=mix(tf*mix(vec3(1.),tone,.4)*(.4+lm*5.),dt,litter);diffuseColor.rgb=mix(gd,ck*mix(vec3(1.),tone,.35),gRock);`).replace('#include <normal_fragment_maps>',plain?'#include <normal_fragment_maps>':`#include <normal_fragment_maps>
        if(gRock>.02){vec3 cn=texture2D(cliffN,gRv).xyz*2.-1.;normal=normalize(normal+(tbn[0]*cn.x+tbn[1]*cn.y)*1.1*gRock);}`).replace('#include <color_fragment>',ph?'#include <color_fragment>\nvec2 pu=(vW.xz-photoB.xy)*photoB.zw;vec3 pc=texture2D(photoT,pu).rgb;float pin=step(0.,pu.x)*step(pu.x,1.)*step(0.,pu.y)*step(pu.y,1.);diffuseColor.rgb=mix(diffuseColor.rgb,pc*(.6+.9*ga.g),pin*'+(sn?'.35':'.9')+');':'#include <color_fragment>')}
    mt.customProgramCacheKey=()=>'g'+plain+!!ph+!!sn;const me=new T.Mesh(g,mt);me.receiveShadow=true;this.g.add(me)
    if(th.vista)vista(this);else if(th.backdrop)this.ridges()
  }
  ridges(){
    const th=this.th,cx=this.x0+this.nx*this.cell/2,cz=this.z0+this.nz*this.cell/2,r0=hypot(this.nx,this.nz)*this.cell*.5,b=[],c=[],idx=[],N=150,far=C(th.rock).lerp(C(th.ground[0]),.4),sn=C(0xeef2f6)
    for(let l=0;l<2;l++){const base=b.length/3;for(let i=0;i<=N;i++){const a=i/N*2*PI,r=r0*(1.02+l*.45)+200,h=th.backdrop*(.35+l*.45)*(.35+1.5*fbm(this.n,cos(a)*4+l*9+20,sin(a)*4+20)),x=cx+cos(a)*r,z=cz+sin(a)*r;b.push(x,this.lo-90,z,x-cos(a)*40,this.lo+h*.55,z-sin(a)*40,x,this.lo+h,z);for(const q of [0,.35,1]){const k=far.clone();if(th.snow&&q===1)k.lerp(sn,.85);if(this.season.snow)k.lerp(sn,.3+q*.4);else if(this.season.ground)k.lerp(C(this.season.ground[0]),.3);c.push(k.r,k.g,k.b)}
      if(i<N){const o=base+i*3;for(const e of [0,1])idx.push(o+e,o+e+1,o+e+3,o+e+1,o+e+4,o+e+3)}}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals();const rm=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});rm.onBeforeCompile=s=>{s.uniforms.ck={value:texture('cliff',{srgb:true})};s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');s.fragmentShader='varying vec3 vW;uniform sampler2D ck;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec2 q=vec2(vW.x+vW.z,vW.y*1.3)*.0016;float k=texture2D(ck,q).g*2.2+texture2D(ck,q*3.7).g*2.2+texture2D(ck,q*.31).g*2.6;diffuseColor.rgb*=.35+k*.72;')};const m=new T.Mesh(g,rm);m.frustumCulled=false;this.g.add(m)
  }
  lake(geo){const n=texture('water-n'),m=new T.MeshPhysicalMaterial({color:this.season.rain>.5?0x37524a:this.th.view?0x1a3f42:0x1b4a58,roughness:.07,metalness:0,ior:1.33,fog:!this.th.view,normalMap:n,normalScale:new T.Vector2(.42,.42),envMapIntensity:1.25});m.onBeforeCompile=s=>{s.uniforms.uTime=this.u.time;s.fragmentShader='uniform float uTime;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>','vec3 w1=texture2D(normalMap,vNormalMapUv+uTime*vec2(.012,.007)).xyz,w2=texture2D(normalMap,vNormalMapUv*2.7-uTime*vec2(.016,.021)).xyz;vec3 mapN=normalize(w1+w2-1.);mapN.xy*=normalScale;normal=normalize(tbn*normalize(mapN));')};m.customProgramCacheKey=()=>'lake';return new T.Mesh(geo,m)}
  water(){if(!this.th.water)return;const g=new T.PlaneGeometry(9000,9000),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*420,u.getY(i)*420);const m=this.lake(g);m.rotation.x=-PI/2;m.position.set(this.x0+this.nx*this.cell/2,this.lo-5.5,this.z0+this.nz*this.cell/2);this.g.add(m)}
  falls(){
    const S=this.season,flow=S.id==='varsha'?1.7:S.id==='tsuyu'?1.4:S.id==='grishma'?.45:S.snow?.35:1;this.spouts=this.land.falls.map(f=>({x:f.x,y:f.y,z:f.z,flow}));if(!this.land.falls.length)return
    this.fallMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),time:this.u.time,flow:{value:flow},light:{value:new T.Color(1,1,1)}},vertexShader:'varying vec2 v;\n#include <fog_pars_vertex>\nvoid main(){v=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader:`varying vec2 v;uniform float time,flow;uniform vec3 light;
      #include <fog_pars_fragment>
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float a=n(vec2(v.x*26.,v.y*3.2+time*2.6)),b=n(vec2(v.x*61.+7.,v.y*7.+time*4.4)),c=n(vec2(v.x*9.,v.y*1.4+time*1.5));float e=smoothstep(0.,.16,v.x+ (c-.5)*.18)*smoothstep(0.,.16,1.-v.x+(b-.5)*.14);float k=smoothstep(.62-.34*min(flow,1.4),.9,a*.55+b*.3+c*.35);gl_FragColor=vec4(light*mix(vec3(.55,.68,.74),vec3(1.),a*.6+b*.5),e*(.24+.76*k)*(.75+.25*v.y));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
      }`})
    for(const f of this.land.falls){const N=26,p=[],u=[],ix=[],px=-f.dz,pz=f.dx,w=f.w*(.6+.4*flow);let top=0;for(let i=0;i<=N;i++){const d=9.5*(1-i/N)**1.0;top=max(top,this.height(f.x+f.dx*9.5,f.z+f.dz*9.5))}
      for(let i=0;i<=N;i++){const q=i/N,d=9.5-10.6*Math.sqrt(q),x=f.x+f.dx*d,z=f.z+f.dz*d,y=max(this.height(x,z)+.35,mix(top+.4,f.y-.6,q**1.55)),e=w*(.8+.35*q);for(const s of [-1,1]){p.push(x+px*s*e/2,y,z+pz*s*e/2);u.push((s+1)/2,q*(top-f.y)/7)}if(i<N)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);this.g.add(new T.Mesh(g,this.fallMat));const c=new T.CircleGeometry(9.5,36),cu=c.attributes.uv;for(let i=0;i<cu.count;i++)cu.setXY(i,cu.getX(i)*3,cu.getY(i)*3);const l=this.lake(c);l.rotation.x=-PI/2;l.position.set(f.x-f.dx*7,f.y-.42,f.z-f.dz*7);this.g.add(l)
      const rk=new T.IcosahedronGeometry(1,2),a=rk.attributes.position;for(let i=0;i<a.count;i++){const k=.78+.4*this.n(a.getX(i)*2+9,a.getY(i)*2+a.getZ(i)*3);a.setXYZ(i,a.getX(i)*k,a.getY(i)*k*.75,a.getZ(i)*k)}rk.computeVertexNormals();const im=new T.InstancedMesh(rk,this.dress(new T.MeshStandardMaterial({color:0x5d564c,map:texture('rock',{srgb:true}),normalMap:texture('rock-n'),roughness:.55})),26),o=new T.Object3D();for(let i=0;i<26;i++){const t=i/26*2*PI,r=8.6+this.R()*2.4,s=.7+this.R()*1.7;o.position.set(f.x-f.dx*7+cos(t)*r,f.y-.7+this.R()*.3,f.z-f.dz*7+sin(t)*r);o.rotation.set(this.R()*6,this.R()*6,0);o.scale.setScalar(s);o.updateMatrix();im.setMatrixAt(i,o.matrix)}im.castShadow=im.receiveShadow=true;this.g.add(im)}
  }
  // Marked places to find in free roam, each with a small landmark.
  places(){
    const b=new Batch(),wd=C(0x7a4a2a),st=C(0x9a958a),rd=C(0xb8321c),rf=C(0x2f3440),wh=C(0xe8e2d2);this.marks=[]
    for(const s of this.land.spots){const y=s.y,a=(s.n||0)*1.3;if(s.kind==='sight'){const k=s.name;if(/Torii|shrine|temple|Chapel/i.test(k)){for(const q of [-1.7,1.7])b.box(s.x+cos(a)*q,y-.3,s.z-sin(a)*q,.32,4.2,.32,a,rd);b.box(s.x,y+3.7,s.z,5,.35,.42,a,rd);b.box(s.x,y+2.9,s.z,4.1,.24,.28,a,rd)}else if(/stall|lay-by|barn|station/i.test(k)){for(const [p,q] of [[-2,-1.4],[2,-1.4],[-2,1.4],[2,1.4]])b.box(s.x+cos(a)*p+sin(a)*q,y-.3,s.z-sin(a)*p+cos(a)*q,.14,2.7,.14,a,wd);b.box(s.x,y+2.3,s.z,4.8,.16,3.6,a,rf);b.box(s.x,y-.2,s.z,3.4,1.15,.7,a,wd);b.box(s.x+cos(a)*1.1,y+.95,s.z-sin(a)*1.1,.4,.34,.4,a,wh)}else{b.box(s.x,y-.3,s.z,1.9,.7,1.9,a,st);b.box(s.x,y+.35,s.z,.62,2.1,.62,a,st);b.box(s.x,y+2.4,s.z,1.1,.28,1.1,a,wh)}}
      const m=new T.Mesh(new T.CylinderGeometry(.55,.55,46,16,1,true),new T.MeshBasicMaterial({color:0xf5b400,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide,fog:false}));m.position.set(s.x,y+23,s.z);this.g.add(m);this.marks.push({id:s.id,m})}
    if(b.p.length){const m=b.mesh(this.dress(new T.MeshStandardMaterial({vertexColors:true,roughness:.8})));m.castShadow=m.receiveShadow=true;this.g.add(m)}
  }
  async forest(){
    const l=this.land.trees.filter(a=>!grown(a.kind));if(!l.length)return;const S=this.season,kinds=[...new Set(l.map(a=>a.kind))],cell={broad:[0,.5],blossom:[.5,.5],maple:[.5,0],needle:[0,0]},far=this.q.near,o=new T.Object3D(),col=new T.Color(),leafy=k=>k==='broad'||k==='spread'||k==='euca'
    const map=texture('leaves',{srgb:true,repeat:false}),leafM=k=>this.dress(new T.MeshStandardMaterial({map,alphaTest:S.thin<1&&leafy(k)?.5+(1-S.thin)*.55:.42,side:T.DoubleSide,vertexColors:true,roughness:.78-.25*S.wet,alphaToCoverage:this.q.msaa>0}),{sway:1}),bark=this.dress(new T.MeshStandardMaterial({color:0xb29b80,vertexColors:true,roughness:.95,map:texture('rock',{srgb:true})}))
    for(const kind of kinds){
      let near,dist;if(kind==='rock'){const g=new T.IcosahedronGeometry(1,2),a=g.attributes.position;for(let i=0;i<a.count;i++){const k=.76+.45*this.n(a.getX(i)*2+3,a.getY(i)*2+a.getZ(i)*3);a.setXYZ(i,a.getX(i)*k,a.getY(i)*k*.7+.2,a.getZ(i)*k)}g.computeVertexNormals();near=dist=[[g,this.dress(new T.MeshStandardMaterial({color:0xa08c72,map:texture('rock',{srgb:true}),normalMap:texture('rock-n'),roughness:.9}))]]}
      else{const [A,B]=await Promise.all([model('tree-'+kind),model('tree-'+kind+'-far')]);if(!A||!B||this.dead)continue;const lm=leafM(kind),conv=s=>parts(s).map(p=>{if(p.name==='leaves'&&leafy(kind)&&(S.tex!=='broad'||kind==='spread')){const from=kind==='spread'?cell.blossom:cell.broad,to=cell[S.tex==='broad'?'broad':S.tex],u=p.geo.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)-from[0]+to[0],1-(1-u.getY(i)-from[1]+to[1]))}if(!p.geo.attributes.uv){const q=p.geo.attributes.position,u=new Float32Array(q.count*2);for(let i=0;i<q.count;i++){u[i*2]=Math.atan2(q.getX(i),q.getZ(i));u[i*2+1]=q.getY(i)*.6}p.geo.setAttribute('uv',new T.BufferAttribute(u,2))}return [p.geo,p.name==='leaves'?lm:bark,p.name]});near=conv(A);dist=conv(B)}
      const cells=new Map();for(const a of l)if(a.kind===kind){const k=floor(a.x/110)+','+floor(a.z/110);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(a)}
      for(const c of cells.values()){const cx=c.reduce((s,a)=>s+a.x,0)/c.length,cz=c.reduce((s,a)=>s+a.z,0)/c.length;for(const [set,lod] of this.q.lod?[[dist,2]]:[[near,0],[dist,1]])for(const [g,mt,nm] of set){const m=new T.InstancedMesh(g,mt,c.length);c.forEach((a,i)=>{o.position.set(a.x,a.y,a.z);o.rotation.y=a.a;o.scale.set(a.s,a.s*(.9+a.c*.2),a.s);if(kind==='cedar'&&nm!=='leaves')o.scale.y*=.72;o.updateMatrix();m.setMatrixAt(i,o.matrix);if(nm==='leaves'&&S.leaf&&leafy(kind))col.set(S.leaf[floor(a.c*S.leaf.length)]).multiplyScalar(1.75);else if(nm==='leaves')col.set(kind==='cedar'?0x3f6a3e:kind==='palm'?0x6c9a42:kind==='euca'?0x6f9560:a.c<.5?0x5c8a3a:0x77993f).multiplyScalar((S.id==='grishma'?1.25:1)*1.5);else col.setScalar(.8+a.c*.35);m.setColorAt(i,col)});m.castShadow=lod!==1;m.receiveShadow=lod!==1;m.computeBoundingSphere();m.userData.at=[cx,cz,this.quality?1000:520,lod===0?-far:lod===1?far:0];this.chunks.push(m);this.g.add(m)}}
    }
  }
  // Grass along the verges, and fallen leaves or petals in season.
  grass(){
    const t=this.t,S=this.season,k=this.q.grass,R=this.R,W=t.half+(this.land.roam?.6:t.run+.4);if(this.isDeck||!k)return;const o=new T.Object3D(),col=new T.Color(),bare=this.th.flat||this.th.build||this.th.tree==='rock'
    if(!bare&&!S.snow){const g=new T.BufferGeometry(),p=[],u=[],n=[],ix=[];for(let i=0;i<3;i++){const a=i*PI/3,c=cos(a)*.55,s=sin(a)*.55,b=p.length/3;p.push(-c,0,-s,c,0,s,c,.62,s,-c,.62,-s);u.push(0,0,1,0,1,1,0,1);for(let q=0;q<4;q++)n.push(0,1,0);ix.push(b,b+1,b+2,b,b+2,b+3)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix)
      const m=this.dress(new T.MeshStandardMaterial({map:texture('reeds',{srgb:true,repeat:false}),alphaTest:.35,side:T.DoubleSide,roughness:.9,alphaToCoverage:this.q.msaa>0}),{sway:2,snow:false}),A=C(this.th.ground[0]),B=C(this.th.ground[1]);if(S.ground){A.lerp(C(S.ground[0]),S.mix);B.lerp(C(S.ground[1]),S.mix)}
      for(let a=0;a<t.n;a+=14){const cnt=floor(110*k),im=new T.InstancedMesh(g,m,cnt);let q=0;for(let i=0;i<cnt;i++){const s=(a+R()*14)*t.ds,d=(R()<.3?t.half+.22+R()*max(.3,t.run*.9):W+.2+R()**2.2*13)*(R()<.5?-1:1),z=place(t,s,d);if(nearestDistance(t,z.x,z.z)[0]<t.half+.15||this.th.water&&this.height(z.x,z.z)<this.lo-4)continue;const y=abs(d)<t.half+t.run+1?min(z.y-.05,this.height(z.x,z.z)+.6):this.height(z.x,z.z);o.position.set(z.x,y-.05,z.z);o.rotation.y=R()*6;o.scale.setScalar((abs(d)<W?.32:.5)+R()*(abs(d)<W?.35:.8));o.updateMatrix();im.setMatrixAt(q,o.matrix);const fl=this.th.shrub>.3&&this.n(z.x*.09,z.z*.09)>.6&&R()<.6;im.setColorAt(q++,fl?col.set([0xc77f9c,0xd9a0b4,0xe0c24a,0xb890c8][floor(this.n(z.x*.02+9,z.z*.02)*4)%4]).multiplyScalar(1.1+R()*.5):col.copy(A).lerp(B,R()).multiplyScalar(1.5+R()*.7))}im.count=q;im.receiveShadow=true;im.computeBoundingSphere();this.chunk(im,t.x[a],t.z[a],-90)}}
    if((S.fall==='leaf'||S.fall==='petal')&&S.rate>.25){const g=new T.PlaneGeometry(.13,.15);g.rotateX(-PI/2);const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.8});for(let a=0;a<t.n;a+=12){const cnt=floor(210*S.rate*min(1.3,k)),im=new T.InstancedMesh(g,m,cnt);for(let i=0;i<cnt;i++){const s=(a+R()*12)*t.ds,e=R()<.72?t.half*(.7+R()*.5):t.half*R(),z=place(t,s,e*(R()<.5?-1:1));o.position.set(z.x,z.y+.02+R()*.015,z.z);o.rotation.set((R()-.5)*.5,R()*6,(R()-.5)*.5);o.scale.setScalar(.6+R()*.8);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,col.set(S.petal[floor(R()*S.petal.length)]))}im.receiveShadow=true;im.computeBoundingSphere();this.chunk(im,t.x[a],t.z[a],-85)}}
  }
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
    this.roadMat=this.tarmac()
    const line=t.line;this.roadMesh=this.ribbon(cross,this.roadMat,{colour:(i,n)=>{const k=circuit?1-.36*Math.exp(-(((n-line[i])/1.7)**2)):1-.1*Math.exp(-(((abs(n)-W*.5)/.8)**2)),v=k*(.93+.14*this.n(i*.13,n*.4));return [v,v,v]}})
    // Verge: grass, gravel, dirt or walkway out to the barrier.
    const vt={tokyo:0x55585c,city:0x8a8780,azur:0x9a9488,salt:0xe8e4da,ladakh:0xa08c6e}[d.theme]||(d.type==='road'?0x6f6348:th.ground[0]),k0=(S=>{const c=C(vt);if(S.snow)c.lerp(C(0xe4ebef),.92);else if(S.ground&&!this.isDeck&&d.type!=='street'&&!this.th.flat)c.lerp(C(S.ground[0]),S.mix*.6);return c})(this.season),k1=this.season.snow?k0.clone():C(d.theme==='tokyo'?vt:d.type==='road'?vt:0xb7a47a)
    const verge=new T.MeshStandardMaterial({vertexColors:true,roughness:.96-.3*this.season.wet,normalMap:texture('grass-n'),normalScale:new T.Vector2(.6,.6)}),col=(i,n)=>{const gravel=circuit&&t.run>4&&abs(t.k[t.at(i+6)])>1/260&&abs(n)>W+2&&abs(n)<W+t.run?1:0,k=k0.clone().lerp(k1,gravel).multiplyScalar(.85+.3*this.n(i*.6,n));return [k.r,k.g,k.b]}
    if(d.type==='road'&&!this.season.snow&&th.shrub)verge.onBeforeCompile=s=>{s.uniforms.dt={value:texture('dirt',{srgb:true})};s.uniforms.tf={value:texture('turf',{srgb:true})};s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');s.fragmentShader='varying vec3 vW;uniform sampler2D dt,tf;\n'+s.fragmentShader.replace('#include <color_fragment>','vec3 a=texture2D(dt,vW.xz*.4).rgb*1.35;vec3 b=texture2D(tf,vW.xz*.45).rgb*1.5;float m=smoothstep(.5,.8,texture2D(dt,vW.xz*.037).g*3.+texture2D(dt,vW.xz*.21).g*1.2);diffuseColor.rgb=mix(b,a,m)*(.6+vColor.g*2.2);')};verge.customProgramCacheKey=()=>'verge'+(d.type==='road'&&!this.season.snow&&!!th.shrub)
    const out=W+(this.land.roam?min(t.run,1.4):t.run)+(this.isDeck?.35:1),sk=this.isDeck?0:this.land.roam?2.6:5.5
    for(const s of [1,-1]){const a=[[W,-.012],[W+(out-W)*.35,-.03],[W+(out-W)*.7,-.05],[out,-.07],[out+sk,this.isDeck?-1.6:this.land.roam?-1.1:-3.4]].map(([n,h])=>[n*s,h]);if(s>0)a.reverse();this.ribbon(a,verge,{colour:col})}
    if(this.isDeck){this.ribbon([[-out,-1.6],[out,-1.6]],new T.MeshStandardMaterial({color:0x3a3d42,roughness:.9}));const b=new Batch(),cc=C(0x5a5e63);for(let i=0;i<t.n;i+=11){const g=this.height(t.x[i],t.z[i]);b.box(t.x[i],g-1,t.z[i],2.4,t.y[i]-g-.4,2.4,t.yaw[i],cc);b.box(t.x[i],t.y[i]-2.9,t.z[i],W*1.7,1.4,2.2,t.yaw[i],cc)}this.g.add(b.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.9})))}
    if(circuit){const kt=tex(canvas(8,64,(g)=>{g.fillStyle='#d8261c';g.fillRect(0,0,8,32);g.fillStyle='#f0eee8';g.fillRect(0,32,8,32)})),km=new T.MeshStandardMaterial({map:kt,roughness:.6}),no=i=>max(abs(t.k[t.at(i-3)]),abs(t.k[i]),abs(t.k[t.at(i+3)]))<1/230
      for(const s of [1,-1]){const a=[[W-.05,.012],[W+.5,.05],[W+1,-.005]].map(([n,h])=>[n*s,h]);if(s>0)a.reverse();this.ribbon(a,km,{vs:4,skip:no})}}
    this.lines()
  }
  // Road surface: aggregate detail, puddles, snow tracks and, where it is wet,
  // a mirrored view of the scene blurred by the roughness of the tarmac.
  tarmac(){
    const t=this.t,d=t.def,S=this.season,m=new T.MeshStandardMaterial({map:roadTexture(t,this.R),vertexColors:true,roughness:.88,normalMap:texture('asphalt-n'),normalScale:new T.Vector2(.42,.42)}),u=this.u,pd=new T.DataTexture(puddles(),64,256,T.RedFormat);pd.wrapS=T.ClampToEdgeWrapping;pd.wrapT=T.RepeatWrapping;pd.magFilter=pd.minFilter=T.LinearFilter;pd.unpackAlignment=1;pd.needsUpdate=true;this.pd=pd
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uPud:{value:pd},uDet:{value:texture('asphalt')},uDirt:{value:texture('dirt',{srgb:true})},uGrime:{value:this.th.shrub&&d.type==='road'?1:d.type==='road'?.45:.12},uWet:u.wet,uTime:u.time,uRain:u.rain,uSnow:u.snow,uMir:u.mirror,uMirOn:u.mirrorOn,uRes:u.res,uW:{value:d.width}});s.vertexShader='varying vec3 vWr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWr=position;')
      s.fragmentShader='varying vec3 vWr;uniform sampler2D uPud,uDet,uMir,uDirt;uniform float uGrime,uWet,uTime,uRain,uSnow,uMirOn,uW;uniform vec2 uRes;float gPud=0.,gSnow=0.,gDmp=0.;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 du=vec2(vMapUv.x*uW,vMapUv.y*16.);float de=mix(texture2D(uDet,du*1.15).r,texture2D(uDet,du*.13).g,.3);float ed=uW*.5-abs(vMapUv.x-.5)*uW;float lo=texture2D(uDirt,du*.021).g*2.6+texture2D(uDirt,du*.0053+.3).g*2.6;float ag=dot(texture2D(uDirt,du*.9).rgb,vec3(1.8))+dot(texture2D(uDirt,du*2.7).rgb,vec3(1.1));
        float mk=smoothstep(.28,.45,diffuseColor.r);vec3 tarc=vec3(.093,.09,.085)*(.42+ag*1.15)*(.72+lo*.55)*(.9+.2*de);float wear=smoothstep(.1,.34,ag*.5+lo*.18);diffuseColor.rgb=mix(tarc*mix(1.,diffuseColor.g*9.,.35),diffuseColor.rgb*(.62+.4*de)*vec3(1.,.985,.94),mk*mix(1.,wear*.85+.1,min(1.,uGrime+.3)));
        float gr=uGrime*(1.-smoothstep(.0,.95,ed-(lo-.55)*.9+ag*.12));diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uDirt,du*.55).rgb*vec3(1.25,1.2,1.05),gr*.85);
        float pu=texture2D(uPud,vec2(vMapUv.x,vMapUv.y*.125)).r;gPud=smoothstep(.34,.52,pu*(.3+uWet)+(lo-.62)*.5-ag*.1)*smoothstep(.1,.42,uWet);gDmp=clamp(uWet*(.25+1.2*smoothstep(.35,.85,lo+pu*.35)),0.,1.);
        diffuseColor.rgb*=mix(1.,.5,gDmp)*mix(1.,.5,gPud);
        if(uSnow>0.){float ex=abs(vMapUv.x-.5)*uW;float lane=min(abs(ex-uW*.25+.75),abs(ex-uW*.25-.75));gSnow=clamp(smoothstep(.25,.62,lane)*(.45+.7*texture2D(uDet,du*.09).r)+smoothstep(uW*.5-1.1,uW*.5-.2,ex),0.,1.)*uSnow;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.87,.91),gSnow*.93);}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.93-.12*de,.33,gDmp),.03,gPud);roughnessFactor=mix(roughnessFactor,.85,gSnow);')
      .replace('#include <normal_fragment_maps>',`vec3 mapN=texture2D(normalMap,du*1.15).xyz*2.-1.;mapN.xy*=normalScale*(1.-gPud)*mix(1.,.45,gDmp);
        if(uRain>0.&&gPud+uWet>.5){vec2 q=du*2.6;vec2 c=floor(q);float hh=fract(sin(dot(c,vec2(12.99,78.23)))*43758.5);float tt=fract(uTime*1.25+hh);vec2 cc=fract(q)-.5-(vec2(hh,fract(hh*7.))-.5)*.5;float r=length(cc);float w=sin((r-tt*.5)*60.)*exp(-abs(r-tt*.5)*22.)*(1.-tt);mapN.xy+=normalize(cc+1e-4)*w*.35*uRain*(.3+gPud);}
        normal=normalize(tbn*normalize(mapN));`)
      .replace('#include <opaque_fragment>',`if(uMirOn>.5&&uWet>.05){vec2 su=gl_FragCoord.xy/uRes;vec3 vn=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec2 di=(normal.xy-vn.xy)*vec2(.16,.3);float lod=mix(3.6,0.,gPud);vec3 rf=vec3(0.);for(int i=0;i<4;i++){float o=(float(i)-1.5)*mix(.018,.0,gPud);rf+=textureLod(uMir,clamp(vec2(1.-su.x,su.y)+di*vec2(-1.,1.)+vec2(0.,o),.002,.998),lod).rgb;}rf*=.25;
        float fr=.045+.955*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),5.);float am=fr*mix(gDmp*.6,1.,gPud)*(1.-gSnow);outgoingLight=mix(outgoingLight,rf,clamp(am,0.,.92));}
        #include <opaque_fragment>`)}
    m.customProgramCacheKey=()=>'tar';return m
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
    ni.setAttribute('color',new T.Float32BufferAttribute(c,3));const stoneM=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});stoneM.onBeforeCompile=s=>{s.uniforms.dt={value:texture('dirt',{srgb:true})};s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position+instanceMatrix[3].xyz*.37;');s.fragmentShader='varying vec3 vO;uniform sampler2D dt;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec2 q=vec2(vO.x+vO.z,vO.y);float g=texture2D(dt,q*.33).g*2.+texture2D(dt,q*.11+.3).g*2.6;diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.86,.84,.78),vec3(.12,.1,.075),smoothstep(.36,.02,g)*.6);diffuseColor.rgb*=.8+.24*g;')};for(const s of [1,-1])this.along(ni,stoneM,1,()=>[(W+.25)*s,.22],true)
  }
  // A weathered kerb under the banks, and warning signs before bends.
  verges(){
    const t=this.t,d=t.def,L=this.land,W=t.half,m=new T.MeshStandardMaterial({map:texture('cliff',{srgb:true}),normalMap:texture('cliff-n'),roughness:.92-.3*this.u.wet.value,color:0xffffff});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec3 kt=texture2D(map,vec2(vMapUv.x*.12,vMapUv.y*.9)).rgb;float jn=smoothstep(.0,.03,abs(fract(vMapUv.y*2.)-.5)-.01);diffuseColor.rgb=mix(vec3(.2,.19,.175),vec3(.44,.42,.38),clamp(dot(kt,vec3(1.6))-.15,0.,1.))*(.45+.55*jn);')};m.customProgramCacheKey=()=>'kerb'
    if(!this.season.snow)for(const s of [1,-1]){const a=[[W+.02,-.02],[W+.03,.13],[W+.07,.16],[W+.27,.16],[W+.3,-.06]].map(([n,h])=>[n*s,h]);if(s>0)a.reverse();this.ribbon(a,m,{vs:1.6,skip:i=>L.open[i]>.5?L.out[i]===s:this.n(i*.011+s*7,3.3)<.52})}
    const india=d.place.includes('India'),pic=(g,x,kind)=>{g.save();g.translate(x,0);g.lineJoin='round';if(kind<3){g.beginPath();g.moveTo(128,16);g.lineTo(244,222);g.lineTo(12,222);g.closePath();g.fillStyle='#f4f2ec';g.fill();g.lineWidth=26;g.strokeStyle='#c62318';g.stroke();g.strokeStyle='#141414';g.lineWidth=17;g.lineCap='round';g.beginPath();if(kind===0){g.moveTo(118,196);g.quadraticCurveTo(112,140,150,112)}else if(kind===1){g.moveTo(138,196);g.quadraticCurveTo(144,140,106,112)}else{g.moveTo(118,200);g.bezierCurveTo(92,170,164,158,140,128);g.lineTo(128,108)}g.stroke()}else{g.beginPath();g.arc(128,128,108,0,7);g.fillStyle='#f4f2ec';g.fill();g.lineWidth=26;g.strokeStyle='#c62318';g.stroke();g.fillStyle='#141414';g.font='800 104px Overpass Variable, Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(kind===3?'40':'60',128,138)}g.restore()}
    const at=tex(canvas(1280,256,g=>{for(let i=0;i<5;i++)pic(g,i*256,i)})),b=new Batch(),post=new Batch(),wh=C(0xffffff),gy=C(0x8d9296);let last=-1e3;const side=this.th.side
    for(let q=0;q<t.corners.length;q++){const c=t.corners[q];if(c.r>85||(c.a*t.ds)-last<95)continue;const s=c.a*t.ds-48;if(s<30)continue;last=c.a*t.ds;const nx=t.corners[q+1],k=nx&&nx.a-c.b<14&&nx.dir!==c.dir?2:c.dir>0?1:0;for(const [S,K] of [[s,k],[s-22,c.r<34?3:4]]){if(S<20)continue;const n=side*(W+t.run+.75),p=place(t,S,n),y=max(p.y-.1,this.height(p.x,p.z)),rx=cos(p.yaw),rz=-sin(p.yaw),bk=[-sin(p.yaw)*.05,-cos(p.yaw)*.05],Q=(o,h)=>[p.x+rx*o+bk[0],y+h,p.z+rz*o+bk[1]];post.box(p.x,y-.3,p.z,.07,2.75,.07,p.yaw,gy);b.quad(Q(.43,1.75),Q(-.43,1.75),Q(-.43,2.61),Q(.43,2.61),wh,[K/5,0,(K+1)/5,1])}}
    if(b.p.length){this.g.add(b.mesh(new T.MeshStandardMaterial({map:at,alphaTest:.5,roughness:.5,side:T.DoubleSide})));const pm=post.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.6}));pm.castShadow=true;this.g.add(pm)}void india
  }
  along(geo,mat,step,f,cast){const t=this.t,per=60;for(let a=0;a<t.n;a+=per){const list=[];for(let i=a;i<min(t.n,a+per);i+=step){const q=f(i);if(q)list.push([i,q])}if(!list.length)continue;const m=new T.InstancedMesh(geo,mat,list.length),o=new T.Object3D();o.rotation.order='YXZ';list.forEach(([i,[n,h,s=1,ry=0]],k)=>{o.position.set(t.x[i]+cos(t.yaw[i])*n,t.y[i]-n*t.bank[i]+h,t.z[i]-sin(t.yaw[i])*n);o.rotation.set(-Math.atan(t.g[i]),t.yaw[i]+ry,0);o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(k,o.matrix)});m.computeBoundingSphere();m.castShadow=!!cast;m.receiveShadow=true;this.chunk(m,t.x[a],t.z[a],420)}}
  chunk(m,x,z,far){m.userData.at=[x,z,far];this.chunks.push(m);this.g.add(m)}
  props(){
    const t=this.t,d=t.def,th=this.th,R=this.R,W=t.half+t.run,circuit=['circuit','street','endurance'].includes(d.type)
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
    if(d.type==='road'&&th.shrub&&!this.land.dem)this.verges()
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
    const t=this.t,R=this.R,th=this.th,W=t.half+t.run,kind=th.build,[map,em]=faceTex(R,kind==='tower'?'tower':'block'),mat=new T.MeshStandardMaterial({map,emissiveMap:em,emissive:0xffffff,emissiveIntensity:0,vertexColors:true,roughness:.55});this.nightMats.push([mat,kind==='tower'?.95:.9])
    const cols=kind==='tower'?[0x6c747c,0x4f565e,0x868b90,0x5b5550,0x3f4852]:kind==='riviera'?[0xe9d3a8,0xe6b893,0xf0e4cc,0xd99a7a,0xe8dcc0]:[0xd9cdb8,0xc9b79a,0xb9c0c4,0xd8c0a4,0xa9b4b0],cells=new Map()
    const neon=[0xff3b5c,0x2ee6ff,0xffb52e,0x7dff6a,0xff6ae0];const sign=new Map()
    for(const o of this.land.buildings){const {x,y,z,w,h,l,yaw,side,q}=o,key=floor(x/300)+','+floor(z/300);if(!cells.has(key)){cells.set(key,new Batch());sign.set(key,new Batch())}
      const col=C(cols[floor(q[0]*5)],.8+q[1]*.35);cells.get(key).box(x,y-2,z,w,h+2,l,yaw,col,26,floor(q[2]*8)/8);if(kind!=='tower'&&q[3]<.6)cells.get(key).box(x,y+h,z,w*.4,2.2,l*.4,yaw,col,400)
      if(kind==='tower'){cells.get(key).box(x,y+h,z,w*.55,2.6+q[1]*5,l*.45,yaw,col.clone().multiplyScalar(.6),400);if(q[3]<.5){const c=C(neon[floor(q[4]*5)]),e=side>0?-1:1;sign.get(key).box(x+cos(yaw)*e*(w/2+.35),y+min(h*.55,o.road-y+6+q[0]*12),z-sin(yaw)*e*(w/2+.35),.4,3+q[1]*8,1.4+q[2]*3,yaw,c)}}}
    const nm=new T.MeshBasicMaterial({vertexColors:true,toneMapped:true});for(const [k,b] of cells){const m=b.mesh(mat);m.receiveShadow=true;m.castShadow=kind!=='tower';m.geometry.computeBoundingSphere();const c=m.geometry.boundingSphere.center;this.chunk(m,c.x,c.z,1500);const s=sign.get(k);if(s.p.length)this.chunk(s.mesh(nm),c.x,c.z,1100)}
  }
  lamps(){
    const t=this.t,W=t.half+t.run,st=max(4,Math.round(this.th.lamps/t.ds)),b=new Batch(),hb=new Batch(),dk=C(0x5b6066),wt=C(0xffffff),pool=[];for(let i=2,k=0;i<t.n;i+=st,k++){const s=k%2?1:-1,p=place(t,i*t.ds,s*(W+.7)),ix=-s*cos(p.yaw),iz=s*sin(p.yaw);b.box(p.x,p.y-.4,p.z,.16,8.6,.16,p.yaw,dk);b.box(p.x+ix*1.3,p.y+8.1,p.z+iz*1.3,2.8,.1,.12,p.yaw,dk);hb.box(p.x+ix*2.4,p.y+7.98,p.z+iz*2.4,.9,.1,.3,p.yaw,wt);pool.push(place(t,i*t.ds,s*(W+.7-3.4)))}
    this.g.add(b.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.6})));const col=this.t.def.theme==='tokyo'?0xffd9a0:0xffe6c0,hm=new T.MeshStandardMaterial({color:0x888888,emissive:col,emissiveIntensity:0});this.g.add(hb.mesh(hm));this.nightMats.push([hm,9])
    const gl=tex(canvas(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)})),pm=new T.MeshBasicMaterial({map:gl,color:col,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),im=new T.InstancedMesh(new T.PlaneGeometry(1,1),pm,pool.length),o=new T.Object3D();o.rotation.order='YXZ';pool.forEach((p,i)=>{o.position.set(p.x,p.y+.04,p.z);o.rotation.set(-PI/2-Math.atan(p.g),p.yaw,0);o.scale.set(min(17,t.half*2.2),26,1);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.frustumCulled=false;this.g.add(im);this.pool=pm
  }
  sky(){
    this.skyU={top:{value:new T.Color()},hor:{value:new T.Color()},sun:{value:new T.Vector3(0,1,0)},glow:{value:new T.Color()},night:{value:0},cloud:{value:this.season.id==='clear'?(this.t.def.theme==='nilgiri'||this.t.def.theme==='ghat'?.62:.46):this.season.cloud},time:{value:0},city:{value:this.isDeck?1:0}}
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
    this.sun=new T.DirectionalLight(0xffffff,3);this.sun.castShadow=true;const s=this.sun.shadow;s.mapSize.set(this.q.shadow,this.q.shadow);const e=this.q.reach;Object.assign(s.camera,{left:-e,right:e,top:e,bottom:-e,near:10,far:520});s.bias=-.0003;s.normalBias=.12;s.intensity=.92
    this.hemi=new T.HemisphereLight(0xbfd4ff,0x55503f,1);this.g.add(this.sun,this.sun.target,this.hemi);this.scene.fog=new T.FogExp2(0xffffff,this.th.fog*this.season.fog);this.dir=new T.Vector3(0,1,0)
  }
  // Set the scene to a clock time in seconds.
  setTime(sec,force){
    const a=(sec/86400-.25)*2*PI,h=sin(a);if(!force&&this.last!==undefined&&abs(this.last-sec)<240)return false;this.last=sec
    const day=smooth(-.04,.42,h),dusk=smooth(-.24,.04,h)*(1-smooth(.1,.5,h)),night=1-smooth(-.16,.1,h),u=this.skyU,az=this.t.id==='sarre'?.7:.9
    const dirv=new T.Vector3(cos(a)*.86,h,.52*az).normalize();u.sun.value.copy(dirv)
    const salt=this.th.flat;u.top.value.set(0x05080f).lerp(C(0x4a5468),dusk).lerp(C(this.th.snow?0x1f5fb8:0x2f6fc0),day);u.hor.value.set(0x10151f).lerp(C(0xe8a468),dusk*.9).lerp(C(this.th.low?0xd9cba8:salt?0xdfe6ea:0xbfd3e2),day);u.glow.value.set(0xff8a3c).lerp(C(0xfff0d0),day).multiplyScalar(mix(.9,.5,day));u.night.value=night;const S=this.season,grey=S.haze?(S.fog>1.8?.8:.45):0;if(S.sky)u.top.value.lerp(C(S.sky).multiplyScalar(mix(.05,1,day)),.75*max(day,.1));if(grey){const z=C(S.haze).multiplyScalar(mix(.035,1,max(day,dusk*.45)));u.hor.value.lerp(z,grey);if(S.rain||S.fog>3)u.top.value.lerp(z,.45)}u.glow.value.multiplyScalar(S.rain?.12:S.fog>3?.3:1)
    // Below the horizon the same lamp becomes moonlight.
    const moon=night>.7;this.dir.copy(moon?new T.Vector3(-.4,.75,.35).normalize():dirv);if(this.dir.y<.07)this.dir.y=.07,this.dir.normalize()
    this.sun.color.set(moon?0x9db8e8:0xff9a55).lerp(C(0xffe7c6),moon?0:smooth(.05,.5,h));this.sun.intensity=(moon?.38:mix(.05,4.6,smooth(-.05,.34,h)))*this.season.sun
    this.hemi.color.copy(u.top.value).lerp(u.hor.value,.55).lerp(C(0xffffff),.15);this.hemi.groundColor.copy(C(this.th.ground[0])).multiplyScalar(mix(.25,.7,day));this.hemi.intensity=(mix(1.1,.95,day)+(1-min(1,this.season.sun))*1.5*day)+(this.isDeck?3.2*night:.4*night);this.sky0=this.hemi.intensity
    this.scene.fog.color.copy(u.hor.value).lerp(u.top.value,.16);if(this.isDeck)this.scene.fog.color.lerp(C(0x2a2530),night*.6);this.airU.value.copy(this.scene.fog.color).lerp(u.glow.value,.08*(1-night));this.night=night;this.fallMat?.uniforms.light.value.setScalar(mix(.1,1,day))
    for(const [m,k] of this.nightMats)m.emissiveIntensity=k*smooth(.15,.7,night+dusk*.5);if(this.pool)this.pool.opacity=.2*smooth(.2,.8,night+dusk*.35);this.weather.light(mix(.09,1,day))
    return true
  }
  update(eye,focus,dt,vel){
    this.skyU.time.value+=dt;this.u.time.value+=dt;this.weather.update(eye,dt,vel);this.flora?.update(eye);const s=this.sun,g=this.q.reach*2/s.shadow.mapSize.x*4;s.target.position.set(Math.round(focus.x/g)*g,focus.y,Math.round(focus.z/g)*g);s.position.copy(s.target.position).addScaledVector(this.dir,240)
    if((this.tick=(this.tick||0)+1)%8===1)for(const m of this.chunks){const [x,z,f,l=0]=m.userData.at,d=hypot(x-eye.x,z-eye.z);m.visible=f<0?d<-f:l<0?d<-l+40:l>0?d>=l+40&&d<f+200:d<f+200}
  }
  dispose(){this.dead=true;this.pd?.dispose();this.g.traverse(o=>{if(o.isMesh||o.isPoints){o.geometry.dispose();for(const m of [].concat(o.material)){if(m.map?.isCanvasTexture)m.map.dispose();if(m.emissiveMap?.isCanvasTexture)m.emissiveMap.dispose();m.dispose()}if(o.isInstancedMesh)o.dispose()}});this.scene.remove(this.g);this.sun.shadow.map?.dispose()}
}
