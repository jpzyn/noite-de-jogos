/* Grana Alta */
{
const $=id=>document.getElementById(id);
const app=$('app'),ov=$('ov');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(n<0?'−':'')+'R$ '+Math.abs(n).toLocaleString('pt-BR');
const KEY='grana-alta-v2';
const B=window.BANK||{cats:[],finals:[],quick:[]};
const VALS=[[100,200,300,400,500],[200,400,600,800,1000]];
const LV=['','Fácil','Média','Difícil','Muito difícil','Cabeluda'];
const arr=x=>Array.isArray(x)?x:[];
const parseNum=s=>{s=String(s??'').trim().replace(/\s/g,'');if(!s)return NaN;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return +s};
const num=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:2});

let S={view:'game',setup:['','',''],pen:true,off:{},seen:{},custom:{cats:[],finals:[],quick:[]},g:null,etab:'cats'};
const T={qEnd:0,qDur:1};
const snap=()=>({setup:S.setup,pen:S.pen,off:S.off,seen:S.seen,custom:S.custom,g:S.g,view:S.view,etab:S.etab});
function save(){try{localStorage.setItem(KEY,JSON.stringify(snap()))}catch(e){}}

function normCustom(c){
 c=c&&typeof c==='object'?c:{};
 const six=a=>{a=arr(a).slice(0,6).map(y=>[String(y?.[0]??''),+y?.[1]||0]);while(a.length<6)a.push(['',0]);return a};
 return {
  cats:arr(c.cats).map(k=>({id:String(k?.id||('g'+Math.random().toString(36).slice(2,8))),n:String(k?.n??''),q:arr(k?.q).map(x=>[Math.min(5,Math.max(1,+x?.[0]||3)),String(x?.[1]??''),String(x?.[2]??'')])})),
  finals:arr(c.finals).map(f=>[String(f?.[0]??''),String(f?.[1]??''),String(f?.[2]??''),String(f?.[3]??'')]),
  quick:arr(c.quick).map(x=>[String(x?.[0]??''),six(x?.[1])])
 };
}

let ac;
function beep(f,d,type,when){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const t=ac.currentTime+(when||0),o=ac.createOscillator(),g=ac.createGain();o.type=type||'triangle';o.frequency.value=f;g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d+.05)}catch(e){}}
const sGood=()=>{beep(660,.12);beep(990,.3,'triangle',.12)};
const sBad=()=>beep(150,.45,'sawtooth');
const sDing=()=>{beep(880,.15);beep(1320,.4,'triangle',.15)};

let toastT;
function flash(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2800)}

/* ---------- banco e sorteio ---------- */
const allCats=()=>B.cats.concat(S.custom.cats.map(c=>({...c,custom:true})));
const usable=c=>c.q.filter(x=>String(x[1]||'').trim());
const qkey=(c,x)=>c.id+'|'+x[1];
const unseen=c=>usable(c).filter(x=>!S.seen[qkey(c,x)]).length;
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function pickQ(c,l,taken){
 const list=usable(c).map(x=>({l:+x[0]||3,q:x[1],a:x[2]||'',id:qkey(c,x)})).filter(x=>!taken.has(x.id));
 if(!list.length)return {q:'',a:'',id:''};
 const sc=x=>Math.abs(x.l-l)*2+(S.seen[x.id]?5:0)+Math.random();
 list.forEach(x=>x.k=sc(x));list.sort((a,b)=>a.k-b.k);
 const p=list[0];taken.add(p.id);return {q:p.q,a:p.a,id:p.id};
}
function buildBoard(){
 const cats=allCats().filter(c=>!S.off[c.id]&&usable(c).length);
 if(cats.length<6)return null;
 const order=cats.map(c=>({c,k:(c.custom&&unseen(c)?-100:0)-unseen(c)+Math.random()*3})).sort((a,b)=>a.k-b.k).map(x=>x.c);
 const r1=order.slice(0,6),rest=order.slice(6);
 const r2=shuffle(rest.length>=6?rest.slice(0,6):rest.concat(shuffle(r1).slice(0,6-rest.length)));
 const taken=new Set();
 const rounds=[shuffle(r1),r2].map((cs,r)=>({values:VALS[r],cats:cs.map(c=>({id:c.id,n:c.n||'Da galera',qs:[1,2,3,4,5].map(l=>pickQ(c,l,taken))}))}));
 const fins=B.finals.map(f=>({cat:f[0],q:f[1],a:f[2],n:typeof f[3]==='number'?f[3]:null,c:0})).concat(S.custom.finals.filter(f=>f[1].trim()).map(f=>{const n=parseNum(f[3]);return {cat:f[0]||'Pergunta final',q:f[1],a:f[2]||(isNaN(n)?'':num(n)),n:isNaN(n)?null:n,c:1}}));
 const final=fins.map(f=>({...f,id:'F|'+f.q})).map(f=>({f,k:(S.seen[f.id]?3:0)-f.c*2+Math.random()})).sort((a,b)=>a.k-b.k)[0]?.f||{cat:'',q:'',a:'',id:''};
 const qs=B.quick.map(x=>({q:x[0],ans:x[1],c:0})).concat(S.custom.quick.filter(x=>x[0].trim()&&x[1].some(a=>a[0].trim())).map(x=>({q:x[0],ans:x[1],c:1})));
 const quick=qs.map(x=>({q:x.q,id:'Q|'+x.q,ans:x.ans.filter(a=>String(a[0]).trim()).map(a=>({t:a[0],p:+a[1]||0})),k:(S.seen['Q|'+x.q]?3:0)-x.c*2+Math.random()})).sort((a,b)=>a.k-b.k).slice(0,5).map(({k,...x})=>x);
 return {rounds,final,quick};
}

