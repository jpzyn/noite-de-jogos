/* Tá Proibido: jogo de palavras proibidas em times */
{
const $=id=>document.getElementById(id),app=$('app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='ta-proibido-v1';
const D=window.CARTAS||[];
const arr=x=>Array.isArray(x)?x:[];
let P={view:'game',teams:[{n:'Time 1',p:''},{n:'Time 2',p:''}],secs:60,target:30,skipPen:false,off:{},seen:{},custom:[],g:null};
const snap=()=>JSON.parse(JSON.stringify(P));
function save(){try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}}

let ac;
function beep(f,d,type,when){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const t=ac.currentTime+(when||0),o=ac.createOscillator(),g=ac.createGain();o.type=type||'triangle';o.frequency.value=f;g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d+.05)}catch(e){}}
const sOk=()=>{beep(660,.1);beep(990,.2,'triangle',.1)};
const sNo=()=>beep(150,.45,'sawtooth');
const sTick=()=>beep(1200,.06,'square');
let toastT;
function flash(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2800)}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const people=s=>String(s||'').split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean);
const themes=()=>D.concat([{id:'galera',n:'Da galera',c:P.custom.filter(c=>c[0].trim())}]).filter(t=>t.c.length);
const onCards=()=>themes().filter(t=>!P.off[t.id]).flatMap(t=>t.c);

function buildDeck(){
 const cards=onCards(),un=cards.filter(c=>!P.seen[c[0]]),se=cards.filter(c=>P.seen[c[0]]);
 return shuffle(un).concat(shuffle(se)).map(c=>c.slice(0,6));
}
function nextCard(){
 const g=P.g;
 if(g.di>=g.deck.length){g.deck=buildDeck();g.di=0;if(!g.deck.length){g.cur=null;return}}
 g.cur=g.deck[g.di++];P.seen[g.cur[0]]=1;
}
const pts=(r,g)=>r==='ok'?1:r==='no'?-1:(g.skipPen?-1:0);
const turnTotal=g=>g.log.reduce((s,x)=>s+pts(x.r,g),0);
const explainer=g=>{const t=g.teams[g.turn];return t.pl.length?t.pl[t.ti%t.pl.length]:''};

