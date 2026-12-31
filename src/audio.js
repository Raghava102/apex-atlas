// Everything is synthesised: engine harmonics, tyres, wind and signals.
export class Sound{
  constructor(){this.ctx=null;this.volume=.6}
  start(){
    if(this.ctx){this.ctx.resume();return}
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return
    const x=this.ctx=new A(),m=this.master=x.createGain();m.gain.value=this.volume;const c=x.createDynamicsCompressor();m.connect(c);c.connect(x.destination)
    this.eng=x.createGain();this.eng.gain.value=0;this.lp=x.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=800;this.lp.Q.value=1.2
    const sh=x.createWaveShaper(),cv=new Float32Array(512);for(let i=0;i<512;i++){const v=i/256-1;cv[i]=Math.tanh(v*2.4)}sh.curve=cv;this.lp.connect(sh);sh.connect(this.eng);this.eng.connect(m)
    this.osc=[[.5,'sawtooth',.3],[1,'sawtooth',.34],[1.5,'triangle',.18],[2,'square',.09],[3.02,'sawtooth',.06]].map(([k,type,g])=>{const o=x.createOscillator(),q=x.createGain();o.type=type;q.gain.value=g;o.connect(q);q.connect(this.lp);o.start();return {o,k}})
    const b=x.createBuffer(1,x.sampleRate*2,x.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
    const noise=(type,f,q)=>{const s=x.createBufferSource(),fl=x.createBiquadFilter(),g=x.createGain();s.buffer=b;s.loop=true;fl.type=type;fl.frequency.value=f;fl.Q.value=q;g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(m);s.start();return {fl,g}}
    this.wind=noise('bandpass',500,.5);this.tyre=noise('bandpass',1150,5);this.road=noise('lowpass',150,.6);this.kind=''
  }
  set(v){this.volume=v;if(this.master)this.master.gain.value=v}
  // Firing frequency follows cylinder count, so each engine has its own note.
  engine(q){
    if(!this.ctx)return;const t=this.ctx.currentTime,e=q.electric,f=e?q.rpm/60*1.6:q.rpm/60*q.cyl/2,g=(a,v,k=.03)=>a.setTargetAtTime(v,t,k)
    for(const {o,k} of this.osc)g(o.frequency,Math.max(10,Math.min(9000,f*(e?k*2:k))),.012)
    g(this.lp.frequency,(e?900:320)+q.x*(e?1800:3400)*(.35+.65*q.gas));g(this.eng.gain,q.on?(e?.07:.13)*(.4+.6*q.gas)*(.65+.5*q.x):0)
    g(this.wind.g.gain,q.on?Math.min(.3,(q.speed/95)**2*.22):0,.1);g(this.wind.fl.frequency,300+q.speed*9);g(this.tyre.g.gain,q.on?q.squeal*.34:0,.05);g(this.tyre.fl.frequency,900+q.squeal*420);g(this.road.g.gain,q.on?Math.min(.5,q.speed/70*.16+q.rough*.5):0,.05)
  }
  silence(){this.engine({rpm:800,cyl:6,x:0,gas:0,on:false,speed:0,squeal:0,rough:0})}
  beep(f=520,d=.16,v=.22){if(!this.ctx)return;const x=this.ctx,o=x.createOscillator(),g=x.createGain();o.frequency.value=f;o.type='triangle';g.gain.setValueAtTime(v,x.currentTime);g.gain.exponentialRampToValueAtTime(.001,x.currentTime+d);o.connect(g);g.connect(this.master);o.start();o.stop(x.currentTime+d)}
  thud(k){if(!this.ctx)return;const x=this.ctx,o=x.createOscillator(),g=x.createGain();o.frequency.setValueAtTime(130,x.currentTime);o.frequency.exponentialRampToValueAtTime(34,x.currentTime+.18);g.gain.setValueAtTime(Math.min(.7,.2+k*.6),x.currentTime);g.gain.exponentialRampToValueAtTime(.001,x.currentTime+.24);o.connect(g);g.connect(this.master);o.start();o.stop(x.currentTime+.25)}
}