/* ---------- jogo ---------- */
function add(p,d){const g=S.g;if(!d)return;g.players[p].s+=d;g.log.push([p,d]);if(g.log.length>300)g.log.shift()}
const R0=()=>S.g.rounds[S.g.round];
const done=(ci,i)=>!!S.g.used[S.g.round+'-'+ci+'-'+i]||!R0().cats[ci].qs[i].q.trim();
const roundDone=()=>R0().cats.every((c,ci)=>c.qs.every((q,i)=>done(ci,i)));
function placeBonus(){const g=S.g,pool=[];R0().cats.forEach((c,ci)=>c.qs.forEach((q,i)=>{if(i>0&&q.q.trim())pool.push(ci+'-'+i)}));g.bonus=[];const n=g.round?2:1;while(g.bonus.length<n&&pool.length)g.bonus.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])}
function startGame(names){
 names=names.map(s=>s.trim()).filter(Boolean);
 if(names.length<2){flash('Coloque pelo menos 2 jogadores');return}
 const b=buildBoard();
 if(!b){flash('Ligue pelo menos 6 categorias');return}
 NJ.roster.merge(names);
 S.g={phase:'board',round:0,players:names.map(n=>({n,s:0})),...b,used:{},bonus:[],picker:Math.floor(Math.random()*names.length),open:null,pen:S.pen,log:[],fin:null,qm:null};
 placeBonus();S.view='game';T.qEnd=0;render();flash('Sorteado pra começar: '+S.g.players[S.g.picker].n);
}
function nextRound(){
 const g=S.g;g.open=null;T.qEnd=0;
 if(g.round===0){g.round=1;placeBonus();let lo=0;g.players.forEach((p,i)=>{if(p.s<g.players[lo].s)lo=i});g.picker=lo;flash('Rodada 2: valores dobrados. Quem está atrás escolhe: '+g.players[lo].n)}
 else{g.phase='final';g.fin={stage:'cat',w:{},res:{},order:[]}}
 render();
}

function vScores(){const g=S.g;return `<section class="scores">${g.players.map((p,i)=>`<div class="pod ${i===g.picker&&g.phase==='board'?'pick':''}"><button class="pn" data-pick="${i}" title="Passar a vez de escolher">${esc(p.n)}</button><div class="ps ${p.s<0?'neg':''}">${fmt(p.s)}</div><div class="adj"><button data-adj="${i}" data-d="-100" aria-label="Tirar 100 de ${esc(p.n)}">−100</button><button data-adj="${i}" data-d="100" aria-label="Dar 100 para ${esc(p.n)}">+100</button></div></div>`).join('')}<div class="tools"><button id="undo" class="ghost" ${g.log.length?'':'disabled'}>Desfazer pontos</button><button id="newgame" class="ghost" data-confirm="Apagar este jogo?">Novo jogo</button></div></section>`}

function vBoard(){
 const g=S.g,R=R0(),fin=roundDone();
 return `<section><div class="bar"><h1>Rodada ${g.round+1} <span>${g.round?'valores dobrados':'pra esquentar'}</span></h1><div class="row" style="margin:0">${fin?`<button class="go" id="next">${g.round?'Ir para a pergunta final':'Ir para a Rodada 2'} →</button>`:`<button class="ghost" id="next" data-confirm="Pular o que falta da rodada?">Encerrar rodada</button>`}</div></div>
 <div class="board" style="--n:${R.cats.length}">${R.cats.map(c=>`<div class="cat">${esc(c.n)}</div>`).join('')}${R.values.map((v,i)=>R.cats.map((c,ci)=>{const d=done(ci,i);return `<button class="cell" data-cell="${ci}-${i}" ${d?'disabled aria-label="Já foi"':`aria-label="${esc(c.n)} por ${fmt(v)}"`}>${d?'':fmt(v).replace('R$ ','<small>R$</small>')}</button>`}).join('')).join('')}</div>
 <p class="hint">Quem escolhe agora: <b>${esc(g.players[g.picker].n)}</b>. Toque no nome de alguém no placar pra passar a vez.</p></section>`+vScores();
}

