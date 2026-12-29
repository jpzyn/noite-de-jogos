/* Sala online: cada um no seu celular. O mediador manda o estado (tópicos só de editor);
   os jogadores mandam nome, buzzer e respostas pela presença, que qualquer convidado pode usar. */
{
const K=NJ.k,{$,esc,beep,sOk,flash,store}=K,app=$('app');
let R=null,ready=false,failed=false,room=null,role='',code='';
let nome=String(store.get('sala-me').nome||'');
const H={seq:0,mode:'idle',title:'',text:'',round:0,open:false,order:[],reveal:false,cards:null,deal:0,ctx:null,free:''};
let players=[],salas=[],tick=null,tickN=0;
let joining=false,linkOn=true;
const qs=new URLSearchParams(location.search).get('sala');
let last=null,myCard=null,myDeal=0,sentR=-1,buzzR=-1,draft='',lastKey='',codeIn=qs?qs.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8):'';
if(codeIn&&!location.hash)location.hash='sala';
addEventListener('nj-p2p',e=>{linkOn=e.detail==='on';if(NJ.active==='sala'&&role==='player')renderPlayer(true)});
const enc=new TextEncoder();

/* Simulador só pra testar no computador (localhost): várias abas conversam entre si */
function mock(){
 const me=Math.random().toString(36).slice(2,12);
 const S0=(peer,mine,p)=>Object.freeze({peer,by:null,isMe:mine,sameTab:mine,kind:'viewer',guest:false,presence:Object.freeze({...p}),updatedAt:Date.now()});
 const mk=name=>{
  const ch=new BroadcastChannel('njm-'+name);let pres={},snap=Object.freeze([]);const others=new Map(),ph=[],th={};
  const fire=(j,l)=>{snap=Object.freeze([S0(me,true,pres),...others.values()]);ph.forEach(f=>f({peers:snap,joined:j||[],left:l||[],updated:[]}))};
  const hear=(t,data,peer,mine)=>(th[t]||[]).slice().forEach(f=>f({topic:t,data,peer,by:null,isMe:mine,sameTab:mine,kind:'viewer',guest:false}));
  ch.onmessage=e=>{const m=e.data;
   if(m.k==='emit')hear(m.topic,m.data,m.peer,false);
   else if(m.k==='pres'){const n=!others.has(m.peer),p=S0(m.peer,false,m.p);others.set(m.peer,p);if(n)ch.postMessage({k:'pres',peer:me,p:pres});fire(n?[p]:[])}
   else if(m.k==='bye'){const p=others.get(m.peer);others.delete(m.peer);fire([],p?[p]:[])}};
  addEventListener('beforeunload',()=>ch.postMessage({k:'bye',peer:me}));
  ch.postMessage({k:'pres',peer:me,p:pres});fire();
  return {name,
   emit:async(t,d)=>{ch.postMessage({k:'emit',topic:t,data:d,peer:me});hear(t,d,me,true)},
   on:(t,f)=>{(th[t]=th[t]||[]).push(f);return()=>{th[t]=th[t].filter(x=>x!==f)}},
   presence:async p=>{for(const k in p){if(p[k]===null)delete pres[k];else pres[k]=p[k]}ch.postMessage({k:'pres',peer:me,p:{...pres}});fire()},
   peers:()=>snap,onPeers:f=>{ph.push(f);setTimeout(()=>f({peers:snap,joined:snap,left:[],updated:[]}),0);return()=>{}},
   connected:()=>true,onConnection:f=>{setTimeout(()=>f(true),0);return()=>{}},
   leave:async()=>{ch.postMessage({k:'bye',peer:me});ch.close()}};
 };
 const lobby=mk('lobby'),rooms={};
 return {...lobby,join:async n=>rooms[n]||(rooms[n]=mk(n))};
}
async function init(){
 const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
 if(window.NJ_P2P){try{R=window.NJ_P2P()}catch(e){R=null}}
 else{for(let i=0;i<30&&!window.claude?.use&&!local;i++)await new Promise(r=>setTimeout(r,200));
 try{R=window.claude?.use?await window.claude.use('room'):(local?mock():null)}catch(e){R=null}}
 ready=true;if(!R){failed=true;refresh();return}
 R.onPeers(ch=>{salas=ch.peers.filter(p=>!p.sameTab&&p.presence&&p.presence.sala&&typeof p.presence.sala.code==='string').map(p=>({code:p.presence.sala.code.slice(0,8),n:String(p.presence.sala.n||'').slice(0,24)}));if(NJ.active==='sala'&&!role)render()},()=>{});
 refresh();
 let back='';try{back=sessionStorage.getItem('nj-sala')||''}catch(e){}
 if(back&&nome.trim()&&!role)join(back);
}
setTimeout(init,0);

