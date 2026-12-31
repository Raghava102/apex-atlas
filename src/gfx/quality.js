export const levels=[
  {name:'Low',level:0,px:1,scale:.8,msaa:0,shadow:1024,reach:46,detail:0,mirror:0,live:0,ao:false,bloom:false,grass:0,rain:900,flakes:350,near:55,lod:true},
  {name:'Medium',level:1,px:1.25,scale:1,msaa:2,shadow:2048,reach:64,detail:1,mirror:.35,live:0,ao:false,bloom:true,grass:.45,rain:2200,flakes:900,near:90},
  {name:'High',level:2,px:1.6,scale:1,msaa:4,shadow:2048,reach:72,detail:1,mirror:.6,live:128,ao:true,bloom:true,grass:1,rain:4200,flakes:1700,near:140},
  {name:'Ultra',level:3,px:2,scale:1,msaa:4,shadow:4096,reach:84,detail:2,mirror:1,live:256,ao:true,bloom:true,grass:1.7,rain:7000,flakes:3000,near:210}
]
// Pick a level from what the browser reveals about the graphics chip.
export function detect(gl){
  let name='';try{const e=gl.getExtension('WEBGL_debug_renderer_info');name=String(e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)||'')}catch{}
  const mem=navigator.deviceMemory||8,cores=navigator.hardwareConcurrency||4,touch=matchMedia('(pointer: coarse)').matches;return {name,level:rate(name,mem,cores,touch)}
}
export function rate(n,mem=8,cores=4,touch=false){
  if(/swiftshader|llvmpipe|software|basic render/i.test(n))return 0
  if(touch)return /apple|adreno.*(7[3-9]\d|8\d\d)|immortalis|mali-g7[1-9]\d|xclipse/i.test(n)&&mem>=4?1:0
  if(/rtx|radeon.*(rx )?(6[6-9]|7[6-9]|9[0-9])\d\d|apple m\d+ (pro|max|ultra)|arc.*[ab]7/i.test(n))return 3
  if(/apple m[1-9]|gtx 1[06]\d\d|radeon.*(rx )?(5[5-9]|6[3-5])\d\d|radeon.*7[68]0m|apple gpu|arc/i.test(n))return 2
  if(/hd graphics|uhd|gma/i.test(n)||mem<=4||cores<=2)return 0
  return 1
}