/* aposta do bônus: do valor do quadrado até o placar da pessoa (ou o maior valor da rodada, se ela tiver menos) */
const betLim=o=>{const v=R0().values;return [v[o.i],Math.max(S.g.players[o.who].s,...v)]};
function vOpen(){
 const g=S.g,o=g.open,R=R0(),c=R.cats[o.c],q=c.qs[o.i],v=R.values[o.i];
 const head=`<div class="ch">${esc(c.n)} · ${o.bonus?'Bônus'+(o.stage==='wager'?'':' valendo '+fmt(o.wager)):fmt(v)}</div>`;
 if(o.stage==='wager'){
  const p=g.players[o.who],[min,max]=betLim(o);
  return `<div class="card">${head}<div class="big gold">Bônus escondido!</div><p>Só quem escolheu responde, e aposta antes de ver a pergunta. A aposta vai de <b>${fmt(min)}</b> (o valor do quadrado) até <b>${fmt(max)}</b>.</p>
  <div class="who">${g.players.map((pp,i)=>`<button class="chip ${i===o.who?'on':''}" data-who="${i}">${esc(pp.n)}</button>`).join('')}</div>
  <label class="wl" for="wager">Aposta de ${esc(p.n)}<input id="wager" type="number" inputmode="numeric" min="${min}" max="${max}" step="100" value="${esc(o.wager||'')}"></label>
  <button class="go big" id="dowager">Valendo!</button></div>`;
 }
 const ids=o.bonus?[o.who]:g.players.map((_,i)=>i),fresh=!o.tried.length;
 return `<div class="card">${head}<div class="q">${esc(q.q)}</div>
 ${o.stage==='done'||o.show?`<div class="a">${esc(q.a)}</div>`:''}
 ${o.stage==='done'?`<p class="res">${esc(o.res)}</p><button class="go big" id="close">Voltar ao tabuleiro</button>`:
 `<div class="timer"><div id="tbar"></div></div>
 <div class="row"><button class="ghost" id="t10">Cronômetro 10s</button><button class="ghost" id="show">${o.show?'Esconder':'Mostrar'} resposta</button>${o.bonus?'':'<button class="ghost" id="nobody">Ninguém sabe</button>'}${fresh&&!o.show?'<button class="ghost" id="swap" title="Já saiu ou está estranha? Troca por outra da mesma categoria">Trocar pergunta</button>':''}</div>
 <div class="judge">${ids.map(i=>{const p=g.players[i],t=o.tried.includes(i);return `<div class="jr ${t?'out':''}"><span>${esc(p.n)}</span><button class="ok" data-ok="${i}" ${t?'disabled':''} aria-label="${esc(p.n)} acertou">Acertou</button><button class="no" data-no="${i}" ${t?'disabled':''} aria-label="${esc(p.n)} errou">Errou</button></div>`}).join('')}</div>`}</div>`;
}
function openCell(ci,i){const g=S.g;T.qEnd=0;const b=g.bonus.includes(ci+'-'+i),q=R0().cats[ci].qs[i];if(q.id)S.seen[q.id]=1;g.open={c:ci,i,bonus:b,stage:b?'wager':'q',who:g.picker,wager:'',tried:[],show:false,res:''};if(b)sDing();render()}
function swapQ(){
 const g=S.g,o=g.open,cell=R0().cats[o.c],cat=allCats().find(c=>c.id===cell.id);
 const taken=new Set();g.rounds.forEach(r=>r.cats.forEach(c=>c.qs.forEach(q=>q.id&&taken.add(q.id))));
 const n=cat?pickQ(cat,o.i+1,taken):{id:''};
 if(!n.id){flash('Não tem outra pergunta nessa categoria');return}
 cell.qs[o.i]=n;S.seen[n.id]=1;T.qEnd=0;render();
}
function finish(res){const g=S.g,o=g.open;o.stage='done';o.res=res;T.qEnd=0;g.used[g.round+'-'+o.c+'-'+o.i]=1}
function judge(i,right){
 const g=S.g,o=g.open,val=o.bonus?o.wager:R0().values[o.i],n=g.players[i].n;
 if(right){add(i,val);g.picker=i;sGood();finish(n+' levou '+fmt(val))}
 else if(o.bonus){add(i,-val);sBad();finish(n+' perdeu '+fmt(val))}
 else{if(g.pen)add(i,-val);o.tried.push(i);sBad();if(o.tried.length>=g.players.length)finish('Ninguém acertou')}
 render();
}

/* final */
function vFinal(){
 const g=S.g,f=g.fin,F=g.final;
 if(f.stage==='cat')return `<section class="stage center"><div class="ch">Pergunta final</div><div class="big">${esc(F.cat)}</div><p class="lead">${F.n!=null?'<b class="gold">Mais perto vence:</b> a resposta é um número. Quem chegar mais perto leva a aposta, os outros perdem a deles.':'<b class="gold">Resposta exata:</b> acertou, ganha a aposta; errou, perde.'} Cada um aposta em segredo, até o que tem no placar (quem está zerado aposta 0). Depois vem a pergunta, e cada um escreve a resposta num papel.</p>
 <div class="wgrid">${g.players.map((p,i)=>`<label for="fw${i}">${esc(p.n)}<small>até ${fmt(Math.max(0,p.s))}</small><input id="fw${i}" data-fw="${i}" type="password" inputmode="numeric" autocomplete="off" value="${esc(f.w[i]??'')}"></label>`).join('')}</div>
 <button class="go big" id="finq">Mostrar a pergunta</button></section>`+vScores();
 if(f.stage==='q')return `<section class="stage center"><div class="ch">${esc(F.cat)}</div><div class="q">${esc(F.q)}</div><div class="timer"><div id="tbar"></div></div><div class="row"><button class="ghost" id="t30">Cronômetro 30s</button><button class="go" id="finrev">Revelar respostas</button></div></section>`;
 if(F.n!=null){
  const qh=`<div class="ch">${esc(F.cat)} · mais perto vence</div><div class="q" style="font-size:clamp(20px,3vw,34px)">${esc(F.q)}</div>`;
  if(!f.calc)return `<section class="stage center">${qh}<p>Digite o palpite que cada um escreveu no papel:</p><div class="wgrid">${g.players.map((p,i)=>`<label for="gu${i}">${esc(p.n)}<input id="gu${i}" data-gu="${i}" inputmode="decimal" autocomplete="off" value="${esc((f.gu||{})[i]??'')}"></label>`).join('')}</div><button class="go big" id="fincalc">Revelar a resposta</button></section>`+vScores();
  const rows=g.players.map((p,i)=>{const v=f.gv[i];return {i,p,v,d:v==null?Infinity:Math.abs(v-F.n)}}).sort((a,b)=>a.d-b.d);
  return `<section class="stage center">${qh}<div class="a">${esc(F.a)}</div>
  ${rows.map(r=>`<div class="fr"><div><b>${esc(r.p.n)}</b> chutou ${r.v==null?'nada':esc(num(r.v))}${r.d!==Infinity?` <small>(diferença de ${esc(num(r.d))})</small>`:''}</div><span class="amt ${f.res[r.i]?'up':'dn'}">${f.res[r.i]?'+':'−'}${fmt(f.w[r.i])}</span></div>`).join('')}
  <div class="row"><button class="go big" id="toqm">Ir para o Dinheiro Rápido →</button></div></section>`+vScores();
 }
 const all=f.order.every(i=>f.res[i]!=null);
 return `<section class="stage center"><div class="ch">${esc(F.cat)}</div><div class="q" style="font-size:clamp(20px,3vw,34px)">${esc(F.q)}</div><div class="a">${esc(F.a)}</div>
 <p>Do último colocado pro primeiro: leia a resposta de cada um.</p>
 ${f.order.map(i=>{const p=g.players[i],w=f.w[i],r=f.res[i];return `<div class="fr"><div><b>${esc(p.n)}</b>${r!=null?` <span class="amt ${r?'up':'dn'}">${r?'+':'−'}${fmt(w)}</span>`:''}</div><div class="row" style="margin:0">${r==null?`<button class="ok" data-fok="${i}">Acertou</button><button class="no" data-fno="${i}">Errou</button>`:`<span>Apostou ${fmt(w)}</span>`}</div></div>`}).join('')}
 <div class="row"><button class="go big" id="toqm" ${all?'':'disabled'}>Ir para o Dinheiro Rápido →</button></div></section>`+vScores();
}

