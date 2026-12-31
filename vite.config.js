import {defineConfig} from 'vite'
// The built page carries its own content security policy.
const csp="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; child-src blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.mapbox.com; font-src 'self' data:; connect-src 'self' blob: data: https://*.mapbox.com https://*.tiles.mapbox.com https://0.peerjs.com wss://0.peerjs.com"+(process.env.VITE_SIGNAL?' http://'+process.env.VITE_SIGNAL+' ws://'+process.env.VITE_SIGNAL:'')+"; object-src 'none'; base-uri 'self'"
const policy={name:'policy',apply:'build',transformIndexHtml:()=>[{tag:'meta',attrs:{'http-equiv':'Content-Security-Policy',content:csp},injectTo:'head-prepend'}]}
export default defineConfig({plugins:[policy],build:{target:'es2022',assetsInlineLimit:0,chunkSizeWarningLimit:900,rollupOptions:{output:{manualChunks:id=>/node_modules\/three\//.test(id)?'three':undefined}}}})
