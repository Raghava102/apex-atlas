import {defineConfig} from 'vite'
// The built page carries its own content security policy.
const csp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'"
const policy={name:'policy',apply:'build',transformIndexHtml:()=>[{tag:'meta',attrs:{'http-equiv':'Content-Security-Policy',content:csp},injectTo:'head-prepend'}]}
export default defineConfig({plugins:[policy],build:{target:'es2022',chunkSizeWarningLimit:900,rollupOptions:{output:{manualChunks:id=>id.includes('three')?'three':undefined}}}})