/* ---------- mediador ---------- */
const respList=()=>players.filter(p=>p.p.resp&&p.p.resp.r===H.round&&typeof p.p.resp.x==='string').map(p=>({n:p.n,x:p.p.resp.x.slice(0,140)}));
function state(){
 const o={v:1,code,seq:++H.seq,mode:H.mode,title:H.title.slice(0,160),text:H.text.slice(0,500),round:H.round,open:H.open,order:H.order.map(x=>x.n).slice(0,16),deal:H.deal,reveal:H.reveal};
 if(H.ctx&&(H.ctx.title||H.ctx.text))o.tela={t:H.ctx.title,x:H.ctx.text};
 if(H.mode==='resp'&&H.reveal){o.answers=respList();if(enc.encode(JSON.stringify(o)).length>3800)o.answers=o.answers.map(a=>({n:a.n,x:a.x.slice(0,50)}))}
 return o;
}
function send(){if(room&&role==='host')room.emit('estado',state()).catch(()=>{})}
function sendCards(){if(!(room&&role==='host'&&H.cards))return;Object.entries(H.cards).forEach(([to,c])=>room.emit('carta',{to,deal:H.deal,t:c.t.slice(0,80),x:c.x.slice(0,300)}).catch(()=>{}))}
function onHostPeers(ch){
 players=ch.peers.filter(p=>!p.sameTab&&p.kind==='viewer'&&p.presence&&typeof p.presence.nome==='string'&&p.presence.nome.trim()&&!p.presence.host).map(p=>({peer:p.peer,n:p.presence.nome.trim().slice(0,24),p:p.presence}));
 if(H.mode==='buzz'&&H.open){const fresh=players.filter(p=>p.p.buzz&&p.p.buzz.r===H.round&&!H.order.some(o=>o.peer===p.peer)).sort((a,b)=>(+a.p.buzz.t||0)-(+b.p.buzz.t||0));
  if(fresh.length){const now=performance.now();fresh.forEach((p,i)=>H.order.push({peer:p.peer,n:p.n,at:now+i}));if(H.order.length===fresh.length){beep(1200,.25,'square');dockOpen=true}send()}}
 if(ch.joined.length){send();sendCards()}
 paint();
}
async function create(){
 if(!R){flash('A sala online não está disponível aqui');return}
 if(!nome.trim())nome='Mediador';
 const L='ABCDEFGHJKMNPQRSTUVWXYZ';let c='';for(let i=0;i<4;i++)c+=L[Math.floor(Math.random()*L.length)];
 let r=null;
 for(let k=0;k<3&&!r;k++){if(k){c='';for(let i=0;i<4;i++)c+=L[Math.floor(Math.random()*L.length)]}
  try{r=R.p2p?await R.join('nj-'+c.toLowerCase(),{host:true}):await R.join('nj-'+c.toLowerCase())}catch(e){if(!(e&&e.code==='unavailable-id'))break}}
 if(!r){flash(R.p2p?'Não deu pra abrir a sala. Confira a internet e tente de novo.':'Não deu pra abrir a sala. Tente de novo.');return}
 code=c;room=r;
 try{await room.emit('estado',{v:1,code,seq:0,mode:'idle',title:'',text:'',round:0,open:false,order:[],deal:0})}catch(e){if(e&&e.code==='not_permitted'){flash('Só quem pode editar este artifact pode ser o mediador. Entre como jogador.');room.leave().catch(()=>{});room=null;code='';return}}
 role='host';Object.assign(H,{seq:0,mode:'idle',title:'',text:'',round:0,open:false,order:[],reveal:false,cards:null,deal:0});players=[];
 R.presence({sala:{code,n:nome.trim().slice(0,24)}}).catch(()=>{});room.presence({host:1}).catch(()=>{});
 room.onPeers(onHostPeers,()=>{});
 clearInterval(tick);tick=setInterval(()=>{send();if(++tickN%2===0)sendCards();hostTick()},2500);
 wake();sOk();refresh();drawDock();
}
function closeRoom(){try{lock&&lock.release()}catch(e){}lock=null;try{sessionStorage.removeItem('nj-sala')}catch(e){}clearInterval(tick);if(room)room.leave().catch(()=>{});if(role==='host')R?.presence({sala:null}).catch(()=>{});room=null;role='';code='';players=[];last=null;myCard=null;dockOpen=false;drawDock();refresh()}
/* Estado da sala no servidor (só no modo celular a celular) e tela acesa no aparelho do mediador */
let lastOn=true,lock=null;
const hostOn=()=>!(room&&typeof room.online==='function')||room.online();
const hostSt=()=>hostOn()?'A sala está ligada no servidor: dá pra entrar.':'A sala perdeu a internet e está reconectando. Esperem uns segundos: os celulares voltam sozinhos.';
function hostTick(){const on=hostOn(),el=$('sl-hst');if(el){el.textContent=hostSt();el.classList.toggle('gold',!on)}if(on!==lastOn){lastOn=on;drawDock();refresh(true)}}
async function wake(){try{if(role==='host'&&navigator.wakeLock&&document.visibilityState==='visible'&&!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null})}}catch(e){lock=null}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wake()});
const ctxOf=()=>H.ctx||{title:'',text:H.free||''};
function buzz(){const c=ctxOf();Object.assign(H,{mode:'buzz',round:H.round+1,open:true,order:[],title:c.title||'Buzzer',text:c.text||''});dockOpen=true;beep(900,.12);send();paint()}
function ask(){const c=ctxOf();Object.assign(H,{mode:'resp',round:H.round+1,open:true,reveal:false,title:c.title||'Responda',text:c.text||''});dockOpen=true;send();paint()}
function show(t,x){Object.assign(H,{mode:'show',title:String(t||''),text:String(x||''),open:false});send();paint()}
function idle(){Object.assign(H,{mode:'idle',open:false,title:'',text:''});send();paint()}
function deal(byName,title){
 const m={},miss=[];H.deal++;
 Object.entries(byName).forEach(([n,c])=>{const p=players.find(p=>p.n.toLowerCase()===n.toLowerCase());if(p)m[p.peer]=c;else miss.push(n)});
 H.cards=m;Object.assign(H,{mode:'carta',title:String(title||'Sua carta'),text:'',open:false});sendCards();send();paint();return miss;
}

