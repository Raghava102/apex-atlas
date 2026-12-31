// Everything beyond the driveable land: wooded foothills, mountain ranges,
// lakeside villages and boats.
import * as T from 'three'
import {texture} from './assets.js'
import {fbm} from '../sim/terrain.js'
import {rng,seedOf,smooth,mix,clamp} from '../sim/track.js'
const {sin,cos,PI,abs,max,min,hypot,floor}=Math,C=x=>new T.Color(x)
export function vista(w){
  const th=w.th,v=th.vista;if(!v)return;const S=w.season,cx=w.x0+w.nx*w.cell/2,cz=w.z0+w.nz*w.cell/2,rx=w.nx*w.cell/2,rz=w.nz*w.cell/2,n=w.n,lo=w.lo,q=w.q.detail,R=rng(seedOf(w.t.id)+5),lake=!!th.water
  // Rounded-rectangle ring that hugs the land, k = 1 at its edge.
  const at=(a,k)=>{const c=cos(a),s=sin(a),r=1/max(abs(c)/rx,abs(s)/rz),e=mix(r,hypot(rx,rz)*.92,.45);return [cx+c*e*k,cz+s*e*k]}
  // The lake side opens wide, so mountains there start further off and lower.
  const open=a=>lake?smooth(.15,.8,sin(a)):0
  const ridge=(x,z,f)=>{let s=0,A=.5,g=1;for(let i=0;i<5;i++){let r=1-abs(2*n(x*f+i*17,z*f+i*9)-1);r*=r;s+=r*A*g;g=clamp(r*1.6,0,1);f*=2.07;A*=.5}return s}
  const ring=(K0,K1,NR,NA,hgt)=>{const p=[],ix=[],N=NA+1;for(let j=0;j<=NR;j++){const t=j/NR;for(let i=0;i<=NA;i++){const a=i/NA*2*PI,o=open(a),k=mix(K0,K1,t)+o*.75,[x,z]=at(a,k);p.push(x,lo+hgt(x,z,t,o,a),z)}}for(let j=0;j<NR;j++)for(let i=0;i<NA;i++){const a=j*N+i;ix.push(a,a+1,a+N,a+1,a+N+1,a+N)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g}
  const D=[1,1.5,2][q]??1.5,foot=(x,z,t,o)=>{const b=smooth(0,.3,t)*(1-smooth(.75,1,t)*.5);return mix(lake?-9:-6,(v.foot||150)*(.25+1.1*fbm(n,x*.0014+9,z*.0014+4))*mix(1,.8,o),b)+b*18*fbm(n,x*.012,z*.012)}
  const peak=(x,z,t,o)=>{const b=smooth(0,.55,t)*(1-smooth(.8,1,t)*.65);const w1=x+130*(n(x*.0021,z*.0021+40)-.5),w2=z+130*(n(x*.0021+70,z*.0021)-.5),r=ridge(w1+300,w2+80,.00052);return -30+b*v.peak*(.24+1.02*r+.2*ridge(w1+40,w2,.0021)*(.35+r)+.05*ridge(x,z,.0085)*(.4+r))*mix(1,.92,o)}
  const mat=(snowAt,wood)=>{const m=new T.MeshLambertMaterial({side:T.DoubleSide,fog:false}),g=C(th.ground[0]),u={ck:{value:texture('cliff',{srgb:true})},tf:{value:texture('turf',{srgb:true})},snowAt:{value:S.snow?-1e4:snowAt},base:{value:lo},wood:{value:wood},air:w.airU,rk:{value:C(th.look?.rk??0x8a867e).lerp(C(0x7c7f86),th.look?.bare>.5?0:.75)},rk2:{value:C(th.look?.rk2??th.look?.rk??0x8a867e).lerp(C(0x7c7f86),th.look?.bare>.5?0:.75)},green:{value:S.leaf&&['maple','blossom'].includes(S.tex)?C(S.leaf[1]).lerp(C(0x33502a),.55):g.clone().lerp(C(0x2c4a26),.6)}}
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='varying vec3 vW,vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vN=normal;');s.fragmentShader='varying vec3 vW,vN;uniform sampler2D ck,tf;uniform float snowAt,base,wood;uniform vec3 air,green,rk,rk2;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 N=normalize(vN);if(N.y<0.)N=-N;vec2 q=abs(N.x)>abs(N.z)?vW.zy:vW.xy;float up=vW.y-base;
      float r1=texture2D(ck,q*.0042).g,r2=texture2D(ck,q*.017).g,r3=texture2D(ck,vW.xz*.0016).g,cr=texture2D(tf,vW.xz*.021).g,c2=texture2D(ck,vW.xz*.05).g;
      vec3 rock=mix(vec3(.17,.165,.16),vec3(.36,.34,.32),clamp(r1*2.2+r2*1.4+r3-.25,0.,1.));
      rock=mix(rock,mix(rk,rk2,smoothstep(.2,.45,r3))*(.18+dot(rock,vec3(.33))*2.1),.7);vec3 trees=green*(.18+cr*3.2+c2*.9);float st=N.y+(r1-.25)*.7;
      rock=mix(rock,rock*vec3(1.08,.98,.88),smoothstep(.25,.6,r3))*(.62+.9*texture2D(ck,q*.043).g);
      vec3 c=mix(rock,trees,wood*smoothstep(.52,.74,st)*(1.-smoothstep(snowAt*.35,snowAt*.75,up)));
      float sn=smoothstep(snowAt-90.,snowAt+130.,up+(r1-.3)*340.+(r3-.3)*260.)*smoothstep(.34,.62,N.y+(r2-.25)*.6);c=mix(c,vec3(.82,.86,.91),sn);diffuseColor.rgb=c;`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 W=normalize(vN);if(W.y<0.)W=-W;vec2 a=abs(W.x)>abs(W.z)?vW.zy:vW.xy;float far=length(vW.xz-cameraPosition.xz);
      #define HH(o) (texture2D(ck,(a+o)*.0042).g*26.+texture2D(ck,(a+o)*.0137).g*9.+texture2D(ck,(a+o)*.05).g*2.4)
      float h0=HH(vec2(0.)),st=4.+far*.0016;vec2 g=vec2(HH(vec2(st,0.))-h0,HH(vec2(0.,st))-h0)/st*1.15*(1.-.55*smoothstep(.75,.97,W.y));vec3 tx=abs(W.x)>abs(W.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);W=normalize(W-tx*g.x-vec3(0.,1.,0.)*g.y);normal=normalize((viewMatrix*vec4(W,0.)).xyz);}`).replace('#include <opaque_fragment>',`float ds=length(vW.xz-cameraPosition.xz);float hz=(1.-exp(-ds*.00016))*mix(1.,.42,smoothstep(0.,700.,vW.y-base));float valley=.62*exp(-max(0.,vW.y-base)/62.)*smoothstep(300.,1500.,ds);outgoingLight=mix(outgoingLight,air,clamp(hz+valley,0.,.96)*AIRK);
      #include <opaque_fragment>`).replace('AIRK',S.fog>1.8||S.rain?'1.':'.88')};m.customProgramCacheKey=()=>'vista'+(S.fog>1.8||S.rain?1:0);return m}
  const add=(g,m)=>{const x=new T.Mesh(g,m);x.frustumCulled=false;x.matrixAutoUpdate=false;w.g.add(x);return x}
  if(S.fog<4){add(ring(lake?1.02:.97,1.62,floor(20*D),floor(210*D),foot),mat(v.snow||9e3,th.look?.wood??1));add(ring(1.45,2.9,floor(44*D),floor(330*D),peak),mat(v.snow||9e3,(th.look?.wood??1)*.9))}
  if(!lake||w.quality<1)return
  // Villages on the far shore: gabled houses climbing from the water.
  const houses=[],hy=(x,z)=>{const a=Math.atan2((z-cz)/rz,(x-cx)/rx);void a;return 0};void hy
  for(let c=0;c<5;c++){const a0=.28+c*.6+R()*.25,cnt=floor(26+R()*30);for(let i=0;i<cnt;i++){const a=a0+(R()-.5)*.24,t=.03+R()**1.8*.24,o=open(a),k=mix(1.02,1.62,t)+o*.75,[x,z]=at(a,k),y=foot(x,z,t,o);if(y<1.5)continue;houses.push([x,lo+y-1.5,z,a,R(),R(),R()])}
    const o=open(a0),[tx,tz]=at(a0,mix(1.02,1.62,.07)+o*.75);houses.push([tx,lo+foot(tx,tz,.07,o)-1,tz,a0,9,R(),R()])}
  const body=new T.BoxGeometry(1,1,1);body.translate(0,.5,0);const rg=new T.CylinderGeometry(.02,.74,1,4,1);rg.rotateY(PI/4);rg.scale(1.06,1,1.06);rg.translate(0,.5,0);const bm=new T.InstancedMesh(body,new T.MeshLambertMaterial(),houses.length),rm=new T.InstancedMesh(rg,new T.MeshLambertMaterial(),houses.length),o=new T.Object3D(),col=C(0),walls=v.white?[0xe9e4d8,0xd8cfbd,0xf0ece2]:[0xd9b98c,0xe3cfa8,0xcf9f78,0xe9dfc9,0xc98d6a],roofs=v.white?[0x4a3a34,0x5f3b2c,0x3b3d42]:[0x9a4a30,0xa8583a,0x7f4230]
  houses.forEach(([x,y,z,a,p,q2,q3],i)=>{const tower=p===9,wd=tower?5:8+p*8,h=tower?26:6+q2*8,l=tower?5:8+q3*9;o.position.set(x,y,z);o.rotation.y=-a+q3*.6;o.scale.set(wd,h,l);o.updateMatrix();bm.setMatrixAt(i,o.matrix);bm.setColorAt(i,col.set(walls[floor(q2*walls.length)]).multiplyScalar(.5+q2*.2));o.position.y=y+h;o.scale.set(wd,tower?9:3.4,l);o.updateMatrix();rm.setMatrixAt(i,o.matrix);rm.setColorAt(i,col.set(roofs[floor(q3*roofs.length)]))});for(const m of [bm,rm]){m.frustumCulled=false;w.g.add(m)}
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute([0,1,0,0,11,0,4.4,1.4,0,0,1,0,0,10,0,-3,1.4,0,-4,0,-1,4.6,0,0,-4,0,1,-4,0,-1,-4,1,0,4.6,0,0,-4,0,1,4.6,0,0,-4,1,0],3));sg.computeVertexNormals();const bt=new T.InstancedMesh(sg,new T.MeshLambertMaterial({color:0xf2f0ea,side:T.DoubleSide,emissive:0x55534e}),14);for(let i=0;i<14;i++){const a=.5+R()*2.1,[x,z]=at(a,1.02+R()*.55);o.position.set(x,lo-5.4,z);o.rotation.y=R()*6;o.scale.setScalar(.8+R()*.7);o.updateMatrix();bt.setMatrixAt(i,o.matrix)}bt.frustumCulled=false;w.g.add(bt)
}
