// node art/grow.mjs <out-dir>   (needs: npx vite --port 5199, CHROME=/path/to/chrome)
import {chromium} from 'playwright'
import fs from 'node:fs'
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage();p.setDefaultTimeout(300000);p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300)))
await p.goto('http://127.0.0.1:5199/art/grow/index.html');await p.waitForFunction(()=>window.ready)
const tex={broad:['oak','oak'],broad2:['oak','oak'],spread:['willow','ash'],euca:['birch','aspen'],cedar:['pine','pine'],cedar2:['pine','pine'],bush:['oak','ash'],bush2:['oak','oak'],bush3:['oak','aspen'],fern:['oak','ash']}
for(const k of Object.keys(tex)){const r=await p.evaluate(k=>window.grow(k),k);fs.writeFileSync(`${out}/tree-${k}.glb`,Buffer.from(r.glb,'base64'));console.log(k,r.tris.join('+'))}
const url=l=>l.map(k=>[`/tex/bark-${tex[k][0]}.webp`,`/tex/leaf-${tex[k][1]}.webp`]),sets={trees:[['broad','broad2','spread','euca','cedar','cedar2'],320],shrubs:[['bush','bush2','bush3','fern'],256]};const meta={}
for(const [n,[l,s]] of Object.entries(sets)){const r=await p.evaluate(([l,s,t])=>window.sheet(l,s,t),[l,s,url(l)]);fs.writeFileSync(`${out}/${n}.png`,Buffer.from(r.png,'base64'));Object.assign(meta,r.meta)}
fs.writeFileSync(out+'/meta.json',JSON.stringify(meta));console.log(meta);await b.close()
