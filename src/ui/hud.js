import {fit} from './maps.js'
import {fmt} from '../store.js'
import {ghostAt} from '../sim/session.js'
const $=(s,e=document)=>e.querySelector(s)
// Where something lies, seen from the driver's seat.
const way=(c,g)=>{let a=Math.atan2(g.x-c.x,g.z-c.z)-c.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));const d=Math.hypot(g.x-c.x,g.z-c.z);return (Math.abs(a)<.5?'ahead':Math.abs(a)>2.5?'behind you':a>0?'to your left':'to your right')+', '+Math.round(d/10)*10+' m'}
export class Hud{
  constructor(app){this.app=app;this.el=$('#hud');this.msg=0}
  mount(s,touch){
    this.s=s;const race=s.rivals.length>0,e=s.mode==='endurance'
    this.el.innerHTML=`<div class="tl">${race?`<p class="pos"><b id="pos">1</b>/${s.rivals.length+1}</p>`:''}<p class="lap" id="lap"></p><p class="time" id="time">0:00.000</p><p class="delta" id="delta"></p><p class="best" id="best"></p>${e?`<p class="clock" id="clock"></p><div class="gauge"><span>Fuel</span><i><b id="fuel"></b></i></div><div class="gauge"><span>Tyres</span><i><b id="wear"></b></i></div>`:''}</div>
    <canvas id="mini" width="300" height="300" aria-label="Route map"></canvas><div class="prog"><i id="prog"></i></div><div class="gloom" id="gloom"></div><p id="msg" role="status"></p><div id="tree" ${s.mode==='drag'?'':'hidden'}>${'<i></i>'.repeat(5)}</div>
    ${s.mode==='free'?`<p class="find"><i id="arrow">▲</i><span id="find"></span></p>`:''}${s.net?'<ul id="others"></ul>':''}${s.t.def.real?'<p class="credit"><a href="https://www.mapbox.com/about/maps/" target="_blank" rel="noopener">© Mapbox</a> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>'+(s.t.def.photo?' © Maxar':'')+'</p>':''}
    <div class="cluster"><div class="rev"><i id="rev"></i></div><p class="speed"><b id="speed">0</b><span>${s.units}</span></p><p class="gear" id="gear">N</p></div>
    <div class="top"><button data-h="map">Map</button><button data-h="camera">Camera</button><button data-h="pause">Pause</button></div>
    ${touch?`<div class="touch"><button data-t="left" aria-label="Steer left">◀</button><button data-t="right" aria-label="Steer right">▶</button><button data-t="hand" aria-label="Handbrake">P</button><button data-t="brake" aria-label="Brake">Brake</button><button data-t="gas" aria-label="Accelerate">Gas</button></div>`:''}`
    this.el.hidden=false;this.q={};for(const k of ['pos','lap','time','delta','best','clock','fuel','wear','speed','gear','rev','prog','msg','find','arrow','others','gloom'])this.q[k]=$('#'+k,this.el);this.last={}
    this.el.onclick=e=>{const b=e.target.closest('[data-h]');if(b)this.app.act(b.dataset.h);b?.blur()}
    const c=$('#mini'),g=this.g=c.getContext('2d'),t=s.t,f=this.f=fit(t,300,300,26).f,b=document.createElement('canvas');b.width=b.height=300;const x=b.getContext('2d');x.lineJoin='round';for(const [w,col] of [[11,'rgba(12,18,30,.75)'],[5,'#fff']]){x.lineWidth=w;x.strokeStyle=col;x.beginPath();for(let i=0;i<t.n;i+=2){const p=f(t.x[i],t.z[i]);i?x.lineTo(...p):x.moveTo(...p)}if(t.closed)x.closePath();x.stroke()}this.base=b;void g
  }
  text(k,v){if(this.last[k]!==v&&this.q[k]){this.last[k]=v;this.q[k].textContent=v}}
  say(m,ms=1500,cls=''){this.q.msg.textContent=m;this.q.msg.className=cls;this.msg=performance.now()+ms}
  update(){
    const s=this.s,c=s.car,k=s.units==='mph'?.62137:1,now=performance.now();this.text('speed',String(Math.round(c.kmh*k)));this.text('gear',c.reverse?'R':s.state==='grid'&&s.mode!=='drag'?'N':String(c.gear+1));this.q.rev.style.transform=`scaleX(${Math.min(1,c.rpm/c.d.red)})`;this.q.rev.className=c.rpm>c.d.red*.93?'hot':''
    if(this.q.pos)this.text('pos',String(s.place));const t=s.t
    this.text('lap',s.mode==='race'?`Lap ${Math.max(1,Math.min(s.laps,s.lap))} of ${s.laps}`:s.mode==='endurance'?`Lap ${Math.max(1,s.lap)}`:s.mode==='trial'?(s.lap===0?'Out lap':t.closed?`Lap ${s.lap}`:t.reverse?'Downhill':'Uphill')+(s.valid?'':' – not counted'):s.mode==='free'?t.def.name:`${Math.round(s.progress*100)}%`)
    this.text('time',s.mode==='free'?'':s.mode==='endurance'?fmt(s.duration-s.time).slice(0,-4)+' left':fmt(s.mode==='trial'?s.lapTime:s.time));if(s.best!=null&&s.mode!=='race')this.text('best','Best '+fmt(s.best))
    if(this.q.clock){const h=s.day/3600;this.text('clock',String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor(h%1*60)).padStart(2,'0'));this.q.fuel.style.transform=`scaleX(${c.fuel})`;this.q.wear.style.transform=`scaleX(${1-c.wear})`;this.q.fuel.className=c.fuel<.2?'hot':'';this.q.wear.className=c.wear>.75?'hot':''}
    if(now>(this.dn||0)){this.dn=now+240;let d='';if(s.ghost&&s.lap>0&&s.mode==='trial'){const g=this.gap();if(g!==null)d=(g>0?'+':'−')+Math.abs(g).toFixed(2);this.q.delta.className='delta '+(g>0?'worse':'better')}this.text('delta',d);if(s.wrong>1.2&&s.mode!=='free')this.say('Wrong way',400,'warn');else if(c.edge>.25&&s.land&&!s.gone)this.say(s.land.gate&&!s.net?`The map ends here. Something flickers ${way(c,s.land.gate)}`:'The map ends here',400,'warn');else if(c.water)this.say('Deep water',400,'warn');else if(s.stuck>2.2)this.say('Press R to reset',500);else if(c.fuel<=0)this.say('Out of fuel. Coast to the pit bay',500,'warn');else if(s.pit)this.say('Refuelling and changing tyres',400)}
    if(s.mode==='free'&&s.land){const left=s.land.spots.filter(q=>!s.known.has(q.id)&&!s.found.has(q.id));let b=null,bd=1/0;for(const q of left){const d=Math.hypot(q.x-c.x,q.z-c.z);if(d<bd){bd=d;b=q}}const tot=s.land.spots.length;this.text('find',t.def.hidden?'Follow the road':b?`${tot-left.length} of ${tot} places – ${b.name}, ${bd>=1000?(bd/1000).toFixed(1)+' km':Math.round(bd/10)*10+' m'}`:`All ${tot} places found`);this.q.arrow.style.visibility=b&&!t.def.hidden?'visible':'hidden';if(b){const a=Math.atan2(b.x-c.x,b.z-c.z)-c.yaw;this.q.arrow.style.transform=`rotate(${(-a*57.3).toFixed(0)}deg)`}}
    {const k=s.land&&!t.def.hidden?Math.max(0,c.edge||0):0;if(k!==this.gk){this.gk=k;this.q.gloom.style.opacity=(k*k*(3-2*k)).toFixed(3)}}
    if(this.q.others&&now>(this.on||0)){this.on=now+400;const l=s.rivals.map(r=>({n:r.name,t:r.finished!==null?1e7-r.finished:r.total,g:r.gone}));l.push({n:'You',t:s.finishTime?1e7-s.finishTime:s.total,me:1});if(s.mode==='race')l.sort((a,b)=>b.t-a.t);this.q.others.replaceChildren(...l.map((p,i)=>{const e=document.createElement('li');e.textContent=(s.mode==='race'?(i+1)+'  ':'')+p.n+(p.g?' (left)':'');if(p.me)e.className='me';return e}))}
    if(now>this.msg&&this.q.msg.textContent)this.q.msg.textContent='';this.q.prog.style.transform=`scaleX(${s.progress})`
    const g=this.g;g.clearRect(0,0,300,300);g.drawImage(this.base,0,0);const dot=(x,z,r,col)=>{const p=this.f(x,z);g.beginPath();g.arc(p[0],p[1],r,0,7);g.fillStyle=col;g.fill();g.lineWidth=3;g.strokeStyle='#16223a';g.stroke()};if(s.land)for(const q of s.land.spots)if(!s.found.has(q.id)&&!s.known.has(q.id)){const p=this.f(q.x,q.z);g.fillStyle='#fff';g.fillRect(p[0]-3,p[1]-3,6,6)}for(const r of s.rivals)if(!r.gone&&Number.isFinite(r.pos.x))dot(r.pos.x,r.pos.z,7,'#f5b400');dot(c.x,c.z,10,'#d8322a')
    if(s.mode==='drag'){const L=this.el.querySelectorAll('#tree i'),n=s.state==='grid'?s.count:0;L.forEach((e,i)=>e.className=i<3?(s.state==='grid'&&n<1.5-i*.5&&n>0?'amber':''):i===3?(s.state!=='grid'&&!s.foul?'green':''):(s.foul?'red':''))}
  }
  // Time gap to the ghost at the same place on the road.
  gap(){const s=this.s,g=s.ghost,c=s.car,n=g.length/6;let i=Math.min(this.gi||0,n-1),b=Infinity,bi=i;for(let q=Math.max(0,i-40);q<Math.min(n,i+80);q++){const d=(g[q*6+1]-c.x)**2+(g[q*6+3]-c.z)**2;if(d<b){b=d;bi=q}}if(s.lapTime<1)bi=0;this.gi=bi;return b>3600?null:s.lapTime-g[bi*6]}
  hide(){this.el.hidden=true;this.el.innerHTML=''}
}
void ghostAt
