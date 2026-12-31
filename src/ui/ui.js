import {vehicles,classes,byId,derive,measure,maxStage,stock,cleanTune} from '../sim/vehicles.js'
import {tracks,types,modes,modesFor,trackById} from '../sim/tracks.js'
import {buildTrack} from '../sim/track.js'
import {profileFor,targets} from '../sim/session.js'
import {landPath,regions,px,py,layoutSVG,profileSVG,longestStraight} from './maps.js'
import {seasons,seasonById,sets,seasonTrack} from '../sim/seasons.js'
import {phrases,MAX,cleanCode,validCode} from '../net/room.js'
import {levels} from '../gfx/quality.js'
import {presets} from '../sim/real.js'
import {fmt} from '../store.js'
import {palette} from '../gfx/vehicles.js'
import {cameras} from '../gfx/stage.js'
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],hex=c=>'#'+c.toString(16).padStart(6,'0')
const km=m=>m>=1000?(m/1000).toFixed(m<10000?2:1)+' km':Math.round(m)+' m'
const region=t=>t.place.includes('India')?'India':t.lon>120&&t.lat>0?'East Asia':t.lon<-30?'Americas':t.lat<0?'Oceania':'Europe'
const medal=m=>m?`<i class="medal ${m}" title="${m} medal" aria-label="${m} medal"></i>`:''
export const keys=[['Accelerate','W / ↑','Right trigger'],['Brake, reverse','S / ↓','Left trigger'],['Steer','A D / ← →','Left stick'],['Handbrake','Space','Bottom button'],['Shift down / up','Q / E','Bumpers'],['Camera','C','Top button'],['Look back','B','–'],['Map','M','Back'],['Reset to road','R','Left button'],['Pause','Esc','Start']]
export class UI{
  constructor(app){this.app=app;this.el=$('#app');this.tab='map';this.region='World';this.type='all';this.vb=regions.World.slice();this.el.addEventListener('click',e=>this.click(e));this.el.addEventListener('input',e=>this.change(e));this.el.addEventListener('change',e=>{if(e.target.tagName==='SELECT')this.change(e)})}
  get d(){return this.app.store.d}
  get units(){return this.d.settings.units}
  spd(k){return Math.round(this.units==='mph'?k*.62137:k)}
  show(tab=this.tab){
    this.tab=tab;document.body.dataset.screen=tab
    const item=(id,n)=>`<button data-tab="${id}" ${id===tab?'aria-current="page"':''}>${n}</button>`
    this.el.innerHTML=`<header class="bar"><h1 class="logo"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 26c0-10 18-7 18-20"/></svg>Apex Atlas</h1><nav aria-label="Main">${item('map','Map')}${item('garage','Garage')}${item('multi','Multiplayer')}${item('records','Records')}${item('settings','Settings')}</nav></header><main class="${tab}">${this[tab]()}</main>`
    if(tab==='map'){this.detail();this.dragMap()}if(tab==='garage')this.app.preview();if(tab==='multi')this.roomView();if(tab!=='map')this.app.real?.close()
  }
  // ---- Map ----
  map(){
    const v=this.vb,r=this.unit()*8,pins=tracks.map(t=>{const on=t.id===this.d.track,x=px(t.lon),y=py(t.lat);return `<g class="pin ${on?'on':''} ${this.hit(t)?'':'dim'}" data-track="${t.id}" transform="translate(${x} ${y}) scale(${r/8})"><circle r="19" class="tap"/><circle r="${on?10:7}"/>${on||this.region!=='World'?`<text y="${on?-17:-14}">${t.name}</text>`:''}</g>`}).join('')
    if(this.region==='Real roads')return this.realView();const chip=(k,n,a,b)=>`<button class="chip" data-${k}="${a}" aria-pressed="${a===b}">${n}</button>`
    return `<section class="atlas" aria-label="World map"><div class="regions" role="group" aria-label="Region">${[...Object.keys(regions),'Real roads'].map(k=>chip('region',k,k,this.region)).join('')}</div>
    <svg id="world" viewBox="${v.join(' ')}" preserveAspectRatio="xMidYMid meet" aria-label="World map with ${tracks.length} locations"><g class="grat">${[-120,-60,0,60,120].map(l=>`<path d="M${px(l)} -400V900"/>`).join('')}${[60,30,0,-30].map(l=>`<path d="M-700 ${py(l)}H1700"/>`).join('')}</g><path class="land" d="${landPath()}"/>${pins}</svg></section>
    <section class="routes" aria-label="Routes"><div class="types" role="group" aria-label="Type">${chip('type','All','all',this.type)}${Object.entries({road:'Roads',circuit:'Circuits',endurance:'24-hour',drag:'Drag',speed:'Top speed'}).map(([k,n])=>chip('type',n,k,this.type)).join('')}</div><ul>${tracks.filter(t=>this.hit(t)).map(t=>`<li><button data-track="${t.id}" aria-pressed="${t.id===this.d.track}"><b>${t.name}</b><span>${t.place}</span><em>${km(this.length(t))}</em></button></li>`).join('')||'<li class="none">No routes match. Choose another region or type.</li>'}</ul></section>
    <section class="detail" id="detail" aria-live="polite"></section>`
  }
  // Map units per screen pixel, so pins stay the same size at any zoom.
  unit(){const w=innerWidth>900,W=w?innerWidth-484:innerWidth,H=w?innerHeight-292:innerHeight*.38;return Math.max(this.vb[2]/W,this.vb[3]/H)}
  // Live map data: pick a real road and the game builds it.
  realView(){return `<section class="atlas" aria-label="Real-road map"><div class="regions" role="group" aria-label="Region">${[...Object.keys(regions),'Real roads'].map(k=>`<button class="chip" data-region="${k}" aria-pressed="${k===this.region}">${k}</button>`).join('')}</div><div id="mapbox"></div></section><section class="routes real" aria-label="Real roads"><p>Choose a road, or click a start and an end on the map. Roads up to 16 km work.</p><ul>${presets.map((p,i)=>`<li><button data-real="${i}"><b>${p.name}</b><span>${p.place}</span></button></li>`).join('')}</ul><p id="realmsg" role="status"></p></section><section class="detail" id="detail" aria-live="polite"></section>`}
  length(t){const b=buildTrack(t);return b.closed?b.len:b.finish-b.start}
  hit(t){return (this.region==='World'||region(t)===this.region)&&(this.type==='all'||t.type===this.type||(this.type==='circuit'&&t.type==='street'))}
  detail(){
    const e=$('#detail');if(!e)return;const d=this.d;if(this.region==='Real roads'&&!trackById('real')){e.innerHTML='<header><h2>Real roads</h2></header><p class="about">The game fetches the road line, terrain height and satellite ground from Mapbox when you choose a road, then builds it in 3D.</p>';return}const def=trackById(this.region==='Real roads'?'real':d.track)||trackById('araku'),two=def.type==='road',t=seasonTrack(buildTrack(def,two&&d.rev),d.season),S=seasonById(d.season),v=byId(d.veh),len=this.length(def),up=!d.rev
    const ms=modesFor(def);if(!ms.includes(d.mode))d.mode=ms[0];const key=t.key+'|'+d.mode+'|'+v.id,b=d.best[key],rival=['race','duel','endurance','drag'].includes(d.mode),spec=derive(v,d.tunes[v.id]),tg=d.mode==='trial'?targets(profileFor(t,spec).time):null
    const fact=(k,x)=>`<div><dt>${k}</dt><dd>${x}</dd></div>`
    e.innerHTML=`<header><h2>${def.name}</h2><p>${def.place}, ${types[def.type]}</p></header>
    <figure>${layoutSVG(t,440,230)}<figcaption><i class="k sta"></i>Start ${t.closed?'':'<i class="k fin"></i>Finish '}<i class="k up"></i>Uphill <i class="k dn"></i>Downhill <i class="k lv"></i>Level</figcaption>${profileSVG(t,440,54)}</figure>
    ${two?`<div class="seg" role="group" aria-label="Direction"><button data-rev="0" aria-pressed="${up}">Uphill</button><button data-rev="1" aria-pressed="${!up}">Downhill</button></div>`:`<p class="dir">${def.type==='drag'||def.type==='speed'?'One way, level':'Lap runs in the direction of the arrows'}</p>`}
    <p class="about">${def.about}</p>
    <h3>Season</h3><div class="opts"><label>Environment<select data-opt="season">${Object.entries(sets).map(([k,n])=>`<optgroup label="${n}">${seasons.filter(q=>q.set===k).map(q=>`<option value="${q.id}" ${q.id===S.id?'selected':''}>${q.name}</option>`).join('')}</optgroup>`).join('')}</select></label></div><p class="hint">${S.note}${S.grip<.95?` Grip is ${Math.round(S.grip*100)}% of dry.`:''}</p>
    <h3>Event</h3><div class="events" role="radiogroup" aria-label="Event">${ms.map(m=>`<button role="radio" data-mode="${m}" aria-checked="${m===d.mode}"><b>${modes[m].name}</b><span>${modes[m].blurb}</span></button>`).join('')}</div>
    <div class="opts">${rival?`<label>Rivals<select data-set="difficulty">${['Club','Pro','Expert'].map((n,i)=>`<option value="${i}" ${i===d.settings.difficulty?'selected':''}>${n}</option>`).join('')}</select></label>`:''}${d.mode==='free'?`<label>Traffic<select data-set="traffic"><option value="1" ${d.settings.traffic?'selected':''}>On</option><option value="" ${d.settings.traffic?'':'selected'}>Off</option></select></label>`:''}<label>Start time<select data-opt="clock">${[['','Route default ('+this.clock(def.time)+')'],['6.6','Dawn'],['12.5','Noon'],['17.7','Dusk'],['23','Night']].map(([a,n])=>`<option value="${a}" ${String(this.app.clock||'')===a?'selected':''}>${n}</option>`).join('')}</select></label></div>
    <dl class="facts">${fact('Length',km(len))}${fact('Width',def.width+' m')}${fact('Corners',t.corners.length)}${fact('Tightest radius',t.corners.length&&t.minR<900?Math.round(t.minR)+' m':'–')}${fact('Climb / drop',Math.round(t.gain)+' / '+Math.round(t.drop)+' m')}${fact('Steepest',(t.maxG*100).toFixed(1)+'%')}${fact('Longest straight',km(Math.min(len,longestStraight(t))))}${fact('Air density',Math.round(t.rho/1.225*100)+'%')}${fact('Surface',def.surface)}${fact('Safety',def.safety)}</dl>
    ${d.mode==='free'?`<p class="goals">Places found: <span>${(d.found[def.id]||[]).length} of 8</span></p>`:''}${tg?`<p class="goals">Medal times in this vehicle: <span>${medal('gold')}${fmt(tg.gold)}</span><span>${medal('silver')}${fmt(tg.silver)}</span><span>${medal('bronze')}${fmt(tg.bronze)}</span></p>`:''}
    <footer><button class="veh" data-tab="garage"><i style="background:${hex(d.colors[v.id]??v.color)}"></i><span><b>${v.name}</b>${classes[v.cls].name}${b?`, Best ${d.mode==='speed'?this.spd(b.v)+' '+this.units:fmt(b.v)} ${medal(b.m)}`:''}</span><em>Change</em></button><button class="go" data-go>Drive</button></footer>`
  }
  clock(h){return String(Math.floor(h)).padStart(2,'0')+':'+String(Math.round(h%1*60)).padStart(2,'0')}
  zoom(r){const was=this.region;this.region=r;if(r==='Real roads'){this.redraw();return}if(was==='Real roads'){this.app.real?.close();if(this.d.track.startsWith('real'))this.d.track='araku'}const a=this.vb.slice(),b=regions[r],t0=performance.now(),slow=matchMedia('(prefers-reduced-motion: reduce)').matches;const f=()=>{const q=slow?1:Math.min(1,(performance.now()-t0)/420),e=1-(1-q)**3;this.vb=a.map((v,i)=>v+(b[i]-v)*e);const s=$('#world');if(!s)return;s.setAttribute('viewBox',this.vb.join(' '));$$('.pin',s).forEach(p=>p.setAttribute('transform',p.getAttribute('transform').replace(/scale\(.*\)/,`scale(${this.unit()})`)));if(q<1)requestAnimationFrame(f)};this.redraw();f()}
  redraw(){const y=$('.routes ul')?.scrollTop||0,x=$('.detail')?.scrollTop||0;$('main').innerHTML=this.map();this.detail();$('.routes ul').scrollTop=y;$('.detail').scrollTop=x;this.dragMap()}
  dragMap(){const s=$('#world');if(!s){this.app.openReal();return}let p=null;s.onpointerdown=e=>{p=[e.clientX,e.clientY,...this.vb];this.moved=false};s.onpointermove=e=>{if(!p)return;const k=Math.max(this.vb[2]/s.clientWidth,this.vb[3]/s.clientHeight),dx=e.clientX-p[0],dy=e.clientY-p[1];if(Math.abs(dx)+Math.abs(dy)>5){this.moved=true;s.setPointerCapture(e.pointerId)}if(this.moved){this.vb[0]=p[2]-dx*k;this.vb[1]=p[3]-dy*k;s.setAttribute('viewBox',this.vb.join(' '))}};s.onpointerup=s.onpointercancel=()=>{p=null}}
  // ---- Garage ----
  garage(){
    const v=byId(this.d.veh);return `<section class="roster" aria-label="Vehicles"><div class="types" role="group" aria-label="Class">${Object.entries(classes).map(([k,c])=>`<button class="chip" data-cls="${k}" aria-pressed="${k===v.cls}">${c.name}</button>`).join('')}</div><p>${classes[v.cls].blurb}</p><ul>${vehicles.filter(q=>q.cls===v.cls).map(q=>{const m=measure(derive(q));return `<li><button data-veh="${q.id}" aria-pressed="${q.id===v.id}"><i style="background:${hex(this.d.colors[q.id]??q.color)}"></i><b>${q.name}</b><span>${Math.round(m.hp)} hp, ${q.kg} kg, ${q.drive}</span></button></li>`}).join('')}</ul></section><section class="sheet" id="sheet">${this.sheet()}</section>`
  }
  sheet(){
    const v=byId(this.d.veh),t=cleanTune(v,this.d.tunes[v.id]||stock),d=derive(v,t),m=measure(d),o=measure(derive(v)),row=(n,x,u,q,max,base,low)=>{const w=Math.min(100,q/max*100),z=Math.min(100,base/max*100),df=q-base,good=low?df<0:df>0;return `<div class="row"><dt>${n}</dt><dd>${x}<small>${u}</small></dd><span class="meter"><i style="width:${w}%"></i><b style="left:${z}%"></b></span>${Math.abs(df)>max*.002?`<em class="${good?'better':'worse'}">${df>0?'+':'−'}${Math.abs(df)<10?Math.abs(df).toFixed(2):Math.round(Math.abs(df))}</em>`:''}</div>`}
    const sel=(k,n,a,cur)=>`<label>${n}<select data-tune="${k}">${a.map((x,i)=>`<option value="${i}" ${i===cur?'selected':''}>${x}</option>`).join('')}</select></label>`,rg=(k,n,a,b,s,cur,l,r)=>`<label class="range">${n}<input type="range" data-tune="${k}" min="${a}" max="${b}" step="${s}" value="${cur}"><small><span>${l}</span><span>${r}</span></small></label>`
    return `<header><h2>${v.name}</h2><p>${v.year}, ${v.engine}, ${v.drive}${v.split&&v.split<1?` ${Math.round(v.split*100)}:${Math.round(100-v.split*100)}`:''}, ${v.gears===1?'single speed':v.gears+'-speed'}</p></header><p class="about">${v.note}</p>
    <dl class="spec">${row('Power',Math.round(m.hp),'hp',m.hp,1900,o.hp)}${row('Torque',Math.round(m.nm),'Nm',m.nm,2300,o.nm)}${row('Weight',Math.round(d.kg),'kg',d.kg,2200,v.kg,1)}${row('Top speed',this.spd(m.top),this.units,m.top,500,o.top)}${row('0–100 km/h',m.to100.toFixed(2),'s',m.to100,8,o.to100,1)}${row('Quarter mile',m.quarter.toFixed(2),'s',m.quarter,16,o.quarter,1)}${row('100–0 km/h',m.stop.toFixed(1),'m',m.stop,45,o.stop,1)}${row('Grip at 200 km/h',m.latG200.toFixed(2),'g',m.latG200,4,o.latG200)}</dl>
    <button class="ray" data-act="trace">Ray-traced photo</button><h3>Paint</h3><div class="swatches" role="group" aria-label="Paint">${[v.color,...palette.slice(1).filter(c=>c!==v.color)].map(c=>`<button data-color="${c}" aria-label="Colour ${hex(c)}" aria-pressed="${c===(this.d.colors[v.id]??v.color)}" style="background:${hex(c)}"></button>`).join('')}</div>
    <h3>Tuning</h3>${v.race?'<p class="hint">Race machines have one engine stage and a fixed minimum weight.</p>':''}<div class="tune">${sel('engine','Engine',['Stock','Stage 1 (+7%)','Stage 2 (+15%)','Stage 3 (+25%)'].slice(0,maxStage(v)+1),t.engine)}${v.race?'':sel('weight','Weight',['Stock','Lightened (−4%)','Stripped (−8%)'],t.weight)}${sel('tyre','Tyres',['Hard','Medium','Soft'],t.tyre)}${rg('aero',v.cls==='bike'?'Fairing trim':'Downforce',-1,1,.1,t.aero,'Low drag','High grip')}${rg('final','Final drive',.85,1.15,.01,t.final,'Longer','Shorter')}${rg('bias','Brake bias',.5,.72,.01,t.bias,'Rear','Front')}${rg('balance','Chassis balance',-1,1,.1,t.balance,'Understeer','Oversteer')}</div><footer><button data-stock>Reset tuning</button><button class="go" data-tab="map">Choose route</button></footer>`
  }
  // ---- Records and settings ----
  records(){
    const all=Object.entries(this.d.best);if(!all.length)return `<div class="page"><h2>Records</h2><p>No times yet. Finish an event and your best result for each route and vehicle appears here.</p><button class="go" data-tab="map">Choose route</button></div>`
    return `<div class="page"><h2>Records</h2><p>Your best results, stored in this browser.</p><div class="scroll"><table><thead><tr><th>Route</th><th>Event</th><th>Vehicle</th><th>Best</th><th>Medal</th></tr></thead><tbody>${all.map(([k,b])=>{const [tk,m,v]=k.split('|'),[t,sn]=tk.split('@'),r=t.endsWith('-r'),d=trackById(t.replace('-r',''));return d&&modes[m]&&byId(v)?`<tr><td>${d.name}${d.type==='road'?r?' (downhill)':' (uphill)':''}${sn?`<br><small>${seasonById(sn).name}</small>`:''}</td><td>${modes[m].name}</td><td>${byId(v).name}</td><td>${m==='speed'?this.spd(b.v)+' '+this.units:fmt(b.v)}</td><td>${medal(b.m)||'–'}</td></tr>`:''}).join('')}</tbody></table></div></div>`
  }
  settings(){
    const s=this.d.settings,tg=(k,n,h)=>`<label class="toggle"><input type="checkbox" data-set="${k}" ${s[k]?'checked':''}><span><b>${n}</b>${h}</span></label>`,sl=(k,n,a)=>`<label>${n}<select data-set="${k}">${a.map(([v,x])=>`<option value="${v}" ${String(s[k])===String(v)?'selected':''}>${x}</option>`).join('')}</select></label>`
    return `<div class="page"><h2>Settings</h2><div class="cols"><section><h3>Driving aids</h3>${tg('abs','Anti-lock brakes','Keeps steering under full braking.')}${tg('tcs','Traction control','Limits wheelspin.')}${tg('stability','Stability control','Catches slides early. Turn it off to drift.')}${tg('auto','Automatic gearbox','Turn off to shift with Q and E.')}</section><section><h3>Display and sound</h3>${sl('quality','Graphics',[['auto',`Automatic (${levels[this.app.stage.gpu.level].name} for this device)`],[0,'Low'],[1,'Medium'],[2,'High'],[3,'Ultra']])}<p class="hint">Medium adds wet-road reflections, bloom and grass. High adds live paint reflections and smoother edges. Ultra adds ambient shading and full-detail shadows.</p>${sl('units','Units',[['km/h','km/h'],['mph','mph']])}${sl('touch','Touch controls',[['auto','Automatic'],['on','Always'],['off','Never']])}<label class="range">Volume<input type="range" data-set="volume" min="0" max="1" step=".05" value="${s.volume}"></label></section><section><h3>Controls</h3><table><thead><tr><th>Action</th><th>Keyboard</th><th>Gamepad</th></tr></thead><tbody>${keys.map(k=>`<tr>${k.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></section><section><h3>Saved data</h3><p>Records, tuning and ghosts are kept only in this browser.</p><button data-reset>Erase saved data</button></section></div></div>`
  }
  click(e){
    const b=e.target.closest('button,[data-track]');if(!b)return;const s=b.dataset,d=this.d,A=this.app;A.sound.start()
    if('tab' in s)this.show(s.tab);else if(s.region)this.zoom(s.region);else if(s.type){this.type=s.type;this.redraw()}
    else if(s.track&&b.closest('#app main.map')){if(this.moved){this.moved=false;return}d.track=s.track;d.mode=modesFor(trackById(s.track))[0];A.store.save();this.redraw();if(innerWidth<900)$('#detail').scrollIntoView({behavior:'smooth'})}
    else if(s.rev){d.rev=s.rev==='1';A.store.save();this.detail()}else if(s.mode){d.mode=s.mode;A.store.save();this.detail()}
    else if('go' in s)A.play()
    else if(s.cls){d.veh=vehicles.find(v=>v.cls===s.cls).id;A.store.save();this.show('garage')}else if(s.veh){d.veh=s.veh;A.store.save();this.show('garage')}
    else if(s.color){d.colors[d.veh]=+s.color;A.store.save();this.show('garage')}else if('stock' in s){delete d.tunes[d.veh];A.store.save();$('#sheet').innerHTML=this.sheet()}
    else if('reset' in s){if(b.dataset.sure){A.store.reset();A.applySettings();this.show('settings')}else{b.dataset.sure=1;b.textContent='Erase everything? Press again'}}
    else if(s.act)A.act(s.act)
    else if(s.real)A.pickReal(+s.real)
    else if(s.room)A.room(s.room,s)
  }
  change(e){
    const i=e.target,s=i.dataset,d=this.d,A=this.app
    if(s.tune){const v=byId(d.veh);d.tunes[d.veh]=cleanTune(v,{...stock,...d.tunes[d.veh],[s.tune]:+i.value});A.store.save();const f=s.tune,y=$('#sheet').scrollTop;const h=document.createElement('div');h.innerHTML=this.sheet();$('.spec').replaceWith($('.spec',h));$('#sheet').scrollTop=y;void f}
    else if(s.set){d.settings[s.set]=i.type==='checkbox'?i.checked:['units','touch'].includes(s.set)?i.value:s.set==='traffic'?!!i.value:s.set==='quality'?(i.value==='auto'?'auto':+i.value):+i.value;A.store.save();A.applySettings()}
    else if(s.opt==='clock')A.clock=i.value
    else if(s.opt==='season'){d.season=i.value;A.store.save();const y=$('#detail').scrollTop;this.detail();$('#detail').scrollTop=y;$('[data-opt=season]').focus()}
    else if(s.rs)A.roomSet(s.rs,i.type==='checkbox'?i.checked:i.value)
    else if(s.name!==undefined){d.name=i.value.slice(0,16);A.store.save()}
  }
  // ---- Multiplayer ----
  multi(){return '<div class="page" id="room"></div>'}
  // Updates arrive at any moment, so never redraw under a click or an open menu.
  roomView(){
    const e=$('#room');if(!e)return;if(!e.dataset.on){e.dataset.on=1;const go=()=>{clearTimeout(this.rt);this.busyUntil=0;if(this.due){this.due=false;this.roomView()}};e.addEventListener('pointerdown',v=>{this.busyUntil=performance.now()+(v.target.closest('select')?15000:1500);clearTimeout(this.rt);this.rt=setTimeout(go,this.busyUntil-performance.now())},true);e.addEventListener('click',v=>{if(!v.target.closest('select'))setTimeout(go,0)});e.addEventListener('change',()=>setTimeout(go,0));e.addEventListener('focusout',v=>{if(v.target.closest('select'))setTimeout(go,0)})}
    if(performance.now()<(this.busyUntil||0)){this.due=true;return}
    const A=this.app,n=A.net,d=this.d,esc=x=>String(x).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';')
    if(!n?.role){const keep=$('#code')?.value||A.invite||'';e.innerHTML=`<h2>Multiplayer</h2><p>Race or explore with up to ${MAX} drivers in a private room. Only people with the code can join.</p>
      <label class="name">Your name<input id="who" data-name maxlength="16" value="${esc(d.name)}" placeholder="Driver" autocomplete="nickname"></label>
      <div class="cols two"><section><h3>Create a room</h3><p>You choose the route, season and rules, then share the code.</p><button class="go" data-room="create" ${A.busy?'disabled':''}>Create room</button></section>
      <section><h3>Join a room</h3><label>Room code<input id="code" value="${esc(keep)}" maxlength="8" placeholder="ABC234" autocapitalize="characters" autocomplete="off" spellcheck="false"></label><button class="go" data-room="join" ${A.busy?'disabled':''}>Join room</button></section></div><p id="roommsg" role="status">${esc(A.note||'')}</p><p class="hint">Players connect directly to each other, so people in your room can see your IP address. Share codes only with people you trust.</p>`;return}
    const r=n.room,h=n.role==='host',s=r.set,ps=h?r.view():r.players,me=ps.find(p=>p.id===(h?r.me.id:r.id)),def=trackById(s.track),t=seasonTrack(buildTrack(def,s.rev),s.season),link=location.origin+'/#room='+n.code,f=document.activeElement?.dataset?.rs
    const sel=(k,l,o)=>`<label>${l}<select data-rs="${k}" ${h?'':'disabled'}>${o.map(([v,x])=>`<option value="${v}" ${String(s[k])===String(v)?'selected':''}>${x}</option>`).join('')}</select></label>`,tg=(k,l)=>`<label class="toggle"><input type="checkbox" data-rs="${k}" ${s[k]?'checked':''} ${h?'':'disabled'}><span><b>${l}</b></span></label>`
    e.innerHTML=`<div class="roomhead"><div><h2>${h?'Your room':'Room'}</h2><p class="code" aria-label="Room code">${n.code}</p></div><div class="stack h"><button data-room="copy" data-link="${link}">Copy invite link</button><button data-room="leave">Leave room</button></div></div><p id="roommsg" role="status">${esc(A.note||'')}</p>
    <div class="cols room"><section><h3>Drivers <small>${ps.length} of ${s.max}</small></h3><ul class="drivers">${ps.map(p=>`<li class="${p.id===me?.id?'me':''}"><i style="background:${hex(p.color)}"></i><span><b>${esc(p.name)}</b>${byId(p.veh).name}${p.host?', host':p.ping?`, ${p.ping} ms`:''}</span><em class="${p.host||p.ready?'yes':''}">${p.in&&r.phase==='race'?'Driving':p.host?'Host':p.ready?'Ready':'Not ready'}</em>${h&&!p.host?`<button data-room="kick" data-id="${p.id}" aria-label="Remove ${esc(p.name)}">Remove</button>`:''}</li>`).join('')}</ul>
      <h3>Your vehicle</h3><label><select data-rs="mycar">${vehicles.filter(v=>s.cls==='any'||v.cls===s.cls).map(v=>`<option value="${v.id}" ${v.id===me?.veh?'selected':''}>${v.name} (${classes[v.cls].name})</option>`).join('')}</select></label><p class="hint">Your garage paint and tuning are used.</p>
      <h3>Quick messages</h3><div class="types">${phrases.map((p,i)=>`<button class="chip" data-room="say" data-i="${i}">${p}</button>`).join('')}</div></section>
    <section><h3>Event</h3><figure>${layoutSVG(t,440,190)}</figure><div class="tune">${sel('track','Route',tracks.map(q=>[q.id,q.name]))}${def.type==='road'?sel('rev','Direction',[[false,'Uphill'],[true,'Downhill']]):''}${sel('mode','Mode',[['race','Race'],['free','Free roam']])}${s.mode==='race'&&t.closed?sel('laps','Laps',[1,2,3,5,8,10,15,20].map(q=>[q,q])):''}${sel('season','Season',seasons.map(q=>[q.id,q.name]))}${sel('clock','Start time',[['','Route default'],['6.6','Dawn'],['12.5','Noon'],['17.7','Dusk'],['23','Night']])}${sel('cls','Vehicle class',[['any','Any class'],...Object.entries(classes).map(([k,c])=>[k,c.name])])}${sel('max','Player limit',[2,3,4,5,6,7,8,9,10].map(q=>[q,q]))}</div>${tg('contact','Cars can touch')}${tg('locked','Lock the room to new players')}
      ${h?`<button class="go wide" data-room="start" ${r.canStart?'':'disabled'}>${s.mode==='race'?'Start race':'Start free roam'}</button><p class="hint">${r.canStart?'Everyone is ready.':ps.length<2&&s.mode==='race'?'A race needs at least two drivers.':'Waiting for every driver to be ready.'}</p>`:`<button class="go wide" data-room="ready" aria-pressed="${!!me?.ready}">${me?.ready?'Not ready after all':'I’m ready'}</button><p class="hint">The host starts the event.</p>`}</section></div>`
    if(f)$(`[data-rs=${f}]`,e)?.focus()
  }
  standings(){const b=$('#stand');if(!b)return;const s=this.app.session;b.innerHTML=s.table().map((q,i)=>`<tr class="${q.you?'me':''}"><td>${i+1}</td><td>${String(q.name).replace(/[<&]/g,'')}</td><td>${q.veh}</td><td>${q.time===null?'–':q.time===Infinity?'Left':q.time>=1e6?'Driving':fmt(q.time)}</td></tr>`).join('')}
  // ---- In-game panels ----
  overlay(html,cls=''){this.el.innerHTML=`<div class="veil ${cls}"><div class="panel" role="dialog" aria-modal="true">${html}</div></div>`;document.body.dataset.screen='over';$('button',this.el)?.focus()}
  clear(){this.el.innerHTML='';document.body.dataset.screen='drive'}
  loading(name){this.el.innerHTML=`<div class="veil load"><p role="status">${name}<small id="step">Preparing</small></p></div>`;document.body.dataset.screen='over'}
  photo(v){this.overlay(`<h2>Ray-traced photo</h2><p>${v.name}. Every light bounce is followed, so the picture sharpens over time.</p><canvas id="ray" width="960" height="540"></canvas><p id="rays" role="status">Preparing</p><div class="stack h"><button class="go" data-act="savephoto">Save picture</button><button data-act="closephoto">Close</button></div>`,'wide');return $('#ray')}
  pause(){const s=this.app.session;this.overlay(`<h2>Paused</h2><p>${s.t.def.name}, ${modes[s.mode].name}</p><div class="stack"><button class="go" data-act="resume">Resume</button><button data-act="map">Open map</button>${s.net?'':'<button data-act="restart">Restart</button>'}<button data-act="camera">Camera: ${cameras[this.app.stage.view]}</button><button data-act="${s.net?'lobby':'quit'}">${s.net?'Back to room':'Leave event'}</button></div><details><summary>Controls</summary><table><tbody>${keys.map(k=>`<tr><td>${k[0]}</td><td>${k[1]}</td></tr>`).join('')}</tbody></table></details>`)}
  trackMap(){const s=this.app.session,t=s.t;this.overlay(`<h2>${t.def.name}</h2><p>${t.def.place}${t.def.type==='road'?t.reverse?', Downhill':', Uphill':''}, ${Math.round(s.progress*100)}% complete</p><figure>${layoutSVG(t,640,400,{id:'live'})}<figcaption><i class="k you"></i>You <i class="k sta"></i>Start <i class="k up"></i>Uphill <i class="k dn"></i>Downhill</figcaption>${profileSVG(t,640,60)}</figure><div class="stack h"><button class="go" data-act="resume">Resume</button><button data-act="${s.net?'lobby':'quit'}">${s.net?'Back to room':'Choose another route'}</button></div>`,'wide');return $('#live')}
  results(r,record){
    if(this.app.session.net){this.overlay(`<h2>${r.mode==='race'?'Finished':'Free roam'}</h2><p class="big">${fmt(r.time)}</p><p>Times update as other drivers finish.</p><table><tbody id="stand"></tbody></table><div class="stack"><button class="go" data-act="lobby">Back to room</button></div>`);this.standings();return}
    const n=r.pos===1?'You won':r.mode==='trial'?(r.valid?'Lap complete':'Lap not counted'):r.mode==='speed'?'Run complete':`You finished ${r.pos}${['','st','nd','rd'][r.pos]||'th'}`,t=this.app.session.t,big=r.mode==='speed'?`${this.spd(r.peak)} ${this.units}`:r.mode==='drag'?(r.et?r.et.toFixed(3)+' s':'–'):r.mode==='endurance'?km(r.dist):fmt(r.time)
    const why=r.mode==='trial'&&!r.valid?'<p>You left the road or used a reset, so this time does not count.</p>':r.foul?'<p>Red light: you moved before green, so the run is lost.</p>':''
    this.overlay(`<h2>${r.foul?'Red light':n} ${medal(r.medal)}</h2><p class="big">${big}</p>${record?'<p class="rec">New personal best</p>':''}${why}
    ${r.mode==='drag'?`<dl class="facts"><div><dt>Reaction</dt><dd>${r.react?r.react.toFixed(3)+' s':'–'}</dd></div><div><dt>Trap speed</dt><dd>${this.spd(r.trap||0)} ${this.units}</dd></div></dl>`:''}
    ${r.list.length>1?`<table><tbody>${r.list.map((q,i)=>`<tr class="${q.you?'me':''}"><td>${i+1}</td><td>${q.name}</td><td>${q.veh}</td><td>${r.mode==='endurance'?km(q.dist)+', '+q.stops+' stops':r.foul&&q.you?'Foul':fmt(q.time)}</td></tr>`).join('')}</tbody></table>`:`<dl class="facts"><div><dt>Peak speed</dt><dd>${this.spd(r.peak)} ${this.units}</dd></div><div><dt>Route</dt><dd>${t.def.name}</dd></div></dl>`}
    <div class="stack h"><button class="go" data-act="restart">Drive again</button><button data-act="quit">Back to map</button></div>`)
  }
}

void cleanCode;void validCode