/* ---------- jogador ---------- */
const myPeer=()=>room?.peers().find(p=>p.sameTab)?.peer||'';
async function join(c){
 c=String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
 if(!R){flash('A sala online não está disponível aqui');return}
 if(!nome.trim()){flash('Escreva seu nome primeiro');$('sl-nome')?.focus();return}
 if(!c){flash('Escreva o código da sala');return}
 if(joining)return;joining=true;flash('Entrando na sala '+c+'…');
 let r;try{r=await R.join('nj-'+c.toLowerCase())}catch(e){joining=false;const st=e&&e.stage;
  flash(e&&e.code==='peer-unavailable'?`Sala ${c} não encontrada. Confira o código e se o mediador está com a sala aberta.`:st==='server'?'Não deu pra falar com o servidor da sala. Confira a internet deste celular.':st==='dial'?`Achou a sala ${c}, mas este celular não conseguiu se ligar ao aparelho do mediador. Veja o diagnóstico lá embaixo.`:'Não deu pra entrar. Confira o código e a internet.');
  if(R.test){diagOpen=true;if(NJ.active==='sala'&&!role)render()}return}
 joining=false;linkOn=true;try{sessionStorage.setItem('nj-sala',c)}catch(e){}
 room=r;code=c;role='player';last=null;myCard=null;myDeal=0;sentR=-1;buzzR=-1;draft='';lastKey='';
 room.on('estado',m=>{const d=m.data;if(m.isMe||!d||d.v!==1||d.code!==code)return;
  if(typeof d.deal==='number'&&d.deal>myDeal){myDeal=d.deal;myCard=null}
  const was=last;last={...d};if(d.mode==='buzz'&&d.open&&(!was||was.round!==d.round||!was.open)){beep(900,.12);try{navigator.vibrate&&navigator.vibrate(120)}catch(e){}}
  if(d.mode==='resp'&&(!was||was.round!==d.round))draft='';
  if(NJ.active==='sala')renderPlayer();refresh(true)},()=>{});
 room.on('carta',m=>{const d=m.data;if(!d||d.to!==myPeer()||typeof d.deal!=='number'||d.deal<myDeal)return;myDeal=d.deal;const nc={t:String(d.t||''),x:String(d.x||'')};
  if(!myCard||myCard.t!==nc.t||myCard.x!==nc.x){myCard=nc;beep(700,.1);if(NJ.active==='sala')renderPlayer(true)}},()=>{});
 room.presence({nome:nome.trim().slice(0,24)}).catch(()=>{});
 room.onPeers(()=>{},()=>{});
 sOk();refresh();
}
function pressBuzz(){if(!(last&&last.mode==='buzz'&&last.open)||buzzR===last.round)return;buzzR=last.round;room.presence({buzz:{r:last.round,t:Date.now()}}).catch(()=>{});beep(1200,.15,'square');try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}renderPlayer(true)}
function sendResp(){if(!(last&&last.mode==='resp'&&last.open))return;const x=($('sl-txt')?.value??draft).trim().slice(0,140);if(!x){flash('Escreva a resposta');return}draft=x;sentR=last.round;room.presence({resp:{r:last.round,x}}).catch(()=>{});flash('Resposta enviada');renderPlayer(true)}