/* ---------- telas ---------- */
function vSetup(){
 const cards=onCards(),nov=cards.filter(c=>!P.seen[c[0]]).length;
 return `<section class="setup"><h1>Tá Proibido</h1><p class="lead">Quem explica tem que fazer o próprio time adivinhar a palavra sem falar nenhuma das 5 palavras proibidas. Joguem com o celular ou o notebook na mão de quem explica, e alguém de outro time fica do lado fiscalizando.</p>
 <h2>Times</h2>
 <div class="teams">${P.teams.map((t,i)=>`<div class="ecat"><input class="ecn" id="tn${i}" data-tn="${i}" value="${esc(t.n)}" maxlength="24" aria-label="Nome do time ${i+1}"><textarea id="tp${i}" data-tp="${i}" rows="3" placeholder="Jogadores, um por linha ou separados por vírgula" aria-label="Jogadores do time ${i+1}">${esc(t.p)}</textarea>${P.teams.length>2?`<button class="x" data-trm="${i}">Remover time</button>`:''}</div>`).join('')}</div>
 <div class="row">${P.teams.length<4?'<button class="ghost" id="tadd">+ Time</button>':''}<button class="ghost" id="tdraw">Sortear times com a galera da noite</button></div>
 <h2>Partida</h2>
 <div class="row"><span class="stats" style="margin:0;align-self:center">Tempo por vez:</span>${[45,60,90].map(s=>`<button class="chip ${P.secs===s?'on':''}" data-secs="${s}">${s} s</button>`).join('')}</div>
 <div class="row"><span class="stats" style="margin:0;align-self:center">Vence quem chegar a:</span>${[20,30,50].map(s=>`<button class="chip ${P.target===s?'on':''}" data-target="${s}">${s} pontos</button>`).join('')}</div>
 <label class="chk" for="skippen"><input type="checkbox" id="skippen" ${P.skipPen?'checked':''}> Pular carta custa 1 ponto</label>
 <h2>Temas</h2>
 <div class="catpick">${themes().map(t=>`<button class="chip ${P.off[t.id]?'':'on'}" data-pth="${esc(t.id)}" aria-pressed="${!P.off[t.id]}">${esc(t.n)}<small>${t.c.length}</small></button>`).join('')}</div>
 <div class="row"><button class="ghost" id="pall">Todos</button><button class="ghost" id="pnone">Nenhum</button></div>
 <p class="stats"><b>${cards.length}</b> cartas ligadas, <b>${nov}</b> ainda não saíram.</p>
 <button class="go big" id="pstart" style="margin-top:14px">Começar</button>
 <div class="row" style="margin-top:18px"><button class="ghost" id="pclear" data-confirm="Liberar todas as cartas de novo?">Zerar cartas já usadas</button></div></section>`;
}
function vBoard(){
 const g=P.g;
 return `<section class="scores">${g.teams.map((t,i)=>`<div class="pod ${i===g.turn&&g.stage!=='end'?'pick':''}"><div class="pn" style="min-height:0">${esc(t.n)}</div><div class="ps ${t.s<0?'neg':''}">${t.s}</div><div class="pbar"><i style="width:${Math.max(0,Math.min(100,t.s/g.target*100))}%"></i></div></div>`).join('')}
 ${g.stage!=='end'?`<div class="tools"><button class="ghost" id="pend" data-confirm="Encerrar a partida agora?">Encerrar partida</button><button class="ghost" id="pnew" data-confirm="Apagar esta partida?">Novo jogo</button></div>`:''}</section>`;
}
function vGame(){
 const g=P.g,t=g.teams[g.turn],ex=explainer(g);
 if(g.stage==='ready')return `<section class="stage center"><div class="ch">Rodada ${g.round} · vez do ${esc(t.n)}</div><div class="big">${ex?esc(ex)+' explica':'Alguém do '+esc(t.n)+' explica'}</div>
 <p class="lead">Passe a tela pra quem vai explicar. Alguém de outro time fica do lado olhando as palavras proibidas. São ${g.secs} segundos. Meta: ${g.target} pontos.</p><button class="go big" id="pgo">Valendo!</button></section>`+vBoard();
 if(g.stage==='run'){
  const c=g.cur;if(!c)return `<section class="stage center"><p class="lead">Acabaram as cartas dos temas ligados.</p><button class="go" id="pstop">Encerrar a vez</button></section>`;
  return `<section class="prun"><div class="ptop"><span class="pclock" id="pclk">${g.secs}</span><span>${esc(t.n)} <b class="gold">${turnTotal(g)>=0?'+':''}${turnTotal(g)}</b></span></div>
  <div class="pcard"><div class="pword">${esc(c[0])}</div><ul class="pforb" aria-label="Palavras proibidas">${c.slice(1).filter(Boolean).map(w=>`<li>${esc(w)}</li>`).join('')}</ul></div>
  <div class="pbtns"><button class="no" id="pno">Não pode!</button><button class="ghost" id="pskip">Pular</button><button class="ok" id="pok">Acertou</button></div></section>`;
 }
 if(g.stage==='sum'){
  const lab={ok:'Acertou',skip:'Pulou',no:'Não pode!'};
  return `<section class="stage center"><div class="ch">Fim da vez do ${esc(t.n)}</div><div class="big">${turnTotal(g)>=0?'+':''}${turnTotal(g)} ${Math.abs(turnTotal(g))===1?'ponto':'pontos'}</div>
  <p>Errou algum toque? Toque no resultado pra trocar.</p>
  <div class="qlist tlog" style="max-width:520px;margin:0 auto">${g.log.length?g.log.map((x,i)=>`<div class="ql" style="grid-template-columns:minmax(0,1fr) auto"><span>${esc(x.w)}</span><button class="${x.r==='ok'?'ok':x.r==='no'?'no':'ghost'}" data-cyc="${i}">${lab[x.r]}</button></div>`).join(''):'<p>Nenhuma carta nessa vez.</p>'}</div>
  <div class="row" style="margin-top:16px"><button class="go big" id="pconf">Confirmar pontos</button></div></section>`+vBoard();
 }
 const rank=g.teams.slice().sort((a,b)=>b.s-a.s),st=Object.entries(g.stats).sort((a,b)=>b[1]-a[1]);
 const tie=rank.length>1&&rank[0].s===rank[1].s;
 return `<section class="stage center"><div class="ch">${tie?'Empate!':'Time campeão'}</div><div class="champ">${tie?rank.filter(t=>t.s===rank[0].s).map(t=>esc(t.n)).join(' e '):esc(rank[0].n)}</div>
 <div class="qlist" style="max-width:520px;margin:0 auto">${rank.map((t,k)=>`<div class="ql" style="grid-template-columns:2em minmax(0,1fr) auto"><span class="p" style="text-align:left">${k+1}º</span><span>${esc(t.n)}</span><span class="p">${t.s}</span></div>`).join('')}</div>
 ${st.length?`<h2>Quem mais fez o time acertar</h2><div class="qlist" style="max-width:520px;margin:0 auto">${st.map(([n,v],k)=>`<div class="ql" style="grid-template-columns:2em minmax(0,1fr) auto"><span class="p" style="text-align:left">${k+1}º</span><span>${esc(n)}</span><span class="p">${v}</span></div>`).join('')}</div>`:''}
 <div class="row" style="margin-top:22px"><button class="go" id="pagain">Jogar de novo com os mesmos times</button><button class="ghost" id="pnew2">Mudar times</button></div></section>`;
}
function vCards(){
 return `<section><div class="bar"><h1>Cartas da galera</h1></div><p class="lead" style="margin:0;text-align:left">O jogo já vem com ${D.reduce((s,t)=>s+t.c.length,0)} cartas em ${D.length} temas. Crie cartas com coisas de vocês (apelidos, lugares, piadas internas): elas entram no tema “Da galera”.</p>
 <div class="row" style="justify-content:flex-start"><button class="go" id="padd">+ Nova carta</button></div>
 ${P.custom.length?'':'<div class="empty">Nenhuma carta da galera ainda.</div>'}
 <div class="egrid">${P.custom.map((c,i)=>`<div class="ecat"><div class="erh"><input class="ecn" id="pc${i}-0" data-pc="${i}-0" value="${esc(c[0])}" placeholder="Palavra" aria-label="Palavra"><button class="x" data-pdel="${i}" aria-label="Apagar carta">×</button></div>${[1,2,3,4,5].map(j=>`<input id="pc${i}-${j}" data-pc="${i}-${j}" value="${esc(c[j])}" placeholder="Proibida ${j}" aria-label="Palavra proibida ${j}">`).join('')}</div>`).join('')}</div>
 <p class="note">Tudo é salvo enquanto você digita.</p></section>`;
}
function vRules(){return `<section class="rules"><h1>Como jogar</h1><ol>
<li><b>Times:</b> de 2 a 4. Cada vez, uma pessoa do time explica e o resto do time adivinha. Quem explica vai mudando a cada rodada.</li>
<li><b>A tela:</b> quem explica segura o celular ou notebook. Alguém de outro time fica do lado, de fiscal, vendo as palavras proibidas.</li>
<li><b>Explicar:</b> vale falar qualquer coisa, menos a própria palavra, as 5 proibidas e pedaços delas. Nada de mímica, sons ou “começa com a letra…”.</li>
<li><b>Acertou</b> vale 1 ponto. <b>Não pode!</b> (falou uma proibida) tira 1 ponto. <b>Pular</b> é de graça, a não ser que você ligue a regra de pular custar 1 ponto.</li>
<li><b>Fim:</b> quando acaba uma rodada inteira (todos os times jogaram) e algum time chegou na meta, ganha quem tiver mais pontos.</li>
</ol></section>`}

