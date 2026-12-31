import '@fontsource-variable/overpass/wght.css'
import './style.css'
import {Store} from './store.js'
import {Sound} from './audio.js'
import {Input} from './input.js'
import {Stage,cameras} from './gfx/stage.js'
import {UI} from './ui/ui.js'
import {Hud} from './ui/hud.js'
import {fit} from './ui/maps.js'
import {byId} from './sim/vehicles.js'
import {trackById} from './sim/tracks.js'
import {buildTrack} from './sim/track.js'
import {Session} from './sim/session.js'
import {TICK} from './sim/physics.js'
class App{
  constructor(){
    this.store=new Store();this.sound=new Sound();this.clock='';this.state='menu'
    try{this.stage=new Stage(document.querySelector('#view'))}catch(e){document.querySelector('#app').innerHTML='<div class="veil"><div class="panel"><h2>3D graphics are unavailable</h2><p>Apex Atlas needs WebGL 2. Turn on hardware acceleration in your browser settings, or try a current version of Chrome, Edge, Firefox or Safari.</p></div></div>';throw e}
    this.input=new Input((c)=>this.key(c));this.ui=new UI(this);this.hud=new Hud(this);this.applySettings();this.ui.show('map');this.last=performance.now();this.acc=0
    document.addEventListener('visibilitychange',()=>{if(document.hidden){if(this.state==='drive')this.act('pause');this.sound.ctx?.suspend()}else this.sound.ctx?.resume()})
    document.querySelector('#view').addEventListener('webglcontextlost',e=>{e.preventDefault();this.ui.overlay('<h2>Graphics were reset</h2><p>The browser stopped the 3D view. Reload the page to carry on. Your records are safe.</p>')})
    requestAnimationFrame(t=>this.frame(t))
  }
  applySettings(){const s=this.store.d.settings;if(this.stage.quality!==s.quality)this.stage.setQuality(s.quality);this.sound.set(s.volume);if(this.session){this.session.units=s.units;Object.assign(this.session.car.assists,this.assists())}}
  assists(){const {abs,tcs,stability,auto}=this.store.d.settings;return {abs,tcs,stability,auto}}
  preview(){const d=this.store.d,v=byId(d.veh);this.stage.showVehicle(v,d.colors[v.id])}
  play(){
    const d=this.store.d,def=trackById(d.track),v=byId(d.veh);this.state='load';this.ui.loading(def.name);this.sound.start()
    // Let the message paint before the heavy work starts.
    requestAnimationFrame(()=>setTimeout(()=>{
      const t=buildTrack(def,def.type==='road'&&d.rev);this.gkey=t.key+'|'+v.id;const ghost=d.mode==='trial'?this.store.ghost(this.gkey):null
      const s=this.session=new Session(t,v,{mode:d.mode,tune:d.tunes[v.id],assists:this.assists(),difficulty:d.settings.difficulty,ghost,color:d.colors[v.id]});s.units=d.settings.units;if(this.clock)s.day0=+this.clock*3600
      this.stage.load(s,{color:d.colors[v.id]});const tc=d.settings.touch==='on'||(d.settings.touch==='auto'&&matchMedia('(pointer: coarse)').matches);this.hud.mount(s,tc);this.input.clear();if(tc)this.input.mountTouch(this.hud.el)
      this.ui.clear();this.state='drive';this.input.active=true;this.last=performance.now();this.acc=0;if(s.mode==='speed')this.hud.say('Hold full throttle to the finish',2600);if(s.mode==='endurance')this.hud.say('Stop in the yellow bay to pit',2600)
    },30))
  }
  quit(){this.stage.unload();this.session=null;this.hud.hide();this.sound.silence();this.input.active=false;this.state='menu';this.ui.show('map')}
  key(c){
    if(this.state==='drive'){const s=this.session;if(c==='Escape'||c==='KeyP')this.act('pause');else if(c==='KeyC')this.act('camera');else if(c==='KeyM')this.act('map');else if(c==='KeyR')s.recover();else if(c==='KeyE')s.car.shiftUp();else if(c==='KeyQ')s.car.shiftDown()}
    else if((this.state==='pause'||this.state==='map')&&(c==='Escape'||c==='KeyM'||c==='KeyP'))this.act('resume')
  }
  act(a){
    if(a==='pause'&&this.state==='drive'){this.state='pause';this.ui.pause();this.sound.silence()}
    else if(a==='map'&&['drive','pause'].includes(this.state)){this.state='map';this.sound.silence();const v=this.ui.trackMap(),f=fit(this.session.t,640,400,22).f,dot=(x,z,k,r)=>{const p=f(x,z);v.insertAdjacentHTML('beforeend',`<circle class="${k}" cx="${p[0]}" cy="${p[1]}" r="${r}"/>`)};for(const r of this.session.rivals)dot(r.pos.x,r.pos.z,'riv',6);dot(this.session.car.x,this.session.car.z,'you',9)}
    else if(a==='resume'){this.ui.clear();this.state='drive';this.input.clear();this.last=performance.now()}
    else if(a==='restart')this.play();else if(a==='quit')this.quit()
    else if(a==='camera'){this.stage.view=(this.stage.view+1)%cameras.length;this.stage.snap=true;if(this.state==='pause')this.ui.pause();else this.hud.say(cameras[this.stage.view],900)}
  }
  events(){
    const s=this.session,d=this.store.d,h=this.hud,S=this.sound
    for(const e of s.drain()){
      if(e.type==='count'){h.say(String(e.n),900,'count');S.beep(440)}else if(e.type==='go'){if(s.mode!=='free'){h.say(s.mode==='drag'?'':'Go',800,'count');S.beep(880,.4)}}
      else if(e.type==='foul'){h.say('Red light',2200,'warn');S.beep(180,.5)}else if(e.type==='invalid')h.say('Off the road. Time not counted',1900,'warn')
      else if(e.type==='contact')S.thud(e.v/20);else if(e.type==='pitin')S.beep(330);else if(e.type==='pitout'){h.say('Go',900,'count');S.beep(660)}else if(e.type==='recover')h.say('Reset',700)
      else if(e.type==='lap'){
        const key=s.t.key+'|'+s.mode+'|'+s.d.v.id;let rec=false
        if(s.mode==='trial'){const m=e.valid?this.medal(e.time):null;if(e.valid){rec=this.store.record(key,e.time,m);if(rec&&e.rec){s.ghost=e.rec;this.hud.gi=0;this.store.saveGhost(this.gkey,e.rec)}}h.say(e.valid?(rec?'New best ':'')+(e.time<3600?this.t(e.time):''):'Lap not counted',2600)}
        this.lapRecord=rec
      }else if(e.type==='finish'){
        const r=e.results,key=s.t.key+'|'+s.mode+'|'+s.d.v.id;let rec=s.mode==='trial'&&this.lapRecord;if(s.mode==='speed')rec=this.store.record(key,r.peak,null,true);else if(s.mode==='drag'&&!r.foul&&r.et)rec=this.store.record(key,r.et,r.medal);else if((s.mode==='race'||s.mode==='duel')&&r.time)rec=this.store.record(key,r.time,r.medal)
        this.state='done';this.doneAt=performance.now();this.pending=[r,rec]
      }
    }
  }
  t(x){const m=Math.floor(x/60);return m+':'+(x%60).toFixed(3).padStart(6,'0')}
  medal(x){const r=x/this.session.ref;return r<=1.12?'gold':r<=1.25?'silver':r<=1.45?'bronze':null}
  frame(now){
    requestAnimationFrame(t=>this.frame(t));const raw=now-this.last,dt=Math.min(.1,Math.max(0,raw/1000));this.last=now;const s=this.session
    if(this.state==='menu'){if(document.body.dataset.screen==='garage')this.stage.drawGarage(dt,innerWidth>900?{x:52,y:0}:{x:0,y:innerHeight*.27});return}
    if(this.state==='load'||!s)return
    if(this.state==='drive'||this.state==='done'){
      const i=this.input.read(dt);this.acc+=dt;while(this.acc>=TICK){s.step(this.state==='done'?{steer:i.steer}:i,TICK);this.acc-=TICK}
      this.events();const c=s.car,d=s.d;if(c.lastImpact>1.5){this.sound.thud(c.lastImpact/22);c.lastImpact=0}
      this.sound.engine({rpm:c.rpm,x:c.rpm/d.red,gas:s.state==='grid'?s.revs||0:c.gas,cyl:{hoshi:4,tsubame:6,raijin:4,vespera:10,monarca:8,aurelio:12,zephyrion:16,helix:8,meridian:10,kestrel:4,oniwa:4,falcata:4,naga:3}[d.id]||6,electric:d.curve==='ev',on:true,speed:c.u,squeal:c.off||c.u<4?0:Math.min(1,Math.max(0,Math.max(Math.abs(c.slipF),Math.abs(c.slipR))-.085)*7+c.spin*.4),rough:c.rough})
      this.stage.draw(dt,{lookBack:!!this.input.k.KeyB});this.hud.update();if(raw<200)this.stage.adapt(raw)
      if(this.state==='done'&&now-this.doneAt>1500){this.state='results';this.sound.silence();this.ui.results(...this.pending)}
    }else if(this.state==='results'){s.step({},TICK);s.step({},TICK);this.stage.draw(dt)}else this.stage.draw(0,{frozen:true})
  }
}
const app=new App()
if(import.meta.env.DEV)window.app=app