/* ---------- diagnóstico da conexão ---------- */
let diag=[],diagOpen=false,diagRun=false;
const diagText=()=>'Versão da sala: '+(R&&R.ver||'?')+'\n'+(diag.length?diag.join('\n')+'\n\n':'')+'Registro:\n'+((window.NJ_LOG||[]).slice(-60).join('\n')||'(vazio)');
function diagHtml(){if(!(R&&R.test))return '';return `<details class="sldiag" ${diagOpen?'open':''} style="margin:26px auto 0;text-align:left;max-width:640px"><summary style="cursor:pointer;font-weight:700">Problema pra conectar? Diagnóstico</summary>
 <p class="stats">Toque em Testar conexão neste aparelho e no do mediador. Depois copie o resultado e mande.</p>
 <div class="row" style="justify-content:flex-start"><button class="ghost" id="sl-diag" ${diagRun?'disabled':''}>${diagRun?'Testando…':'Testar conexão'}</button><button class="ghost" id="sl-dcopy">Copiar diagnóstico</button></div>
 <pre id="sl-log" style="white-space:pre-wrap;font-size:12px;max-height:280px;overflow:auto;background:#0004;padding:10px;border-radius:8px;margin-top:8px">${esc(diagText())}</pre></details>`}
addEventListener('nj-log',()=>{const el=$('sl-log');if(el)el.textContent=diagText()});
document.addEventListener('toggle',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('sldiag'))diagOpen=e.target.open},true);
const reshow=()=>{if(NJ.active!=='sala')return;role==='player'?renderPlayer(true):render()};
async function runDiag(){if(diagRun||!R?.test)return;diagRun=true;diagOpen=true;reshow();try{diag=await R.test()}catch(e){diag=['O teste não rodou: '+(e&&e.message||e)]}diagRun=false;reshow()}

