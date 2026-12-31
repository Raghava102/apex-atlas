// Fictional roster. Every figure shown in the garage is derived from these
// numbers by the same equations that drive the car on track.
export const G=9.81,RHO=1.225
export const classes={
  jdm:{name:'JDM',blurb:'Japanese-market coupes and hatches. Light, tunable, honest at the limit.'},
  super:{name:'Supercar',blurb:'Mid- and front-engined road cars with real aero and carbon brakes.'},
  hyper:{name:'Hypercar',blurb:'Extreme power, active aero and one endurance prototype.'},
  formula:{name:'Formula',blurb:'Open-wheel single-seaters. Downforce does the cornering, so carry speed.'},
  bike:{name:'GP bike',blurb:'Prototype racing motorcycles. Savage acceleration, long braking zones.'}
}
// v1 / vt: km/h at the redline in first and top gear. cl, cd: lift and drag area (m2).
const V=(id,cls,name,year,engine,kw,red,curve,kg,drive,n,v1,vt,o)=>({id,cls,name,year,engine,kw,red,curve,kg,drive,gears:n,v1,vt,...o})
export const vehicles=[
  V('kaida','jdm','Kaida RS-6','1999','2.6 L twin-turbo inline-6',276,8000,'turbo',1540,'AWD',6,68,292,{split:.38,wb:2.66,front:.55,cg:.48,cd:.68,cl:.28,mu:1.04,wide:1.79,long:4.6,color:0x2456a8,style:'coupe',note:'All-wheel drive. Pulls itself straight out of slow corners.'}),
  V('hoshi','jdm','Hoshi Sprint 86','1986','1.6 L NA inline-4',118,8200,'na',940,'RWD',5,54,215,{wb:2.4,front:.53,cg:.46,cd:.62,cl:.05,mu:.98,wide:1.63,long:4.2,color:0xf1f0ea,two:0x191a1c,style:'hatch',note:'Little power, less weight. The best teacher on a downhill.'}),
  V('tsubame','jdm','Tsubame VX','1995','1.3 L twin-turbo rotary',206,8600,'turbo',1260,'RWD',5,64,262,{wb:2.43,front:.5,cg:.43,cd:.58,cl:.18,mu:1.05,wide:1.76,long:4.29,color:0xc9271f,style:'fastback',note:'Perfect 50:50 balance and a sudden second turbo.'}),
  V('raijin','jdm','Raijin Type-S','2023','2.0 L turbo inline-4',235,7000,'turbo',1430,'FWD',6,62,276,{split:1,wb:2.73,front:.62,cg:.5,cd:.7,cl:.3,mu:1.06,wide:1.89,long:4.59,color:0xe9ecef,two:0xc9271f,style:'hot',note:'Front-drive. Trail the brake to turn it, then be patient.'}),
  V('akuma','jdm','Akuma Z6','2002','3.0 L twin-turbo inline-6',298,7200,'turbo',1510,'RWD',6,72,298,{wb:2.55,front:.53,cg:.47,cd:.66,cl:.22,mu:1.05,wide:1.81,long:4.52,color:0xe07a10,style:'coupe2',note:'Big torque through the rear tyres. Respect third gear.'}),
  V('vespera','super','Vespera V10','2021','5.2 L NA V10',471,8700,'na',1420,'RWD',7,82,334,{wb:2.62,front:.42,cg:.44,cd:.72,cl:.75,mu:1.19,wide:1.93,long:4.52,color:0x7bb51c,style:'wedge',note:'Mid-engined and razor sharp. Lives above 6,000 rpm.'}),
  V('corvane','super','Corvane GT-S','2022','4.0 L NA flat-6',386,9000,'na',1430,'RWD',7,78,322,{wb:2.46,front:.39,cg:.45,cd:.73,cl:.95,mu:1.22,wide:1.85,long:4.57,color:0xf2c318,style:'rear',note:'Engine behind the axle: huge traction, light nose.'}),
  V('monarca','super','Monarca 8T','2020','3.9 L twin-turbo V8',530,8000,'turbo',1435,'RWD',7,84,342,{wb:2.65,front:.41,cg:.44,cd:.7,cl:.85,mu:1.2,wide:1.98,long:4.61,color:0xb5121b,style:'mid',note:'Fastest-accelerating supercar here once the tyres hook up.'}),
  V('aurelio','super','Aurelio V12','2018','6.5 L NA V12',588,8900,'na',1630,'RWD',7,88,342,{wb:2.72,front:.47,cg:.46,cd:.74,cl:.5,mu:1.15,wide:1.97,long:4.66,color:0x1d3b2a,style:'gt',note:'Front-engined grand tourer. Long, stable, very loud.'}),
  V('zephyrion','hyper','Zephyrion W16','2021','8.0 L quad-turbo W16',1177,7100,'turbo',1980,'AWD',7,104,500,{split:.4,wb:2.71,front:.43,cg:.45,cd:.72,cl:.45,mu:1.24,wide:2.04,long:4.7,color:0x24558f,two:0x10151d,style:'hyper',note:'Built for the salt. The top-speed king.'}),
  V('helix','hyper','Helix One','2024','4.0 L twin-turbo V8 hybrid',986,8500,'hybrid',1420,'AWD',8,96,412,{split:.25,wb:2.7,front:.43,cg:.42,cd:.82,cl:1.75,mu:1.29,wide:2.03,long:4.75,color:0xe8501f,style:'aero',note:'Road-legal downforce. Hybrid torque fills every gap.'}),
  V('volta','hyper','Volta Nyx','2025','Quad-motor electric',1400,21000,'ev',2150,'AWD',1,415,415,{split:.42,wb:2.75,front:.48,cg:.38,cd:.6,cl:.6,mu:1.27,wide:2.0,long:4.75,color:0x5a4a8c,style:'ev',note:'One gear, instant torque, unaffected by altitude. Heavy under braking.'}),
  V('sarrus','hyper','Sarrus LM-H','2025','3.5 L twin-turbo V6 hybrid',520,8500,'hybrid',1080,'RWD',7,98,346,{wb:3.1,front:.48,cg:.33,cd:.92,cl:3.1,mu:1.46,wide:2.0,long:5.0,color:0xf4f4f2,two:0x1746a2,style:'proto',race:true,note:'Endurance prototype. Made for the 24-hour circuit.'}),
  V('arrow','formula','Arrowhead A26','2026','1.6 L turbo V6 hybrid',750,12500,'hybrid',800,'RWD',8,96,362,{wb:3.4,front:.46,cg:.28,cd:1.12,cl:4.0,mu:1.72,wide:2.0,long:5.3,color:0x0f8f86,two:0xf2f2f2,style:'f',race:true,note:'Low drag, strongest engine. Quick on the long straights.'}),
  V('cygnet','formula','Cygnet C9','2026','1.6 L turbo V6 hybrid',725,12500,'hybrid',800,'RWD',8,92,346,{wb:3.4,front:.45,cg:.28,cd:1.24,cl:4.7,mu:1.74,wide:2.0,long:5.3,color:0xdd2b1c,two:0x111111,style:'f',race:true,note:'High downforce. Untouchable in fast sweepers.'}),
  V('meridian','formula','Meridian V10','2004','3.0 L NA V10',670,18500,'na',620,'RWD',7,92,356,{wb:3.1,front:.45,cg:.27,cd:1.1,cl:3.5,mu:1.66,wide:1.8,long:4.6,color:0x163a8a,two:0xf0c010,style:'f',race:true,note:'Old-school V10. Featherweight, 18,500 rpm, no hybrid help.'}),
  V('kestrel','bike','Kestrel RR-V4','2025','1000 cc V4',214,18000,'na',237,'RWD',6,128,368,{wb:1.44,front:.5,cg:.62,cd:.33,cl:.12,mu:1.48,wide:.6,long:2.1,color:0xc4161c,two:0xf4f4f4,style:'b',race:true,note:'Top-speed weapon with a long wheelbase feel.'}),
  V('oniwa','bike','Oniwa 1000R','2025','1000 cc inline-4',203,17000,'na',232,'RWD',6,122,358,{wb:1.41,front:.52,cg:.6,cd:.325,cl:.1,mu:1.53,wide:.6,long:2.05,color:0x1c4fb8,two:0x101318,style:'b',race:true,note:'Smooth power and the most corner speed of the litre bikes.'}),
  V('falcata','bike','Falcata GP4','2024','1000 cc 90° V4',210,17800,'na',235,'RWD',6,125,364,{wb:1.4,front:.49,cg:.63,cd:.33,cl:.18,mu:1.5,wide:.6,long:2.08,color:0xf08a00,two:0x18191c,style:'b',race:true,note:'Winglets keep the nose down off slow corners.'}),
  V('naga','bike','Naga 765','2024','765 cc triple',104,14400,'na',215,'RWD',6,104,302,{wb:1.37,front:.52,cg:.59,cd:.29,cl:.04,mu:1.49,wide:.55,long:1.98,color:0x1e8a4a,two:0xf2e205,style:'b',race:true,note:'Half the power, easier to ride. Start here on two wheels.'})
]
// Not in the garage until its key is found on the Dark Road.
export const secrets=[
  V('noctis','hyper','Noctis Zero','2026','4.8 L twin-turbo V8 hybrid',1240,8800,'hybrid',1310,'AWD',8,104,474,{split:.3,wb:2.72,front:.43,cg:.41,cd:.7,cl:1.5,mu:1.32,wide:2.02,long:4.72,color:0x17181c,two:0xb07a1a,style:'aero',secret:true,note:'Found, not bought. Lighter than anything with this much power has a right to be.'})
]
export const byId=id=>vehicles.find(v=>v.id===id)||secrets.find(v=>v.id===id)
export const stock={engine:0,weight:0,tyre:1,aero:0,final:1,bias:.6,balance:0}
export const maxStage=v=>v.race?1:3
export function cleanTune(v,t={}){
  const c=(x,a,b,d)=>Number.isFinite(+x)?Math.min(b,Math.max(a,+x)):d
  return {engine:Math.round(c(t.engine,0,maxStage(v),0)),weight:Math.round(c(t.weight,0,v.race?0:2,0)),tyre:Math.round(c(t.tyre,0,2,1)),
    aero:c(t.aero,-1,1,0),final:c(t.final,.85,1.15,1),bias:c(t.bias,.5,.72,.6),balance:c(t.balance,-1,1,0)}
}
// Torque shape against revs, 0..1 of the redline.
const lerp=(a,b,t)=>a+(b-a)*t
const shapes={
  na:[.5,.62,.74,.84,.92,.97,1,.98,.9,.8,.3],
  turbo:[.38,.46,.62,.88,1,1,.99,.96,.88,.76,.3],
  hybrid:[.85,.92,.98,1,1,1,.98,.95,.9,.8,.35],
  ev:[1,1,1,.92,.72,.58,.485,.415,.363,.323,.29]
}
export function torqueShape(curve,x){
  const a=shapes[curve],p=Math.min(.99999,Math.max(0,x))*10,i=Math.floor(p)
  return lerp(a[i],a[i+1],p-i)
}
const tyreMu=[.93,1,1.06]
export function derive(v,tune){
  const t=cleanTune(v,tune),kw=v.kw*[1,1.07,1.15,1.25][t.engine]
  let best=0
  for(let x=.05;x<=1;x+=.01)best=Math.max(best,torqueShape(v.curve,x)*x)
  const w=v.red*Math.PI/30,peak=kw*1000/(best*w),kg=v.kg*(1-.04*t.weight)
  const r=v.cls==='bike'?.32:v.cls==='formula'?.36:.335
  // Ratios are spaced so each upshift drops fewer revs than the last.
  const ratios=[],n=v.gears
  for(let i=0;i<n;i++){
    const f=n===1?1:Math.pow(i/(n-1),.88),kmh=v.v1*Math.pow(v.vt/v.v1,f)/t.final
    ratios.push(w*r/(kmh/3.6))
  }
  const mu=v.mu*tyreMu[t.tyre]
  const d={id:v.id,cls:v.cls,bike:v.cls==='bike',v,tune:t,kw,peak,kg,r,ratios,red:v.red,idle:Math.max(900,v.red*.11),curve:v.curve,
    split:v.drive==='RWD'?0:v.split,wb:v.wb,a:v.wb*(1-v.front),b:v.wb*v.front,cg:v.cg,
    cda:v.cd*(1+.07*t.aero),cla:Math.max(0,v.cl*(1+.22*t.aero)+(v.race?0:.14*Math.max(0,t.aero))),
    muF:mu*(1-.02*t.balance),muR:mu*(1+.02*t.balance),mu,bias:t.bias,
    lock:v.cls==='bike'?.5:.6,shift:v.race?.045:v.cls==='jdm'?.22:.09,iz:v.kg*(v.cls==='bike'?.35:v.wb*v.wb*.245)}
  return d
}
// How much of its sea-level power an engine keeps in thin air.
export const airPower=(curve,rho)=>curve==='ev'?1:curve==='na'?rho/RHO:Math.pow(rho/RHO,.45)
export function wheelForce(d,u,gear,throttle=1,rho=RHO){
  const x=u*d.ratios[gear]/d.r*30/Math.PI/d.red
  if(x>1.01)return 0
  const launch=gear===0?.42:0
  return d.peak*torqueShape(d.curve,Math.max(x,launch))*airPower(d.curve,rho)*throttle*d.ratios[gear]/d.r*.93
}
export function bestForce(d,u,rho=RHO){
  let f=0
  for(let g=0;g<d.ratios.length;g++)f=Math.max(f,wheelForce(d,u,g,1,rho))
  return f
}
export function dragForce(d,u,rho=RHO){return .5*rho*d.cda*u*u+.012*d.kg*G}
// Longest acceleration the tyres (or, on a bike, the front wheel) allow.
export function tractionLimit(d,u,mu=1,rho=RHO){
  const down=.5*rho*d.cla*u*u,N=d.kg*G+down,L=d.wb
  if(d.split>0&&d.split<1)return d.mu*mu*N*.97
  const m=d.mu*mu,h=d.cg
  if(d.split===1)return m*N*(d.b/L)/(1+m*h/L)
  const grip=m*N*(d.a/L)/Math.max(.3,1-m*h/L)
  return Math.min(grip,m*N,N*d.b/h)
}
export function brakeLimit(d,u,mu=1,rho=RHO){
  const N=d.kg*G+.5*rho*d.cla*u*u
  const f=d.mu*mu*N*.94
  return d.bike?Math.min(f,N*d.a/d.cg*.98):f
}
// Straight-line test, used for the spec sheet and for unit tests.
export function measure(d,rho=RHO,mu=1){
  let u=0,x=0,t=0,h=null,h2=null,q=null,qv=0
  const dt=.01
  while(t<150){
    const f=Math.min(bestForce(d,u,rho),tractionLimit(d,u,mu,rho))-dragForce(d,u,rho)
    if(f/d.kg<.012&&t>5)break
    u+=f/d.kg*dt;x+=u*dt;t+=dt
    if(h===null&&u>=27.778)h=t
    if(h2===null&&u>=55.556)h2=t
    if(q===null&&x>=402.3){q=t;qv=u*3.6}
  }
  let b=27.778,s=0
  while(b>0){b-=(brakeLimit(d,b,mu,rho)+dragForce(d,b,rho))/d.kg*dt;s+=Math.max(0,b)*dt}
  return {top:u*3.6,to100:h,to200:h2,quarter:q,quarterSpeed:qv,stop:s,latG:d.mu,latG200:d.mu*(1+.5*rho*d.cla*55.556**2/(d.kg*G)),hp:d.kw*1.341,nm:d.peak}
}
