// Live real-road data from Mapbox. Nothing is stored: each visit fetches the
// road line, terrain tiles and satellite tiles again.
import {VectorTile} from '@mapbox/vector-tile'
import {PbfReader} from 'pbf'
import {realRoute,projector,relax} from '../sim/real.js'
export const TOKEN=import.meta.env.VITE_MAPBOX_TOKEN||'pk.eyJ1IjoidmlzaG51cmFnaGF2YTA3IiwiYSI6ImNteWI1cXQ0dzB6eTMyeXByaHM4dHVsNWEifQ.8ioKs4R9bqYj8ZSX1WGjDw'
const API='https://api.mapbox.com',px=(lon,z)=>(lon+180)/360*2**z,py=(lat,z)=>{const s=Math.sin(lat*Math.PI/180);return (.5-Math.log((1+s)/(1-s))/(4*Math.PI))*2**z}
const why=r=>r.status===401||r.status===403?'Mapbox refused the map token. It may be restricted to another site.':r.status===429?'The map service is busy. Try again in a minute.':'The map service did not answer. Try again.'
async function tiles(path,ext,box,size,limit,top){let z=top;while(z>8&&(Math.floor(px(box[2],z))-Math.floor(px(box[0],z))+1>limit||Math.floor(py(box[1],z))-Math.floor(py(box[3],z))+1>limit))z--
  const x0=Math.floor(px(box[0],z)),x1=Math.floor(px(box[2],z)),y0=Math.floor(py(box[3],z)),y1=Math.floor(py(box[1],z)),c=document.createElement('canvas');c.width=(x1-x0+1)*size;c.height=(y1-y0+1)*size;const g=c.getContext('2d',{willReadFrequently:true}),jobs=[]
  const one=async(x,y)=>{const r=await fetch(`${API}/v4/${path}/${z}/${x}/${y}${ext}?access_token=${TOKEN}`);if(!r.ok)throw new Error(why(r));const b=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});g.drawImage(b,(x-x0)*size,(y-y0)*size,size,size)}
  // Ask for one tile first, so a refusal costs one request rather than eighty.
  await one(x0,y0);for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)if(x!==x0||y!==y0)jobs.push(one(x,y));await Promise.all(jobs);return {c,g,z,x0,y0,size,w:x1-x0+1,h:y1-y0+1}}