/* dinheiro rápido */
const QSECS=30;
const qmTot=t=>{const m=S.g.qm;return (m.a[t]||[]).reduce((s,x,qi)=>s+(x!=null&&x>=0?S.g.quick[qi].ans[x].p:0),0)};
function vQuick(){
 const g=S.g,m=g.qm,P=g.quick;
 if(m.stage==='pick')return `<section class="stage center"><div class="ch">Dinheiro Rápido</div><div class="big">Quem vai pro mano a mano?</div><p class="lead">Os dois primeiros do placar respondem as mesmas ${P.length} perguntas de pesquisa contra o relógio. Quem somar mais pontos é o campeão. As respostas da pesquisa ficam escondidas até o fim.</p>
 <div class="who">${g.players.map((p,i)=>`<button class="chip ${m.pl.includes(i)?'on':''}" data-qpl="${i}">${esc(p.n)} · ${fmt(p.s)}</button>`).join('')}</div>
 <button class="go big" id="qmgo" ${m.pl.length===2?'':'disabled'}>Começar</button></section>`;
 const cur=g.players[m.pl[m.t]];
 if(m.stage==='ready')return `<section class="stage center"><div class="ch">Dinheiro Rápido · ${m.t?'segundo':'primeiro'} jogador</div><div class="big">${esc(cur.n)}</div><p class="lead">${P.length} perguntas contra o relógio. Quem joga fica de costas pra TV: o apresentador lê as perguntas em voz alta e toca na resposta. No fim do tempo toca um som, mas a vez só acaba quando o apresentador encerrar. ${m.t?`Precisa passar de <b class="gold">${qmTot(0)} pontos</b>. Respostas repetidas não valem: o apresentador avisa e a pessoa fala outra.`:`${esc(g.players[m.pl[1]].n)} sai da sala ou põe um fone até acabar a vez de ${esc(cur.n)}.`}</p><label class="wl" for="qmsecs">Segundos (vazio = ${QSECS})<input id="qmsecs" type="number" inputmode="numeric" min="5" max="600" placeholder="${QSECS}" value="${esc(m.secs??'')}"></label><button class="go big" id="qmstart">Valendo! Começar o tempo</button></section>`;
 if(m.stage==='run'){
  const qi=m.queue[0],x=P[qi];
  return `<section class="stage center"><div class="qm"><div><div class="clock ${m.over?'over':''}" id="qmt">${m.over?'Tempo!':Math.max(0,Math.ceil((m.end-Date.now())/1000))}</div><div class="ch">${esc(cur.n)}</div>
  <div class="qlist">${P.map((p,i)=>`<div class="ql ${i===qi?'now':''}"><span>${esc(p.q)}</span><em>${m.a[m.t][i]!=null?esc(m.a[m.t][i]>=0?p.ans[m.a[m.t][i]].t:'Não pontuou'):''}</em><span class="p"></span></div>`).join('')}</div></div>
  <div><div class="q" style="font-size:clamp(24px,3.4vw,44px)">${esc(x.q)}</div><p>Toque na resposta da pesquisa que bate com o que foi dito:</p>
  <div class="chips">${x.ans.map((a,ai)=>`<button data-qa="${ai}" class="${m.t&&m.a[0][qi]===ai?'rep':''}">${esc(a.t)}</button>`).join('')}</div>
  <div class="row"><button class="no" id="qmmiss">Não está na pesquisa</button><button class="ghost" id="qmpass">Passa</button><button class="${m.over?'go':'ghost'}" id="qmstop" ${m.over?'':'data-confirm="Encerrar antes do tempo?"'}>Encerrar a vez</button></div></div></div></section>`;
 }
 if(m.stage==='rev')return `<section class="stage center"><div class="ch">Respostas de ${esc(cur.n)}</div><div class="qlist" style="max-width:820px;margin:0 auto">${P.map((p,i)=>{const x=m.a[m.t][i];return `<div class="ql"><span>${esc(p.q)}</span><em>${x==null?'Sem resposta':x<0?'Não pontuou':esc(p.ans[x].t)}</em><span class="p">${x!=null&&x>=0?p.ans[x].p:0}</span></div>`}).join('')}</div>
 <div class="tot">${esc(cur.n)}: ${qmTot(m.t)} pontos</div>${m.t?`<p>${esc(g.players[m.pl[0]].n)} fez ${qmTot(0)}.</p>`:''}
 <button class="go big" id="qmnext">${m.t?'Ver o campeão':'Vez de '+esc(g.players[m.pl[1]].n)} →</button></section>`;
 return '';
}
function qmEnd(){const m=S.g.qm;m.stage='rev';m.end=0;sBad();render()}
function qmRecord(v){const m=S.g.qm,qi=m.queue[0];m.a[m.t][qi]=v;m.queue.shift();if(!m.queue.length){qmEnd();return}render()}

