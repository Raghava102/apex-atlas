import * as T from 'three'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
// Screen-space ambient occlusion from the depth the scene pass already wrote,
// with surface normals rebuilt from that depth.
export class AOPass extends ShaderPass{
  constructor(cam,w,h,n=16){super({uniforms:{tDiffuse:{value:null},tDepth:{value:null},inv:{value:new T.Matrix4()},proj:{value:new T.Matrix4()},res:{value:new T.Vector2(w,h)}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse,tDepth;uniform mat4 inv,proj;uniform vec2 res;
vec3 at(vec2 u){vec4 p=inv*vec4(vec3(u,texture2D(tDepth,u).r)*2.-1.,1.);return p.xyz/p.w;}
void main(){vec4 c=texture2D(tDiffuse,vUv);gl_FragColor=c;if(texture2D(tDepth,vUv).r>=.99999)return;vec3 p=at(vUv);if(-p.z>70.)return;vec2 e=1./res;
vec3 l=p-at(vUv-vec2(e.x,0.)),r=at(vUv+vec2(e.x,0.))-p,d=p-at(vUv-vec2(0.,e.y)),t=at(vUv+vec2(0.,e.y))-p;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(t.z)?d:t));
float rad=.75,px=min(rad*proj[1][1]*.5/-p.z,.16),a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),o=0.;
for(int i=0;i<${n};i++){float q=(float(i)+.5)/${n}.;float g=a+float(i)*2.39996;vec3 v=at(vUv+vec2(cos(g)*res.y/res.x,sin(g))*px*q)-p;float m=dot(v,v);o+=max(0.,dot(n,v)/sqrt(m+1e-4)-.09-.004*-p.z)*smoothstep(rad*rad*2.,0.,m);}
float k=clamp(1.-o/${n}.*2.3,.25,1.);gl_FragColor=vec4(c.rgb*mix(k,1.,smoothstep(35.,70.,-p.z)),c.a);}`});this.cam=cam}
  render(r,w,read,...a){const u=this.uniforms;u.tDepth.value=read.depthTexture;u.inv.value.copy(this.cam.projectionMatrixInverse);u.proj.value.copy(this.cam.projectionMatrix);u.res.value.set(read.width,read.height);super.render(r,w,read,...a)}
}
