// Turns a real road's coordinates and elevations into a driveable route.
import {clamp} from './track.js'
export const MAXKM=16,MAXGRADE=.12
export const presets=[
  {name:'Araku Ghat Road',place:'Andhra Pradesh, India',from:[83.0428,18.2139],to:[83.0105,18.2445]},
  {name:'Vizag Beach Road',place:'Andhra Pradesh, India',from:[83.3126,17.7081],to:[83.383,17.78]},
  {name:'Hussain Sagar, Hyderabad',place:'Telangana, India',from:[78.4738,17.412],to:[78.464,17.429]},
  {name:'Lake Haruna to Ikaho',place:'Gunma, Japan',from:[138.874,36.474],to:[138.92,36.496]},
  {name:'Stelvio Pass from Trafoi',place:'South Tyrol, Italy',from:[10.5085,46.552],to:[10.4545,46.529]}
]
export function projector(lon0,lat0){const k=Math.cos(lat0*Math.PI/180)*111320,m=110574;return {to:(lon,lat)=>[(lon-lon0)*k,-(lat-lat0)*m],from:(x,z)=>[lon0+x/k,lat0-z/m]}}
const smooth=(a,w,pin)=>{const n=a.length,o=new Float64Array(n);for(let i=0;i<n;i++){let s=0,c=0;const W=pin?Math.min(w,i,n-1-i):w;for(let j=-W;j<=W;j++){const q=W+1-Math.abs(j);s+=a[clamp(i+j,0,n-1)]*q;c+=q}o[i]=s/c}return o}
// coords: [lon,lat][]; ground(x,z): metres above sea level in local axes.
export function realRoute({name,place,coords,ground,id='real'}){
  if(!Array.isArray(coords)||coords.length<2)throw new Error('No road was found between those points.')
  const mid=coords[coords.length>>1],P=projector(mid[0],mid[1]),raw=coords.map(c=>P.to(c[0],c[1])).filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>.4);let L=0;const acc=[0];for(let i=1;i<raw.length;i++)acc.push(L+=Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]))
  if(L<700)throw new Error('That road is too short. Choose points at least 1 km apart.');if(L>MAXKM*1000)throw new Error(`That road is ${(L/1000).toFixed(0)} km. Choose one up to ${MAXKM} km.`)
  let n=Math.round(L/4)+1;let x=new Float64Array(n),z=new Float64Array(n),j=0;for(let i=0;i<n;i++){const t=i/(n-1)*L;while(j<acc.length-2&&acc[j+1]<t)j++;const f=clamp((t-acc[j])/(acc[j+1]-acc[j]),0,1);x[i]=raw[j][0]+(raw[j+1][0]-raw[j][0])*f;z[i]=raw[j][1]+(raw[j+1][1]-raw[j][1])*f}
  x=smooth(x,2,true);z=smooth(z,2,true)
  // Map vertices can fold tighter than a car can turn, so ease them locally.
  for(let p=0;p<60;p++){let bad=0;for(let i=2;i<n-2;i++){const a=Math.atan2(x[i]-x[i-2],z[i]-z[i-2]),b=Math.atan2(x[i+2]-x[i],z[i+2]-z[i]),k=Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))/8;if(k>1/12){bad++;for(let q=Math.max(1,i-3);q<=Math.min(n-2,i+3);q++){x[q]+=((x[q-1]+x[q+1])/2-x[q])*.5;z[q]+=((z[q-1]+z[q+1])/2-z[q])*.5}}}if(!bad)break}
  // Easing bunches points together, so space them evenly again before using slopes.
  {const d=[0];for(let i=1;i<n;i++)d.push(d[i-1]+Math.hypot(x[i]-x[i-1],z[i]-z[i-1]));const T=d[n-1],N=Math.round(T/4)+1,X=new Float64Array(N),Z=new Float64Array(N);let q=0;for(let i=0;i<N;i++){const t=i/(N-1)*T;while(q<n-2&&d[q+1]<t)q++;const f=clamp((t-d[q])/((d[q+1]-d[q])||1),0,1);X[i]=x[q]+(x[q+1]-x[q])*f;Z[i]=z[q]+(z[q+1]-z[q])*f}x=X;z=Z;n=N}
  // Coarse terrain under a hairpin is far steeper than the road cut into it.
  let y=new Float64Array(n);for(let i=0;i<n;i++)y[i]=ground(x[i],z[i]);y=smooth(smooth(y,14),14);const G=4*MAXGRADE;for(let q=0;q<2;q++){for(let i=1;i<n;i++)y[i]=clamp(y[i],y[i-1]-G,y[i-1]+G);for(let i=n-2;i>=0;i--)y[i]=clamp(y[i],y[i+1]-G,y[i+1]+G)}y=smooth(y,6)
  let base=Infinity;for(const v of y)base=Math.min(base,v);for(let i=0;i<n;i++)y[i]-=base
  return {id,real:true,name,place,lat:mid[1],lon:mid[0],type:'road',theme:'real',time:10,width:7.2,run:.9,barrier:'none',surface:'Real road, surface assumed to be asphalt',safety:'No barriers. Road width is estimated',about:'Built from live map data: the real road line, terrain height and satellite ground.',path:{x,y,z},base,proj:P,grip:1}
}

// Contour bands to a smooth surface. idx[i] is the band number of each cell; a
// border between bands lies exactly on the upper band's contour, so those cells
// are fixed and everything between them is relaxed to an even slope.
export function relax(idx,w,h,min,step,passes=260){
  const v=new Float32Array(w*h),fix=new Uint8Array(w*h);let seen=false
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,a=idx[i];let top=a,edge=false;if(x&&idx[i-1]!==a){edge=true;top=Math.max(top,idx[i-1])}if(y&&idx[i-w]!==a){edge=true;top=Math.max(top,idx[i-w])}v[i]=min+step*(edge?top:a+.5);if(edge){fix[i]=1;seen=true}}
  if(!seen)return v
  for(let k=0;k<passes;k++){const o=k<passes*.8?1.85:1;for(let q=0;q<2;q++)for(let y=0;y<h;y++)for(let x=(y+q)&1;x<w;x+=2){const i=y*w+x;if(fix[i])continue;const m=(v[x?i-1:i+1]+v[x<w-1?i+1:i-1]+v[y?i-w:i+w]+v[y<h-1?i+w:i-w])/4;v[i]+=(m-v[i])*o}}
  return v
}
