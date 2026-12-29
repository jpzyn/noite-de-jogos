/* Pirâmide: 15 níveis de perguntas, cada vez mais difíceis, com checkpoints nos níveis 3, 6, 9 e 12.
   Todo mundo sobe junto, em rodadas: quem está no mesmo nível responde a mesma pergunta, e cada nível tem a sua vez. */
{
const K=NJ.k,{$,esc,beep,sOk,sNo,flash,shuffle,arr,obj,navOn}=K,app=$('app');
const KEY='piramide-v1',VIEWS=['game','rules'];
const PR=[0,100,200,500,1000,2000,5000,10000,20000,50000,75000,100000,200000,300000,500000,1000000];
const CP=[3,6,9,12];
const brl=n=>'R$ '+n.toLocaleString('pt-BR');
const safe=l=>CP.filter(c=>c<=l).pop()||0;
const lst=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' e '+a[a.length-1];
const GERAIS=['geo','hist','cien','espaco','animais','anatomia','marcas','comida','mat','cine','mus','copa','tec','tvbr','med','capitais','livros','mito','port','brasil','olimp'];
let Y={view:'game',names:['','',''],off:{},seen:{},lives:2,g:null};
const save=()=>K.store.set(KEY,Y);
const B=window.BANK||{cats:[]};
const cats=()=>B.cats;
function pick(L){
 const lv=Math.ceil(L/3),pool=cats().filter(c=>!Y.off[c.id]).flatMap(c=>c.q.filter(q=>q[0]===lv).map(q=>[c.n,q[1],q[2]]));
 const un=pool.filter(q=>!Y.seen[q[1]]),o=shuffle(un.length?un:pool)[0];if(o)Y.seen[o[1]]=1;return o||null;
}
const gl=g=>g.grp.length?g.pl[g.grp[0]].lvl:0;
const gn=g=>g.grp.map(i=>g.pl[i].n);
function tags(g){const t={};g.pl.forEach(p=>{if(!p.done&&p.lvl>0)(t[p.lvl]=t[p.lvl]||[]).push(p.n)});return t}
function pyr(lvl,target,tg){
 return `<div class="pyr" aria-label="Pirâmide de 15 níveis">${Array.from({length:15},(_,k)=>15-k).map(L=>`<div class="pl ${CP.includes(L)?'cp':''} ${L<=lvl?'done':''} ${L===target?'now':''}" style="width:${34+(15-L)*4.4}%"><span>${L}</span>${tg&&tg[L]?`<i>${esc(tg[L].join(', '))}</i>`:''}<b>${brl(PR[L])}</b></div>`).join('')}</div>`;
}
function vSetup(){
 return `<section class="setup"><h1>Pirâmide</h1><p class="lead">Todo mundo sobe os 15 níveis da pirâmide junto, em rodadas, com perguntas cada vez mais difíceis. Quem está no mesmo nível responde a mesma pergunta, e quem está em outro nível tem a sua vez. Errou, cai pro último checkpoint (níveis 3, 6, 9 e 12) e continua, até gastar os erros que tem. Dá pra parar a qualquer momento e levar o que já ganhou.</p>
 <h2>Jogadores</h2>${K.namesBox(Y.names,{pre:'yn',min:1,max:10,ph:'Jogador',fill:'Usar a galera da noite'})}
 <h2>Erros pra sair do jogo</h2><div class="row">${[1,2,3].map(n=>`<button class="chip ${Y.lives===n?'on':''}" data-ylv="${n}" aria-pressed="${Y.lives===n}">${n===1?'1 (errou, saiu)':n+' erros'}</button>`).join('')}</div>
 <h2>Assuntos</h2><div class="catpick">${cats().map(c=>`<button class="chip ${Y.off[c.id]?'':'on'}" data-ycat="${esc(c.id)}" aria-pressed="${!Y.off[c.id]}">${esc(c.n)}</button>`).join('')}</div>
 <div class="row"><button class="ghost" id="yall">Todos</button><button class="ghost" id="ygeral">Só conhecimentos gerais</button></div>
 <button class="go big" id="ystart" style="margin-top:14px">Começar</button></section>`;
}
function vScores(){const g=Y.g;return `<section class="scores">${g.pl.map((p,i)=>`<div class="pod ${g.grp.includes(i)&&g.stage!=='end'?'pick':''}"><div class="pn" style="min-height:0">${esc(p.n)}</div><div class="ps" style="font-size:clamp(17px,2vw,24px)">${p.done?brl(p.s):'Nível '+p.lvl}</div>${p.done?'':`<div class="stats" title="Erros que ainda pode cometer" style="margin:2px 0 0">${'♥'.repeat(Math.max(0,g.lives-p.err))}</div>`}</div>`).join('')}
 <div class="tools"><button class="ghost" id="yend" data-confirm="Encerrar a partida agora?">Encerrar partida</button><button class="ghost" id="ynew" data-confirm="Apagar esta partida?">Novo jogo</button></div></section>`}
function vMarks(g){
 if(g.grp.length===1)return `<div class="row"><button class="ok" id="yok">Acertou</button><button class="no" id="yno">Errou</button></div>`;
 const all=g.grp.every(i=>typeof g.mk[i]==='boolean');
 return `<p class="stats" style="margin-bottom:4px">Marque quem acertou e quem errou:</p>${g.grp.map(i=>{const m=g.mk[i],n=g.pl[i].n;return `<div class="row" style="margin:6px 0;align-items:center"><b style="min-width:7em;text-align:right">${esc(n)}</b><button class="ok" data-ymk="${i}:1" aria-pressed="${m===true}" style="${m===false?'opacity:.35':''}">Acertou</button><button class="no" data-ymk="${i}:0" aria-pressed="${m===false}" style="${m===true?'opacity:.35':''}">Errou</button></div>`}).join('')}
 <div class="row" style="margin-top:10px">${all?'<button class="go big" id="ycont">Continuar</button>':'<button class="ghost" id="yallok">Todos acertaram</button>'}</div>`;
}
function vGame(){
 const g=Y.g;
 if(g.stage==='end'){const rows=g.pl.map(p=>({n:p.n,s:p.s}));return `<section class="stage center">${K.champ(rows)}<div class="qlist" style="max-width:560px;margin:0 auto">${rows.slice().sort((a,b)=>b.s-a.s).map((p,k)=>`<div class="ql" style="grid-template-columns:2.4em minmax(0,1fr) auto"><span class="p" style="text-align:left">${k+1}º</span><span>${esc(p.n)}</span><span class="p">${brl(p.s)}</span></div>`).join('')}</div>
  <div class="row" style="margin-top:22px"><button class="go" id="yagain">Jogar de novo</button><button class="ghost" id="ynew2">Mudar a configuração</button></div></section>`}
 const T=gl(g)+1,names=gn(g),many=names.length>1;
 if(g.stage==='ready')return `<section class="stage center"><div class="ch">Rodada ${g.round} · nível ${T} · valendo ${brl(PR[T])}</div><div class="big">${esc(lst(names))}</div>
  <p class="lead">${many?'Vocês estão no mesmo nível e respondem a mesma pergunta. Cada um responde sem falar em voz alta.':'Sua vez de responder.'} Checkpoints nos níveis 3, 6, 9 e 12.</p><button class="go big" id="ygo">Mostrar a pergunta</button></section>`+vScores();
 if(g.stage==='q'){const q=g.q,L=gl(g),html=`<div class="ch">${esc(lst(names))} · nível ${T} de 15 · valendo ${brl(PR[T])} · ${esc(q[0])}</div><div class="q" style="font-size:clamp(24px,3.6vw,44px)">${esc(q[1])}</div>`;
  const stops=L>0&&!g.rev?g.grp.map(i=>{const n=g.pl[i].n,lb=many?`${n} para e leva ${brl(PR[L])}`:`Parar e levar ${brl(PR[L])}`;return `<button class="ghost" data-ystop="${i}" data-confirm="${esc(lb)}?">${esc(lb)}</button>`}).join(''):'';
  return `<section class="pgrid"><div>${pyr(L,T,tags(g))}</div><div class="stage center">${html}
  ${many&&!g.rev?'<p class="stats">Cada um responde no papel, no celular pela Sala online ou baixinho pro mediador.</p>':''}
  ${g.rev?`<div class="a">${esc(q[2])}</div>${vMarks(g)}`:`<div class="row"><button class="go big" id="yrev">Mostrar resposta</button></div>`}
  <div class="row">${stops}${!g.rev&&g.grp.every(i=>g.pl[i].swap)?`<button class="ghost" id="yswap">Trocar pergunta${many?' (gasta a troca de todos)':' (1 vez)'}</button>`:''}</div>
  <p class="stats">Quem errar cai pro nível ${safe(L)}${safe(L)?' (checkpoint)':', o começo'}. Quem gastar o último erro sai com ${brl(PR[safe(L)])}.</p>
  ${NJ.sala?NJ.sala.widget({title:`Pirâmide · nível ${T}`,text:q[1]}):''}</div></section>`+vScores()}
 if(g.stage==='out'){const r=g.res,left=g.pl.some(x=>!x.done);
  const line=x=>x.k==='win'?`<b class="gold">${esc(x.n)}</b> chegou ao topo e leva ${brl(PR[15])}!`:x.k==='up'?`<b>${esc(x.n)}</b> acertou e sobe pro nível ${x.l}.`:x.k==='fall'?`<b>${esc(x.n)}</b> errou e ${x.l?`cai pro checkpoint do nível ${x.l}`:'volta pro começo'}. ${x.r===1?'Resta 1 erro.':`Restam ${x.r} erros.`}`:`<b>${esc(x.n)}</b> errou pela última vez e sai com ${brl(x.s)}.`;
  return `<section class="stage center"><div class="ch">${r.res.some(x=>x.k==='win')?'Topo da pirâmide!':r.res.some(x=>x.k==='wrong')?'Fim da linha pra alguém':'Teve gente que errou'}</div>
  <p class="lead">A resposta era <b class="gold">${esc(r.a)}</b>.</p><div class="lead" style="display:grid;gap:8px">${r.res.map(x=>`<div>${line(x)}</div>`).join('')}</div>
  <button class="go big" id="ynext" style="margin-top:18px">${left?'Continuar →':'Ver o resultado'}</button></section>`+vScores()}
 return '';
}
function vRules(){return `<section class="rules"><h1>Como jogar</h1><ol>
<li><b>Rodadas:</b> todo mundo começa no nível 1 e sobe junto. Em cada rodada, quem está no mesmo nível responde a mesma pergunta, ao mesmo tempo. Quem está em outro nível tem a sua vez na mesma rodada, com uma pergunta do seu nível, do nível mais baixo pro mais alto.</li>
<li><b>Responder junto:</b> quando mais de um responde a mesma pergunta, cada um escreve no papel, manda pelo celular na Sala online ou fala baixinho pro mediador.</li>
<li><b>Subir:</b> acertou, sobe um nível, do 1 (${brl(PR[1])}) ao 15 (${brl(PR[15])}).</li>
<li><b>Dificuldade:</b> os níveis 1 a 3 têm as perguntas mais fáceis e os 13 a 15 as mais difíceis.</li>
<li><b>Checkpoints:</b> os níveis 3, 6, 9 e 12 ficam salvos. Errou, cai pro último checkpoint que passou (ou volta pro começo) e continua jogando dali.</li>
<li><b>Erros:</b> antes de começar, vocês escolhem quantos erros cada um pode cometer (1, 2 ou 3). No último erro, o jogador sai e leva o valor do último checkpoint. Com 1 erro, errou, saiu.</li>
<li><b>Parar:</b> antes de ver a resposta, cada um pode parar e levar o valor do último nível que acertou.</li>
<li><b>Trocar:</b> cada jogador pode trocar uma pergunta na partida. Quando a pergunta é de mais de um jogador, a troca vale pra todos e gasta a de cada um, então só aparece se todos ainda tiverem.</li>
<li><b>Quem julga:</b> o mediador lê a pergunta, ouve as respostas, mostra a certa e marca quem acertou.</li>
<li><b>Fim:</b> quando todo mundo tiver errado, parado ou chegado ao topo, ganha quem levou mais.</li></ol></section>`}
function render(){navOn(VIEWS,Y.view);app.innerHTML=Y.view==='rules'?vRules():Y.g?vGame():vSetup();save()}

function start(){
 const names=Y.names.map(s=>s.trim()).filter(Boolean);if(!names.length){flash('Coloque pelo menos um nome');return}
 if(!cats().some(c=>!Y.off[c.id])){flash('Ligue pelo menos um assunto');return}
 NJ.roster.merge(names);
 Y.g={v:2,lives:Y.lives,pl:names.map(n=>({n,lvl:0,s:0,err:0,done:false,swap:true,how:''})),round:0,queue:[],grp:[],q:null,rev:false,mk:{},stage:'ready',res:null};Y.view='game';nextGroup();
}
/* Próximo grupo da rodada; quando a rodada acaba, junta de novo quem está em cada nível, do mais baixo pro mais alto */
function nextGroup(){
 const g=Y.g;g.grp=[];g.q=null;g.rev=false;g.mk={};g.res=null;
 while(g.queue.length&&!g.grp.length)g.grp=g.queue.shift().filter(i=>!g.pl[i].done);
 if(!g.grp.length){
  const a=g.pl.map((p,i)=>i).filter(i=>!g.pl[i].done);
  if(!a.length){g.stage='end';sOk();render();return}
  const lv=[...new Set(a.map(i=>g.pl[i].lvl))].sort((x,y)=>x-y);
  g.queue=lv.map(L=>a.filter(i=>g.pl[i].lvl===L));g.round++;g.grp=g.queue.shift();
 }
 g.stage='ready';render();
}
function stopP(i){const p=Y.g.pl[i];p.done=true;p.s=PR[p.lvl];p.how='stop'}
function ask(){const g=Y.g;g.q=pick(gl(g)+1);g.rev=false;g.mk={};if(!g.q){flash('Acabaram as perguntas desse nível');g.grp.forEach(stopP);nextGroup();return}g.stage='q';render()}
function apply(){
 const g=Y.g,res=[];
 g.grp.forEach(i=>{const p=g.pl[i];
  if(g.mk[i]){p.lvl++;if(p.lvl>=15){p.done=true;p.s=PR[15];p.how='win';res.push({n:p.n,k:'win',l:15})}else res.push({n:p.n,k:'up',l:p.lvl})}
  else{p.err++;if(p.err>=g.lives){p.done=true;p.s=PR[safe(p.lvl)];p.how='wrong';res.push({n:p.n,k:'wrong',l:p.lvl,s:p.s})}else{p.lvl=safe(p.lvl);res.push({n:p.n,k:'fall',l:p.lvl,r:g.lives-p.err})}}});
 if(res.every(x=>x.k==='up')){sOk();nextGroup();return}
 g.res={res,a:g.q[2]};g.stage='out';res.some(x=>x.k==='wrong')?sNo():sOk();render();
}
function onClick(e){
 const b=e.target.closest('button,a');if(!b)return;if(K.arm(b))return;
 const d=b.dataset,id=b.id,g=Y.g;
 if(d.v){Y.view=d.v;render();return}
 if(id==='nmadd'){Y.names.push('');render();$('yn'+(Y.names.length-1))?.focus();return}
 if(d.nmrm){Y.names.splice(+d.nmrm,1);render();return}
 if(id==='nmfill'){const ro=NJ.roster.get();if(!ro.length){flash('Coloque os nomes da galera na tela inicial');return}Y.names=ro.slice(0,10);render();return}
 if(d.ycat){if(Y.off[d.ycat])delete Y.off[d.ycat];else Y.off[d.ycat]=1;render();return}
 if(id==='yall'){Y.off={};render();return}
 if(id==='ygeral'){Y.off={};cats().forEach(c=>{if(!GERAIS.includes(c.id))Y.off[c.id]=1});render();return}
 if(d.ylv){Y.lives=+d.ylv;render();return}
 if(id==='ystart'){start();return}
 if(!g)return;
 if(id==='ygo'){ask();return}
 if(id==='yrev'){g.rev=true;beep(660,.15);render();return}
 if(id==='yok'||id==='yno'){g.mk[g.grp[0]]=id==='yok';apply();return}
 if(d.ymk){const [i,v]=d.ymk.split(':');if(g.grp.includes(+i)){g.mk[+i]=v==='1';render()}return}
 if(id==='yallok'){g.grp.forEach(i=>g.mk[i]=true);apply();return}
 if(id==='ycont'){if(g.grp.every(i=>typeof g.mk[i]==='boolean'))apply();else flash('Marque todo mundo');return}
 if(d.ystop!=null){const i=+d.ystop;if(!g.grp.includes(i))return;stopP(i);g.grp=g.grp.filter(x=>x!==i);delete g.mk[i];sOk();if(!g.grp.length)nextGroup();else render();return}
 if(id==='yswap'){g.grp.forEach(i=>g.pl[i].swap=false);ask();return}
 if(id==='ynext'){nextGroup();return}
 if(id==='yend'){g.pl.forEach(p=>{if(!p.done){p.done=true;p.s=PR[p.lvl];p.how='stop'}});g.stage='end';render();return}
 if(id==='ynew'||id==='ynew2'){Y.g=null;render();return}
 if(id==='yagain'){Y.names=g.pl.map(p=>p.n);start();return}
}
function onInput(e){const t=e.target;if(t.dataset.nm!=null){Y.names[+t.dataset.nm]=t.value;save()}}
function load(d){const s=d||K.store.get(KEY);Y.names=arr(s.names).length?s.names.map(String):['','',''];Y.off=obj(s.off);Y.lives=[1,2,3].includes(s.lives)?s.lives:2;Y.seen=obj(s.seen);Y.g=s.g&&s.g.v===2&&arr(s.g.pl).length&&arr(s.g.grp).length?s.g:null;Y.view=VIEWS.includes(s.view)?s.view:'game'}
NJ.reg('piramide',{title:'Pirâmide',nav:[['game','Jogo'],['rules','Como jogar']],load,snap:()=>JSON.parse(JSON.stringify(Y)),render,onClick,onInput,
 enter(){const ro=NJ.roster.get();if(!Y.g&&Y.names.every(x=>!x.trim())&&ro.length)Y.names=ro.slice(0,10)}});
}
