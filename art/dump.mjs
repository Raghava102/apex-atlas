// Writes the design data that Blender refines: body presets and small parts.
import {writeFileSync} from 'node:fs'
import * as T from 'three'
import {vehicles as V,secrets} from '../src/sim/vehicles.js'
import {buildProcedural,S} from '../src/gfx/vehicles.js'
const vehicles=[...V,...secrets],out={styles:S,cars:[]}
for(const v of vehicles){
  if(v.style==='f'&&v.id!=='arrow'||v.style==='b'&&v.id!=='kestrel')continue
  const o=buildProcedural(v,{}),parts=[];o.root.updateMatrixWorld(true)
  const wheels=new Set();o.wheels.forEach(w=>w.spin.traverse(x=>wheels.add(x)))
  o.root.traverse(m=>{if(!m.isMesh||wheels.has(m)||m.userData.hull||m.userData.under)return;const g=m.geometry,p=[],q=new T.Vector3(),idx=g.index?[...g.index.array]:[...Array(g.attributes.position.count).keys()];for(let i=0;i<g.attributes.position.count;i++){q.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m.matrixWorld);p.push(+q.x.toFixed(4),+q.y.toFixed(4),+q.z.toFixed(4))}
    const ms=[].concat(m.material).map(x=>x===o.paint?'paint':x===o.tail?'tail':x===o.two?'two':x.name||'two'),gr=Array.isArray(m.material)&&g.groups.length?g.groups.map(q=>[q.start,q.count,ms[q.materialIndex]]):[[0,idx.length,ms[0]]];parts.push({p,idx,gr,kind:g.type})})
  out.cars.push({id:v.style==='f'||v.style==='b'?v.style:v.id,style:v.style,long:v.long,wide:v.wide,race:!!v.race,ev:v.curve==='ev',two:v.two!=null,parts})
}
writeFileSync(process.argv[2],JSON.stringify(out));console.log(out.cars.length,'designs')
