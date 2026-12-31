import {feature} from 'topojson-client'
import land from 'world-atlas/land-110m.json'
import {place} from '../sim/track.js'
export const W=1000,K=W/360,px=lon=>(lon+180)*K,py=lat=>(78-lat)*K
let cache
export function landPath(){
  if(cache)return cache;const f=feature(land,land.objects.land),g=f.features?f.features.flatMap(q=>q.geometry.type==='Polygon'?[q.geometry.coordinates]:q.geometry.coordinates):[]
  return cache=g.map(p=>p.map(r=>r.map(([a,b],i)=>(i&&Math.abs(a-r[i-1][0])<180?'L':'M')+px(a).toFixed(1)+' '+py(b).toFixed(1)).join('')).join('')).join('')
}
export const regions={World:[0,0,1000,372],India:[672,104,106,98],'East Asia':[846,88,62,46],Europe:[470,58,80,44],Americas:[130,70,220,120],Oceania:[835,265,125,85]}
export const gradeClass=g=>g>.015?'up':g<-.015?'dn':'lv'
export function fit(t,w,h,pad=16){let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;for(let i=0;i<t.n;i++){a=Math.min(a,t.x[i]);b=Math.max(b,t.x[i]);c=Math.min(c,t.z[i]);d=Math.max(d,t.z[i])}
  const turn=(d-c)>(b-a)*1.25&&w>h,X=turn?d-c:b-a,Y=turn?b-a:d-c,s=Math.min((w-2*pad)/Math.max(X,1),(h-2*pad)/Math.max(Y,1)),ox=(w-X*s)/2,oy=(h-Y*s)/2
  return {s,f:turn?(x,z)=>[ox+(z-c)*s,oy+(b-x)*s]:(x,z)=>[ox+(x-a)*s,oy+(z-c)*s]}}
// Layout coloured by gradient, with direction arrows and start and finish.
export function layoutSVG(t,w,h,{arrows=true,id=''}={}){
  const {f}=fit(t,w,h,22),st=Math.max(1,Math.floor(t.n/700)),runs=[];let cur=null
  for(let i=0;i<=(t.closed?t.n:t.n-1);i+=st){const q=i%t.n,k=gradeClass(t.g[q]),p=f(t.x[q],t.z[q]).map(v=>v.toFixed(1)).join(' ');if(!cur||cur.k!==k){if(cur)cur.p.push(p);cur={k,p:[p]};runs.push(cur)}else cur.p.push(p)}
  if(t.closed)cur.p.push(f(t.x[0],t.z[0]).map(v=>v.toFixed(1)).join(' '))
  const all=runs.flatMap(r=>r.p).join('L');let o=`<path class="cas" d="M${all}"/>`+runs.map(r=>`<path class="${r.k}" d="M${r.p.join('L')}"/>`).join('')
  if(arrows)for(let i=0;i<7;i++){const s=t.closed?(i+.5)/7*t.len:t.start+(t.finish-t.start)*(i+.6)/7,a=place(t,s-3),b=place(t,s+3),p=f(a.x,a.z),q=f(b.x,b.z),r=Math.atan2(q[1]-p[1],q[0]-p[0])*57.3;o+=`<path class="arr" d="M-5-6L6 0L-5 6Z" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${r.toFixed(0)})"/>`}
  const S=place(t,t.start),F=place(t,t.closed?0:t.finish),a=f(S.x,S.z),b=f(F.x,F.z);if(!t.closed)o+=`<rect class="fin" x="${b[0]-6}" y="${b[1]-6}" width="12" height="12"/>`;o+=`<circle class="sta" cx="${a[0]}" cy="${a[1]}" r="6.5"/>`
  return `<svg class="layout" ${id?`id="${id}"`:''} viewBox="0 0 ${w} ${h}" role="img" aria-label="Layout of ${t.def.name}, ${t.closed?'lap direction':'start to finish'} shown by arrows">${o}</svg>`
}
export function profileSVG(t,w,h){
  const N=120,y=[];for(let i=0;i<=N;i++){const s=t.closed?i/N*(t.len-.1):t.start+(t.finish-t.start)*i/N;const p=place(t,s);y.push([p.y,p.g])}
  const lo=Math.min(...y.map(q=>q[0])),hi=Math.max(...y.map(q=>q[0])),span=Math.max(hi-lo,24);let o='';for(let i=0;i<N;i++){const a=y[i],b=y[i+1],x=i/N*w,X=(i+1)/N*w+.4,Y=v=>h-4-(v-lo)/span*(h-14);o+=`<path class="f${gradeClass((a[1]+b[1])/2)}" d="M${x.toFixed(1)} ${h}V${Y(a[0]).toFixed(1)}L${X.toFixed(1)} ${Y(b[0]).toFixed(1)}V${h}Z"/>`}
  return `<svg class="profile" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Elevation profile, ${Math.round(hi-lo)} metres between lowest and highest point">${o}</svg>`
}
export function longestStraight(t){let b=0,c=0;for(let i=0;i<t.n*(t.closed?2:1);i++){if(Math.abs(t.k[i%t.n])<1/900)c+=t.ds;else c=0;b=Math.max(b,c)}return Math.min(b,t.len)}
