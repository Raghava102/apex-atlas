import {vehicles,secrets,cleanTune,byId} from './sim/vehicles.js'
import {trackById,modesFor} from './sim/tracks.js'
import {seasons} from './sim/seasons.js'
import {cleanName} from './net/room.js'
const KEY='apex-atlas-1'
export const defaults=()=>({veh:'kaida',track:'araku',rev:false,mode:'trial',tunes:{},colors:{},best:{},found:{},keys:[],season:'clear',name:'',settings:{quality:'auto',units:'km/h',volume:.6,abs:true,tcs:true,stability:true,auto:true,touch:'auto',difficulty:1,line:true,traffic:true}})
// Saved data is validated field by field, so a damaged save cannot break the game.
export function sanitize(raw){
  const d=defaults();if(!raw||typeof raw!=='object')return d
  if(Array.isArray(raw.keys))d.keys=secrets.filter(v=>raw.keys.includes(v.id)).map(v=>v.id);const own=byId(raw.veh);if(own&&(!own.secret||d.keys.includes(own.id)))d.veh=raw.veh;const t=trackById(raw.track);if(t){d.track=raw.track;d.mode=modesFor(t).includes(raw.mode)?raw.mode:modesFor(t)[0]}else d.mode='trial';d.rev=raw.rev===true
  for(const v of [...vehicles,...secrets]){if(raw.tunes?.[v.id])d.tunes[v.id]=cleanTune(v,raw.tunes[v.id]);const c=raw.colors?.[v.id];if(Number.isInteger(c)&&c>=0&&c<=0xffffff)d.colors[v.id]=c}
  for(const [k,b] of Object.entries(raw.best||{}))if(/^[a-z]+(-r)?(@[a-z]+)?\|[a-z]+\|[a-z]+$/.test(k)&&Number.isFinite(b?.v)&&b.v>0)d.best[k]={v:b.v,m:['gold','silver','bronze'].includes(b.m)?b.m:null}
  if(seasons.some(s=>s.id===raw.season))d.season=raw.season;if(typeof raw.name==='string'&&raw.name)d.name=cleanName(raw.name);for(const [k,l] of Object.entries(raw.found||{}))if(trackById(k)&&Array.isArray(l)){const v=[...new Set(l)].filter(q=>/^[sw]\d$/.test(q)).slice(0,12);if(v.length)d.found[k]=v}
  const s=raw.settings||{},o=d.settings;if(['auto',0,1,2,3].includes(s.quality))o.quality=s.quality;if(['km/h','mph'].includes(s.units))o.units=s.units;if(s.volume>=0&&s.volume<=1)o.volume=+s.volume;for(const k of ['abs','tcs','stability','auto','line','traffic'])if(typeof s[k]==='boolean')o[k]=s[k];if(['auto','on','off'].includes(s.touch))o.touch=s.touch;if([0,1,2].includes(s.difficulty))o.difficulty=s.difficulty
  return d
}
export class Store{
  constructor(){let r=null;try{r=JSON.parse(localStorage.getItem(KEY))}catch{}this.d=sanitize(r)}
  save(){try{localStorage.setItem(KEY,JSON.stringify(this.d))}catch{}}
  reset(){try{for(const k of Object.keys(localStorage))if(k.startsWith('apex-atlas'))localStorage.removeItem(k)}catch{}this.d=defaults()}
  // Lower is better for times, higher for top speed.
  record(key,v,medal,higher){const b=this.d.best[key],better=!b||(higher?v>b.v:v<b.v),rank={gold:3,silver:2,bronze:1};if(better||(rank[medal]||0)>(rank[b?.m]||0)){this.d.best[key]={v:better?v:b.v,m:(rank[medal]||0)>=(rank[b?.m]||0)?medal:b.m};this.save()}return better}
  unlock(id){if(this.d.keys.includes(id))return false;this.d.keys.push(id);this.save();return true}
  spot(track,id){const l=this.d.found[track]||(this.d.found[track]=[]);if(l.includes(id))return false;l.push(id);this.save();return true}
  ghost(key){try{const g=JSON.parse(localStorage.getItem('apex-atlas-g:'+key));return Array.isArray(g)&&g.length%6===0&&g.every(Number.isFinite)?g:null}catch{return null}}
  saveGhost(key,rec){if(rec.length>30000)return;const s=JSON.stringify(rec),k='apex-atlas-g:'+key;try{localStorage.setItem(k,s)}catch{try{for(const q of Object.keys(localStorage))if(q.startsWith('apex-atlas-g:'))localStorage.removeItem(q);localStorage.setItem(k,s)}catch{}}}
}
export const fmt=t=>{if(!Number.isFinite(t))return '–';const ms=Math.round(t*1000),m=Math.floor(ms/60000),s=(ms%60000)/1000;return m+':'+s.toFixed(3).padStart(6,'0')}
