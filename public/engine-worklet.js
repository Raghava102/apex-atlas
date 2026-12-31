// Engine voice. Every cylinder fires on its own crank angle; the pressure
// pulses travel through resonant exhaust pipes and an intake, with overrun
// crackle, turbo whistle, gear whine and, for electric cars, inverter tones.
class Pipe{constructor(n){this.b=new Float32Array(4096);this.i=0;this.n=n;this.lp=0}
  run(x,g,d){const b=this.b,r=(this.i-this.n+4096)&4095,y=b[r];this.lp+=(y-this.lp)*d;const o=x-this.lp*g;b[this.i]=o;this.i=(this.i+1)&4095;return o}}
class Engine extends AudioWorkletProcessor{
  constructor(o){super();const p=o.processorOptions||{};this.cfg(p);this.v={rpm:900,load:0,gain:0,boost:0};this.t={...this.v};this.ph=0;this.gp=0;this.tp=0;this.hp=0;this.n1=0;this.n2=0;this.crk=0;this.bov=0;this.dc=0;this.dy=0;this.port.onmessage=e=>{if(e.data.cfg)this.cfg(e.data.cfg);else Object.assign(this.t,e.data)}}
  cfg(p){
    this.ev=!!p.ev;const n=this.cyl=p.cyl||6;this.red=p.red||8000;this.turbo=p.turbo||0;this.race=p.race||0
    // Firing order as fractions of the 720 degree cycle. Uneven layouts give
    // the burble of a cross-plane V8 or a V4 and the smoothness of a flat-6.
    const uneven=p.uneven||0;this.off=[];this.bank=[];for(let i=0;i<n;i++){this.off.push((i+uneven*((i*7)%4-1.5)*.13)/n);this.bank.push(p.flat?i%2:(i*3%n)<n/2?0:1)}
    this.age=new Float32Array(n).fill(1e6);this.amp=new Float32Array(n).fill(1);const s=sampleRate/343,l=p.pipe||1.9;this.ex=[new Pipe(Math.round(l*s)),new Pipe(Math.round(l*1.13*s))];this.mu=new Pipe(Math.round(l*.41*s));this.it=new Pipe(Math.round(.33*s));this.deep=p.deep??.5;this.rasp=p.rasp??.5
  }
  process(_,out){
    const o=out[0][0],o2=out[0][1],v=this.v,t=this.t,n=this.cyl,sr=sampleRate
    for(let i=0;i<o.length;i++){
      v.rpm+=(t.rpm-v.rpm)*.0016;v.gain+=(t.gain-v.gain)*.0009;if(v.load-t.load>.0005&&v.load>.55&&t.load<.2&&v.boost>.4&&!this.bov)this.bov=1;v.load+=(t.load-v.load)*.002;v.boost+=(t.boost-v.boost)*.00025
      if(v.gain<.0005&&t.gain===0){o[i]=0;if(o2)o2[i]=0;continue}
      const w=Math.random()*2-1,x=v.rpm/this.red,L=v.load;this.n2+=(w-this.n2)*.16;const r=this.n2*1.7;let y
      if(this.ev){
        const f=v.rpm/60;this.gp+=f*2.9/sr;this.tp+=f*8.1/sr;this.hp+=f*.97/sr;const a=Math.sin(6.2832*this.gp),b=Math.sin(6.2832*this.tp+a*.6),c=Math.sin(6.2832*this.hp);this.gp%=1;this.tp%=1;this.hp%=1
        this.n1+=(w-this.n1)*.05;y=(a*.3+b*.17+c*.32)*(.22+.78*L)*(.3+x*.7)+this.n1*.25*x;y*=.55
      }else{
        const inc=v.rpm/120/sr,was=this.ph;this.ph+=inc;const wrap=this.ph>=1;if(wrap)this.ph-=1
        const tau=.0011+.0032*this.deep/(1+x*2.6),k=1/(tau*sr);let e0=0,e1=0,inn=0
        for(let c=0;c<n;c++){
          const q=this.off[c]<0?this.off[c]+1:this.off[c];if(wrap?(q>=was||q<this.ph):(q>=was&&q<this.ph)){this.age[c]=((this.ph-q+1)%1)/inc;this.amp[c]=.95+Math.random()*.1+(1-x)*(Math.random()-.5)*.16;if(L<.12&&x>.45&&Math.random()<.10*this.rasp+this.race*.05)this.crk=1}
          const a=this.age[c]*k;this.age[c]++;if(a<9){const p=a*Math.exp(1-a)-.24*Math.exp(-Math.abs(a-3.4)*1.3),s=p*this.amp[c]*(.3+.7*L)*(1+r*(.05+.13*L*this.rasp));this.bank[c]?e1+=s:e0+=s;inn+=p*(.6+r*.45)}
        }
        this.crk*=.9975-.004*Math.random();const pop=this.crk>.02?w*this.crk*this.crk*2.1:0
        const a0=this.ex[0].run(e0+pop,.56+.2*this.deep,.32+.4*x),a1=this.ex[1].run(e1+pop*.7,.56+.2*this.deep,.32+.4*x),m=this.mu.run(a0+a1,.34,.5)
        this.n1+=(w-this.n1)*(.03+.1*x);const it=this.it.run(inn*.5+this.n1*.4*L,.6,.6)
        this.gp+=v.rpm/60*3.7/sr;this.gp%=1;const gear=Math.sin(6.2832*this.gp)*(.012+.075*this.race)*x
        this.tp+=(2300+v.boost*7600*(.4+.6*x))/sr;this.tp%=1;const wh=this.turbo?(Math.sin(6.2832*this.tp)*.035+this.n1*.05)*v.boost*this.turbo:0
        if(this.bov){this.bov*=.99984;if(this.bov<.04)this.bov=0}const bv=this.bov&&this.turbo?w*this.bov*.13*(.5+.5*Math.sin(this.bov*46)):0
        y=m*.62+it*(.2+.5*L)*(.35+x)+gear+wh+bv+r*.02*x
        y=Math.tanh(y*(1.05+1.1*L*(.5+this.rasp)))*.8;const c=.16+.42*x*(.45+.55*this.rasp)+.1*L;this.l1=(this.l1||0)+(y-(this.l1||0))*c;this.l2=(this.l2||0)+(this.l1-(this.l2||0))*Math.min(1,c*1.5);y=this.l2
      }
      const d=y-this.dc+.9965*this.dy;this.dc=y;this.dy=d;o[i]=d*v.gain;if(o2)o2[i]=o[i]
    }
    return true
  }
}
registerProcessor('engine-voice',Engine)