function render(){
 ['game','cards','rules'].forEach(v=>$('nav-'+v)?.classList.toggle('on',P.view===v));
 app.innerHTML=P.view==='cards'?vCards():P.view==='rules'?vRules():P.g?vGame():vSetup();
 save();
}

/* ---------- ações ---------- */
function start(){
 const teams=P.teams.map((t,i)=>({n:t.n.trim()||'Time '+(i+1),pl:people(t.p),s:0,ti:0}));
 if(teams.length<2){flash('Precisa de pelo menos 2 times');return}
 const deck=buildDeck();if(!deck.length){flash('Ligue pelo menos um tema');return}
 NJ.roster.merge(teams.flatMap(t=>t.pl));
 P.g={teams,turn:0,round:1,stage:'ready',deck,di:0,cur:null,end:0,log:[],stats:{},secs:P.secs,target:P.target,skipPen:P.skipPen};
 P.view='game';render();
}
function act(r){const g=P.g;if(!g.cur)return;g.log.push({w:g.cur[0],r});r==='ok'?sOk():r==='no'?sNo():beep(500,.08);nextCard();render()}
function endTurn(){const g=P.g;g.stage='sum';g.end=0;sNo();render()}
function confirmTurn(){
 const g=P.g,t=g.teams[g.turn],ex=explainer(g),tot=turnTotal(g);
 t.s+=tot;const oks=g.log.filter(x=>x.r==='ok').length;
 const who=ex||t.n;g.stats[who]=(g.stats[who]||0)+oks;
 t.ti++;g.log=[];g.turn=(g.turn+1)%g.teams.length;
 if(g.turn===0){if(g.teams.some(x=>x.s>=g.target)){g.stage='end';sOk();render();return}g.round++}
 g.stage='ready';render();
}
function onClick(e){
 const b=e.target.closest('button,a');if(!b)return;
 if(b.dataset.confirm&&!b.dataset.armed){b.dataset.armed=1;const old=b.textContent;b.textContent=b.dataset.confirm+' Toque de novo';setTimeout(()=>{if(b.isConnected){delete b.dataset.armed;b.textContent=old}},3000);return}
 const d=b.dataset,id=b.id,g=P.g;
 if(d.v){P.view=d.v;render();return}
 if(id==='tadd'){P.teams.push({n:'Time '+(P.teams.length+1),p:''});render();return}
 if(d.trm){P.teams.splice(+d.trm,1);render();return}
 if(id==='tdraw'){const ro=shuffle(NJ.roster.get());if(ro.length<2){flash('Coloque os nomes da galera na tela inicial');return}P.teams.forEach(t=>t.p='');ro.forEach((n,i)=>{const t=P.teams[i%P.teams.length];t.p+=(t.p?'\n':'')+n});render();flash('Times sorteados');return}
 if(d.secs){P.secs=+d.secs;render();return}
 if(d.target){P.target=+d.target;render();return}
 if(d.pth){if(P.off[d.pth])delete P.off[d.pth];else P.off[d.pth]=1;render();return}
 if(id==='pall'){P.off={};render();return}
 if(id==='pnone'){themes().forEach(t=>P.off[t.id]=1);render();return}
 if(id==='pclear'){P.seen={};render();flash('Todas as cartas liberadas');return}
 if(id==='pstart'){start();return}
 if(id==='padd'){P.custom.push(['','','','','','']);render();$('pc'+(P.custom.length-1)+'-0')?.focus();return}
 if(d.pdel){P.custom.splice(+d.pdel,1);render();return}
 if(!g)return;
 if(id==='pgo'){g.log=[];nextCard();g.end=Date.now()+g.secs*1000;g.stage='run';beep(880,.15);render();return}
 if(id==='pok'){act('ok');return}
 if(id==='pno'){act('no');return}
 if(id==='pskip'){act('skip');return}
 if(id==='pstop'){endTurn();return}
 if(d.cyc){const x=g.log[+d.cyc],o=['ok','skip','no'];x.r=o[(o.indexOf(x.r)+1)%3];render();return}
 if(id==='pconf'){confirmTurn();return}
 if(id==='pend'){g.stage='end';g.end=0;render();return}
 if(id==='pnew'||id==='pnew2'){P.g=null;render();return}
 if(id==='pagain'){const ts=g.teams;P.teams=ts.map(t=>({n:t.n,p:t.pl.join('\n')}));start();return}
}
function onInput(e){
 const t=e.target,d=t.dataset;
 if(d.tn!=null){P.teams[+d.tn].n=t.value;save();return}
 if(d.tp!=null){P.teams[+d.tp].p=t.value;save();return}
 if(d.pc){const [i,j]=d.pc.split('-').map(Number);P.custom[i][j]=t.value;save();return}
}
let lastSec=0;
setInterval(()=>{
 const g=P.g;if(NJ.active!=='proibido'||!g||g.stage!=='run'||!g.end)return;
 const rem=g.end-Date.now(),s=Math.max(0,Math.ceil(rem/1000)),el=$('pclk');
 if(el){el.textContent=s;el.classList.toggle('low',s<=10)}
 if(s<=5&&s>0&&s!==lastSec)sTick();lastSec=s;
 if(rem<=0)endTurn();
},200);

