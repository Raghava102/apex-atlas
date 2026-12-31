import * as T from 'three'
// Rain streaks, snow, petals, leaves and dust in a box that follows the eye.
const box=[34,20,34]
export class Weather{
  constructor(g,S,q,u){
    this.items=[];const add=(n,o)=>{const b=new T.InstancedBufferGeometry(),s=new Float32Array(n*4),c=new Float32Array(n*3),k=new T.Color();for(let i=0;i<n;i++){for(let e=0;e<4;e++)s[i*4+e]=Math.random();k.set(o.colors[Math.floor(Math.random()*o.colors.length)]);c.set([k.r,k.g,k.b],i*3)}b.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));b.setIndex([0,1,2,0,2,3]);b.setAttribute('seed',new T.InstancedBufferAttribute(s,4));b.setAttribute('tint',new T.InstancedBufferAttribute(c,3));b.instanceCount=n
      const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0},eye:{value:new T.Vector3()},vel:{value:new T.Vector3(...o.vel)},car:{value:new T.Vector3()},light:{value:1},size:{value:new T.Vector2(...o.size)},mode:{value:o.mode},alpha:{value:o.alpha}},vertexShader:`attribute vec4 seed;attribute vec3 tint;uniform float time,mode;uniform vec3 eye,vel,car;uniform vec2 size;varying vec2 q;varying vec3 k;varying float f;
        void main(){vec3 B=vec3(${box.join('.,')}.);vec3 w=vel*(.8+.4*seed.w);vec3 p=seed.xyz*B+w*time;if(mode>.5)p+=vec3(sin(time*(.6+seed.x)+seed.y*40.),sin(time*.9+seed.z*20.)*.25,cos(time*(.5+seed.z)+seed.x*40.))*.7;p=mod(p-eye+B*.5,B)-B*.5;float d=length(p);q=position.xy;k=tint;f=(1.-smoothstep(B.x*.3,B.x*.5,d))*smoothstep(1.6,3.4,d);vec3 c=eye+p;
          if(mode<.5){vec3 ax=normalize(w-car);vec3 sd=normalize(cross(ax,normalize(-p)));c+=ax*position.y*(size.y+length(car)*.006)+sd*position.x*max(size.x,d*.0011);}
          else if(mode<1.5){vec4 v=viewMatrix*vec4(c,1.);v.xy+=position.xy*size*(.6+.8*seed.w);gl_Position=projectionMatrix*v;return;}
          else{float a=time*(1.4+3.*seed.x)+seed.y*6.28,b=time*(.9+2.*seed.z)+seed.w*6.28;vec3 l=vec3(position.xy*size*(.6+.8*seed.w),0.);l.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*l.yz;l.xz=mat2(cos(b),-sin(b),sin(b),cos(b))*l.xz;c+=l;}
          gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);}`,fragmentShader:`varying vec2 q;varying vec3 k;varying float f;uniform float light,alpha,mode;void main(){float a=mode<.5?(1.-abs(q.x))*(1.-q.y*q.y):mode<1.5?smoothstep(1.,.2,length(q)):1.-smoothstep(.75,.95,length(q*vec2(1.25-.35*q.y,1.)));gl_FragColor=vec4(k*light,a*f*alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`});const mesh=new T.Mesh(b,m);mesh.frustumCulled=false;mesh.renderOrder=5;g.add(mesh);m.mesh=mesh;this.items.push(m)}
    if(S.rain)add(Math.floor(q.rain*S.rain),{vel:[1.6*S.rain,-9.5,.9],size:[.004,.17],mode:0,alpha:.42,colors:[0xcfdae2]})
    if(S.snow)add(q.flakes*2,{vel:[.7,-1.35,.4],size:[.022,.022],mode:1,alpha:.92,colors:[0xffffff]})
    if(S.fall==='petal'||S.fall==='leaf'){const p=S.fall==='petal';add(Math.floor(q.flakes*S.rate*.6),{vel:[1.1,p?-.75:-1.05,.6],size:p?[.028,.034]:[.05,.066],mode:2,alpha:1,colors:S.petal})}
    if(S.fall==='dust')add(Math.floor(q.flakes*.5),{vel:[2.4,-.05,1.1],size:[.02,.02],mode:1,alpha:.35,colors:[0xd8c08a]});void u
  }
  light(v){for(const m of this.items)m.uniforms.light.value=v}
  update(eye,dt,vel){for(const m of this.items){m.uniforms.time.value=(m.uniforms.time.value+dt)%3600;m.uniforms.eye.value.copy(eye);if(vel)m.uniforms.car.value.copy(vel)}}
}