/* ---------- telas ---------- */
function stHtml(){
 const m=H.mode,n=players.length,rl=respList();
 if(m==='buzz')return `<div class="slst"><b>Buzzer ${H.open?'aberto':'fechado'}</b>${H.order.length?`<ol>${H.order.map(o=>`<li>${esc(o.n)} <small>+${((o.at-H.order[0].at)/1000).toFixed(2)} s</small></li>`).join('')}</ol>`:'<p>Ninguém apertou ainda.</p>'}
  <div class="row">${H.open?'<button class="ghost" id="sl-close">Fechar buzzer</button>':''}<button class="ghost" id="sl-rebuzz">Zerar e abrir de novo</button></div></div>`;
 if(m==='resp')return `<div class="slst"><b>${rl.length} de ${n} responderam</b>${rl.length?`<div class="slans">${rl.map(a=>`<div><b>${esc(a.n)}</b><span>${esc(a.x)}</span></div>`).join('')}</div>`:''}
  <div class="row">${H.open?'<button class="ghost" id="sl-close">Parar de receber</button>':''}<button class="${H.reveal?'ghost':'go'}" id="sl-reveal">${H.reveal?'Esconder dos celulares':'Mostrar respostas nos celulares'}</button></div></div>`;
 if(m==='show')return `<div class="slst"><b>Nos celulares:</b> ${esc(H.title)} ${H.text?'· '+esc(H.text.slice(0,80)):''}</div>`;
 if(m==='carta')return `<div class="slst"><b>Cartas entregues em ${Object.keys(H.cards||{}).length} celulares.</b></div>`;
 return '';
}
function wInner(){
 if(role!=='host')return '';
 const n=players.length;
 return `<div class="slhead"><b>Sala ${esc(code)}</b> · ${n} ${n===1?'celular':'celulares'}</div>
 <div class="row" style="justify-content:center"><button class="go" id="sl-buzz">Buzzer</button><button class="go" id="sl-resp">Pedir respostas</button><button class="ghost" id="sl-show">Mostrar nos celulares</button><button class="ghost" id="sl-idle">Limpar telas</button></div>${stHtml()}`;
}
/* Barra do mediador: fica embaixo em todos os jogos, pra não precisar ir e voltar da sala */
let dockOpen=false;
const dock=document.createElement('div');dock.id='sldock';dock.className='sldock';dock.hidden=true;document.body.appendChild(dock);
function drawDock(){
 const on=role==='host'&&!!NJ.active&&NJ.active!=='sala';
 dock.hidden=!on;document.body.classList.toggle('hasdock',on);
 if(!on){dock.innerHTML='';return}
 const n=players.length,st=stHtml(),c=H.ctx,open=dockOpen&&!!st;
 dock.innerHTML=`${open?`<div class="sldp">${st}</div>`:''}<div class="sldb">
 <a class="sldn" href="#sala" title="Abrir a sala">Sala&nbsp;<b>${esc(code)}</b>&nbsp;· ${n}${hostOn()?'':'&nbsp;· <span class="gold">reconectando</span>'}</a>
 <button class="go" id="sl-buzz">Buzzer</button><button class="go" id="sl-resp">Respostas</button>
 ${c&&c.text?`<button class="ghost" id="sl-show" title="${esc(c.text.slice(0,120))}">Mostrar pergunta</button>`:''}
 <button class="ghost" id="sl-idle">Limpar</button>
 ${st?`<button class="ghost" id="sl-dock" aria-expanded="${open}">${open?'Esconder ▾':'Ver ▴'}</button>`:''}</div>`;
}
addEventListener('hashchange',()=>setTimeout(drawDock,0));
let ctxKey='';
function syncCtx(){const m=document.querySelector('#app [data-slctx], #ov:not([hidden]) [data-slctx]'),k=m?m.dataset.slctx:'';
 if(k===ctxKey)return;ctxKey=k;let c=null;try{c=k?JSON.parse(k):null}catch(e){c=null}
 H.ctx=c&&typeof c==='object'?{title:String(c.title||'').slice(0,160),text:String(c.text||'').slice(0,500)}:null;drawDock();send()}
