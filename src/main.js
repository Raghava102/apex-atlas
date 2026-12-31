import '@fontsource-variable/overpass/wght.css'
import './style.css'
import {Store} from './store.js'
import {Sound} from './audio.js'
import {Input} from './input.js'
import {Stage,cameras} from './gfx/stage.js'
import {UI} from './ui/ui.js'
import {Hud} from './ui/hud.js'
import {fit} from './ui/maps.js'
import {byId,secrets} from './sim/vehicles.js'
import {trackById,darkRoad} from './sim/tracks.js'
import {buildTrack} from './sim/track.js'
import {Session} from './sim/session.js'
import {TICK} from './sim/physics.js'
import {Terrain} from './sim/terrain.js'
import {seasonTrack,seasonFor} from './sim/seasons.js'
import {setLive,getLive} from './sim/tracks.js'
import {forget} from './sim/track.js'
import {Net} from './net/link.js'
import {Remote,packState,cleanCode,validCode,phrases} from './net/room.js'
import {themes} from './sim/themes.js'
import * as T from 'three'
class App{
  constructor(){
    this.store=new Store();this.net=null;this.invite=cleanCode((location.hash.match(/^#room=([\w-]+)/)||[])[1]);this.sound=new Sound();this.clock='';this.state='menu'
    try{this.stage=new Stage(document.querySelector('#view'))}catch(e){document.querySelector('#app').innerHTML='<div class="veil"><div class="panel"><h2>3D graphics are unavailable</h2><p>Apex Atlas needs WebGL 2. Turn on hardware acceleration in your browser settings, or try a current version of Chrome, Edge, Firefox or Safari.</p></div></div>';throw e}
    this.input=new Input((c)=>this.key(c));this.ui=new UI(this);this.hud=new Hud(this);this.applySettings();this.ui.show(this.invite?'multi':'map');addEventListener('hashchange',()=>{const c=cleanCode((location.hash.match(/^#room=([\w-]+)/)||[])[1]);if(c&&this.state==='menu'&&!this.net?.role){this.invite=c;this.ui.show('multi')}});addEventListener('pagehide',()=>this.net?.leave());this.last=performance.now();this.acc=0
    document.addEventListener('visibilitychange',()=>{if(document.hidden){if(this.state==='drive')this.act('pause');this.sound.ctx?.suspend()}else this.sound.ctx?.resume()})
    document.querySelector('#view').addEventListener('webglcontextlost',e=>{e.preventDefault();this.ui.overlay('<h2>Graphics were reset</h2><p>The browser stopped the 3D view. Reload the page to carry on. Your records are safe.</p>')})
    requestAnimationFrame(t=>this.frame(t))
  }
  applySettings(){const s=this.store.d.settings;const want=s.quality==='auto'?this.stage.gpu.level:s.quality;if(this.stage.quality!==want)this.stage.setQuality(s.quality);this.sound.set(s.volume);if(this.session){this.session.units=s.units;Object.assign(this.session.car.assists,this.assists())}}
  assists(){const {abs,tcs,stability,auto}=this.store.d.settings;return {abs,tcs,stability,auto}}
  preview(){const d=this.store.d,v=byId(d.veh);this.stage.showVehicle(v,d.colors[v.id])}
  // Load a route and start. A room passes its own settings in `room`.
  async play(room=null,dark=false){
    const d=this.store.d,real=!room&&!dark&&this.ui.region==='Real roads'&&getLive(),def=dark?darkRoad:room?trackById(room.set.track):real||trackById(d.track),v=byId(room?room.veh:d.veh),mode=dark?'free':room?room.set.mode:d.mode,season=dark?'clear':seasonFor(def,room?room.set.season:d.season),id=this.run=(this.run||0)+1
    this.state='load';this.real?.close();this.ui.loading(def.name);this.sound.start();const note=m=>{const e=document.querySelector('#step');if(e)e.textContent=m},wait=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,20)));await wait()
    try{
      const base=buildTrack(def,def.type==='road'&&!dark&&(room?room.set.rev:d.rev)),t=seasonTrack(base,season),rk=t.key+'|'+v.id;this.gkey=rk;note('Shaping the terrain');await wait();const land=new Terrain(base,{roam:mode==='free',detail:this.stage.q.detail,dem:real?this.realData.dem:null})
      const ghost=mode==='trial'&&!def.real?this.store.ghost(rk):null,s=new Session(t,v,{mode,tune:d.tunes[v.id],assists:this.assists(),difficulty:d.settings.difficulty,ghost,color:d.colors[v.id],land,traffic:mode==='free'&&!dark&&(room||d.settings.traffic)&&['road','street'].includes(def.type)?(room?0:12):0,slot:room?room.slot:null,scenery:land,laps:room?room.set.laps:undefined})
      s.units=d.settings.units;s.known=new Set(def.real?[]:d.found[def.id]||[]);const clock=dark?'':room?room.set.clock:this.clock;if(clock)s.day0=+clock*3600;if(room){s.count=1e9;this.addRemotes(s)}
      let photo=null;if(real&&this.realData.photo){const c=new T.CanvasTexture(this.realData.photo.canvas);c.colorSpace=T.SRGBColorSpace;c.flipY=false;c.anisotropy=8;photo={map:c,box:new T.Vector4(...this.realData.photo.box)}}
      if(!await this.stage.load(s,land,{color:d.colors[v.id],photo,note})||id!==this.run)return
      this.session=s;const tc=d.settings.touch==='on'||(d.settings.touch==='auto'&&matchMedia('(pointer: coarse)').matches);this.hud.mount(s,tc);this.input.clear();if(tc)this.input.mountTouch(this.hud.el);this.sound.engineFor(v);this.sound.setFalls(this.stage.world.spouts||[])
      this.ui.clear();this.state='drive';this.input.active=true;this.last=performance.now();this.acc=0;if(s.mode==='speed')this.hud.say('Hold full throttle to the finish',2600);if(s.mode==='endurance')this.hud.say('Stop in the yellow bay to pit',2600);if(dark)this.hud.say('Something waits at the end',4200);else if(s.mode==='free')this.hud.say('Explore anywhere. Follow the arrow to a place',3200)
    }catch(e){console.error(e);if(id===this.run){this.stage.unload();this.session=null;this.state='menu';this.ui.show(room?'multi':'map');const m=document.querySelector(room?'#roommsg':'#realmsg');if(m)m.textContent='The route could not be built. Try a lower graphics level.'}}
  }
  quit(tab='map'){this.run=(this.run||0)+1;this.stage.unload();this.session=null;this.hud.hide();this.sound.silence();this.input.active=false;this.state='menu';this.ui.show(tab)}
  // ---- Rooms ----
  driver(){const d=this.store.d,v=byId(d.veh);return {name:d.name||'Driver',veh:v.id,color:d.colors[v.id]??v.color,tune:d.tunes[v.id]||{}}}
  hooks(){return {now:()=>performance.now(),onChange:()=>this.roomChange(),onEvent:(t,e)=>this.roomEvent(t,e)}}
  async room(a,s){
    const U=this.ui,say=m=>{this.note=m;U.roomView()}
    if(a==='create'||a==='join'){if(this.busy)return;const code=cleanCode(document.querySelector('#code')?.value);if(a==='join'&&!validCode(code)){say('Enter the six-character room code.');return}this.invite=code;this.busy=true;say(a==='create'?'Creating your room…':'Joining…');const n=new Net(this.hooks());try{if(a==='create'){const d=this.store.d,t=trackById(d.track);await n.host(this.driver(),{track:t&&!t.real?t.id:'araku',rev:d.rev,mode:'race',season:d.season})}else await n.join(this.driver(),code);this.net=n;this.note='';history.replaceState(null,'','#room='+n.code)}catch(e){n.leave();this.note=e.message}this.busy=false;U.show('multi');return}
    const n=this.net,r=n?.room;if(!r)return
    if(a==='leave'){n.leave();this.net=null;this.invite='';history.replaceState(null,'',location.pathname);say('You left the room.')}
    else if(a==='copy'){try{await navigator.clipboard.writeText(s.link);say('Invite link copied.')}catch{say('Share this link: '+s.link)}}
    else if(a==='kick')r.kick(+s.id);else if(a==='ready')r.send({t:'ready',on:!r.players.find(p=>p.id===r.id)?.ready})
    else if(a==='say')n.role==='host'?r.say(r.me,+s.i):r.send({t:'say',i:+s.i})
    else if(a==='start'){const m=r.start();if(m)this.begin({...m,at:m.at})}
  }
  roomSet(k,v){const n=this.net,r=n?.room;if(!r)return;if(k==='mycar'){const d=this.store.d;d.veh=v;this.store.save();n.role==='host'?r.myCar(this.driver()):r.send({t:'car',...this.driver()});return}if(n.role==='host')r.change({[k]:k==='rev'?v==='true'||v===true:['laps','max'].includes(k)?+v:v})}
  roomChange(){const r=this.net?.room;if(!r)return;if(this.session?.net){this.addRemotes(this.session);for(const p of this.people()){const o=this.session.rivals.find(q=>q.id===p.id);if(o)o.finished=p.fin}if(this.state==='results')this.ui.standings()}if(this.state==='menu')this.ui.roomView()}
  people(){const n=this.net,r=n.room;return (n.role==='host'?r.view():r.players).filter(p=>p.id!==(n.role==='host'?r.me.id:r.id))}
  addRemotes(s){for(const p of this.people())if(p.in&&!s.rivals.some(q=>q.id===p.id))s.rivals.push(new Remote(p,s.t,this.net.room.set.contact))}
  begin(m){const r=this.net.room;this.startAt=m.at;const me=this.net.role==='host'?r.me:r.players.find(p=>p.id===r.id);this.play({set:r.set,slot:m.slot,veh:me?.veh||this.store.d.veh})}
  roomEvent(t,e){
    const s=this.session
    if(t==='start')this.begin(e);else if(t==='snap'){if(s?.net)for(const [id,a] of e.l){const o=s.rivals.find(q=>q.id===id);if(o)o.push(e.at,a)}}
    else if(t==='left'){const o=s?.rivals.find(q=>q.id===e.id);if(o){o.gone=true;this.hud.say(o.name+' left',1600)}}
    else if(t==='say'){const m=e.p.name+': '+phrases[e.i];if(s&&this.state==='drive')this.hud.say(m,2600);else{this.note=m;this.ui.roomView()}}
    else if(t==='closed'){this.net=null;this.note=e||'The room closed.';history.replaceState(null,'',location.pathname);if(this.state==='menu')this.ui.show('multi');else this.quit('multi')}
    else if(t==='join'&&this.state==='drive')this.hud.say(e.name+' joined',1600)
  }
  // ---- Real roads ----
  async openReal(){const el=document.querySelector('#mapbox');if(!el)return;const {RealMap}=await import('./ui/real.js');this.real?.close();const m=this.real=new RealMap(el,p=>p?this.useReal(p):this.say('Now click the end point.'));try{await m.open();if(this.roadLine)m.show(this.roadLine)}catch(e){this.say(e.message)}}
  say(m){const e=document.querySelector('#realmsg');if(e)e.textContent=m}
  async pickReal(i){const {presets}=await import('./sim/real.js');this.useReal(presets[i])}
  async useReal(p){if(this.loadingReal)return;this.loadingReal=true;try{const {fetchRoad,buildReal}=await import('./ui/real.js');this.say('Finding the road…');const coords=await fetchRoad(p.from,p.to);this.roadLine=coords;this.real?.show(coords);const r=await buildReal({...p,coords},m=>this.say(m+'…'));forget('real');this.realData=r;setLive(r.def);themes.real.side=Math.abs(r.def.lon)<30||r.def.lon<-30?-1:1;this.store.d.rev=false;this.store.d.mode='free';r.def.photo=!!r.photo;if(!r.photo)r.def.about='Built from live map data: the real road line and terrain height.';this.say(r.def.name+' is ready to drive.'+(r.photo?'':' Satellite images are not available from Mapbox right now, so the game’s own ground is used.'));this.ui.detail()}catch(e){this.say(e instanceof TypeError?'The map service could not be reached. Check your connection.':e.message)}this.loadingReal=false}
  key(c){
    if(this.state==='drive'){const s=this.session;if(c==='Escape'||c==='KeyP')this.act('pause');else if(c==='KeyC')this.act('camera');else if(c==='KeyM')this.act('map');else if(c==='KeyR')s.recover();else if(c==='KeyE')s.car.shiftUp();else if(c==='KeyQ')s.car.shiftDown()}
    else if((this.state==='pause'||this.state==='map')&&(c==='Escape'||c==='KeyM'||c==='KeyP'))this.act('resume')
  }
  act(a){
    if(a==='pause'&&this.state==='drive'){this.state='pause';this.ui.pause();this.sound.silence()}
    else if(a==='map'&&['drive','pause'].includes(this.state)){this.state='map';this.sound.silence();const v=this.ui.trackMap(),f=fit(this.session.t,640,400,22).f,dot=(x,z,k,r)=>{const p=f(x,z);v.insertAdjacentHTML('beforeend',`<circle class="${k}" cx="${p[0]}" cy="${p[1]}" r="${r}"/>`)};for(const r of this.session.rivals)dot(r.pos.x,r.pos.z,'riv',6);dot(this.session.car.x,this.session.car.z,'you',9)}
    else if(a==='resume'){this.ui.clear();this.state='drive';this.input.clear();this.last=performance.now()}
    else if(a==='restart')this.play(null,!!this.session?.t.def.hidden);else if(a==='goback')this.play();else if(a==='takeprize'){const d=this.store.d;d.veh=secrets[0].id;this.store.save();this.play()}else if(a==='quit')this.quit();else if(a==='lobby')this.quit('multi')
    else if(a==='trace')this.trace();else if(a==='savephoto')this.ray?.save();else if(a==='closephoto'){this.ray?.stop();this.ray=null;this.ui.show('garage')}
    else if(a==='camera'){this.stage.view=(this.stage.view+1)%cameras.length;this.stage.snap=true;if(this.state==='pause')this.ui.pause();else this.hud.say(cameras[this.stage.view],900)}
  }
  async trace(){const d=this.store.d,v=byId(d.veh),c=this.ui.photo(v),st=document.querySelector('#rays');try{const {trace}=await import('./gfx/trace.js');this.ray=await trace(c,v,d.colors[v.id],{onSample:(n,m)=>{st.textContent=n>=m?'Finished':`Tracing light: ${Math.round(n/m*100)}%`}})}catch(e){console.warn(e);st.textContent='Ray tracing is not supported on this device.'}}
  events(){
    const s=this.session,d=this.store.d,h=this.hud,S=this.sound
    for(const e of s.drain()){
      if(e.type==='count'){h.say(String(e.n),900,'count');S.beep(440)}else if(e.type==='go'){if(s.mode!=='free'){h.say(s.mode==='drag'?'':'Go',800,'count');S.beep(880,.4)}}
      else if(e.type==='foul'){h.say('Red light',2200,'warn');S.beep(180,.5)}else if(e.type==='invalid')h.say('Off the road. Time not counted',1900,'warn')
      else if(e.type==='contact')S.thud(e.v/20);else if(e.type==='pitin')S.beep(330);else if(e.type==='pitout'){h.say('Go',900,'count');S.beep(660)}else if(e.type==='recover')h.say('Reset',700);else if(e.type==='knock')S.thud(Math.min(.5,e.v/60))
      else if(e.type==='gate'){S.beep(110,1.2);S.silence();this.play(null,true);return}
      else if(e.type==='key'){const v=secrets[0],fresh=this.store.unlock(v.id);[523,659,784,1047].forEach((f,i)=>setTimeout(()=>S.beep(f,.5),i*140));this.state='prize';S.silence();this.ui.prize(v,fresh,trackById(d.track)?.name||'the map');return}
      else if(e.type==='found'){const fresh=!s.known.has(e.spot.id);if(fresh){if(!s.t.def.real)this.store.spot(s.t.id,e.spot.id);h.say('Found: '+e.spot.name,2600);S.beep(660,.18);setTimeout(()=>S.beep(990,.3),150);const m=this.stage.world.marks.find(q=>q.id===e.spot.id);if(m)m.m.visible=false}}
      else if(e.type==='lap'){
        const key=s.t.key+'|'+s.mode+'|'+s.d.v.id;let rec=false
        if(s.mode==='trial'){const m=e.valid?this.medal(e.time):null;if(e.valid){rec=(s.t.def.real?false:this.store.record(key,e.time,m));if(rec&&e.rec){s.ghost=e.rec;this.hud.gi=0;this.store.saveGhost(this.gkey,e.rec)}}h.say(e.valid?(rec?'New best ':'')+(e.time<3600?this.t(e.time):''):'Lap not counted',2600)}
        this.lapRecord=rec
      }else if(e.type==='finish'){
        const r=e.results,key=s.t.key+'|'+s.mode+'|'+s.d.v.id;let rec=s.mode==='trial'&&this.lapRecord;if(s.mode==='speed')rec=this.store.record(key,r.peak,null,true);else if(s.mode==='drag'&&!r.foul&&r.et)rec=this.store.record(key,r.et,r.medal);else if(!s.net&&!s.t.def.real&&(s.mode==='race'||s.mode==='duel')&&r.time)rec=this.store.record(key,r.time,r.medal)
        if(s.net&&s.mode==='race')this.net?.finish(r.time);this.state='done';this.doneAt=performance.now();this.pending=[r,s.net?false:rec]
      }
    }
  }
  t(x){const m=Math.floor(x/60);return m+':'+(x%60).toFixed(3).padStart(6,'0')}
  medal(x){const r=x/this.session.ref;return r<=1.12?'gold':r<=1.25?'silver':r<=1.45?'bronze':null}
  // Everything the sound engine needs to know about this moment.
  hear(s,c){
    const d=s.d,st=this.stage,w=st.world,e=st.eye,f=(this.fw||(this.fw=new T.Vector3())).copy(st.look).sub(e).normalize(),th=w.th,cars=[...s.rivals.filter(r=>!r.gone&&Number.isFinite(r.pos.x)),...(s.traffic?s.traffic.cars.filter(q=>q.live):[])]
    this.sound.update({rpm:c.rpm,gas:s.state==='grid'?s.revs||0:c.gas,boost:c.boost,speed:c.u,squeal:c.off||c.u<4?0:Math.min(1,Math.max(0,Math.max(Math.abs(c.slipF),Math.abs(c.slipR))-.085)*7+c.spin*.4),off:c.off,water:c.water,season:w.season,night:w.night,trees:Math.min(1,(th.density||0)*(th.tree==='rock'?0:1)),nature:th.build?.25:1,closed:!!th.build,inside:st.view===3,eye:e,fwd:f,vx:Math.sin(c.yaw)*c.u,vz:Math.cos(c.yaw)*c.u,cars})
    if(c.puddle>.35&&Math.abs(c.u)>5&&performance.now()>(this.wet||0)){this.wet=performance.now()+170;this.sound.splash(Math.min(1,Math.abs(c.u)/32))}
  }
  frame(now){
    requestAnimationFrame(t=>this.frame(t));const raw=now-this.last,dt=Math.min(this.session?.net?.25:.1,Math.max(0,raw/1000));this.last=now;const s=this.session
    if(this.state==='menu'){if(document.body.dataset.screen==='garage')this.stage.drawGarage(dt,innerWidth>900?{x:52,y:0}:{x:0,y:innerHeight*.27});return}
    if(this.state==='load'||!s)return
    const net=s.net&&this.net?.role;if(s.net){const n=performance.now();for(const r of s.rivals)r.view(n);if(net&&now>(this.sent||0)){this.sent=now+62;this.net.state(packState(s))}this.stage.sync(s.rivals)
      // The room clock decides the start, however long loading took.
      if(s.state==='grid'){const left=(this.startAt-n)/1000;if(left<=0&&s.mode==='race'){s.count=.0001;s.late=Math.min(120,-left)}else s.count=s.mode==='free'?.0001:Math.max(.01,left)}}
    if(['drive','done'].includes(this.state)||s.net&&['pause','map'].includes(this.state)){
      const free=this.state==='drive'||this.state==='done',i=free?this.input.read(dt):{brake:s.car.u>1?.6:0};this.acc+=dt;while(this.acc>=TICK){s.step(this.state==='done'?{steer:i.steer}:i,TICK);if(s.late&&s.state==='run'){s.time+=s.late;s.lapTime+=s.late;s.late=0}this.acc-=TICK}
      if(!free){s.drain();this.stage.draw(dt);return}
      this.events();if(!this.session)return;const c=s.car;if(c.lastImpact>1.5){this.sound.thud(c.lastImpact/22);c.lastImpact=0}
      this.stage.draw(dt,{lookBack:!!this.input.k.KeyB});this.hear(s,c);this.hud.update();if(raw<200)this.stage.adapt(raw)
      if(this.state==='done'&&now-this.doneAt>1500){this.state='results';this.sound.silence();this.ui.results(...this.pending)}
    }else if(this.state==='results'){s.step({},TICK);s.step({},TICK);this.stage.draw(dt)}else this.stage.draw(this.state==='prize'?dt:0,{frozen:true})
  }
}
const app=new App()
if(import.meta.env.DEV)window.app=app
