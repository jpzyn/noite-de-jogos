/* Sala online fora do Claude: os celulares se ligam direto no aparelho do mediador (WebRTC via PeerJS).
   Quando a ligação direta não passa (roteador que não devolve a conexão pra dentro da rede, 4G, Wi-Fi de visitante),
   os servidores TURN gratuitos do PeerJS repassam os dados.
   Mesma interface que a sala do Claude usa (emit, on, presence, peers, onPeers, leave),
   então o resto do código não muda. O mediador é o centro: recebe a presença de cada um e repassa os eventos. */
window.NJ_P2P=function(){
 if(typeof window.Peer!=='function')return null;
 const PFX='noitedejogos-v1-';
 const OPT={debug:0,config:{iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}],sdpSemantics:'unified-plan'}};
 const fz=(peer,mine,p)=>Object.freeze({peer,by:null,isMe:mine,sameTab:mine,kind:'viewer',guest:false,presence:Object.freeze({...(p||{})}),updatedAt:Date.now()});
 const wait=(peer,ok,bad,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej({code:'timeout'}),ms);
  peer.once(ok,v=>{clearTimeout(t);res(v)});peer.once('error',e=>{clearTimeout(t);rej({code:e&&e.type||bad})})});

 async function hostRoom(code){
  const peer=new window.Peer(PFX+code,OPT);
  await wait(peer,'open','host',15000);
  const conns=new Map(),pres=new Map(),ph=[],th={};let mine={};
  const snap=()=>Object.freeze([fz(peer.id,true,mine),...[...pres.entries()].map(([id,p])=>fz(id,false,p))]);
  const fire=(j,l)=>{const s=snap();ph.forEach(f=>{try{f({peers:s,joined:j||[],left:l||[],updated:[]})}catch(e){}})};
  const hear=(t,d,from,me)=>(th[t]||[]).slice().forEach(f=>{try{f({topic:t,data:d,peer:from,by:null,isMe:me,sameTab:me,kind:'viewer',guest:false})}catch(e){}});
  const drop=id=>{conns.delete(id);if(pres.has(id)){const p=fz(id,false,pres.get(id));pres.delete(id);fire([],[p])}};
  peer.on('connection',c=>{
   c.on('open',()=>{const old=conns.get(c.peer);if(old&&old!==c)try{old.close()}catch(e){}conns.set(c.peer,c)});
   c.on('data',m=>{if(!m||typeof m!=='object')return;
    if(m.k==='pres'&&m.p&&typeof m.p==='object'){const s=JSON.stringify(m.p);if(s.length>4096)return;const n=!pres.has(c.peer);pres.set(c.peer,JSON.parse(s));fire(n?[fz(c.peer,false,m.p)]:[])}});
   c.on('close',()=>{if(conns.get(c.peer)===c)drop(c.peer)});
   c.on('error',()=>{});
  });
  peer.on('disconnected',()=>{if(!peer.destroyed)setTimeout(()=>{try{peer.reconnect()}catch(e){}},1000)});
  peer.on('error',()=>{});
  return {p2p:true,
   emit:async(t,d)=>{const m={k:'emit',topic:t,data:d};conns.forEach(c=>{try{if(c.open)c.send(m)}catch(e){}});hear(t,d,peer.id,true)},
   on:(t,f)=>{(th[t]=th[t]||[]).push(f);return()=>{th[t]=th[t].filter(x=>x!==f)}},
   presence:async p=>{for(const k in p){if(p[k]===null)delete mine[k];else mine[k]=p[k]}},
   peers:snap,
   onPeers:f=>{ph.push(f);setTimeout(()=>f({peers:snap(),joined:[],left:[],updated:[]}),0);return()=>{}},
   connected:()=>!peer.disconnected,onConnection:()=>()=>{},
   leave:async()=>{try{peer.destroy()}catch(e){}}};
 }

 async function playerRoom(code){
  let pid=sessionStorage.getItem('nj-pid');if(!pid){pid='j'+Math.random().toString(36).slice(2,12);sessionStorage.setItem('nj-pid',pid)}
  let peer=null,conn=null,mine={},th={},alive=true,tries=0;
  const hear=(t,d)=>(th[t]||[]).slice().forEach(f=>{try{f({topic:t,data:d,peer:PFX+code,by:null,isMe:false,sameTab:false,kind:'viewer',guest:false})}catch(e){}});
  const status=s=>{try{window.dispatchEvent(new CustomEvent('nj-p2p',{detail:s}))}catch(e){}};
  async function openPeer(){
   for(let i=0;i<6;i++){const p=new window.Peer(pid,OPT);try{await wait(p,'open','peer',12000);return p}catch(e){try{p.destroy()}catch(x){}
    if(e.code==='unavailable-id'){await new Promise(r=>setTimeout(r,1500));continue}throw e}}
   pid='j'+Math.random().toString(36).slice(2,12);sessionStorage.setItem('nj-pid',pid);const p=new window.Peer(pid,OPT);await wait(p,'open','peer',12000);return p;
  }
  function dial(){return new Promise((res,rej)=>{
   const c=peer.connect(PFX+code,{reliable:true});let done=false;
   const t=setTimeout(()=>{if(!done){done=true;try{c.close()}catch(e){}rej({code:'timeout'})}},20000);
   const onErr=e=>{if(!done&&e&&e.type==='peer-unavailable'){done=true;clearTimeout(t);rej({code:'peer-unavailable'})}};
   peer.on('error',onErr);
   c.on('open',()=>{if(done)return;done=true;clearTimeout(t);peer.off('error',onErr);res(c)});
  })}
  function wire(c){conn=c;tries=0;
   c.on('data',m=>{if(m&&m.k==='emit'&&typeof m.topic==='string')hear(m.topic,m.data)});
   c.on('close',()=>{if(conn===c){conn=null;if(alive)retry()}});
   c.on('error',()=>{});
   try{c.send({k:'pres',p:mine})}catch(e){}
   status('on');
  }
  async function retry(){status('off');if(!alive)return;tries++;await new Promise(r=>setTimeout(r,Math.min(1000*tries,5000)));if(!alive||conn)return;
   try{if(!peer||peer.destroyed)peer=await openPeer();else if(peer.disconnected){peer.reconnect();await new Promise(r=>setTimeout(r,800))}wire(await dial())}catch(e){retry()}}
  peer=await openPeer();
  try{wire(await dial())}catch(e){try{peer.destroy()}catch(x){}throw e}
  peer.on('disconnected',()=>{if(alive&&!peer.destroyed)setTimeout(()=>{try{peer.reconnect()}catch(e){}},1000)});
  peer.on('error',()=>{});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&alive&&!conn)retry()});
  return {p2p:true,
   emit:async()=>{throw {code:'not_permitted'}},
   on:(t,f)=>{(th[t]=th[t]||[]).push(f);return()=>{th[t]=th[t].filter(x=>x!==f)}},
   presence:async p=>{for(const k in p){if(p[k]===null)delete mine[k];else mine[k]=p[k]}if(conn&&conn.open)conn.send({k:'pres',p:mine})},
   peers:()=>Object.freeze([fz(pid,true,mine)]),
   onPeers:f=>{setTimeout(()=>f({peers:Object.freeze([fz(pid,true,mine)]),joined:[],left:[],updated:[]}),0);return()=>{}},
   connected:()=>!!(conn&&conn.open),onConnection:()=>()=>{},
   leave:async()=>{alive=false;try{conn&&conn.close()}catch(e){}try{peer.destroy()}catch(e){}}};
 }

 const codeOf=n=>String(n).replace(/^nj-/,'').toUpperCase();
 return {p2p:true,
  join:(name,o)=>o&&o.host?hostRoom(codeOf(name)):playerRoom(codeOf(name)),
  presence:async()=>{},onPeers:()=>()=>{},peers:()=>[],emit:async()=>{},on:()=>()=>{},connected:()=>true,onConnection:()=>()=>{}};
};
