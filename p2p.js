/* Sala online fora do Claude: os celulares se ligam direto no aparelho do mediador (WebRTC via PeerJS).
   Quando a ligação direta não passa (roteador que não devolve a conexão pra dentro da rede, 4G, Wi-Fi de visitante),
   os servidores TURN gratuitos do PeerJS repassam os dados.
   Mesma interface que a sala do Claude usa (emit, on, presence, peers, onPeers, leave),
   então o resto do código não muda. O mediador é o centro: recebe a presença de cada um e repassa os eventos. */
window.NJ_P2P=function(){
 if(typeof window.Peer!=='function')return null;
 const PFX='noitedejogos-v1-';
 /* Servidor reserva: o próprio, se estiver em turn.js; senão, os gratuitos do PeerJS */
 const TURN=Array.isArray(window.NJ_TURN)&&window.NJ_TURN.length?window.NJ_TURN:[{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}];
 const OPT={debug:0,config:{iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},...TURN],sdpSemantics:'unified-plan'}};
 const fz=(peer,mine,p)=>Object.freeze({peer,by:null,isMe:mine,sameTab:mine,kind:'viewer',guest:false,presence:Object.freeze({...(p||{})}),updatedAt:Date.now()});
 /* Registro do que acontece na conexão, pra mostrar no diagnóstico da Sala online */
 const LOG=window.NJ_LOG=window.NJ_LOG||[];
 const log=(...a)=>{LOG.push(new Date().toTimeString().slice(0,8)+' '+a.join(' '));if(LOG.length>200)LOG.shift();try{window.dispatchEvent(new CustomEvent('nj-log'))}catch(e){}};
 const CAM={host:'rede local',srflx:'endereço público (STUN)',prflx:'endereço público',relay:'servidor reserva (TURN)'};
 const sid=id=>String(id||'').replace(PFX,'sala ');
 function watchPc(c,who){let n=0;const bad={};const go=()=>{const pc=c.peerConnection;if(!pc){if(n++<30)setTimeout(go,100);return}
  pc.addEventListener('icecandidate',e=>{const m=e.candidate&&/ typ (\w+)/.exec(e.candidate.candidate);if(m)log(who,'caminho:',CAM[m[1]]||m[1])});
  pc.addEventListener('icecandidateerror',e=>{const u=String(e.url||'').replace(/\?.*/,'');if(!u||bad[u])return;bad[u]=1;log(who,'servidor não respondeu:',u,e.errorCode||'')});
  pc.addEventListener('iceconnectionstatechange',()=>log(who,'conexão:',pc.iceConnectionState))};go()}
 const wait=(peer,ok,bad,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej({code:'timeout'}),ms);
  peer.once(ok,v=>{clearTimeout(t);res(v)});peer.once('error',e=>{clearTimeout(t);rej({code:e&&e.type||bad})})});

 async function hostRoom(code){
  const ID=PFX+code;let peer=new window.Peer(ID,OPT),alive=true,tk=0,down=false,since=0;
  await wait(peer,'open','host',15000);
  const conns=new Map(),pres=new Map(),ph=[],th={};let mine={};
  const snap=()=>Object.freeze([fz(ID,true,mine),...[...pres.entries()].map(([id,p])=>fz(id,false,p))]);
  const fire=(j,l)=>{const s=snap();ph.forEach(f=>{try{f({peers:s,joined:j||[],left:l||[],updated:[]})}catch(e){}})};
  const hear=(t,d,from,me)=>(th[t]||[]).slice().forEach(f=>{try{f({topic:t,data:d,peer:from,by:null,isMe:me,sameTab:me,kind:'viewer',guest:false})}catch(e){}});
  const drop=id=>{conns.delete(id);if(pres.has(id)){const p=fz(id,false,pres.get(id));pres.delete(id);fire([],[p])}};
  log('sala aberta:',sid(ID));
  const onConn=c=>{const who='celular '+c.peer.slice(0,5);log(who,'pediu pra entrar');watchPc(c,who);
   c.on('open',()=>{log(who,'entrou');const old=conns.get(c.peer);if(old&&old!==c)try{old.close()}catch(e){}conns.set(c.peer,c)});
   c.on('data',m=>{if(!m||typeof m!=='object')return;
    if(m.k==='pres'&&m.p&&typeof m.p==='object'){const s=JSON.stringify(m.p);if(s.length>4096)return;const n=!pres.has(c.peer);pres.set(c.peer,JSON.parse(s));fire(n?[fz(c.peer,false,m.p)]:[])}});
   c.on('close',()=>{log(who,'saiu');if(conns.get(c.peer)===c)drop(c.peer)});
   c.on('error',e=>log(who,'erro:',e&&e.type||''));
  };
  /* A sala precisa ficar ligada no servidor pra gente nova achar ela. Se cair, volta sozinha:
     primeiro com reconnect; se a biblioteca desistir (peer destruído), abre de novo com o mesmo código. */
  function bind(p){
   p.on('connection',onConn);
   p.on('open',()=>{if(alive&&down)log('sala ligada no servidor de novo');down=false});
   p.on('disconnected',()=>{if(!alive)return;if(!down)log('sala perdeu o servidor, reconectando');down=true;setTimeout(()=>{if(alive&&!p.destroyed&&p.disconnected)try{p.reconnect()}catch(e){}},1000)});
   p.on('error',e=>{if(alive&&!(down&&e&&e.type==='network'))log('erro na sala:',e&&e.type||'')});
   p.on('close',()=>{if(alive)log('a sala caiu no servidor, abrindo de novo')});
  }
  bind(peer);
  const dog=setInterval(()=>{if(!alive)return;tk++;
   if(peer.open){since=0;return}since=since||Date.now();
   if(peer.destroyed){if(tk%2)return;down=true;const p=new window.Peer(ID,OPT);bind(p);peer=p}
   else if(peer.disconnected){try{peer.reconnect()}catch(e){}}
   else if(Date.now()-since>20000){log('o servidor não respondeu, tentando de novo');since=Date.now();try{peer.disconnect()}catch(e){}}},4000);
  const vis=()=>{if(document.visibilityState==='visible'&&alive&&!peer.destroyed&&peer.disconnected)try{peer.reconnect()}catch(e){}};
  document.addEventListener('visibilitychange',vis);
  return {p2p:true,
   emit:async(t,d)=>{const m={k:'emit',topic:t,data:d};conns.forEach(c=>{try{if(c.open)c.send(m)}catch(e){}});hear(t,d,ID,true)},
   on:(t,f)=>{(th[t]=th[t]||[]).push(f);return()=>{th[t]=th[t].filter(x=>x!==f)}},
   presence:async p=>{for(const k in p){if(p[k]===null)delete mine[k];else mine[k]=p[k]}},
   peers:snap,
   onPeers:f=>{ph.push(f);setTimeout(()=>f({peers:snap(),joined:[],left:[],updated:[]}),0);return()=>{}},
   connected:()=>!peer.disconnected,online:()=>!!peer.open,onConnection:()=>()=>{},
   leave:async()=>{alive=false;clearInterval(dog);document.removeEventListener('visibilitychange',vis);try{peer.destroy()}catch(e){}}};
 }

 async function playerRoom(code){
  let pid=sessionStorage.getItem('nj-pid');if(!pid){pid='j'+Math.random().toString(36).slice(2,12);sessionStorage.setItem('nj-pid',pid)}
  let peer=null,conn=null,mine={},th={},alive=true,tries=0;
  const hear=(t,d)=>(th[t]||[]).slice().forEach(f=>{try{f({topic:t,data:d,peer:PFX+code,by:null,isMe:false,sameTab:false,kind:'viewer',guest:false})}catch(e){}});
  const status=s=>{try{window.dispatchEvent(new CustomEvent('nj-p2p',{detail:s}))}catch(e){}};
  async function openPeer(){
   for(let i=0;i<6;i++){const p=new window.Peer(pid,OPT);try{await wait(p,'open','peer',12000);log('falou com o servidor da sala');return p}catch(e){log('servidor da sala:',e.code);try{p.destroy()}catch(x){}
    if(e.code==='unavailable-id'){await new Promise(r=>setTimeout(r,1500));continue}throw e}}
   pid='j'+Math.random().toString(36).slice(2,12);sessionStorage.setItem('nj-pid',pid);const p=new window.Peer(pid,OPT);await wait(p,'open','peer',12000);return p;
  }
  function dial(){return new Promise((res,rej)=>{
   log('chamando a',sid(PFX+code));const c=peer.connect(PFX+code,{reliable:true});let done=false;watchPc(c,'eu');
   const t=setTimeout(()=>{if(!done){done=true;log('o mediador não respondeu a tempo');try{c.close()}catch(e){}rej({code:'timeout'})}},15000);
   const onErr=e=>{if(!done&&e&&e.type==='peer-unavailable'){log('a sala não existe no servidor');done=true;clearTimeout(t);rej({code:'peer-unavailable'})}};
   peer.on('error',onErr);
   c.on('open',()=>{if(done)return;done=true;clearTimeout(t);peer.off('error',onErr);log('ligado no mediador');res(c)});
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
  try{peer=await openPeer()}catch(e){throw {code:e&&e.code||'peer',stage:'server'}}
  /* Sala não encontrada pode ser o mediador reconectando no servidor: tenta mais algumas vezes antes de desistir */
  let c=null;for(let k=0;!c;k++){try{c=await dial()}catch(e){const un=e.code==='peer-unavailable';
   if(!((e.code==='timeout'&&k<1)||(un&&k<4))){try{peer.destroy()}catch(x){}throw {code:e.code,stage:'dial'}}
   log(un?'tentando de novo em 3 s':'tentando de novo');if(un)await new Promise(r=>setTimeout(r,3000))}}
  wire(c);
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

 /* Teste de conexão: o servidor da sala responde? Quais caminhos de rede este aparelho consegue? */
 async function test(){
  const ua=navigator.userAgent,out=[];
  out.push('Aparelho: '+(/iPhone|iPad/.test(ua)?'iPhone/iPad':/Android/.test(ua)?'Android':'computador')+' · '+(/SamsungBrowser/.test(ua)?'Samsung Internet':/CriOS|EdgA|Chrome/.test(ua)?'Chrome':/FxiOS|Firefox/.test(ua)?'Firefox':/Safari/.test(ua)?'Safari':'outro navegador'));
  const t0=Date.now();try{const p=new window.Peer(OPT);await wait(p,'open','server',10000);out.push('Servidor da sala: ok ('+(Date.now()-t0)+' ms)');try{p.destroy()}catch(e){}}catch(e){out.push('Servidor da sala: FALHOU ('+(e.code||'?')+')')}
  const seen={},errs=[];
  try{const pc=new RTCPeerConnection(OPT.config);pc.createDataChannel('t');
   pc.onicecandidate=e=>{const m=e.candidate&&/ typ (\w+)/.exec(e.candidate.candidate);if(m)seen[m[1]]=1};
   pc.onicecandidateerror=e=>errs.push(String(e.url||'').replace(/\?.*/,'')+' '+(e.errorCode||''));
   await pc.setLocalDescription(await pc.createOffer());
   await new Promise(r=>{const t=setTimeout(r,9000);pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}}});pc.close();
  }catch(e){out.push('Teste de rede não rodou: '+(e&&e.message||e))}
  out.push('Rede local: '+(seen.host?'ok':'não'),'Endereço público (STUN): '+(seen.srflx||seen.prflx?'ok':'não'),'Servidor reserva (TURN): '+(seen.relay?'ok':'NÃO'));
  if(errs.length)out.push('Servidores que não responderam: '+[...new Set(errs)].slice(0,4).join(', '));
  out.forEach(l=>log('teste:',l));return out;
 }
 const codeOf=n=>String(n).replace(/^nj-/,'').toUpperCase();
 return {p2p:true,test,
  join:(name,o)=>o&&o.host?hostRoom(codeOf(name)):playerRoom(codeOf(name)),
  presence:async()=>{},onPeers:()=>()=>{},peers:()=>[],emit:async()=>{},on:()=>()=>{},connected:()=>true,onConnection:()=>()=>{}};
};