new MutationObserver(syncCtx).observe(document.body,{childList:true,subtree:true});
function paint(){const w=$('salaw');if(w)w.innerHTML=wInner();drawDock();const pl=$('sl-pl');if(pl)pl.innerHTML=plHtml();refresh(true)}
const plHtml=()=>players.length?players.map(p=>`<span class="chip on">${esc(p.n)}</span>`).join(''):'<p class="stats">Ninguém entrou ainda.</p>';
function refresh(noRender){
 const pill=$('salapill');if(pill){pill.hidden=!role;pill.textContent=role==='host'?`Sala ${code} · ${players.length}`:role?`Sala ${code}`:''}
 if(!noRender&&NJ.active==='sala')render();
}
function vHome(){
 if(!ready)return `<section class="setup"><h1>Sala online</h1><p class="lead">Conectando…</p></section>`;
 if(failed)return `<section class="setup"><h1>Sala online</h1><p class="lead">${window.NJ_P2P?'A sala online não carregou. Confira a internet e recarregue a página.':'A sala online não está disponível nesta tela. Ela funciona abrindo este artifact no Claude, com a conta conectada. Quem abriu por link público ou sem estar logado não consegue entrar.'}</p><p>Dá pra jogar tudo normalmente numa tela só.</p></section>`;
 return `<section class="setup"><h1>Sala online</h1><p class="lead">Cada um joga no próprio celular. Uma pessoa cria a sala e vira o mediador, e o resto entra com o código. Funciona com o buzzer, com respostas escritas no celular e com as cartas secretas do Impostor.</p>
 <label class="wl" for="sl-nome" style="max-width:420px">Seu nome<input id="sl-nome" value="${esc(nome)}" maxlength="24" autocomplete="off"></label>
 <h2>Entrar numa sala</h2>${R.p2p?'':salas.length?`<div class="who">${salas.map(s=>`<button class="go" id="sl-j-${esc(s.code)}" data-slj="${esc(s.code)}">Sala ${esc(s.code)}${s.n?' · '+esc(s.n):''}</button>`).join('')}</div>`:'<p class="stats">Nenhuma sala aberta agora. Se o mediador já criou, digite o código.</p>'}${R.p2p?`<p class="stats" style="margin:0 0 8px">Digite o código que aparece na tela do mediador, ou leia o QR code dela com a câmera.</p>`:''}
 <div class="tin" style="max-width:420px"><input id="sl-code" value="${esc(codeIn)}" placeholder="Código, ex.: KXPT" maxlength="8" autocomplete="off" aria-label="Código da sala" style="text-transform:uppercase"><button class="go" id="sl-join">Entrar</button></div>
 <h2>Ou crie a sua</h2><p class="stats" style="margin:0 0 10px">Quem cria é o mediador: fica com a TV ou o notebook, escolhe o jogo e controla o buzzer e as respostas.</p>
 <button class="go big" id="sl-create">Criar sala e ser o mediador</button>${diagHtml()}</section>`;
}
function vHost(){
 return `<section class="setup"><div class="ch">Você é o mediador</div><h1>Sala <span class="gold">${esc(code)}</span></h1>
 ${R.p2p?`<p class="stats ${hostOn()?'':'gold'}" id="sl-hst">${esc(hostSt())}</p>`+joinBox():`<p class="lead">Mande o link deste artifact pra galera. No celular, cada um abre o link, toca em <b>Sala online</b> no topo, escreve o nome e entra na sala <b>${esc(code)}</b>.</p>`}
 <h2>Quem está na sala</h2><div class="who" id="sl-pl">${plHtml()}</div>
 <h2>Ferramentas</h2><p class="stats" style="margin:0 0 8px">Dentro dos jogos, essas ferramentas ficam numa barra fixa embaixo da tela. O botão “Mostrar pergunta” manda a pergunta que está na tela pros celulares.</p>
 <label class="wl" for="sl-prompt" style="max-width:620px">Pergunta, tema ou recado pros celulares (opcional)<input id="sl-prompt" value="${esc(H.free)}" maxlength="300" autocomplete="off"></label>
 <div class="salaw" id="salaw">${wInner()}</div>
 <div class="row" style="margin-top:22px"><a class="ghost btnl" href="#">Escolher um jogo</a><button class="ghost" id="sl-end" data-confirm="Fechar a sala pra todo mundo?">Encerrar a sala</button></div>${diagHtml()}</section>`;
}
function joinUrl(){return location.origin+location.pathname+'?sala='+encodeURIComponent(code)}
function joinBox(){const u=joinUrl();let qr='';
 try{if(window.qrcode){const q=window.qrcode(0,'M');q.addData(u);q.make();qr=`<img class="slqr" alt="QR code para entrar na sala ${esc(code)}" src="${q.createDataURL(6,2)}">`}}catch(e){qr=''}
 return `<div class="sljoin">${qr}<div><p class="lead" style="margin:0 0 8px">Cada um aponta a câmera do celular pro QR code, ou abre o link e digita o código <b class="gold">${esc(code)}</b>.</p>
 <p class="sllink">${esc(u)}</p><button class="ghost" id="sl-copy">Copiar link</button><p class="stats">Deixe esta tela aberta: a sala vive neste aparelho. Cada aparelho só precisa de internet, não precisa estar no mesmo Wi-Fi.</p></div></div>`}
