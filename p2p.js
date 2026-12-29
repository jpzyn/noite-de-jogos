/* Sala online fora do Claude: os aparelhos conversam por um servidor público de mensagens (MQTT por WebSocket).
   Não precisa de cadastro nem de os aparelhos se ligarem direto um no outro (o que muitos roteadores bloqueiam):
   cada um só precisa de internet, e não precisa estar no mesmo Wi-Fi.
   Mesma interface que a sala do Claude usa (emit, on, presence, peers, onPeers, leave),
   então o resto do código não muda. O mediador é o centro: recebe a presença de cada um e repassa os eventos.
   As mensagens passam por um servidor público: servem pra jogo, não pra nada secreto de verdade. */
window.NJ_P2P=function(){
 const M=window.mqtt&&(typeof window.mqtt.connect==='function'?window.mqtt:window.mqtt.default);
 if(!M||typeof M.connect!=='function')return null;
 const BROKERS=Array.isArray(window.NJ_BROKERS)&&window.NJ_BROKERS.length?window.NJ_BROKERS:['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
 const ROOT='noitedejogos/v1/';
 const rnd=n=>Math.random().toString(36).slice(2,2+n);
 const bname=u=>String(u).replace(/^wss?:\/\//,'').replace(/[:/].*$/,'');
 const fz=(peer,mine,p)=>Object.freeze({peer,by:null,isMe:mine,sameTab:mine,kind:'viewer',guest:false,presence:Object.freeze({...(p||{})}),updatedAt:Date.now()});
 /* Registro do que acontece na conexão, pra mostrar no diagnóstico da Sala online */
 const LOG=window.NJ_LOG=window.NJ_LOG||[];
 const log=(...a)=>{LOG.push(new Date().toTimeString().slice(0,8)+' '+a.join(' '));if(LOG.length>200)LOG.shift();try{window.dispatchEvent(new CustomEvent('nj-log'))}catch(e){}};

 /* Liga num servidor; sem reconectar sozinho até a primeira ligação dar certo */
 function connectTo(url,opts,ms){return new Promise((res,rej)=>{
  let c,done=false;try{c=M.connect(url,Object.assign({connectTimeout:ms,reconnectPeriod:0,clean:true,keepalive:20,clientId:'nj'+rnd(12)},opts))}catch(e){rej({code:'server'});return}
  const end=()=>{try{c.end(true)}catch(e){}};
  const t=setTimeout(()=>{if(!done){done=true;end();rej({code:'timeout'})}},ms+500);
  c.once('connect',()=>{if(done)return;done=true;clearTimeout(t);res(c)});
  c.once('error',()=>{if(done)return;done=true;clearTimeout(t);end();rej({code:'server'})});
  c.once('close',()=>{if(done)return;done=true;clearTimeout(t);rej({code:'server'})});
 })}
 const keepUp=c=>{c.options.reconnectPeriod=2000};
 const pubOn=c=>(t,o,ret)=>{try{c.publish(t,o==null?'':JSON.stringify(o),{qos:1,retain:!!ret})}catch(e){}};
 const parse=m=>{if(!m||!m.length||m.length>8192)return null;try{const o=JSON.parse(m.toString());return o&&typeof o==='object'?o:null}catch(e){return null}};
 /* A sala existe nesse servidor? O mediador deixa uma mensagem guardada (retida) no tópico host */
 const probe=(c,base,ms)=>new Promise(res=>{let got=false;
  const h=(t,m)=>{if(t===base+'host'&&m&&m.length){got=true;fin()}};
  const fin=()=>{c.removeListener('message',h);try{c.unsubscribe(base+'host')}catch(e){}res(got)};
  c.on('message',h);c.subscribe(base+'host',{qos:1});setTimeout(()=>{if(!got)fin()},ms)});

 async function hostRoom(code){
  const base=ROOT+code+'/',me='h'+rnd(10);let c=null;
  for(const u of BROKERS){try{c=await connectTo(u,{will:{topic:base+'host',payload:'',qos:1,retain:true}},8000);log('sala no servidor',bname(u));break}catch(e){log('servidor',bname(u),'não respondeu')}}
  if(!c)throw {code:'server'};
  if(await probe(c,base,1500)){try{c.end(true)}catch(e){}throw {code:'unavailable-id'}}
  keepUp(c);const pub=pubOn(c);
  const pres=new Map(),seen=new Map(),ph=[],th={};let mine={},alive=true;
  const snap=()=>Object.freeze([fz(me,true,mine),...[...pres.entries()].map(([id,p])=>fz(id,false,p))]);
  const fire=(j,l)=>{const s=snap();ph.forEach(f=>{try{f({peers:s,joined:j||[],left:l||[],updated:[]})}catch(e){}})};
  const hear=(t,d,from,mine2)=>(th[t]||[]).slice().forEach(f=>{try{f({topic:t,data:d,peer:from,by:null,isMe:mine2,sameTab:mine2,kind:'viewer',guest:false})}catch(e){}});
  const gone=(id,why)=>{if(!pres.has(id))return;const p=fz(id,false,pres.get(id));pres.delete(id);seen.delete(id);log('celular',id.slice(0,5),why);fire([],[p])};
  const here=()=>pub(base+'host',{v:1,at:Date.now()},true);
  c.on('message',(t,m)=>{if(!t.startsWith(base+'p/'))return;const id=t.slice(base.length+2);if(!/^j[a-z0-9]{4,16}$/.test(id))return;
   if(!m||!m.length){gone(id,'saiu');return}
   const o=parse(m);if(!o)return;const n=!pres.has(id);pres.set(id,o);seen.set(id,Date.now());
   if(n){log('celular',id.slice(0,5),'entrou');fire([fz(id,false,o)])}else fire([])});
  c.subscribe(base+'p/+',{qos:1});here();
  log('sala aberta:',code);
  let down=false;
  c.on('offline',()=>{if(alive&&!down){down=true;log('sala perdeu o servidor, reconectando')}});
  c.on('connect',()=>{if(!alive)return;if(down)log('sala ligada no servidor de novo');down=false;c.subscribe(base+'p/+',{qos:1});here()});
  /* Quem não dá sinal por mais de 1 minuto saiu */
  const dog=setInterval(()=>{const now=Date.now();[...seen.entries()].forEach(([id,t])=>{if(now-t>65000)gone(id,'sumiu')})},10000);
  return {p2p:true,
   emit:async(t,d)=>{if(c.connected)try{c.publish(base+'e',JSON.stringify({topic:t,data:d}),{qos:0})}catch(e){}hear(t,d,me,true)},
   on:(t,f)=>{(th[t]=th[t]||[]).push(f);return()=>{th[t]=th[t].filter(x=>x!==f)}},
   presence:async p=>{for(const k in p){if(p[k]===null)delete mine[k];else mine[k]=p[k]}},
   peers:snap,
   onPeers:f=>{ph.push(f);setTimeout(()=>f({peers:snap(),joined:[],left:[],updated:[]}),0);return()=>{}},
   connected:()=>c.connected,online:()=>c.connected,onConnection:()=>()=>{},
   leave:async()=>{alive=false;clearInterval(dog);pub(base+'host',null,true);setTimeout(()=>{try{c.end()}catch(e){}},400)}};
 }

 async function playerRoom(code){
  let pid=sessionStorage.getItem('nj-pid');if(!pid||!/^j[a-z0-9]{4,16}$/.test(pid)){pid='j'+rnd(10);sessionStorage.setItem('nj-pid',pid)}
  const base=ROOT+code+'/';let c=null,reached=false,mine={},th={},alive=true;
  const hear=(t,d)=>(th[t]||[]).slice().forEach(f=>{try{f({topic:t,data:d,peer:'host',by:null,isMe:false,sameTab:false,kind:'viewer',guest:false})}catch(e){}});
  const status=s=>{try{window.dispatchEvent(new CustomEvent('nj-p2p',{detail:s}))}catch(e){}};
  /* Procura a sala nos servidores, na mesma ordem que o mediador usa */
  for(let k=0;k<2&&!c;k++){
   for(const u of BROKERS){let cc;
    try{cc=await connectTo(u,{will:{topic:base+'p/'+pid,payload:'',qos:1,retain:false}},8000)}catch(e){log('servidor',bname(u),'não respondeu');continue}
    reached=true;log('falou com o servidor',bname(u));
    if(await probe(cc,base,4000)){c=cc;log('achou a sala',code);break}
    log('a sala não está em',bname(u));try{cc.end(true)}catch(e){}
   }
   if(!c&&reached&&!k)log('tentando de novo');
   if(!reached)break;
  }
  if(!c)throw reached?{code:'peer-unavailable',stage:'dial'}:{code:'server',stage:'server'};
  keepUp(c);const pub=pubOn(c);const send=()=>pub(base+'p/'+pid,mine);
  c.on('message',(t,m)=>{if(t!==base+'e')return;const o=parse(m);if(o&&typeof o.topic==='string')hear(o.topic,o.data)});
  c.subscribe(base+'e',{qos:0});
  c.on('connect',()=>{if(!alive)return;c.subscribe(base+'e',{qos:0});send();status('on');log('ligado de novo')});
  c.on('offline',()=>{if(alive){status('off');log('perdeu o servidor, reconectando')}});
  send();status('on');
  const hb=setInterval(()=>{if(c.connected)send()},20000);
  return {p2p:true,
   emit:async()=>{throw {code:'not_permitted'}},
   on:(t,f)=>{(th[t]=th[t]||[]).push(f);return()=>{th[t]=th[t].filter(x=>x!==f)}},
   presence:async p=>{for(const k in p){if(p[k]===null)delete mine[k];else mine[k]=p[k]}if(c.connected)send()},
   peers:()=>Object.freeze([fz(pid,true,mine)]),
   onPeers:f=>{setTimeout(()=>f({peers:Object.freeze([fz(pid,true,mine)]),joined:[],left:[],updated:[]}),0);return()=>{}},
   connected:()=>c.connected,onConnection:()=>()=>{},
   leave:async()=>{alive=false;clearInterval(hb);pub(base+'p/'+pid,null);setTimeout(()=>{try{c.end()}catch(e){}},400)}};
 }

 /* Teste de conexão: este aparelho alcança os servidores de mensagens? */
 async function test(){
  const ua=navigator.userAgent,out=[];
  out.push('Aparelho: '+(/iPhone|iPad/.test(ua)?'iPhone/iPad':/Android/.test(ua)?'Android':'computador')+' · '+(/SamsungBrowser/.test(ua)?'Samsung Internet':/CriOS|EdgA|Chrome/.test(ua)?'Chrome':/FxiOS|Firefox/.test(ua)?'Firefox':/Safari/.test(ua)?'Safari':'outro navegador'));
  for(const u of BROKERS){const t0=Date.now();try{const c=await connectTo(u,{},8000);out.push('Servidor '+bname(u)+': ok ('+(Date.now()-t0)+' ms)');try{c.end(true)}catch(e){}}catch(e){out.push('Servidor '+bname(u)+': FALHOU')}}
  out.forEach(l=>log('teste:',l));return out;
 }

 const codeOf=n=>String(n).replace(/^nj-/,'').toUpperCase();
 return {p2p:true,test,
  join:(name,o)=>o&&o.host?hostRoom(codeOf(name)):playerRoom(codeOf(name)),
  presence:async()=>{},onPeers:()=>()=>{},peers:()=>[],emit:async()=>{},on:()=>()=>{},connected:()=>true,onConnection:()=>()=>{}};
};
