import * as T from 'three'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
// Air and light in one pass: valley mist, glow around the sun, and shafts of
// light where the sky shows between leaves.
export class FilmPass extends ShaderPass{
  constructor(cam,steps,beam=12){super({uniforms:{tDiffuse:{value:null},tDepth:{value:null},inv:{value:new T.Matrix4()},wm:{value:new T.Matrix4()},sun:{value:new T.Vector3(0,1,0)},sunC:{value:new T.Color()},airC:{value:new T.Color()},suv:{value:new T.Vector3()},mist:{value:.002},base:{value:0},fall:{value:30},rays:{value:.5},eye:{value:new T.Vector3()},asp:{value:1.7},sMap:{value:null},sMat:{value:new T.Matrix4()},lit:{value:0},shaft:{value:0},lamp:{value:new T.Vector3(0,1,0)}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse,tDepth;uniform mat4 inv,wm;uniform vec3 sun,sunC,airC,suv,eye;uniform float mist,base,fall,rays,asp,lit;uniform mat4 sMat;uniform vec3 lamp;uniform highp sampler2DShadow sMap;
void main(){vec4 c=texture2D(tDiffuse,vUv);float z=texture2D(tDepth,vUv).r;vec4 p=inv*vec4(vec3(vUv,min(z,.999999))*2.-1.,1.);vec3 v=p.xyz/p.w;float d=length(v);vec3 dir=normalize(mat3(wm)*v);bool sky=z>=.99999;float dr=d;d=sky?300.:300.*(1.-exp(-d/300.));
  // Exponential mist, thickest at the valley floor, integrated along the view ray.
  float a=(eye.y-base)/fall,b=dir.y*d/fall,od=mist*exp(-max(a,-1.5))*d*(abs(b)<.001?1.:(1.-exp(-clamp(b,-6.,30.)))/b);float f=1.-exp(-od);if(sky)f*=.55*smoothstep(.35,.0,dir.y);
  float mu=max(dot(dir,sun),0.);vec3 air=airC+sunC*(pow(mu,5.)*.32+pow(mu,28.)*.5);c.rgb=mix(c.rgb,air,f);
  if(rays>0.&&suv.z>0.){vec2 dl=(suv.xy-vUv)*.92;float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.,w=1.;for(int i=0;i<${steps};i++){vec2 u=vUv+dl*(float(i)+g)/${steps}.;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;s+=step(.99999,texture2D(tDepth,u).r)*w;w*=${(0.965**(28/steps)).toFixed(4)};}
    vec2 q=(vUv-suv.xy)*vec2(asp,1.);float r=length(q);c.rgb+=sunC*s/${steps}.*rays*suv.z*(exp(-r*2.6)*.75+.1*exp(-r*.9));}
  // Beams: walk along the view ray and ask the sun's shadow map what is lit.
  if(lit>0.){float far=min(sky?62.:dr,62.),g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;for(int i=0;i<${beam};i++){float t=(float(i)+g)/${beam}.;t*=t;vec3 w=eye+dir*far*t;vec4 h=sMat*vec4(w,1.);vec3 k=h.xyz/h.w;float o=k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.?texture(sMap,vec3(k.xy,k.z-.0006)):1.;s+=o*t*2.*exp(-max(0.,w.y-eye.y-3.)*.05);}
    s/=${beam}.;float sc=.16+.84*pow(max(dot(dir,lamp),0.),3.);c.rgb+=sunC*s*sc*lit*.105*(1.-exp(-far/24.));}
  gl_FragColor=c;}`});this.cam=cam;this.v=new T.Vector3()}
  render(r,w,read,...a){const u=this.uniforms,c=this.cam;u.tDepth.value=read.depthTexture;u.inv.value.copy(c.projectionMatrixInverse);u.wm.value.copy(c.matrixWorld);u.eye.value.copy(c.position);u.asp.value=c.aspect;const v=this.v.copy(u.sun.value).multiplyScalar(5e3).add(c.position).project(c),f=new T.Vector3();c.getWorldDirection(f);const k=f.dot(u.sun.value);u.suv.value.set(v.x*.5+.5,v.y*.5+.5,k>0?Math.min(1,k*2.2)*Math.max(0,1-Math.max(0,Math.max(Math.abs(v.x),Math.abs(v.y))-1.1)*1.2):0);super.render(r,w,read,...a)}
}
// Applied to finished colours: a gentle S-curve, cool shadows, warm lights,
// slightly muted greens and a darker edge.
export const GRADE=`
  {vec3 c=gl_FragColor.rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,.86);float g=clamp(c.g-max(c.r,c.b),0.,1.);c=mix(c,vec3(c.r+g*.3,c.g-g*.16,c.b),.9);
  c=mix(c,c*c*(3.-2.*c),.42);l=dot(c,vec3(.2126,.7152,.0722));c+=vec3(-.012,.002,.016)*(1.-smoothstep(0.,.45,l));c*=mix(vec3(1.),vec3(1.035,1.,.93),smoothstep(.3,.9,l));
  vec2 q=vUv-.5;c*=1.-.5*smoothstep(.28,.95,length(q*vec2(1.25,1.05)));gl_FragColor=vec4(clamp(c,0.,1.),1.);}`
