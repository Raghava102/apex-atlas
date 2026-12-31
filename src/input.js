const clamp=(x,a,b)=>x<a?a:x>b?b:x
export class Input{
  constructor(action){
    this.k={};this.touch={steer:0,gas:0,brake:0,hand:0};this.steer=0;this.action=action;this.pad=[];this.device='Keyboard'
    addEventListener('keydown',e=>{if(e.target.closest?.('input,select,textarea'))return;const c=e.code;if(this.active&&/^(Arrow|Space|Tab)/.test(c))e.preventDefault();if(!e.repeat){this.k[c]=1;if(/^(Key[WASD]|Arrow)/.test(c))this.device='Keyboard';this.action(c,e)}})
    addEventListener('keyup',e=>{this.k[e.code]=0});addEventListener('blur',()=>{this.k={}})
  }
  read(dt){
    const k=this.k,t=this.touch,want=((k.KeyD||k.ArrowRight)?1:0)-((k.KeyA||k.ArrowLeft)?1:0)||t.steer
    // Keys ramp in and return faster, so taps make small corrections.
    const rate=want===0?7:Math.sign(want)!==Math.sign(this.steer)?9:3.6;this.steer+=clamp(want-this.steer,-rate*dt,rate*dt)
    const o={steer:this.steer,gas:(k.KeyW||k.ArrowUp)?1:t.gas,brake:(k.KeyS||k.ArrowDown)?1:t.brake,hand:k.Space?1:t.hand}
    const p=navigator.getGamepads?.().find?.(q=>q&&q.connected&&q.mapping==='standard');if(p){
      const x=p.axes[0]||0,a=Math.abs(x)<.09?0:Math.sign(x)*((Math.abs(x)-.09)/.91)**1.5;if(a||p.buttons[7].value||p.buttons[6].value){this.device='Gamepad';o.steer=a||o.steer;o.gas=Math.max(o.gas,p.buttons[7].value);o.brake=Math.max(o.brake,p.buttons[6].value)}if(p.buttons[0].pressed)o.hand=1
      const map={4:'KeyQ',5:'KeyE',3:'KeyC',8:'KeyM',9:'Escape',2:'KeyR'};for(const b in map){const d=p.buttons[b]?.pressed;if(d&&!this.pad[b])this.action(map[b]);this.pad[b]=d}}
    return o
  }
  // Two steering zones on the left, pedals on the right.
  mountTouch(el){
    const bind=(sel,on,off)=>{const b=el.querySelector(sel);if(!b)return;const d=e=>{e.preventDefault();this.device='Touch';b.classList.add('on');on(e)},u=e=>{e.preventDefault();b.classList.remove('on');off(e)};b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);d(e)});b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u)}
    const t=this.touch;bind('[data-t=left]',()=>t.steer=-1,()=>{if(t.steer<0)t.steer=0});bind('[data-t=right]',()=>t.steer=1,()=>{if(t.steer>0)t.steer=0});bind('[data-t=gas]',()=>t.gas=1,()=>t.gas=0);bind('[data-t=brake]',()=>t.brake=1,()=>t.brake=0);bind('[data-t=hand]',()=>t.hand=1,()=>t.hand=0)
  }
  clear(){this.k={};Object.assign(this.touch,{steer:0,gas:0,brake:0,hand:0});this.steer=0}
}