const telaHtml=d=>{const t=d&&d.tela;if(!t||!(t.t||t.x))return '';
 return `<p class="stats" style="margin:0 0 6px">Na tela agora</p>${t.t?`<div class="ch">${esc(t.t)}</div>`:''}${t.x?`<p class="q2 slt">${esc(t.x)}</p>`:''}`};
function vPlayer(){
 const d=last,me=nome.trim();
 const card=myCard?`<div class="pcard slcard"><div class="ch" style="color:#a30d25">${esc(myCard.t)}</div><div class="pword" style="border:0;padding:0;margin:0;font-size:clamp(26px,7vw,44px)">${esc(myCard.x)}</div><p class="stats" style="color:#6b2a3a">Não mostre pra ninguém.</p></div>`:'';
 let body='';
 if(!d)body='<p class="lead">Entrou! Esperando o mediador…</p>';
 else if(d.mode==='buzz'){const pos=(d.order||[]).indexOf(me)+1,mine=buzzR===d.round;
  body=`${d.title?`<div class="ch">${esc(d.title)}</div>`:''}${d.text?`<p class="q2 slt">${esc(d.text)}</p>`:''}
  <button class="buzz" id="sl-press" ${!d.open||mine?'disabled':''}>${mine?(pos?pos+'º!':'Foi!'):d.open?'APERTAR':'Fechado'}</button>
  ${mine&&pos?`<p class="lead ${pos===1?'gold':''}" style="margin:8px 0 0;font-weight:800">${pos===1?'Você foi o primeiro!':'Você foi o '+pos+'º'}</p>`:mine?'<p class="stats">Toque enviado. Esperando a ordem…</p>':''}
  ${(d.order||[]).length?`<p class="stats">Ordem: ${d.order.map((n,i)=>n===me?`<b class="gold">${i+1}º ${esc(n)}</b>`:`${i+1}º ${esc(n)}`).join(' · ')}</p>`:''}`}
 else if(d.mode==='resp'){const sent=sentR===d.round;
  body=`${d.title?`<div class="ch">${esc(d.title)}</div>`:''}${d.text?`<p class="q2 slt">${esc(d.text)}</p>`:''}
  ${d.open?`<textarea id="sl-txt" rows="3" maxlength="140" placeholder="Sua resposta">${esc(draft)}</textarea><button class="go big" id="sl-send" style="margin-top:10px">${sent?'Atualizar resposta':'Enviar'}</button>${sent?'<p class="stats">Enviada. Dá pra mudar até o mediador fechar.</p>':''}`:'<p class="lead">Respostas fechadas.</p>'}
  ${d.reveal&&Array.isArray(d.answers)?`<div class="slans">${d.answers.map(a=>`<div><b>${esc(a.n)}</b><span>${esc(a.x)}</span></div>`).join('')}</div>`:''}`}
 else if(d.mode==='show')body=`<div class="ch">${esc(d.title)}</div><div class="q slt" style="font-size:${/\n/.test(d.text||'')||String(d.text||'').length>90?'clamp(19px,5vw,28px);line-height:1.35':'clamp(24px,6vw,40px)'}">${esc(d.text)}</div>`;
 else if(d.mode==='carta')body=myCard?'':`<p class="lead">O mediador está distribuindo as cartas…</p>`;
 else body=telaHtml(d)||'<p class="lead">Esperando o mediador…</p>';
 return `<section class="stage center slp"><div class="slhead"><b>Sala ${esc(code)}</b> · ${esc(me)}${linkOn?'':' · <span class="gold">reconectando…</span>'}</div>${card}${body}
 <div class="row" style="margin-top:26px"><button class="ghost" id="sl-leave" data-confirm="Sair da sala?">Sair da sala</button></div>${diagHtml()}</section>`;
}
function keyOf(){const d=last;return d?[linkOn,d.tela?d.tela.t+'\u0001'+d.tela.x:'',d.mode,d.round,d.open,d.reveal,d.title,d.text,(d.order||[]).join(','),Array.isArray(d.answers)?JSON.stringify(d.answers):'',myCard?myCard.t+myCard.x:''].join('|'):'none'}
function renderPlayer(force){const k=keyOf();if(!force&&k===lastKey)return;lastKey=k;if(NJ.active==='sala'&&role==='player')app.innerHTML=vPlayer()}
function render(){app.innerHTML=role==='host'?vHost():role==='player'?vPlayer():vHome();lastKey=keyOf()}