function vEnd(){
 const g=S.g,m=g.qm,[a,b]=m.pl,ta=qmTot(0),tb=qmTot(1);
 const w=ta!==tb?(ta>tb?a:b):(g.players[a].s>=g.players[b].s?a:b);
 const rank=g.players.map((p,i)=>({...p,i})).sort((x,y)=>y.s-x.s);
 return `<section class="stage center"><div class="ch">Campeão do Grana Alta</div><div class="champ">${esc(g.players[w].n)}</div>
 <p class="lead">Dinheiro Rápido: ${esc(g.players[a].n)} ${ta} × ${tb} ${esc(g.players[b].n)}${ta===tb?' (empate, desempatado pelo placar)':''}</p>
 <div class="qlist" style="max-width:560px;margin:0 auto">${rank.map((p,k)=>`<div class="ql" style="grid-template-columns:2em minmax(0,1fr) auto"><span class="p" style="text-align:left">${k+1}º</span><span>${esc(p.n)}</span><span class="p">${fmt(p.s)}</span></div>`).join('')}</div>
 <div class="row" style="margin-top:22px"><button class="go" id="again">Nova partida com a mesma galera</button><button class="ghost" id="newgame2">Trocar jogadores</button></div></section>`;
}

function vSetup(){
 const cats=allCats(),on=cats.filter(c=>!S.off[c.id]);
 const tot=cats.reduce((s,c)=>s+usable(c).length,0),nov=cats.reduce((s,c)=>s+unseen(c),0);
 return `<section class="setup"><h1>Grana Alta</h1><p class="lead">Game show de perguntas pra jogar numa TV ou notebook, com uma pessoa apresentando. Cada partida sorteia um tabuleiro novo, com perguntas que ainda não saíram.</p>
 <h2>Quem joga</h2>
 <div class="names">${S.setup.map((n,i)=>`<div class="nm"><input id="pl${i}" data-pl="${i}" value="${esc(n)}" placeholder="Jogador ${i+1}" maxlength="24" aria-label="Nome do jogador ${i+1}">${S.setup.length>2?`<button class="x" data-rm="${i}" aria-label="Remover jogador ${i+1}">×</button>`:''}</div>`).join('')}</div>
 ${S.setup.length<6?'<button class="ghost" id="addpl">+ Jogador</button>':''}
 <h2>Categorias no sorteio</h2>
 <div class="catpick">${cats.map(c=>`<button class="chip ${S.off[c.id]?'':'on'}" data-cat="${esc(c.id)}" aria-pressed="${!S.off[c.id]}">${esc(c.n||'Sem nome')}<small>${unseen(c)} novas</small></button>`).join('')}</div>
 <div class="row"><button class="ghost" id="allon">Todas</button><button class="ghost" id="alloff">Nenhuma</button></div>
 <p class="stats"><b>${on.length}</b> categorias ligadas (a partida usa 12). <b>${nov}</b> de ${tot} perguntas ainda não saíram.</p>
 <label class="chk" for="pen"><input type="checkbox" id="pen" ${S.pen?'checked':''}> Errou, perde o valor da pergunta</label>
 <button class="go big" id="start">Sortear tabuleiro e começar</button>
 <div class="row" style="margin-top:18px"><button class="ghost" id="clearseen" data-confirm="Liberar todas as perguntas de novo?">Zerar perguntas já usadas</button></div>
 <p class="note">Quer perguntas sobre vocês? Crie em <a href="#" id="toedit">Perguntas da galera</a>: elas entram no sorteio com prioridade.</p></section>`;
}

