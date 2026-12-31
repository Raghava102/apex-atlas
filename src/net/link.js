// Connects rooms over WebRTC. The PeerJS service only introduces the players;
// game data then goes directly between them.
import {Host,Guest,makeCode} from './room.js'
const PREFIX='apex-atlas-r2-',local=import.meta.env.VITE_SIGNAL
const opts=()=>local?{host:local.split(':')[0],port:+local.split(':')[1],path:'/',secure:false}:{}
const errors={'peer-unavailable':'No room has that code. Check it, or ask the host to reopen the room.','network':'The connection service could not be reached. Check your internet connection.','server-error':'The connection service is busy. Try again in a minute.','browser-incompatible':'This browser does not support multiplayer.','unavailable-id':'taken'}
export class Net{
  constructor(on){this.on=on;this.role=null}
  async peer(id){const {Peer}=await import('peerjs');return new Promise((ok,no)=>{const p=id?new Peer(id,opts()):new Peer(opts()),to=setTimeout(()=>{p.destroy();no(new Error(errors.network))},15000);p.on('open',()=>{clearTimeout(to);ok(p)});p.on('error',e=>{clearTimeout(to);no(new Error(errors[e.type]||'Could not connect. Try again.'))});p.on('disconnected',()=>{if(!p.destroyed&&this.role)setTimeout(()=>{try{p.reconnect()}catch{}},1500)})})}
  async host(me,set){
    let p,code;for(let i=0;i<4&&!p;i++){code=makeCode();try{p=await this.peer(PREFIX+code)}catch(e){if(e.message!=='taken')throw e}}
    this.role='host';this.p=p;this.code=code;const r=this.room=new Host(me,set,this.on)
    p.on('connection',c=>{const link={key:c.peer,send:m=>{if(c.open)c.send(m)},close:()=>c.close()};const h=r.connect(link);c.on('data',h);c.on('close',()=>r.drop(link));c.on('error',()=>r.drop(link))})
    this.timer=setInterval(()=>{const l=r.tick();if(l)this.on.onEvent('snap',{at:r.now(),l:l.filter(q=>q[0]!==r.me.id)})},66);return code
  }
  async join(me,code){
    const p=this.p=await this.peer();this.code=code
    return new Promise((ok,no)=>{const c=this.c=p.connect(PREFIX+code,{reliable:true}),to=setTimeout(()=>{this.leave();no(new Error('The room did not answer. Your network or the host’s may block direct connections.'))},15000);p.on('error',e=>{clearTimeout(to);if(!this.room||this.room.phase==='join'){this.leave();no(new Error(errors[e.type]||'Could not join the room.'))}})
      c.on('open',()=>{this.role='guest';const g=this.room=new Guest(me,m=>{if(c.open)c.send(m)},{...this.on,onChange:()=>{if(!this.ok){this.ok=true;clearTimeout(to);ok(g)}this.on.onChange()},onEvent:(t,e)=>{if(t==='closed'){clearTimeout(to);if(!this.ok)no(new Error(e));this.leave()}this.on.onEvent(t,e)}});c.on('data',m=>g.take(m));this.timer=setInterval(()=>g.ping(),1500)})
      c.on('close',()=>{if(this.room&&this.room.phase!=='closed'){this.room.phase='closed';const w=this.ok;this.leave();if(w)this.on.onEvent('closed','The connection to the host was lost')}})})
  }
  state(s){const r=this.room;if(this.role==='host'){r.me.state=s;r.me.at=r.now()}else if(this.role==='guest')r.send({t:'state',s})}
  finish(time){this.role==='host'?this.room.finished(this.room.me,time):this.room?.send({t:'finish',time})}
  leave(){clearInterval(this.timer);if(this.role==='host')this.room.close();else if(this.role==='guest'&&this.c?.open)this.c.send({t:'bye'});const p=this.p;this.role=null;setTimeout(()=>p?.destroy(),250)}
}
