import * as T from 'three'
import {model,parts} from './assets.js'
const {sin,cos,abs,sqrt,PI,max,min,pow}=Math
const clamp=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
// Smooth curve through [position,value] keys.
function key(k,x){let i=0;while(i<k.length-2&&x>k[i+1][0])i++;const [a,p]=k[i],[b,q]=k[i+1];return p+(q-p)*ss(a,b,x)}
const M={}
function mats(){
  if(M.glass)return M
  const s=(color,roughness,metalness,o)=>new T.MeshStandardMaterial({color,roughness,metalness,...o})
  M.glass=new T.MeshPhysicalMaterial({color:0x0a0e12,roughness:.06,metalness:0,clearcoat:1,envMapIntensity:1.3})
  M.black=s(0x0c0d0f,.62,.1);M.carbon=s(0x17191c,.38,.35);M.tyre=s(0x121212,.88,0);M.rim=s(0x9a9ea4,.28,.9);M.darkrim=s(0x26282c,.35,.8);M.disc=s(0x6a6c70,.35,.9)
  M.chrome=s(0xc9ccd0,.16,1);M.head=s(0xf4f8ff,.15,.1,{emissive:0xdfeaff,emissiveIntensity:.5});M.skin=s(0x1d1f24,.8,0);M.visor=s(0x15110a,.08,.7)
  M.plate=s(0xe8e8e2,.6,0);M.band=s(0xe8c81c,.7,0);M.gold=s(0xb58a3a,.3,.85)
  M.gap=s(0x030303,.95,0);M.seat=s(0x17181b,.85,0);M.lamp=s(0xffffff,.3,0,{emissive:0xf2f7ff,emissiveIntensity:1.2});M.spoke=M.rim;M.cover=new T.MeshPhysicalMaterial({color:0xdfe6ea,roughness:.04,metalness:0,transparent:true,opacity:.22,clearcoat:1,envMapIntensity:1.4});M.window=new T.MeshPhysicalMaterial({color:0x06090c,roughness:.03,metalness:0,transparent:true,opacity:.62,clearcoat:1,envMapIntensity:1.5})
  for(const k in M)M[k].name=k
  return M
}
export function setHeadlights(on){const m=mats();m.head.emissiveIntensity=on?5:.5;m.lamp.emissiveIntensity=on?14:1.2;beam.value=on?9:.7}
export const paint=(hex,cheap)=>cheap?new T.MeshStandardMaterial({color:hex,roughness:.3,metalness:.25}):new T.MeshPhysicalMaterial({color:hex,roughness:.38,metalness:.3,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.1})
// Skin a stack of cross-sections. pick() chooses a material slot per quad.
function skin(rings,pick,materials,cap=0){
  const n=rings.length,m=rings[0].length,pos=[],idx=materials.map(()=>[])
  for(const r of rings)for(const p of r)pos.push(p[0],p[1],p[2])
  for(let i=0;i<n-1;i++)for(let j=0;j<m-1;j++){
    const a=i*m+j,b=a+1,c=a+m,d=c+1,l=idx[pick(i,j)]
    l.push(a,c,b,b,c,d)
  }
  for(const [i,flip] of [[0,0],[n-1,1]]){
    let x=0,y=0,z=0;for(const p of rings[i]){x+=p[0]/m;y+=p[1]/m;z+=p[2]/m}
    const base=pos.length/3;for(const p of rings[i])pos.push(p[0],p[1],p[2]);pos.push(x,y,z);const o=base+m
    for(let j=0;j<m;j++){const a=base+j,b=base+(j+1)%m;flip?idx[cap].push(b,a,o):idx[cap].push(a,b,o)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  const all=[];idx.forEach((l,k)=>{if(l.length){g.addGroup(all.length,l.length,k);for(const v of l)all.push(v)}})
  g.setIndex(all);g.computeVertexNormals()
  const mesh=new T.Mesh(g,materials);mesh.castShadow=true;return mesh
}
const box=(p,mat,w,h,l,x,y,z,rx=0,ry=0,rz=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,l),mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;p.add(m);return m}
const rod=(p,mat,a,b,r,r2=r)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),m=new T.Mesh(new T.CylinderGeometry(r2,r,d.length(),10),mat);m.position.copy(A).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());m.castShadow=true;p.add(m);return m}
const ball=(p,mat,r,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(new T.SphereGeometry(r,20,14),mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;p.add(m);return m}
const wheelCache=new Map()
function wheel(r,w,kind,lod){
  const id=[r,w,kind,lod].join();if(!wheelCache.has(id)){
    const m=mats(),g=new T.Group(),h=w/2,seg=lod?20:36,pr=[[r*.66,-h*.92],[r*.9,-h],[r*.985,-h*.78],[r,-h*.4],[r,h*.4],[r*.985,h*.78],[r*.9,h],[r*.66,h*.92]].map(p=>new T.Vector2(...p))
    const t=new T.Mesh(new T.LatheGeometry(pr,seg),m.tyre);t.rotation.z=PI/2;t.castShadow=true;g.add(t)
    const rm=kind==='f'||kind==='dark'?m.darkrim:kind==='gold'?m.gold:m.rim,rr=r*.67
    const b=new T.Mesh(new T.CylinderGeometry(rr,rr,w*.86,seg,1,true),new T.MeshStandardMaterial({color:0x1b1c1f,roughness:.5,metalness:.6,side:T.DoubleSide}));b.rotation.z=PI/2;g.add(b)
    const lip=new T.Mesh(new T.TorusGeometry(rr*.97,r*.028,8,seg),rm)
    for(const s of [-1,1]){const l=lip.clone();l.rotation.y=PI/2;l.position.x=s*h*.88;g.add(l)}
    const disc=new T.Mesh(new T.CylinderGeometry(rr*.78,rr*.78,.03,seg),m.disc);disc.rotation.z=PI/2;g.add(disc)
    if(kind==='f'){for(const s of [-1,1]){const c=new T.Mesh(new T.CylinderGeometry(rr*.95,rr*.95,.012,seg),m.carbon);c.rotation.z=PI/2;c.position.x=s*h*.8;g.add(c)}}
    else{
      const n=kind==='bike'?6:kind==='gold'?6:kind==='dark'?10:5,geo=new T.BoxGeometry(w*.1,rr*.96,kind==='dark'?r*.09:r*.17)
      for(const s of kind==='bike'?[0]:[-1,1])for(let i=0;i<n;i++){const a=i/n*2*PI,k=new T.Mesh(geo,rm);k.position.set(s*h*.72,cos(a)*rr*.48,sin(a)*rr*.48);k.rotation.x=a;g.add(k)}
      const hub=new T.Mesh(new T.CylinderGeometry(rr*.19,rr*.19,w*.8,12),rm);hub.rotation.z=PI/2;g.add(hub)
    }
    wheelCache.set(id,g)
  }
  return wheelCache.get(id).clone()
}
// Body presets. Keys run nose (0) to tail (1); heights in metres.
//  belt: shoulder line   roof: [screen base, roof front, roof rear, glass end, height]
export const S={
  coupe:{belt:[[0,.56],[.06,.7],[.3,.84],[.7,.9],[.94,.93],[1,.84]],plan:[[0,.76],[.07,.93],[.2,1],[.8,1],[.94,.95],[1,.84]],roof:[.29,.44,.67,.86,1.33],fa:.19,ra:.775,r:.335,wing:'tall',rim:'gold',flare:.045,tail:'round'},
  coupe2:{belt:[[0,.5],[.07,.68],[.3,.82],[.72,.92],[.92,.96],[1,.86]],plan:[[0,.66],[.09,.92],[.22,1],[.55,.95],[.78,1],[.94,.93],[1,.8]],roof:[.33,.47,.6,.85,1.25],fa:.2,ra:.77,r:.335,wing:'hoop',rim:'std',flare:.05,tail:'round'},
  hatch:{belt:[[0,.52],[.04,.7],[.3,.83],[.7,.87],[.95,.9],[1,.8]],plan:[[0,.84],[.05,.96],[.2,1],[.85,1],[.96,.96],[1,.88]],roof:[.3,.42,.68,.93,1.31],fa:.185,ra:.76,r:.3,wing:'lip',rim:'dark',flare:.02,tail:'bar',twoTone:true},
  fastback:{belt:[[0,.44],[.07,.6],[.3,.76],[.72,.84],[.93,.86],[1,.76]],plan:[[0,.68],[.09,.92],[.22,1],[.5,.95],[.78,1],[.94,.92],[1,.76]],roof:[.31,.47,.56,.87,1.21],fa:.2,ra:.77,r:.325,wing:'lip',rim:'std',flare:.05,tail:'bar'},
  hot:{belt:[[0,.62],[.05,.78],[.28,.93],[.7,1],[.95,1.03],[1,.92]],plan:[[0,.82],[.06,.96],[.2,1],[.85,1],[.96,.95],[1,.88]],roof:[.24,.38,.76,.95,1.4],fa:.2,ra:.79,r:.34,wing:'tall',rim:'dark',flare:.04,tail:'bar'},
  wedge:{belt:[[0,.36],[.08,.52],[.24,.73],[.55,.82],[.75,.9],[.95,.93],[1,.86]],plan:[[0,.78],[.08,.95],[.22,1],[.5,.94],[.74,1],[.95,.97],[1,.9]],roof:[.2,.42,.52,.86,1.15],fa:.2,ra:.785,r:.35,wing:'gt',rim:'dark',flare:.05,tail:'y',intake:true,mid:true},
  mid:{belt:[[0,.38],[.08,.55],[.22,.76],[.5,.8],[.74,.92],[.94,.92],[1,.82]],plan:[[0,.7],[.09,.93],[.22,1],[.5,.93],[.74,1],[.94,.95],[1,.84]],roof:[.23,.42,.53,.84,1.17],fa:.205,ra:.785,r:.35,wing:'none',rim:'std',flare:.06,tail:'round',intake:true,mid:true},
  rear:{belt:[[0,.48],[.06,.64],[.2,.86],[.34,.82],[.7,.86],[.88,.86],[1,.7]],plan:[[0,.7],[.08,.9],[.2,.97],[.5,.93],[.8,1],[.93,.95],[1,.78]],roof:[.3,.43,.56,.9,1.28],fa:.2,ra:.785,r:.35,wing:'gt',rim:'dark',flare:.055,tail:'bar'},
  gt:{belt:[[0,.42],[.07,.6],[.25,.82],[.4,.84],[.72,.88],[.93,.92],[1,.82]],plan:[[0,.72],[.08,.93],[.22,1],[.52,.93],[.79,1],[.94,.94],[1,.82]],roof:[.4,.54,.64,.89,1.25],fa:.2,ra:.79,r:.355,wing:'duck',rim:'std',flare:.05,tail:'round'},
  hyper:{belt:[[0,.44],[.07,.62],[.22,.82],[.5,.84],[.75,.96],[.93,.94],[1,.8]],plan:[[0,.66],[.1,.93],[.22,1],[.5,.93],[.75,1],[.94,.94],[1,.82]],roof:[.25,.43,.52,.88,1.21],fa:.2,ra:.785,r:.36,wing:'active',rim:'dark',flare:.055,tail:'bar',intake:true,mid:true,horseshoe:true,twoTone:true},
  aero:{belt:[[0,.3],[.08,.46],[.22,.74],[.45,.7],[.74,.9],[.92,.86],[1,.74]],plan:[[0,.8],[.08,.97],[.2,1],[.45,.84],[.74,1],[.94,.96],[1,.88]],roof:[.2,.4,.5,.84,1.13],fa:.205,ra:.785,r:.35,wing:'high',rim:'dark',flare:.05,tail:'y',intake:true,mid:true,split:true},
  ev:{belt:[[0,.42],[.08,.56],[.22,.76],[.5,.78],[.78,.88],[.95,.88],[1,.78]],plan:[[0,.76],[.09,.95],[.22,1],[.5,.94],[.78,1],[.94,.93],[1,.8]],roof:[.21,.41,.56,.92,1.19],fa:.195,ra:.8,r:.36,wing:'active',rim:'dark',flare:.045,tail:'bar'},
  proto:{belt:[[0,.24],[.06,.4],[.17,.72],[.3,.56],[.55,.6],[.78,.78],[.94,.66],[1,.56]],plan:[[0,.9],[.05,1],[.3,1],[.5,.95],[.74,1],[1,.96]],roof:[.26,.38,.5,.8,1.07],fa:.18,ra:.8,r:.355,wing:'race',rim:'f',flare:.03,tail:'y',cabin:.56,split:true,fin:true,mid:true}
}
function buildCar(v,body,two,lod){
  const m=mats(),s=S[v.style],g=new T.Group(),chassis=new T.Group();g.add(chassis)
  const L=v.long,hw=v.wide/2,yb=v.race?.07:.15,N=lod?56:118,J=lod?10:18,Ra=s.r*1.16,zf=L*(.5-s.fa),zr=L*(.5-s.ra),[x0,x1,x2,x3,H]=s.roof,cab=s.cabin||.74
  const top=(x)=>{const b=key(s.belt,x),h=b+.045*sin(PI*clamp(x,0,1));if(x<=x0||x>=x3)return h;const r=x<x1?ss(0,1,pow((x-x0)/(x1-x0),.82)):x>x2?1-ss(0,1,pow((x-x2)/(x3-x2),1.25)):1;return h+(H+.025*sin(PI*clamp((x-x1)/(x2-x1),0,1))-h)*r}
  const rings=[],info=[]
  for(let i=0;i<=N;i++){
    const x=i/N,z=L*(.5-x),belt=key(s.belt,x);let w=hw*key(s.plan,x)
    for(const c of [zf,zr])w+=s.flare*Math.exp(-(((z-c)/.36)**2))*.5
    w=min(w,hw+.03)
    let bot=yb+(x<.04?(1-x/.04)*.05:x>.95?(x-.95)*2.2:0);for(const c of [zf,zr]){const d=abs(z-c);if(d<Ra)bot=max(bot,s.r+sqrt(Ra*Ra-d*d))}
    bot=min(bot,belt-.05)
    const t=top(x),half=[]
    for(let j=0;j<=J;j++){
      const v0=j/J,yy=bot+(belt-bot)*v0,q=(yy-yb)/(belt-yb),sh=.93+.07*sin(PI*pow(clamp(q,0,1),.75))-.075*pow(clamp(q,0,1),5)
      half.push([w*sh,yy,z])
    }
    const e=w*.925;for(let j=1;j<=J;j++){const q=j/J;const ex=q<.45?e*(.96-(.96-cab)*(q/.45)):e*cab*(1-ss(0,1,(q-.45)/.55)*.35-(q-.45)/.55*.65),k=q<.45?.93*sin(q/.45*PI/2*.92)/sin(PI/2*.92):.93+.07*sin((q-.45)/.55*PI/2)
      half.push([max(0,ex),belt+(t-belt)*k,z])}
    rings.push([...half,...half.slice(0,-1).reverse().map(p=>[-p[0],p[1],p[2]])]);info.push({x,z,belt,t,tall:t-belt})
  }
  const W=2*J,m2=rings[0].length-1
  const pick=(i,j)=>{
    const {x,tall}=info[i],k=j<m2/2?j:m2-1-j
    if(k<J){const q=(k+.5)/J
      if(x<.03)return q<.62?1:0
      if(x>.975)return q<.4?1:0
      if(x>.035&&x<.115&&q>.7&&q<.95)return 3
      if(s.intake&&x>.6&&x<.665&&q>.25&&q<.86)return 1
      if(x>.3&&x<.66&&q<.1)return 1
      if(s.twoTone&&q<.42&&x>.06)return 4
      return 0}
    const q=(k-J+.5)/J
    if(x>x0+.012&&x<x3-.012&&q<.47&&tall>.13){const p=x1+(x2-x1)*.92;return abs(x-p)<.011||q<.05||q>.42?0:2}
    if(q>=.5&&x>x0+.008&&x<x1-.004)return 2
    if(q>=.5&&x>x2+.012&&x<x3-.03)return s.mid&&x>x2+(x3-x2)*.35&&(i%4<2)?1:2
    if(s.twoTone&&s.horseshoe&&x>x1&&q>.4)return 4
    return 0
  }
  void W
  const tone=two||m.black
  const hull=skin(rings,pick,[body,m.black,m.glass,m.head,tone]);hull.userData.hull=true;chassis.add(hull)
  box(chassis,m.black,v.wide*.78,.3,L*.9,0,yb+.13,0).userData.under=true;box(chassis,m.black,v.wide*.72,.34,L*.34,0,yb+.4,-L*.02).userData.under=true
  // Splitter, skirts, diffuser.
  box(chassis,m.carbon,v.wide*.94,.025,.34,0,yb-.01,L*.5-.12);for(const q of [-1,1])box(chassis,m.carbon,.05,.07,L*.42,q*hw*.93,yb+.01,-.02)
  for(let q=-2;q<=2;q++)box(chassis,m.carbon,.02,.17,.36,q*v.wide*.13,yb+.08,-L*.5+.16,.25)
  const fw=v.wide*key(s.plan,0),fz=L*.5+.004,fy=yb+.05+(key(s.belt,0)-yb-.05)*.36
  if(s.horseshoe){const r=new T.Mesh(new T.TorusGeometry(.17,.022,10,30,PI*1.5),m.chrome);r.rotation.z=-PI*.25;r.position.set(0,fy+.05,fz);chassis.add(r);box(chassis,m.black,.26,.24,.012,0,fy+.03,fz-.004)}
  else if(!s.mid)box(chassis,m.black,fw*(s.split?.34:.56),.13,.012,0,fy,fz)
  for(const q of [-1,1])box(chassis,m.black,fw*.2,s.mid?.15:.1,.012,q*fw*.36,fy-.01,fz)
  const tail=new T.MeshStandardMaterial({color:0x5a0606,emissive:0xff1810,emissiveIntensity:.7,roughness:.3}),ty=key(s.belt,1)-.09,tz=-L*.5-.004,tw=v.wide*key(s.plan,1)
  if(s.tail==='bar')box(chassis,tail,tw*.9,.035,.02,0,ty,tz)
  else if(s.tail==='round')for(const q of [-1,1])for(const e of [.42,.29]){const c=new T.Mesh(new T.CylinderGeometry(.062,.062,.03,20),tail);c.rotation.x=PI/2;c.position.set(q*tw*e,ty-.03,tz);chassis.add(c)}
  else for(const q of [-1,1]){box(chassis,tail,.24,.026,.02,q*tw*.33,ty+.01,tz,0,0,q*.25);box(chassis,tail,.026,.12,.02,q*tw*.43,ty-.05,tz)}
  if(!v.race)box(chassis,m.plate,.5,.11,.012,0,ty-.2,tz-.006)
  if(v.curve!=='ev')for(const q of v.style==='rear'||s.mid?[-.09,.09]:[-.55,.55])rod(chassis,m.chrome,[q*(s.mid?1.6:hw*1.0),yb+.14,-L*.5+.15],[q*(s.mid?1.6:hw*1.0),yb+.14,-L*.5-.05],.045)
  // Mirrors.
  const mz=L*(.5-x0-.045),my=key(s.belt,x0+.05)+.09;for(const q of [-1,1]){box(chassis,body,.17,.1,.09,q*(hw*.93+.07),my,mz);box(chassis,m.black,.1,.02,.03,q*hw*.88,my-.05,mz)}
  const deck=key(s.belt,.95)+.03
  const plane=(w,c,y,z,rx=.12,mat=m.carbon)=>box(chassis,mat,w,.026,c,0,y,z,-rx)
  if(s.wing==='tall'){plane(v.wide*.82,.24,H*.98,-L*.5+.2,.1,body);for(const q of [-1,1])box(chassis,body,.03,H*.98-deck,.18,q*v.wide*.33,(H*.98+deck)/2,-L*.5+.2)}
  if(s.wing==='hoop'){plane(v.wide*.86,.22,1.16,-L*.5+.22,.08,body);for(const q of [-1,1])box(chassis,body,.035,1.16-deck+.06,.2,q*v.wide*.42,(1.16+deck)/2-.02,-L*.5+.24,0,0,q*.12)}
  if(s.wing==='lip')plane(v.wide*.78,.14,deck+.02,-L*.5+.1,-.22,body)
  if(s.wing==='duck')plane(v.wide*.74,.2,deck+.03,-L*.5+.12,-.3,body)
  if(s.wing==='gt'||s.wing==='high'||s.wing==='race'){const h=s.wing==='gt'?1.24:s.wing==='high'?1.2:1.06,z=-L*.5+(s.wing==='race'?.08:.16),w=v.wide*(s.wing==='gt'?.88:.96);plane(w,.32,h,z,.14);if(s.wing!=='gt')plane(w,.12,h+.07,z-.18,.5)
    for(const q of [-1,1]){box(chassis,m.carbon,.018,.2,.42,q*w/2,h-.02,z);box(chassis,m.carbon,.022,h-deck+.04,.16,q*.32,(h+deck)/2,z+.05)}}
  if(s.wing==='active')plane(v.wide*.76,.3,deck+.1,-L*.5+.26,.1,body)
  if(s.fin)box(chassis,body,.02,.42,1.35,0,.86,-L*.27)
  if(v.race&&two){for(const q of [-1,1])box(chassis,two,.02,.2,1.5,q*(hw*.955),.36,-.1)}
  const wheels=[],tw2=v.cls==='jdm'?.24:.32,geo=wheel(s.r,tw2,s.rim,lod)
  for(const [z,front] of [[zf,1],[zr,0]])for(const q of [1,-1]){const h=new T.Group(),w=geo.clone();h.add(w);h.position.set(q*(hw-tw2/2-.012),s.r,z);g.add(h);wheels.push({hub:h,spin:w,front:!!front,r:s.r,w:tw2,side:q,kind:s.rim})}
  return {root:g,body:chassis,wheels,tail,eye:[-.36*(v.wide/1.8),H*.86,L*(.5-(x1+.05))],hood:[0,H*.93,L*(.5-x0)],rear:[0,yb+.14,-L*.5]}
}
// Rounded sections for single-seaters and motorcycles: [z,y,halfWidth,halfHeight,power]
function tube(keys,mat,p,n=22,steps=6,pickFn,extra){
  const rings=[]
  for(let i=0;i<keys.length-1;i++)for(let q=0;q<(i===keys.length-2?steps+1:steps);q++){
    const t=q/steps,a=keys[i],b=keys[i+1],k0=keys[max(0,i-1)],k1=keys[min(keys.length-1,i+2)],f=e=>{const p1=a[e]??2,p2=b[e]??2,m0=((p2-(k0[e]??2))/2),m1=(((k1[e]??2)-p1)/2);return (2*t**3-3*t*t+1)*p1+(t**3-2*t*t+t)*m0*.6+(-2*t**3+3*t*t)*p2+(t**3-t*t)*m1*.6}
    const z=a[0]+(b[0]-a[0])*t,y=f(1),w=max(.004,f(2)),h=max(.004,f(3)),e=2/(max(1.6,f(4))),r=[]
    for(let j=0;j<=n;j++){const o=j/n*2*PI-PI/2,c=cos(o),d=sin(o);r.push([Math.sign(c)*pow(abs(c),e)*w+(a[5]||0)*(1-t)+(b[5]||0)*t,y+Math.sign(d)*pow(abs(d),e)*h,z])}
    rings.push(r)
  }
  const mesh=skin(rings,pickFn?(i,j)=>pickFn(i/(rings.length-1),j/n):()=>0,extra?[mat,...extra]:[mat]);p.add(mesh);return mesh
}
function buildFormula(v,body,two,lod){
  const m=mats(),g=new T.Group(),c=new T.Group();g.add(c);const L=v.long,hw=v.wide/2,t=two||m.carbon,zf=L*.5-.95,zr=zf-v.wb*.98,st=lod?4:8,n=lod?14:26
  tube([[L*.5-.1,.2,.09,.045,2.4],[L*.5-.5,.27,.13,.08,2.6],[zf,.37,.17,.13,2.8],[zf-.65,.44,.25,.2,3],[zf-1.2,.43,.33,.24,3.2],[zf-1.75,.44,.36,.28,3],[zr+.75,.46,.31,.3,2.6],[zr+.2,.42,.2,.22,2.4],[zr-.45,.38,.1,.12,2.2]],body,c,n,st,(a,b)=>b>.4&&b<.6&&a<.42?1:0,[t])
  // Airbox and engine cover.
  tube([[zf-1.72,.78,.1,.14,2.4],[zf-1.95,.79,.13,.16,2.4],[zf-2.4,.68,.12,.2,2.2],[zr+.2,.55,.05,.16,2],[zr-.2,.47,.03,.08,2]],body,c,n,st,(a)=>a<.03?1:0,[m.black])
  for(const q of [-1,1])tube([[zf-1.12,.42,.02,.1,3,q*.42],[zf-1.2,.4,.2,.18,3.4,q*.5],[zf-1.7,.38,.24,.2,3.2,q*.48],[zr+.85,.32,.18,.15,2.8,q*.34],[zr+.3,.26,.06,.08,2.4,q*.2]],body,c,n,st,(a,b)=>a<.05?1:b<.25||b>.95?2:0,[m.black,t])
  box(c,m.carbon,1.5,.03,2.5,0,.085,zf-1.95);box(c,m.carbon,.5,.03,1.2,0,.09,zf-.6)
  // Front wing.
  const fw=L*.5-.02;for(let i=0;i<3;i++)box(c,i===1?t:i?body:m.carbon,1.9,.018,.17,0,.11+i*.045,fw-.08-i*.13,-.12-i*.13);for(const q of [-1,1])box(c,body,.018,.19,.5,q*.95,.18,fw-.2)
  // Rear wing.
  const rw=-L*.5+.2;box(c,t,1.02,.028,.3,0,.86,rw,-.18);box(c,body,1.02,.022,.2,0,.95,rw-.16,-.62);box(c,m.carbon,.98,.02,.2,0,.47,rw,-.15);for(const q of [-1,1])box(c,body,.018,.62,.52,q*.515,.68,rw-.03);box(c,m.carbon,.03,.42,.12,0,.64,rw+.05)
  // Halo, driver, mirrors.
  const cz=zf-1.35,curve=new T.CatmullRomCurve3([[-.3,.68,cz-.32],[-.31,.8,cz-.1],[-.21,.85,cz+.22],[0,.86,cz+.36],[.21,.85,cz+.22],[.31,.8,cz-.1],[.3,.68,cz-.32]].map(p=>new T.Vector3(...p)))
  const halo=new T.Mesh(new T.TubeGeometry(curve,lod?14:36,.026,8),m.carbon);halo.castShadow=true;c.add(halo);rod(c,m.carbon,[0,.6,cz+.55],[0,.86,cz+.36],.02)
  box(c,m.black,.46,.02,.7,0,.655,cz-.02);ball(c,t,.135,0,.77,cz-.16,1,1.05,1.12);ball(c,m.visor,.128,0,.78,cz-.125,1.02,.5,1.1)
  for(const q of [-1,1]){box(c,body,.17,.07,.05,q*.55,.66,cz+.5);rod(c,m.carbon,[q*.3,.55,cz+.45],[q*.5,.65,cz+.5],.01)}
  const tail=new T.MeshStandardMaterial({color:0x5a0606,emissive:0xff1810,emissiveIntensity:.8});box(c,tail,.09,.13,.03,0,.38,zr-.5)
  const wheels=[];for(const [z,front,w] of [[zf,1,.3],[zr,0,.39]])for(const q of [1,-1]){
    const h=new T.Group(),s=wheel(.36,w,'f',lod);h.add(s);h.position.set(q*(hw-w/2),.36,z);g.add(h);wheels.push({hub:h,spin:s,front:!!front,r:.36,w,side:q,kind:'f'})
    const ix=front?.16:.12,ox=hw-w-.02;for(const [y1,y2,dz] of [[.48,.5,.28],[.48,.5,-.24],[.27,.24,.3],[.27,.24,-.24]])rod(c,m.carbon,[q*ix,y1,z+dz],[q*ox,y2,z],.013)}
  return {root:g,body:c,wheels,tail,eye:[0,.83,cz+.02],hood:[0,1.02,cz-.5],rear:[0,.35,zr-.5]}
}
function buildBike(v,body,two,lod){
  const m=mats(),g=new T.Group(),c=new T.Group();g.add(c);const t=two||m.black,zf=v.wb/2+.01,zr=-v.wb/2+.01,n=lod?12:22,st=lod?3:7
  tube([[zf+.02,.86,.05,.05,2],[zf-.08,.86,.15,.13,2.2],[zf-.28,.82,.22,.24,2.4],[zf-.5,.7,.23,.3,2.6],[zf-.78,.55,.2,.26,2.6],[zf-1.0,.46,.13,.17,2.4]],body,c,n,st,(a,b)=>a<.2&&(b<.3||b>.94)?1:b<.16||b>.86?2:0,[m.black,t])
  tube([[zf-.42,.4,.1,.12,2.4],[zf-.6,.34,.17,.13,2.6],[zf-.95,.3,.15,.1,2.6],[zf-1.12,.32,.06,.06,2]],t,c,n,st)
  const ws=tube([[zf-.04,.95,.06,.02,2],[zf-.18,1.03,.13,.06,2],[zf-.34,1.09,.15,.05,2],[zf-.42,1.1,.12,.02,2]],m.glass,c,n,st);ws.castShadow=false
  tube([[zf-.46,.86,.1,.1,2.4],[zf-.62,.92,.16,.11,2.6],[zf-.85,.87,.15,.11,2.6],[zf-1.0,.8,.1,.07,2.4]],body,c,n,st)
  tube([[zr+.42,.79,.12,.035,2.4],[zr+.15,.84,.11,.045,2.4],[zr-.1,.94,.08,.055,2.2],[zr-.32,1.0,.03,.03,2]],body,c,n,st,(a,b)=>b>.35&&b<.65?1:0,[m.black])
  for(const q of [-1,1]){rod(c,m.gold,[q*.1,.33,zf],[q*.1,.8,zf-.17],.028);rod(c,m.carbon,[q*.11,.33,zr],[q*.1,.44,zr+.5],.03);box(c,body,.22,.012,.1,q*.27,.72,zf-.2,-.15,0,q*-.25)}
  for(const [y,z] of [[.36,.62],[.9,-.02]])rod(c,m.chrome,[-.1,y,zr+z],[-.15,y+.12,zr+z-.32],.045)
  box(c,m.black,.34,.03,.03,0,.92,zf-.27)
  // Rider, tucked in.
  const r=new T.Group();c.add(r);const suit=t===m.black?m.skin:t
  tube([[zr+.32,.93,.14,.11,2.4],[zr+.55,1.07,.17,.14,2.4],[zr+.8,1.16,.19,.14,2.4],[zr+.98,1.17,.14,.1,2.2]],body,r,n,st)
  ball(r,body,.135,0,1.21,zf-.36,.95,1.02,1.2);ball(r,m.visor,.12,0,1.205,zf-.29,1,.55,1.12);ball(r,suit,.1,0,1.17,zr+.9,1.1,.8,1.2)
  for(const q of [-1,1]){rod(r,suit,[q*.18,1.14,zr+.86],[q*.29,.98,zr+.95],.05,.045);rod(r,body,[q*.29,.98,zr+.95],[q*.2,.92,zf-.29],.042,.035);rod(r,suit,[q*.12,.9,zr+.34],[q*.25,.72,zr+.78],.08,.062);rod(r,body,[q*.25,.72,zr+.78],[q*.18,.42,zr+.42],.06,.045);box(r,m.black,.08,.08,.24,q*.18,.38,zr+.46);ball(r,m.black,.045,q*.2,.92,zf-.28);ball(r,suit,.066,q*.25,.72,zr+.78)}
  const tail=new T.MeshStandardMaterial({color:0x5a0606,emissive:0xff1810,emissiveIntensity:.8});box(c,tail,.08,.03,.02,0,.99,zr-.33)
  const wheels=[];for(const [z,front,w] of [[zf,1,.125],[zr,0,.2]]){const h=new T.Group(),s=wheel(.32,w,'bike',lod);h.add(s);h.position.set(0,.32,z);c.add(h);wheels.push({hub:h,spin:s,front:!!front,r:.32,w,side:1,kind:'bike'})}
  return {root:g,body:c,rider:r,wheels,tail,eye:[0,1.2,zf-.2],hood:[0,1.26,zf-.38],rear:[0,.4,zr],bike:true}
}
export const palette=[null,0xc9271f,0x1c4fa8,0xf2f1ec,0x15171a,0xf0b51a,0x1f7a4d,0xe8641b,0x6b4a9c,0x8f979e]
export function buildProcedural(v,{color,lod=false}={}){
  const body=paint(color??v.color,lod),two=v.two!=null?paint(v.two,lod):null
  const o=(v.style==='f'?buildFormula:v.style==='b'?buildBike:buildCar)(v,body,two,lod);o.v=v;o.paint=body;o.two=two;o.spin=0;o.root.rotation.order='YXZ';o.body.rotation.order='YXZ'
  if(!lod)o.root.traverse(x=>{if(x.isMesh)x.receiveShadow=true})
  return o
}
// Metallic flake for the paint, generated once.
let flake
const flakes=()=>{if(flake)return flake;const n=256,d=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){const a=Math.random()*6.283,r=Math.random()**2*46;d.set([128+cos(a)*r,128+sin(a)*r,250,255],i*4)}flake=new T.DataTexture(d,n,n);flake.wrapS=flake.wrapT=T.RepeatWrapping;flake.needsUpdate=true;flake.generateMipmaps=true;flake.minFilter=T.LinearMipmapLinearFilter;return flake}
const triplanar=g=>{const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const x=abs(n.getX(i)),y=abs(n.getY(i));u[i*2]=(x>y&&x>.5?p.getZ(i):p.getX(i))*3;u[i*2+1]=(y>.5?p.getZ(i):p.getY(i))*3}g.setAttribute('uv',new T.BufferAttribute(u,2))}
const shared=new Map(),names=r=>{const s=new Set();r.traverse(x=>x.isMesh&&s.add(x.material.name));return s}
// Soften the baked shade so panels in recesses never go fully black.
const lift=(l,tuck)=>{for(const p of l){if(tuck&&p.name==='tail'){const a=p.geo.attributes.position;for(let i=0;i<a.count;i++)if(a.getZ(i)<0)a.setX(i,a.getX(i)*.89)}const c=p.geo.attributes.color;if(c)for(let i=0;i<c.array.length;i++)c.array[i]=.42+.58*c.array[i]}return l}
// Number plate and badge, drawn once per vehicle. All names are invented.
const sign=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function letters(o,v,ps){
  const pl=ps.find(p=>p.name==='plate');if(!pl)return;const a=pl.geo.attributes.position,b=new T.Box3(),q=new T.Vector3();for(let i=0;i<a.count;i++){q.fromBufferAttribute(a,i);if(q.z<0)b.expandByPoint(q)}if(b.isEmpty())return;const W=b.max.x-b.min.x,H=b.max.y-b.min.y,y=(b.max.y+b.min.y)/2,add=(t,w,h,Y,z,m)=>{const x=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.45,polygonOffset:true,polygonOffsetFactor:-2,...m}));x.rotation.y=PI;x.position.set(0,Y,z);o.body.add(x)}
  const num=[...v.id].reduce((s,c)=>(s*31+c.charCodeAt(0))%900,7)+100
  add(sign(512,128,(g,w,h)=>{g.fillStyle='#ecebe4';g.fillRect(0,0,w,h);g.strokeStyle='#23262b';g.lineWidth=7;g.strokeRect(9,9,w-18,h-18);g.fillStyle='#234a9a';g.fillRect(14,14,46,h-28);g.fillStyle='#17191c';g.font='700 88px Overpass Variable, Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(`AP ${num} ${v.id.slice(0,2).toUpperCase()}`,w/2+24,h/2+8,w-100)}),W*.97,H*.94,y,b.min.z-.004)
  // The same registration on the nose, where the car carries a plate there.
  {const f=new T.Box3();for(let i=0;i<a.count;i++){q.fromBufferAttribute(a,i);if(q.z>0)f.expandByPoint(q)}if(!f.isEmpty()){const r=o.body.children[o.body.children.length-1],x=new T.Mesh(new T.PlaneGeometry((f.max.x-f.min.x)*.97,(f.max.y-f.min.y)*.94),r.material);x.position.set(0,(f.max.y+f.min.y)/2,f.max.z+.004);o.body.add(x)}}
  const n=v.name.split(' ')[0].toUpperCase();add(sign(1024,96,(g,w,h)=>{g.fillStyle='#fff';g.font='700 66px Overpass Variable, Arial, sans-serif';g.textBaseline='middle';const L=34,tw=[...n].reduce((s,c)=>s+g.measureText(c).width+L,-L);let x=(w-tw)/2;for(const c of n){g.fillText(c,x,h/2+6);x+=g.measureText(c).width+L}}),.74,.069,b.max.y+.07,b.min.z-.012,{transparent:true,alphaTest:.02,color:0xd9dde0,metalness:.85,roughness:.25,depthWrite:false})
}
// Skin of a sculpted car. The drawn maps (paint mask, shade, roughness; lamps and
// second colour; relief) become ordinary textures, so the path tracer sees them too.
const skins=new Map(),beam={value:.6}
const pixels=async(n,w,h)=>{const i=new Image();i.src=`/cars/car-${n}.webp`;await i.decode();const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(i,0,0,w,h);return g.getImageData(0,0,w,h)}
const sheet=(img,srgb)=>{const c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').putImageData(img,0,0);const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;return t}
function skinMaps(id,lod){
  const k=id+(lod?'-lod':'');if(!skins.has(k))skins.set(k,(async()=>{
    const w=lod?1024:2048,h=w/2,[a,b,n]=await Promise.all(['a','b','n'].map(q=>pixels(id+'-'+q,w,h))),A=a.data,B=b.data,o=new ImageData(w,h),e=new ImageData(w,h),O=o.data,E=e.data
    for(let i=0;i<A.length;i+=4){const p=A[i]/255,r=A[i+2],t=B[i],l=B[i+1];O[i]=255*max(p,r<60?.55:0);O[i+1]=max(8,r);O[i+2]=118*p;O[i+3]=255;E[i]=max(t,l);E[i+1]=max(t*.07,l);E[i+2]=max(t*.035,l);E[i+3]=255}
    return {a,b,orm:sheet(o),glow:sheet(e,true),relief:sheet(n)}
  })().catch(()=>{skins.delete(k);return null}));return skins.get(k)
}
function skinMaterial(q,color,two,lod){
  const {width:w,height:h}=q.a,A=q.a.data,B=q.b.data,m=new ImageData(w,h),D=m.data,c=new T.Color(color),t=new T.Color(two??color),dim=c.r+c.g+c.b>2.1?c.multiplyScalar(.74):c,k=x=>[x.getHex()>>16&255,x.getHex()>>8&255,x.getHex()&255],C=k(dim),U=k(t),shade=new Uint8Array(256).map((_,i)=>255*pow(i/255,2/2.2))
  for(let i=0;i<A.length;i+=4){const p=A[i]/255,g=shade[A[i+1]],y=B[i+2]/255,tl=B[i]/255;for(let e=0;e<3;e++)D[i+e]=(C[e]+(U[e]-C[e])*y)*p+g*(1-p)*(e?1-tl*.93:1+tl*.4);D[i+3]=255}
  const u={value:.5},mt=new T.MeshPhysicalMaterial({map:sheet(m,true),roughnessMap:q.orm,metalnessMap:q.orm,clearcoatMap:q.orm,roughness:1,metalness:1,clearcoat:1,clearcoatRoughness:.05,normalMap:q.relief,emissiveMap:q.glow,emissive:0xffffff,emissiveIntensity:1,vertexColors:true,envMapIntensity:.9});mt.name='skin';mt.userData.own=mt.map
  mt.onBeforeCompile=s=>{s.uniforms.uTail=u;s.uniforms.uBeam=beam;s.fragmentShader='uniform float uTail,uBeam;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','vec3 gl=texture2D(emissiveMap,vEmissiveMapUv).rgb;totalEmissiveRadiance=gl.bbb*uBeam+max(gl.r-gl.b,0.)*vec3(1.,.035,.02)*uTail;')};mt.customProgramCacheKey=()=>'car-skin'
  return {mt,u}
}
// Brake caliper: rides on the hub, so it steers but does not spin.
let calG
const caliper=(w,lod)=>{if(!calG){const n=10,a0=.95,a1=1.95,p=[],r0=.40,r1=.70;for(let i=0;i<n;i++)for(let k=0;k<1;k++){const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n,P=(x,r,t)=>[x,Math.sin(t)*r,-Math.cos(t)*r],q=(A,B,C,D)=>p.push(...A,...B,...C,...A,...C,...D);const X=.13,Y=-.18;q(P(X,r0,a),P(X,r0,b),P(X,r1,b),P(X,r1,a));q(P(Y,r1,a),P(X,r1,a),P(X,r1,b),P(Y,r1,b));q(P(Y,r0,b),P(X,r0,b),P(X,r0,a),P(Y,r0,a));if(!i)q(P(Y,r0,a),P(X,r0,a),P(X,r1,a),P(Y,r1,a));if(i===n-1)q(P(X,r0,b),P(Y,r0,b),P(Y,r1,b),P(X,r1,b))}calG=new T.BufferGeometry();calG.setAttribute('position',new T.Float32BufferAttribute(p,3));calG.computeVertexNormals();calG.userData.keep=true}
  const m=mats();if(!m.caliper)m.caliper=new T.MeshStandardMaterial({color:0xc8201a,roughness:.35,metalness:.2,side:T.DoubleSide,name:'caliper'});const x=new T.Mesh(calG,m.caliper);x.scale.set(w.w*w.side,w.r,w.r);x.castShadow=!lod;return x}
// Soft contact shade under the floor, where the sun's shadow map is too coarse.
let shade
const contact=v=>{
  if(!shade){const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d'),d=g.createImageData(64,128);for(let j=0;j<128;j++)for(let i=0;i<64;i++){const x=abs(i/31.5-1),y=abs(j/63.5-1);d.data[(j*64+i)*4+3]=205*(1-ss(.62,1,x))*(1-ss(.8,1,y))}g.putImageData(d,0,0);shade={g:new T.PlaneGeometry(1,1).rotateX(-PI/2),m:new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})};shade.g.userData.keep=true;shade.m.name='contact'}
  const m=new T.Mesh(shade.g,shade.m);m.scale.set(v.wide*1.16,1,v.long*1.07);m.position.y=.025;m.renderOrder=1;return m
}
// Vehicle with its Blender model; falls back to the generated one offline.
export async function loadVehicle(v,{color,lod=false}={}){
  const id=(v.style==='f'||v.style==='b'?v.style:v.id)+(lod?'-lod':''),o=buildProcedural(v,{color,lod:true}),m=mats(),kind=o.wheels[0].kind,[body,wh]=await Promise.all([model(id),model('wheel-'+kind)]);if(!body||!wh)return o
  const drawn=body.getObjectByProperty('isMesh',true)&&names(body).has('skin'),q=drawn?await skinMaps(v.id,lod):null;if(drawn&&!q)return o
  if(!shared.has(id))shared.set(id,lift(parts(body),!drawn&&!['f','b','proto'].includes(v.style)));if(!shared.has('w-'+kind))shared.set('w-'+kind,parts(wh));o.body.traverse(x=>{if(x.isMesh)x.geometry.dispose()});o.body.clear();o.rider=null;if(o.bike)for(const w of o.wheels)o.body.add(w.hub)
  const pick=n=>{const vc=k=>{const id='_'+k;if(!m[id]){m[id]=m[k].clone();m[id].vertexColors=true}return m[id]};if(n==='skin')return o.skin;if(n==='paint')return o.paint;if(n==='two')return o.two||vc('black');if(n==='tail')return o.tail;if(n==='suit'||n==='suit2'){const k=n+'M';if(!o[k]){const c=new T.Color(n==='suit'?(color??v.color):(v.two??0x1d1f24));o[k]=new T.MeshStandardMaterial({color:c.multiplyScalar(.82),roughness:.58,metalness:0,vertexColors:true,envMapIntensity:.7})}return o[k]}if(n==='glass')return v.style==='f'||v.style==='b'?m.glass:lod?m.glass:m.window;if(n==='head')return v.style==='f'||v.style==='b'?m.glass:m.cover;if(n==='lamp')return m.lamp;if(n==='spoke'||n==='rim')return vc(kind==='gold'&&n==='spoke'?'gold':kind==='dark'||kind==='f'?'darkrim':'rim');return m[n]?vc(n):vc('black')}
  o.paint.vertexColors=true;if(o.two)o.two.vertexColors=true;if(!lod){if(!drawn)o.paint.normalMap=flakes();o.paint.normalScale=new T.Vector2(.035,.035);o.paint.metalness=.5;o.paint.roughness=.3;o.paint.clearcoat=1;o.paint.clearcoatRoughness=.07;o.paint.envMapIntensity=1.35}
  if(q){const k=skinMaterial(q,color??v.color,v.two,lod);o.skin=k.mt;o.glow=k.u}
  for(const p of shared.get(id)){if((p.name==='paint'||p.name==='two')&&!drawn&&!p.geo.attributes.uv)triplanar(p.geo);const x=new T.Mesh(p.geo,pick(p.name));p.geo.userData.keep=true;x.castShadow=!['glass','head','lamp'].includes(p.name);x.receiveShadow=!lod;if(p.name==='glass'||p.name==='head')x.renderOrder=2;o.body.add(x)}
  for(const w of o.wheels){w.spin.clear();const g=new T.Group();for(const p of shared.get('w-'+kind)){p.geo.userData.keep=true;const x=new T.Mesh(p.geo,pick(p.name));x.castShadow=true;x.receiveShadow=!lod;g.add(x)}g.scale.set(w.w,w.r,w.r);if(w.side<0)g.rotation.y=PI;w.spin.add(g);if(!o.bike&&kind!=='f')w.hub.add(caliper(w,lod))}
  if(!o.bike)o.root.add(contact(v))
  if(!lod&&!o.bike)letters(o,v,shared.get(id));o.model=true;return o
}
// Pose a model from any object with the vehicle's motion values.
export function pose(o,q,dt){
  o.root.position.set(q.x,q.y,q.z);o.root.rotation.set(-Math.atan(q.g||0),q.yaw,-(q.bank||0))
  if(o.bike){o.body.rotation.z=-(q.lean||0);o.body.rotation.x=-(q.pitch||0)*.8;if(o.rider){o.rider.position.x=(q.lean||0)*.13;o.rider.rotation.z=-(q.lean||0)*.16}}
  else{o.body.rotation.set(-(q.pitch||0),0,q.roll||0)}
  o.spin+=(q.u||0)*dt/o.wheels[0].r
  for(const w of o.wheels){w.spin.rotation.x=o.spin%(2*PI);if(w.front)w.hub.rotation.y=(q.steer||0)*(o.bike?.6:1)}
  o.tail.emissiveIntensity=q.brakeOn>.05?5:q.night?1.6:.5;if(o.glow)o.glow.value=q.brakeOn>.05?6:q.night?2.6:.9
}