/* editor */
const TABS=[['cats','Categorias'],['fin','Perguntas finais'],['qm','Pesquisas do Dinheiro Rápido'],['io','Salvar e carregar']];
function vEdit(){
 const C=S.custom,t=S.etab;let body='';
 if(t==='cats')body=`<button class="go" id="addcat">+ Nova categoria</button>${C.cats.length?'':'<div class="empty">Nenhuma categoria da galera ainda. Ideias: “Quem disse isso?”, “Rolês de 2026”, “Quem é mais provável…”, “Adivinha o amigo pela foto descrita”.</div>'}
 <div class="egrid">${C.cats.map((c,ci)=>`<div class="ecat"><div class="erh"><input class="ecn" id="cc${ci}" data-k="custom.cats.${ci}.n" value="${esc(c.n)}" placeholder="Nome da categoria" aria-label="Nome da categoria"><button class="x" data-delcat="${ci}" data-confirm="Apagar?">Apagar</button></div>
 ${c.q.map((x,qi)=>`<div class="erow"><select id="cc${ci}l${qi}" data-k="custom.cats.${ci}.q.${qi}.0" data-num="1" aria-label="Dificuldade">${[1,2,3,4,5].map(l=>`<option value="${l}" ${+x[0]===l?'selected':''}>${LV[l]} · ${fmt(VALS[0][l-1])} / ${fmt(VALS[1][l-1])}</option>`).join('')}</select><textarea id="cc${ci}q${qi}" data-k="custom.cats.${ci}.q.${qi}.1" rows="2" placeholder="Pergunta" aria-label="Pergunta">${esc(x[1])}</textarea><div class="er2"><input id="cc${ci}a${qi}" data-k="custom.cats.${ci}.q.${qi}.2" value="${esc(x[2])}" placeholder="Resposta" aria-label="Resposta"><button class="x" data-delq="${ci}-${qi}" aria-label="Apagar pergunta">×</button></div></div>`).join('')}
 <button class="ghost" data-addq="${ci}">+ Pergunta</button></div>`).join('')}</div>`;
 else if(t==='fin')body=`<p>Perguntas finais da galera entram no sorteio antes das que já vêm no jogo. Preencha o número certo pra virar “mais perto vence” (ex.: “Quantos km a gente rodou na viagem pra praia?”).</p><button class="go" id="addfin">+ Pergunta final</button><div class="egrid">${C.finals.map((f,i)=>`<div class="ecat"><div class="erh"><input id="cf${i}c" data-k="custom.finals.${i}.0" value="${esc(f[0])}" placeholder="Categoria (aparece antes da aposta)" aria-label="Categoria"><button class="x" data-delfin="${i}" aria-label="Apagar">×</button></div><textarea id="cf${i}q" data-k="custom.finals.${i}.1" rows="3" placeholder="Pergunta" aria-label="Pergunta">${esc(f[1])}</textarea><input id="cf${i}a" data-k="custom.finals.${i}.2" value="${esc(f[2])}" placeholder="Resposta" aria-label="Resposta"><input id="cf${i}n" data-k="custom.finals.${i}.3" value="${esc(f[3])}" inputmode="decimal" placeholder="Número certo (opcional): vira “mais perto vence”" aria-label="Número certo, para o modo mais perto vence"></div>`).join('')}</div>`;
 else if(t==='qm')body=`<p>Façam uma pesquisa com a galera antes da festa: uma pergunta, até 6 respostas mais comuns e quantas pessoas deram cada uma (vira os pontos). As pesquisas que já vêm no jogo têm pontos de exemplo, inventados.</p><button class="go" id="addqm">+ Pesquisa</button><div class="egrid">${C.quick.map((x,qi)=>`<div class="ecat"><div class="erh"><textarea id="cq${qi}" data-k="custom.quick.${qi}.0" rows="2" placeholder="Pergunta da pesquisa" aria-label="Pergunta da pesquisa">${esc(x[0])}</textarea><button class="x" data-delqm="${qi}" aria-label="Apagar">×</button></div>${x[1].map((a,ai)=>`<div class="ea"><input id="cq${qi}a${ai}" data-k="custom.quick.${qi}.1.${ai}.0" value="${esc(a[0])}" placeholder="Resposta ${ai+1}" aria-label="Resposta ${ai+1}"><input id="cq${qi}p${ai}" data-k="custom.quick.${qi}.1.${ai}.1" data-num="1" type="number" inputmode="numeric" value="${a[1]||''}" placeholder="Pts" aria-label="Pontos da resposta ${ai+1}"></div>`).join('')}</div>`).join('')}</div>`;
 else body=`<div class="egrid"><div class="ecat"><b>Levar pra outro aparelho</b><p style="margin:0">As perguntas da galera ficam salvas neste navegador. Copie o texto abaixo e cole em “Carregar” no outro aparelho.</p><textarea id="exp" rows="8" readonly>${esc(JSON.stringify(C))}</textarea><button class="go" id="copy">Copiar</button></div>
 <div class="ecat"><b>Carregar perguntas da galera</b><textarea id="imp" rows="8" placeholder="Cole aqui o texto copiado" aria-label="Texto pra carregar"></textarea><button class="go" id="load" data-confirm="Substituir as perguntas da galera?">Carregar</button></div></div>`;
 const n=B.cats.reduce((s,c)=>s+c.q.length,0);
 return `<section><div class="bar"><h1>Perguntas da galera</h1></div><p class="lead" style="margin:0;text-align:left">O jogo já vem com ${n} perguntas em ${B.cats.length} categorias. Aqui você cria as suas, sobre vocês: elas entram no sorteio e têm prioridade.</p>
 <div class="tabs" role="tablist">${TABS.map(([k,nm])=>`<button role="tab" aria-selected="${k===t}" class="${k===t?'on':''}" data-tab="${k}">${nm}</button>`).join('')}</div>${body}<p class="note">Tudo é salvo enquanto você digita.</p></section>`;
}

function vRules(){return `<section class="rules"><h1>Como jogar</h1>
<ol>
<li><b>Prepare:</b> uma pessoa apresenta e controla o notebook ligado na TV. Jogam de 2 a 6 pessoas (ou times). Escolha as categorias que entram no sorteio; cada partida monta um tabuleiro novo, com perguntas que ainda não saíram.</li>
<li><b>Rodada 1:</b> 6 categorias com valores de R$ 100 a R$ 500. Quem está com a vez escolhe. O apresentador lê a pergunta; quem souber bate na mesa primeiro (ou usem um app de buzzer no celular).</li>
<li><b>Acertou</b> ganha o valor e escolhe a próxima. <b>Errou</b> perde o valor e os outros podem tentar. Ninguém sabe? Mostre a resposta e siga. Pergunta repetida ou estranha? Use “Trocar pergunta”.</li>
<li><b>Bônus escondido:</b> um quadrado da Rodada 1 e dois da Rodada 2. Só quem escolheu responde, e aposta antes de ver a pergunta. Não dá pra apostar zero: o mínimo é o valor do quadrado, e o máximo é tudo que a pessoa tem no placar (ou o maior valor da rodada, se ela tiver menos que isso). Acertou, ganha a aposta; errou, perde.</li>
<li><b>Rodada 2:</b> outras 6 categorias, valores dobrados (R$ 200 a R$ 1.000). Começa quem está em último.</li>
<li><b>Pergunta final:</b> aparece só a categoria. Cada um aposta em segredo (até o que tem), vê a pergunta e escreve a resposta num papel. Tem dois tipos: <b>resposta exata</b> (acertou ganha a aposta, errou perde) e <b>mais perto vence</b> (a resposta é um número; o apresentador digita os palpites e quem chegar mais perto leva a aposta, os outros perdem).</li>
<li><b>Dinheiro Rápido:</b> os dois primeiros do placar respondem 5 perguntas de pesquisa. Quem joga fica de costas pra TV e o outro sai da sala. Cada um tem ${QSECS} segundos, ou o tempo que o apresentador escolher antes de começar a vez. O segundo não pode repetir resposta. Quando o tempo acaba, toca o som mas a vez continua: o apresentador termina de ler, marca o que valer e toca em “Encerrar a vez”. Quem fizer mais pontos é o campeão; empate desempata pelo placar.</li>
</ol>
<p>Errou um clique? Use −100 e +100 no placar ou “Desfazer pontos”.</p></section>`}

