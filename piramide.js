/* Pirâmide: 15 níveis de perguntas, cada vez mais difíceis, com checkpoints nos níveis 3, 6, 9 e 12 */
{
const K=NJ.k,{$,esc,beep,sOk,sNo,flash,shuffle,arr,obj,navOn}=K,app=$('app');
const KEY='piramide-v1',VIEWS=['game','rules'];
const PR=[0,100,200,500,1000,2000,5000,10000,20000,50000,75000,100000,200000,300000,500000,1000000];
const CP=[3,6,9,12];
const brl=n=>'R$ '+n.toLocaleString('pt-BR');
const safe=l=>CP.filter(c=>c<=l).pop()||0;
const GERAIS=['geo','hist','cien','espaco','animais','anatomia','marcas','comida','mat','cine','mus','copa','tec','tvbr','med','capitais','livros','mito','port','brasil','olimp'];
let Y={view:'game',names:['','',''],off:{},seen:{},g:null};
const save=()=>K.store.set(KEY,Y);
const B=window.BANK||{cats:[]};
const cats=()=>B.cats;
function pick(L){
 const lv=Math.ceil(L/3),pool=cats().filter(c=>!Y.off[c.id]).flatMap(c=>c.q.filter(q=>q[0]===lv).map(q=>[c.n,q[1],q[2]]));
 const un=pool.filter(q=>!Y.seen[q[1]]),o=shuffle(un.length?un:pool)[0];if(o)Y.seen[o[1]]=1;return o||null;
}
function pyr(lvl,target){
 return `<div class="pyr" aria-label="Pirâmide de 15 níveis">${Array.from({length:15},(_,k)=>15-k).map(L=>`<div class="pl ${CP.includes(L)?'cp':''} ${L<=lvl?'done':''} ${L===target?'now':''}" style="width:${34+(15-L)*4.4}%"><span>${L}</span><b>${brl(PR[L])}</b></div>`).join('')}</div>`;
}
function vSetup(){
 return `<section class="setup"><h1>Pirâmide</h1><p class="lead">Cada jogador tenta subir os 15 níveis da pirâmide, com perguntas cada vez mais difíceis. Errou, cai pro último checkpoint (níveis 3, 6, 9 e 12). Dá pra parar a qualquer momento e levar o que já ganhou.</p>
 <h2>Jogadores</h2>${K.namesBox(Y.names,{pre:'yn',min:1,max:10,ph:'Jogador',fill:'Usar a galera da noite'})}
 <h2>Assuntos</h2><div class="catpick">${cats().map(c=>`<button class="chip ${Y.off[c.id]?'':'on'}" data-ycat="${esc(c.id)}" aria-pressed="${!Y.off[c.id]}">${esc(c.n)}</button>`).join('')}</div>
 <div class="row"><button class="ghost" id="yall">Todos</button><button class="ghost" id="ygeral">Só conhecimentos gerais</button></div>
 <button class="go big" id="ystart" style="margin-top:14px">Começar</button></section>`;
}
function vScores(){const g=Y.g;return `<section class="scores">${g.pl.map((p,i)=>`<div class="pod ${i===g.cur&&g.stage!=='end'?'pick':''}"><div class="pn" style="min-height:0">${esc(p.n)}</div><div class="ps" style="font-size:clamp(17px,2vw,24px)">${p.done?brl(p.s):'—'}</div></div>`).join('')}
 <div class="tools"><button class="ghost" id="yend" data-confirm="Encerrar a partida agora?">Encerrar partida</button><button class="ghost" id="ynew" data-confirm="Apagar esta partida?">Novo jogo</button></div></section>`}
function vGame(){
 const g=Y.g;
 if(g.stage==='end'){const rows=g.pl.map(p=>({n:p.n,s:p.s}));return `<section class="stage center">${K.champ(rows)}<div class="qlist" style="max-width:560px;margin:0 auto">${rows.slice().sort((a,b)=>b.s-a.s).map((p,k)=>`<div class="ql" style="grid-template-columns:2.4em minmax(0,1fr) auto"><span class="p" style="text-align:left">${k+1}º</span><span>${esc(p.n)}</span><span class="p">${brl(p.s)}</span></div>`).join('')}</div>
  <div class="row" style="margin-top:22px"><button class="go" id="yagain">Jogar de novo</button><button class="ghost" id="ynew2">Mudar a configuração</button></div></section>`}
 const p=g.pl[g.cur],T=g.lvl+1;
 if(g.stage==='ready')return `<section class="stage center"><div class="ch">Vez de</div><div class="big">${esc(p.n)}</div><p class="lead">Suba o máximo que conseguir. Checkpoints nos níveis 3, 6, 9 e 12.</p><button class="go big" id="ygo">Começar a subir</button></section>`+vScores();
 if(g.stage==='q'){const q=g.q,html=`<div class="ch">${esc(p.n)} · nível ${T} de 15 · valendo ${brl(PR[T])} · ${esc(q[0])}</div><div class="q" style="font-size:clamp(24px,3.6vw,44px)">${esc(q[1])}</div>`;
  return `<section class="pgrid"><div>${pyr(g.lvl,T)}</div><div class="stage center">${html}
  ${g.rev?`<div class="a">${esc(q[2])}</div><div class="row"><button class="ok" id="yok">Acertou</button><button class="no" id="yno">Errou</button></div>`:`<div class="row"><button class="go big" id="yrev">Mostrar resposta</button></div>`}
  <div class="row">${g.lvl>0&&!g.rev?`<button class="ghost" id="ystop" data-confirm="Parar e levar ${brl(PR[g.lvl])}?">Parar e levar ${brl(PR[g.lvl])}</button>`:''}${g.swap&&!g.rev?'<button class="ghost" id="yswap">Trocar pergunta (1 vez)</button>':''}</div>
  <p class="stats">Se errar agora, fica com ${brl(PR[safe(g.lvl)])}.</p>
  ${NJ.sala?NJ.sala.widget({title:`Pirâmide · nível ${T}`,text:q[1]}):''}</div></section>`+vScores()}
 if(g.stage==='out'){const r=g.res;return `<section class="stage center"><div class="ch">${r.k==='win'?'Topo da pirâmide!':r.k==='stop'?'Parou na hora certa?':'Errou!'}</div><div class="big">${esc(p.n)} leva ${brl(p.s)}</div>
  ${r.k==='wrong'?`<p class="lead">A resposta era <b class="gold">${esc(r.a)}</b>. ${safe(r.l)?`Caiu pro checkpoint do nível ${safe(r.l)}.`:'Não tinha chegado em nenhum checkpoint.'}</p>`:''}
  ${pyr(r.l,0)}<button class="go big" id="ynext" style="margin-top:14px">${g.pl.some(x=>!x.done)?'Próximo jogador →':'Ver o resultado'}</button></section>`}
 return '';
}
function vRules(){return `<section class="rules"><h1>Como jogar</h1><ol>
<li><b>Subir:</b> cada jogador, na sua vez, responde perguntas em sequência. Cada acerto sobe um nível, do 1 (${brl(PR[1])}) ao 15 (${brl(PR[15])}).</li>
<li><b>Dificuldade:</b> os níveis 1 a 3 têm as perguntas mais fáceis e os 13 a 15 as mais difíceis.</li>
<li><b>Checkpoints:</b> os níveis 3, 6, 9 e 12 ficam salvos. Errou, você leva o valor do último checkpoint que passou.</li>
<li><b>Parar:</b> antes de ver a resposta, dá pra parar e levar o valor do último nível que acertou.</li>
<li><b>Trocar:</b> cada jogador pode trocar uma pergunta por vez que sobe.</li>
<li><b>Quem julga:</b> o mediador lê a pergunta, ouve a resposta e mostra a certa. Na Sala online, dá pra mandar a pergunta pros celulares e receber a resposta por escrito.</li>
<li><b>Fim:</b> depois que todo mundo subiu, ganha quem levou mais.</li></ol></section>`}
function render(){navOn(VIEWS,Y.view);app.innerHTML=Y.view==='rules'?vRules():Y.g?vGame():vSetup();save()}

function start(){
 const names=Y.names.map(s=>s.trim()).filter(Boolean);if(!names.length){flash('Coloque pelo menos um nome');return}
 if(!cats().some(c=>!Y.off[c.id])){flash('Ligue pelo menos um assunto');return}
 NJ.roster.merge(names);Y.g={pl:names.map(n=>({n,s:0,done:false})),cur:0,lvl:0,q:null,rev:false,swap:true,stage:'ready',res:null};Y.view='game';render();
}
function ask(){const g=Y.g;g.q=pick(g.lvl+1);g.rev=false;if(!g.q){flash('Acabaram as perguntas desse nível');finish('stop');return}g.stage='q';render()}
function finish(k,a){const g=Y.g,p=g.pl[g.cur];p.s=k==='wrong'?PR[safe(g.lvl)]:PR[g.lvl];p.done=true;g.res={k,l:g.lvl,a:a||''};g.stage='out';k==='wrong'?sNo():sOk();render()}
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
 if(id==='ystart'){start();return}
 if(!g)return;
 if(id==='ygo'){g.lvl=0;g.swap=true;ask();return}
 if(id==='yrev'){g.rev=true;beep(660,.15);render();return}
 if(id==='yok'){g.lvl++;if(g.lvl>=15){finish('win');return}sOk();ask();return}
 if(id==='yno'){finish('wrong',g.q[2]);return}
 if(id==='ystop'){finish('stop');return}
 if(id==='yswap'){g.swap=false;ask();return}
 if(id==='ynext'){const n=g.pl.findIndex(x=>!x.done);if(n<0){g.stage='end';render();return}g.cur=n;g.lvl=0;g.stage='ready';render();return}
 if(id==='yend'){g.stage='end';render();return}
 if(id==='ynew'||id==='ynew2'){Y.g=null;render();return}
 if(id==='yagain'){Y.names=g.pl.map(p=>p.n);start();return}
}
function onInput(e){const t=e.target;if(t.dataset.nm!=null){Y.names[+t.dataset.nm]=t.value;save()}}
function load(d){const s=d||K.store.get(KEY);Y.names=arr(s.names).length?s.names.map(String):['','',''];Y.off=obj(s.off);Y.seen=obj(s.seen);Y.g=s.g&&arr(s.g.pl).length?s.g:null;Y.view=VIEWS.includes(s.view)?s.view:'game'}
NJ.reg('piramide',{title:'Pirâmide',nav:[['game','Jogo'],['rules','Como jogar']],load,snap:()=>JSON.parse(JSON.stringify(Y)),render,onClick,onInput,
 enter(){const ro=NJ.roster.get();if(!Y.g&&Y.names.every(x=>!x.trim())&&ro.length)Y.names=ro.slice(0,10)}});
}