// Height from contour lines, for when height images are not available.
async function contours(box){
  let z=14;while(z>10&&(px(box[2],z)-px(box[0],z)>7||py(box[1],z)-py(box[3],z)>7))z--;const x0=Math.floor(px(box[0],z)),x1=Math.floor(px(box[2],z)),y0=Math.floor(py(box[3],z)),y1=Math.floor(py(box[1],z)),jobs=[],S=96,shapes=[]
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)jobs.push((async()=>{const r=await fetch(`${API}/v4/mapbox.mapbox-terrain-v2/${z}/${x}/${y}.mvt?access_token=${TOKEN}`);if(r.status===404)return;if(!r.ok)throw new Error(why(r));const l=new VectorTile(new PbfReader(new Uint8Array(await r.arrayBuffer()))).layers.contour;if(l)for(let i=0;i<l.length;i++){const f=l.feature(i);if(f.type===3)shapes.push({x,y,k:S/l.extent,e:+f.properties.ele,g:f.loadGeometry()})}})());await Promise.all(jobs)
  const w=(x1-x0+1)*S,h=(y1-y0+1)*S,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,w,h);shapes.sort((a,b)=>a.e-b.e);const lo=shapes.length?shapes[0].e:0,hi=shapes.length?shapes.at(-1).e:0,step=Math.max(10,Math.ceil((hi-lo)/2400)*10),min=lo-step
  for(const s of shapes){const n=Math.round((s.e-min)/step);g.fillStyle=`rgb(${n},${n},${n})`;g.save();g.beginPath();g.rect((s.x-x0)*S,(s.y-y0)*S,S,S);g.clip();g.beginPath();for(const r of s.g){r.forEach((p,i)=>g[i?'lineTo':'moveTo']((s.x-x0)*S+p.x*s.k,(s.y-y0)*S+p.y*s.k));g.closePath()}g.fill('evenodd');g.restore()}
  const q=g.getImageData(0,0,w,h).data,idx=new Uint8Array(w*h);for(let i=0;i<w*h;i++)idx[i]=q[i*4];return {e:relax(idx,w,h,min,step),W:w,H:h,z,x0,y0,size:S}
}
export async function fetchRoad(from,to){const r=await fetch(`${API}/directions/v5/mapbox/driving/${from.join(',')};${to.join(',')}?geometries=geojson&overview=full&access_token=${TOKEN}`);if(!r.ok)throw new Error(why(r));const j=await r.json();if(!j.routes?.length)throw new Error('No road connects those two points.');return j.routes[0].geometry.coordinates}
export async function buildReal({name,place,coords},note=()=>{}){
  let a=180,b=90,c=-180,d=-90;for(const [x,y] of coords){a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,y);d=Math.max(d,y)}const m=.0052/Math.cos(b*Math.PI/180);const box=[a-m,b-.0052,c+m,d+.0052]
  if(px(c,14)-px(a,14)>11||py(b,14)-py(d,14)>11)throw new Error('That road is too long. Choose points closer together.')
  note('Fetching terrain height');let D;try{const q=await tiles('mapbox.terrain-rgb','.pngraw',box,256,9,15),W=q.c.width,H=q.c.height,d=q.g.getImageData(0,0,W,H).data,e=new Float32Array(W*H);for(let i=0;i<W*H;i++)e[i]=-10000+(d[i*4]*65536+d[i*4+1]*256+d[i*4+2])*.1;D={e,W,H,z:q.z,x0:q.x0,y0:q.y0,size:256}}catch{D=await contours(box)}
  const {e,W,H}=D
  const mid=coords[coords.length>>1],P=projector(mid[0],mid[1]),ground=(x,z)=>{const [lon,lat]=P.from(x,z),u=Math.min(W-1.01,Math.max(0,(px(lon,D.z)-D.x0)*D.size-.5)),v=Math.min(H-1.01,Math.max(0,(py(lat,D.z)-D.y0)*D.size-.5)),i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j;return (e[j*W+i]*(1-f)+e[j*W+i+1]*f)*(1-g)+(e[(j+1)*W+i]*(1-f)+e[(j+1)*W+i+1]*f)*g}
  const def=realRoute({name,place,coords,ground});note('Fetching satellite ground');let S;try{S=await tiles('mapbox.satellite','@2x.jpg90',box,512,8,17)}catch{return {def,dem:(x,z)=>ground(x,z)-def.base,photo:null}}
  const un=(x,y)=>{const n=Math.PI-2*Math.PI*y/2**S.z;return [x/2**S.z*360-180,180/Math.PI*Math.atan(.5*(Math.exp(n)-Math.exp(-n)))]},p0=P.to(...un(S.x0,S.y0)),p1=P.to(...un(S.x0+S.w,S.y0+S.h))
  return {def,dem:(x,z)=>ground(x,z)-def.base,photo:{canvas:S.c,box:[p0[0],p0[1],1/(p1[0]-p0[0]),1/(p1[1]-p0[1])]}}
}
export class RealMap{
  constructor(el,onPick){this.el=el;this.on=onPick;this.pts=[]}
  async open(){const [{default:gl}]=await Promise.all([import('mapbox-gl'),import('mapbox-gl/dist/mapbox-gl.css')]);if(!this.el.isConnected)return;gl.accessToken=TOKEN;const m=this.m=new gl.Map({container:this.el,style:'mapbox://styles/mapbox/outdoors-v12',center:[80,22],zoom:3.6,projection:'mercator'});this.gl=gl;m.addControl(new gl.NavigationControl({showCompass:false}),'bottom-right');m.getCanvas().style.cursor='crosshair'
    m.on('click',e=>{if(this.pts.length===2)this.clear();this.pts.push([e.lngLat.lng,e.lngLat.lat]);(this.mk||(this.mk=[])).push(new gl.Marker({color:this.pts.length===1?'#16223a':'#d0302a'}).setLngLat(e.lngLat).addTo(m));if(this.pts.length===2)this.on({name:'My road',place:'Chosen on the map',from:this.pts[0],to:this.pts[1]});else this.on(null)});await new Promise((ok,no)=>{m.once('load',()=>{this.up=true;ok()});m.once('error',()=>this.up||no(new Error('The map picture could not load. The listed roads may still work.')))})}
  clear(){for(const k of this.mk||[])k.remove();this.mk=[];this.pts=[]}
  show(coords){const m=this.m;if(!m)return;if(!this.up){m.once('load',()=>{this.up=true;this.show(coords)});return}const d={type:'Feature',properties:{},geometry:{type:'LineString',coordinates:coords}};if(m.getSource('r'))m.getSource('r').setData(d);else{m.addSource('r',{type:'geojson',data:d});m.addLayer({id:'r',type:'line',source:'r',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#f5b400','line-width':6}})}const b=new this.gl.LngLatBounds(coords[0],coords[0]);for(const c of coords)b.extend(c);m.fitBounds(b,{padding:60,duration:900})}
  close(){this.m?.remove();this.m=null;this.up=false}
}