function load(d){
 let src=d;if(!src){try{src=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){src={}}}
 P.teams=arr(src.teams).length>=2?src.teams.map(t=>({n:String(t?.n??''),p:String(t?.p??'')})):[{n:'Time 1',p:''},{n:'Time 2',p:''}];
 P.secs=[45,60,90].includes(src.secs)?src.secs:60;P.target=[20,30,50].includes(src.target)?src.target:30;P.skipPen=!!src.skipPen;
 P.off=src.off&&typeof src.off==='object'?src.off:{};P.seen=src.seen&&typeof src.seen==='object'?src.seen:{};
 P.custom=arr(src.custom).map(c=>{const a=arr(c).slice(0,6).map(x=>String(x??''));while(a.length<6)a.push('');return a});
 P.g=src.g&&arr(src.g.teams).length?src.g:null;
 if(P.g&&P.g.stage==='run'&&(!P.g.end||P.g.end<Date.now()))P.g.stage='sum';
 P.view=['game','cards','rules'].includes(src.view)?src.view:'game';
}
NJ.reg('proibido',{title:'Tá Proibido',nav:[['game','Jogo'],['cards','Cartas da galera'],['rules','Como jogar']],load,snap,render,onClick,onInput,
 onChange(e){if(e.target.id==='skippen'){P.skipPen=e.target.checked;save()}}});
}
