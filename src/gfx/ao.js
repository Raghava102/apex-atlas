import * as T from 'three'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
// Screen-space ambient occlusion from the depth the scene pass already wrote,
// with surface normals rebuilt from that depth. Worked out at half size with a
// 4x4 pattern, then averaged over that pattern so no dots remain.
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
export class AOPass extends ShaderPass{
  constructor(cam,w,h,n=16){super({uniforms:{tDiffuse:{value:null},tDepth:{value:null},tAO:{value:null},inv:{value:new T.Matrix4()},half_:{value:new T.Vector2(1,1)}},vertexShader:VS,
    fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse,tDepth,tAO;uniform mat4 inv;uniform vec2 half_;
float lin(float d){vec2 q=inv[2].zw*(d*2.-1.)+inv[3].zw;return -q.x/q.y;}
void main(){vec4 c=texture2D(tDiffuse,vUv);gl_FragColor=c;float d=texture2D(tDepth,vUv).r;if(d>=.99999)return;float z=lin(d);if(z>70.)return;vec2 e=1./half_,b=(floor(vUv*half_-.5)+.5)*e;float s=0.,w=1e-4;
for(int x=-1;x<3;x++)for(int y=-1;y<3;y++){vec4 t=texture2D(tAO,b+vec2(float(x),float(y))*e);float k=exp(-abs(t.g*70.-z)*mix(14.,1.5,smoothstep(3.,40.,z)))+1e-4;s+=t.r*k;w+=k;}
gl_FragColor=vec4(c.rgb*mix(s/w,1.,smoothstep(35.,70.,z)),c.a);}`});this.cam=cam
    this.rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false})
    this.m=new T.ShaderMaterial({uniforms:{tDepth:{value:null},inv:{value:new T.Matrix4()},proj:{value:new T.Matrix4()},res:{value:new T.Vector2(w,h)}},vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:`varying vec2 vUv;uniform sampler2D tDepth;uniform mat4 inv,proj;uniform vec2 res;
vec3 at(vec2 u){vec4 p=inv*vec4(vec3(u,texture2D(tDepth,u).r)*2.-1.,1.);return p.xyz/p.w;}
void main(){gl_FragColor=vec4(1.,2.,0.,1.);vec2 e=1./res,uv=(floor(gl_FragCoord.xy)*2.+.5)*e;if(texture2D(tDepth,uv).r>=.99999)return;vec3 p=at(uv);gl_FragColor.g=-p.z/70.;if(-p.z>70.)return;
vec3 l=p-at(uv-vec2(e.x,0.)),r=at(uv+vec2(e.x,0.))-p,d=p-at(uv-vec2(0.,e.y)),t=at(uv+vec2(0.,e.y))-p;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(t.z)?d:t));
vec2 cell=mod(floor(gl_FragCoord.xy),4.);float turn=mod(cell.x*5.+cell.y*11.+floor(cell.y*.5)*2.,16.)/16.;
float rad=.8,px=min(rad*proj[1][1]*.5/-p.z,.16),a=6.2832*turn,o=0.;
for(int i=0;i<${n};i++){float q=(float(i)+.25+.5*turn)/${n}.;float g=a+float(i)*2.39996;vec3 v=at(uv+vec2(cos(g)*res.y/res.x,sin(g))*px*q)-p;float m=dot(v,v);o+=max(0.,dot(n,v)/sqrt(m+1e-4)-.09-.004*-p.z)*smoothstep(rad*rad*2.,0.,m);}
gl_FragColor.r=clamp(1.-o/${n}.*2.5,.2,1.);}`});this.fs=new FullScreenQuad(this.m)}
  render(r,w,read,...a){const u=this.uniforms,m=this.m.uniforms,W=Math.max(2,read.width>>1),H=Math.max(2,read.height>>1);if(this.rt.width!==W||this.rt.height!==H)this.rt.setSize(W,H);u.tDepth.value=m.tDepth.value=read.depthTexture;u.inv.value.copy(this.cam.projectionMatrixInverse);m.inv.value.copy(u.inv.value);m.proj.value.copy(this.cam.projectionMatrix);m.res.value.set(read.width,read.height);u.half_.value.set(W,H);u.tAO.value=this.rt.texture
    const old=r.getRenderTarget();r.setRenderTarget(this.rt);this.fs.render(r);r.setRenderTarget(old);super.render(r,w,read,...a)}
  dispose(){this.rt.dispose();this.m.dispose();this.fs.dispose();super.dispose?.()}
}