/* render */
function render(){
 ['game','edit','rules'].forEach(v=>$('nav-'+v).classList.toggle('on',S.view===v));
 const g=S.g;let h='';
 if(S.view==='edit')h=vEdit();else if(S.view==='rules')h=vRules();
 else if(!g)h=vSetup();
 else h={board:vBoard,final:vFinal,quick:vQuick,end:vEnd}[g.phase]();
 app.innerHTML=h;
 const showOv=S.view==='game'&&g&&g.phase==='board'&&g.open;
 ov.hidden=!showOv;ov.innerHTML=showOv?vOpen():'';
 if(showOv&&g.open.stage==='wager')setTimeout(()=>$('wager')?.focus(),30);
 if(NJ.sala){
  if(showOv&&g.open.stage!=='wager'&&g.open.stage!=='done'){const R=R0(),c=R.cats[g.open.c];ov.insertAdjacentHTML('beforeend',NJ.sala.widget({title:'Grana Alta · '+c.n+' · '+fmt(R.values[g.open.i]),text:c.qs[g.open.i].q}))}
  else if(S.view==='game'&&g&&g.phase==='final'&&g.fin&&g.fin.stage==='q'&&g.final)app.insertAdjacentHTML('beforeend',NJ.sala.widget({title:'Pergunta final · '+g.final.cat,text:g.final.q}))}
 save();
}

/* eventos */
function onClick(e){
 const b=e.target.closest('button,a');if(!b)return;
 if(b.tagName==='A'&&b.id!=='toedit')return;
 if(b.dataset.confirm&&!b.dataset.armed){b.dataset.armed=1;const old=b.textContent;b.textContent=b.dataset.confirm+' Toque de novo';setTimeout(()=>{if(b.isConnected){delete b.dataset.armed;b.textContent=old}},3000);return}
 const g=S.g,d=b.dataset,id=b.id,C=S.custom;
 if(d.v){S.view=d.v;render();return}
 if(id==='toedit'){e.preventDefault();S.view='edit';render();return}
 if(d.tab){S.etab=d.tab;render();return}
 /* setup */
 if(id==='addpl'){S.setup.push('');render();$('pl'+(S.setup.length-1))?.focus();return}
 if(d.rm){S.setup.splice(+d.rm,1);render();return}
 if(d.cat){if(S.off[d.cat])delete S.off[d.cat];else S.off[d.cat]=1;render();return}
 if(id==='allon'){S.off={};render();return}
 if(id==='alloff'){allCats().forEach(c=>S.off[c.id]=1);render();return}
 if(id==='clearseen'){S.seen={};render();flash('Todas as perguntas liberadas');return}
 if(id==='start'){startGame(S.setup);return}
 if(id==='newgame'||id==='newgame2'){S.g=null;T.qEnd=0;render();return}
 if(id==='again'){S.setup=g.players.map(p=>p.n);startGame(S.setup);return}
 /* placar */
 if(id==='undo'){const x=g.log.pop();if(x)g.players[x[0]].s-=x[1];render();return}
 if(d.adj){add(+d.adj,+d.d);render();return}
 if(d.pick){g.picker=+d.pick;render();return}
 if(d.cell){const [ci,i]=d.cell.split('-').map(Number);openCell(ci,i);return}
 if(id==='next'){nextRound();return}
 const o=g&&g.open;
 if(o){
  if(d.who){o.wager=$('wager')?.value||'';o.who=+d.who;render();return}
  if(id==='dowager'){const [min,max]=betLim(o),raw=$('wager').value,w=Math.round(+raw);if(raw===''||!(w>=min)||w>max){flash('Aposta entre '+fmt(min)+' e '+fmt(max));return}o.wager=w;o.stage='q';render();return}
  if(id==='show'){o.show=!o.show;render();return}
  if(id==='swap'){swapQ();return}
  if(id==='t10'){T.qEnd=Date.now()+1e4;T.qDur=1e4;return}
  if(id==='nobody'){finish('Ninguém acertou');render();return}
  if(d.ok){judge(+d.ok,true);return}
  if(d.no){judge(+d.no,false);return}
  if(id==='close'){g.open=null;render();if(roundDone())flash('Rodada completa!');return}
 }
 if(g&&g.phase==='final'){const f=g.fin;
  if(id==='finq'){const w={};for(let i=0;i<g.players.length;i++){const max=Math.max(0,g.players[i].s),raw=($('fw'+i)?.value||'').trim(),v=raw===''?0:Math.round(+raw);if(!(v>=0)||v>max){flash(g.players[i].n+': aposta entre 0 e '+fmt(max));return}w[i]=v}f.w=w;f.stage='q';if(g.final.id)S.seen[g.final.id]=1;render();return}
  if(id==='t30'){T.qEnd=Date.now()+3e4;T.qDur=3e4;return}
  if(id==='finrev'){T.qEnd=0;f.order=g.players.map((p,i)=>i).sort((a,b)=>g.players[a].s-g.players[b].s);f.stage='rev';render();return}
  if(id==='fincalc'){const F=g.final,gv={};g.players.forEach((p,i)=>{const v=parseNum($('gu'+i)?.value);gv[i]=isNaN(v)?null:v});
   const ds=Object.values(gv).filter(v=>v!=null).map(v=>Math.abs(v-F.n)),best=ds.length?Math.min(...ds):null;
   f.gv=gv;g.players.forEach((p,i)=>{const r=best!=null&&gv[i]!=null&&Math.abs(gv[i]-F.n)===best;f.res[i]=r;add(i,r?f.w[i]:-f.w[i])});
   f.calc=true;best!=null?sGood():sBad();render();return}
  if(d.fok||d.fno){const i=+(d.fok||d.fno),r=!!d.fok;f.res[i]=r;add(i,r?f.w[i]:-f.w[i]);r?sGood():sBad();render();return}
  if(id==='toqm'){const top=g.players.map((p,i)=>i).sort((a,b)=>g.players[b].s-g.players[a].s).slice(0,2);g.phase='quick';g.qm={pl:top,t:0,stage:'pick',a:[[],[]],queue:[],end:0};render();return}
 }
 if(g&&g.phase==='quick'){const m=g.qm,P=g.quick;
  if(d.qpl){const i=+d.qpl,k=m.pl.indexOf(i);if(k>=0)m.pl.splice(k,1);else{if(m.pl.length>=2)m.pl.shift();m.pl.push(i)}render();return}
  if(id==='qmgo'){m.stage='ready';render();return}
  if(id==='qmstart'){const raw=String(m.secs??'').trim(),secs=raw===''?QSECS:Math.round(+raw);if(!(secs>=5&&secs<=600)){flash('Escolha entre 5 e 600 segundos');return}m.a[m.t]=P.map(()=>null);m.queue=P.map((_,i)=>i);P.forEach(x=>S.seen[x.id]=1);m.end=Date.now()+secs*1000;m.over=false;m.stage='run';sDing();render();return}
  if(d.qa){const ai=+d.qa,qi=m.queue[0];if(m.t&&m.a[0][qi]===ai){sBad();flash('Repetida! Fala outra.');return}qmRecord(ai);return}
  if(id==='qmmiss'){qmRecord(-1);return}
  if(id==='qmstop'){qmEnd();return}
  if(id==='qmpass'){m.queue.push(m.queue.shift());render();return}
  if(id==='qmnext'){if(m.t===0){m.t=1;m.stage='ready'}else{g.phase='end';sGood()}render();return}
 }
 /* editor */
 if(id==='addcat'){C.cats.push({id:'g'+Date.now().toString(36),n:'',q:[1,2,3,4,5].map(l=>[l,'',''])});render();$('cc'+(C.cats.length-1))?.focus();return}
 if(d.delcat){C.cats.splice(+d.delcat,1);render();return}
 if(d.addq){C.cats[+d.addq].q.push([3,'','']);render();return}
 if(d.delq){const [ci,qi]=d.delq.split('-').map(Number);C.cats[ci].q.splice(qi,1);render();return}
 if(id==='addfin'){C.finals.push(['','','','']);render();return}
 if(d.delfin){C.finals.splice(+d.delfin,1);render();return}
 if(id==='addqm'){C.quick.push(['',Array.from({length:6},()=>['',0])]);render();return}
 if(d.delqm){C.quick.splice(+d.delqm,1);render();return}
 if(id==='copy'){const t=$('exp');navigator.clipboard.writeText(t.value).then(()=>flash('Copiado!'),()=>{t.select();flash('Selecione e copie o texto')});return}
 if(id==='load'){try{const v=JSON.parse($('imp').value);if(!v||typeof v!=='object'||Array.isArray(v))throw 0;S.custom=normCustom(v);render();flash('Perguntas da galera carregadas')}catch(err){flash('Esse texto não é um arquivo de perguntas válido')}return}
}
function onInput(e){
 const t=e.target,d=t.dataset;
 if(d.pl!=null){S.setup[+d.pl]=t.value;save();return}
 if(t.id==='pen'){S.pen=t.checked;save();return}
 if(d.k){const ks=d.k.split('.');let o=S;for(let i=0;i<ks.length-1;i++)o=o[ks[i]];o[ks[ks.length-1]]=d.num?(+t.value||0):t.value;save();return}
 if(t.id==='qmsecs'&&S.g&&S.g.qm){S.g.qm.secs=t.validity.badInput?'x':t.value;save();return}
 if(d.fw!=null&&S.g&&S.g.fin){S.g.fin.w[+d.fw]=t.value;save();return}
 if(d.gu!=null&&S.g&&S.g.fin){(S.g.fin.gu=S.g.fin.gu||{})[+d.gu]=t.value;save()}
}

