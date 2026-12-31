import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),texl=new T.TextureLoader(),models=new Map(),texs=new Map(),wait=new Map()
export const model=n=>{if(!models.has(n))models.set(n,loader.loadAsync(`/models/${n}.glb`).then(g=>g.scene).catch(()=>{models.delete(n);return null}));return models.get(n)}
export function texture(n,{srgb=false,repeat=true}={}){if(!texs.has(n)){let go;wait.set(n,new Promise(r=>go=r));const t=texl.load(`/tex/${n}.webp`,go,undefined,go);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;texs.set(n,t)}return texs.get(n)}
// Meshes of a loaded model, baked out of their compressed node transforms.
export function parts(scene){const o=[];scene.updateMatrixWorld(true);scene.traverse(m=>{if(!m.isMesh)return;const g=new T.BufferGeometry(),s=m.geometry;for(const k in s.attributes){const a=s.attributes[k],n=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let c=0;c<a.itemSize;c++)n[i*a.itemSize+c]=a.getComponent(i,c);g.setAttribute(k,new T.BufferAttribute(n,a.itemSize))}if(s.index)g.setIndex(s.index.clone());g.applyMatrix4(m.matrixWorld);if(g.attributes.color&&g.attributes.color.itemSize===4){const c=g.attributes.color,q=new Float32Array(c.count*3);for(let i=0;i<c.count;i++)for(let e=0;e<3;e++)q[i*3+e]=c.getComponent(i,e);g.setAttribute('color',new T.BufferAttribute(q,3))}o.push({name:m.material.name,geo:g})});return o}

// Settles when a texture has arrived (or failed).
export const arrived=(...n)=>Promise.all(n.map(k=>wait.get(k)))