/* ---------- cliques (vêm do shell para todo id sl-*) ---------- */
function click(b){
 if(K.arm(b))return true;
 const id=b.id;
 if(id==='sl-create'){create();return true}
 if(id==='sl-join'){join($('sl-code')?.value||codeIn);return true}
 if(b.dataset.slj){join(b.dataset.slj);return true}
 if(id==='sl-end'||id==='sl-leave'){closeRoom();return true}
 if(id==='sl-buzz'||id==='sl-rebuzz'){buzz();return true}
 if(id==='sl-dock'){dockOpen=!dockOpen;drawDock();return true}
 if(id==='sl-resp'){ask();return true}
 if(id==='sl-show'){const c=ctxOf();if(!c.text&&!c.title){flash('Escreva o recado no campo acima');return true}show(c.title,c.text);return true}
 if(id==='sl-idle'){idle();return true}
 if(id==='sl-copy'){navigator.clipboard?.writeText(joinUrl()).then(()=>flash('Link copiado'),()=>flash('Não deu pra copiar. Selecione o link.'));return true}
 if(id==='sl-close'){H.open=false;send();paint();return true}
 if(id==='sl-reveal'){H.reveal=!H.reveal;send();paint();return true}
 if(id==='sl-diag'){runDiag();return true}
 if(id==='sl-dcopy'){navigator.clipboard?.writeText(diagText()).then(()=>flash('Diagnóstico copiado. Cole numa mensagem e mande.'),()=>flash('Não deu pra copiar. Segure no texto pra selecionar.'));return true}
 if(id==='sl-press'){pressBuzz();return true}
 if(id==='sl-send'){sendResp();return true}
 return id.startsWith('sl-');
}
function onInput(e){const t=e.target;
 if(t.id==='sl-nome'){nome=t.value;store.set('sala-me',{nome});if(role==='player')room?.presence({nome:nome.trim().slice(0,24)}).catch(()=>{});return}
 if(t.id==='sl-code'){codeIn=t.value;return}
 if(t.id==='sl-txt'){draft=t.value;return}
 if(t.id==='sl-prompt'){H.free=t.value;H.ctx=null}}
NJ.sala={
 hosting:()=>role==='host',
 players:()=>players.map(p=>p.n),
 widget(ctx){return ctx?`<i hidden data-slctx="${esc(JSON.stringify({title:ctx.title||'',text:ctx.text||''}))}"></i>`:''},
 click,show,idle,deal,
 plain:html=>{try{const b=new DOMParser().parseFromString(String(html),'text/html').body;
  b.querySelectorAll('div,p,li,h1,h2,h3,br,section,span,b').forEach(e=>{if(/^(DIV|P|LI|H\d|BR|SECTION)$/.test(e.tagName))e.append('\n');else e.append(' ')});
  return (b.textContent||'').split('\n').map(l=>l.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n')}catch(e){return ''}}
};
NJ.reg('sala',{title:'Sala online',nav:[],load(){},snap:()=>({}),render,onClick(){},onInput,
 onKey(e){if(e.key==='Enter'&&e.target.id==='sl-code'){e.preventDefault();join(e.target.value)}},
 enter(){H.ctx=null}});
}