setInterval(()=>{
 if(NJ.active!=='grana')return;
 if(T.qEnd){const rem=T.qEnd-Date.now(),el=$('tbar');if(el)el.style.width=Math.max(0,rem/T.qDur*100)+'%';if(rem<=0){T.qEnd=0;sBad()}}
 const m=S.g&&S.g.qm;
 if(m&&S.g.phase==='quick'&&m.stage==='run'&&m.end&&!m.over){const rem=m.end-Date.now(),el=$('qmt');if(el)el.textContent=rem>0?Math.ceil(rem/1000):'Tempo!';
  /* acabou o tempo: só avisa. Quem encerra é o apresentador. Mexe direto no botão pra não redesenhar a tela no meio de um toque */
  if(rem<=0){m.over=true;el?.classList.add('over');sBad();save();const b=$('qmstop');if(b){delete b.dataset.confirm;b.textContent='Encerrar a vez';b.className='go'}}}
},100);

function load(d){
 let ls={};try{ls=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
 const src=d&&d.custom?d:ls;
 S.setup=Array.isArray(src.setup)&&src.setup.length>=2?src.setup.map(String):['','',''];
 const ro=NJ.roster.get();if(ro.length>=2&&S.setup.every(x=>!x.trim()))S.setup=ro.slice(0,6);
 S.pen=src.pen??true;S.off=src.off&&typeof src.off==='object'?src.off:{};S.seen=src.seen&&typeof src.seen==='object'?src.seen:{};
 S.custom=normCustom(src.custom);S.g=src.g&&Array.isArray(src.g.rounds)?src.g:null;
 S.view=['game','edit','rules'].includes(src.view)?src.view:'game';S.etab=src.etab||'cats';
}
NJ.reg('grana',{title:'Grana Alta',nav:[['game','Jogo'],['edit','Perguntas da galera'],['rules','Como jogar']],
 load,snap,render,onClick,onInput,
 onChange(e){if(e.target.id==='pen'){S.pen=e.target.checked;save()}},
 onKey(e){if(e.key==='Enter'&&e.target.id==='wager'){$('dowager')?.click()}},
 enter(){const ro=NJ.roster.get();if(!S.g&&ro.length>=2&&S.setup.every(x=>!x.trim()))S.setup=ro.slice(0,6)}});
}

