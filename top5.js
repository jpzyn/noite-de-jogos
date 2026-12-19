/* Meu Top 5: uma pessoa ranqueia 5 coisas em segredo, o resto tenta adivinhar a ordem */
{
const $=id=>document.getElementById(id),app=$('app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='meu-top5-v1';
const BASE=window.TOP5||[];
const arr=x=>Array.isArray(x)?x:[];
let Q={view:'game',names:['','',''],voltas:1,seen:{},custom:'',g:null};
const snap=()=>JSON.parse(JSON.stringify(Q));
function save(){try{localStorage.setItem(KEY,JSON.stringify(Q))}catch(e){}}

let ac;
function beep(f,d,type,when){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const t=ac.currentTime+(when||0),o=ac.createOscillator(),g=ac.createGain();o.type=type||'triangle';o.frequency.value=f;g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d+.05)}catch(e){}}
let toastT;
function flash(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2800)}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const customItems=()=>Q.custom.split('\n').map(s=>s.trim()).filter(Boolean);
const pool=()=>[...new Set(customItems().concat(BASE))];
function draw(n,except){
 const ex=new Set(except||[]),all=pool().filter(x=>!ex.has(x));
 const un=shuffle(all.filter(x=>!Q.seen[x])),se=shuffle(all.filter(x=>Q.seen[x]));
 const out=un.concat(se).slice(0,n);out.forEach(x=>Q.seen[x]=1);return out;
}
const POS=['mais amo','','','','mais odeio'];

/* ---------- telas ---------- */
function vSetup(){
 const p=pool(),nov=p.filter(x=>!Q.seen[x]).length;
 return `<section class="setup"><h1>Meu Top 5</h1><p class="lead">A cada rodada, uma pessoa recebe 5 cartas e monta em segredo o ranking dela, do que mais ama ao que mais odeia. Os outros tentam adivinhar a ordem. Quem conhece melhor a galera ganha.</p>
 <h2>Quem joga</h2>
 <div class="names">${Q.names.map((n,i)=>`<div class="nm"><input id="tq${i}" data-tq="${i}" value="${esc(n)}" placeholder="Jogador ${i+1}" maxlength="24" aria-label="Nome do jogador ${i+1}">${Q.names.length>3?`<button class="x" data-tqrm="${i}" aria-label="Remover jogador ${i+1}">×</button>`:''}</div>`).join('')}</div>
 ${Q.names.length<10?'<button class="ghost" id="tqadd">+ Jogador</button>':''}
 <h2>Quantas voltas</h2><p class="stats" style="margin:0 0 8px">Em cada volta, todo mundo ranqueia uma vez.</p>
 <div class="row">${[1,2,3].map(v=>`<button class="chip ${Q.voltas===v?'on':''}" data-volta="${v}">${v} ${v>1?'voltas':'volta'}</button>`).join('')}</div>
 <p class="stats"><b>${nov}</b> de ${p.length} cartas ainda não saíram.</p>
 <button class="go big" id="tstart" style="margin-top:14px">Começar</button>
 <div class="row" style="margin-top:18px"><button class="ghost" id="tclear" data-confirm="Liberar todas as cartas de novo?">Zerar cartas já usadas</button></div></section>`;
}
function vScores(){
 const g=Q.g;
 return `<section class="scores">${g.pl.map((p,i)=>`<div class="pod ${i===g.order[g.k]&&g.stage!=='end'?'pick':''}"><div class="pn" style="min-height:0">${esc(p.n)}</div><div class="ps">${p.s}</div></div>`).join('')}
 <div class="tools"><button class="ghost" id="tend" data-confirm="Encerrar o jogo agora?">Encerrar jogo</button><button class="ghost" id="tnew" data-confirm="Apagar este jogo?">Novo jogo</button></div></section>`;
}
function picker(title,sub,done){
 const g=Q.g,c=g.cur;
 return `<section class="stage center"><div class="ch">${sub}</div><div class="big" style="font-size:clamp(26px,4vw,44px)">${title}</div>
 <p>Toque na ordem: primeiro o que <b>mais ama</b>, por último o que <b>mais odeia</b>.</p>
 <div class="t5">${g.items.map((it,i)=>{const k=c.indexOf(i);return `<button class="${k>=0?'on':''}" data-tp5="${i}"><span class="bd">${k>=0?k+1:''}</span><span>${esc(it)}</span>${k>=0&&POS[k]?`<small style="margin-left:auto;font-weight:600;opacity:.7">${POS[k]}</small>`:''}</button>`}).join('')}</div>
 <div class="row"><button class="ghost" id="tclr">Limpar</button>${done}</div></section>`;
}
function vGame(){
 const g=Q.g,R=g.pl[g.order[g.k]],head=`Rodada ${g.k+1} de ${g.order.length}`;
 if(g.stage==='deal')return `<section class="stage center"><div class="ch">${head}</div>${NJ.sala?NJ.sala.widget({title:'Meu Top 5 · ranking de '+R.n,text:g.items.map((it,i)=>(i+1)+'. '+it).join('\n')}):''}<div class="big">${esc(R.n)} ranqueia</div>
 <p class="lead">Essas são as 5 cartas da rodada. Não gostou de alguma? Dá pra trocar antes de começar.</p>
 <div class="t5">${g.items.map((it,i)=>`<div class="it"><span class="bd">${i+1}</span><span>${esc(it)}</span><button class="sw" data-tswap="${i}" aria-label="Trocar ${esc(it)}">Trocar</button></div>`).join('')}</div>
 <p>Agora só ${esc(R.n)} olha a tela.</p><button class="go big" id="trank">Sou ${esc(R.n)}, vou ranquear</button></section>`+vScores();
 if(g.stage==='rank')return picker(`Ranking de ${esc(R.n)}`,`${head} · só ${esc(R.n)} olha`,`<button class="go" id="tsave" ${g.cur.length===5?'':'disabled'}>Guardar ranking</button>`);
 if(g.stage==='pass'){const n=g.pl[g.gq[0]].n;return `<section class="stage center">${NJ.sala?NJ.sala.widget({title:'Meu Top 5 · ranking de '+R.n,text:g.items.map((it,i)=>(i+1)+'. '+it).join('\n')}):''}<div class="ch">${head} · palpites</div><div class="big">Vez de ${esc(n)} chutar</div><p class="lead">Ranking de ${esc(R.n)} guardado. Cada um chuta a ordem sem os outros verem. Faltam ${g.gq.length} ${g.gq.length>1?'pessoas':'pessoa'}.</p><div class="row"><button class="go big" id="tme">Sou ${esc(n)}, mostrar</button><button class="ghost" id="tskipg">${esc(n)} não vai chutar</button></div></section>`+vScores()}
 if(g.stage==='guess'){const n=g.pl[g.gq[0]].n;return picker(`Como ${esc(R.n)} ranqueou?`,`${head} · palpite de ${esc(n)}`,`<button class="go" id="tgsave" ${g.cur.length===5?'':'disabled'}>Guardar palpite</button>`)}
 if(g.stage==='reveal'){
  const shown=g.rank.map((it,pos)=>({it,pos})).filter(x=>x.pos>=5-g.rev).reverse();
  const next=5-g.rev;
  return `<section class="stage center"><div class="ch">${head} · ranking de ${esc(R.n)}</div>
  <div class="qlist" style="max-width:620px;margin:0 auto">${g.rank.map((it,pos)=>{const vis=pos>=5-g.rev;const who=Object.entries(g.guesses).filter(([pi,o])=>o[pos]===it).map(([pi])=>g.pl[pi].n);return `<div class="rv"><span class="p">${pos+1}º</span><span>${vis?`<b>${esc(g.items[it])}</b>${who.length?`<small>${who.map(esc).join(', ')} ${who.length>1?'acertaram':'acertou'}</small>`:'<small style="color:var(--mute)">ninguém acertou</small>'}`:'<span style="color:var(--mute)">?</span>'}</span></div>`}).join('')}</div>
  <div class="row" style="margin-top:14px">${g.rev<5?`<button class="go big" id="trev">Revelar o ${next}º lugar</button>`:`<button class="go big" id="tscore">Ver pontos da rodada</button>`}</div></section>`+vScores();
 }
 if(g.stage==='score'){
  const rows=Object.entries(g.res);
  return `<section class="stage center"><div class="ch">${head} · pontos</div><div class="big">Quem conhece ${esc(R.n)}?</div>
  <div class="qlist" style="max-width:560px;margin:0 auto">${rows.length?rows.sort((a,b)=>b[1].p-a[1].p).map(([pi,r])=>`<div class="ql" style="grid-template-columns:minmax(0,1fr) auto auto"><span>${esc(g.pl[pi].n)}</span><em>${r.h} de 5${r.h===5?' · em cheio!':''}</em><span class="p">+${r.p}</span></div>`).join(''):'<p>Ninguém chutou nessa rodada.</p>'}
  <div class="ql" style="grid-template-columns:minmax(0,1fr) auto auto"><span>${esc(R.n)} (ranqueou)</span><em>bônus por ser previsível</em><span class="p">+${g.rb}</span></div></div>
  <div class="row" style="margin-top:16px"><button class="go big" id="tnext">${g.k+1<g.order.length?'Próxima rodada':'Ver o resultado final'} →</button></div></section>`+vScores();
 }
 const rank=g.pl.slice().sort((a,b)=>b.s-a.s),know=g.pl.slice().sort((a,b)=>b.h-a.h);
 return `<section class="stage center"><div class="ch">Quem mais conhece a galera</div><div class="champ">${esc(rank[0].n)}</div>
 <div class="qlist" style="max-width:520px;margin:0 auto">${rank.map((p,k)=>`<div class="ql" style="grid-template-columns:2em minmax(0,1fr) auto"><span class="p" style="text-align:left">${k+1}º</span><span>${esc(p.n)}</span><span class="p">${p.s}</span></div>`).join('')}</div>
 <p class="stats">Mais acertos de posição: <b>${esc(know[0].n)}</b> (${know[0].h}).</p>
 <div class="row" style="margin-top:22px"><button class="go" id="tagain">Jogar de novo com a mesma galera</button><button class="ghost" id="tnew2">Mudar jogadores</button></div></section>`;
}
function vCards(){
 return `<section><div class="bar"><h1>Cartas da galera</h1></div><p class="lead" style="margin:0;text-align:left">O jogo já vem com ${BASE.length} cartas. Escreva as suas, uma por linha: pessoas, lugares, rolês e manias de vocês. Elas entram no sorteio junto com as outras.</p>
 <textarea id="tcustom" rows="12" style="margin-top:14px;max-width:700px" placeholder="Ex.: Churrasco na casa do Pedro&#10;Áudio do grupo às 3 da manhã&#10;Viagem pra praia de 2026">${esc(Q.custom)}</textarea>
 <p class="stats">${customItems().length} cartas da galera.</p><p class="note">Tudo é salvo enquanto você digita.</p></section>`;
}
function vRules(){return `<section class="rules"><h1>Como jogar</h1><ol>
<li><b>Cartas:</b> a cada rodada, uma pessoa (quem ranqueia) recebe 5 cartas com coisas do dia a dia. Dá pra trocar as que não gostar antes de começar.</li>
<li><b>Ranking secreto:</b> só quem ranqueia olha a tela e toca nas cartas em ordem: primeiro o que mais ama, por último o que mais odeia.</li>
<li><b>Palpites:</b> a tela passa de mão em mão. Cada um toca na ordem que acha que a pessoa escolheu, sem os outros verem.</li>
<li><b>Revelação:</b> o ranking aparece do 5º pro 1º lugar, mostrando quem acertou cada posição.</li>
<li><b>Pontos:</b> 1 ponto por posição certa e mais 2 se acertar as 5. Quem ranqueou ganha 1 ponto pra cada pessoa que acertou 3 ou mais.</li>
<li><b>Fim:</b> depois que todo mundo ranqueou (1, 2 ou 3 voltas), ganha quem tiver mais pontos.</li>
</ol></section>`}

function render(){
 ['game','cards','rules'].forEach(v=>$('nav-'+v)?.classList.toggle('on',Q.view===v));
 app.innerHTML=Q.view==='cards'?vCards():Q.view==='rules'?vRules():Q.g?vGame():vSetup();
 save();
}

/* ---------- ações ---------- */
function deal(){const g=Q.g;g.items=draw(5);g.rank=[];g.cur=[];g.guesses={};g.gq=[];g.rev=0;g.res={};g.rb=0;g.stage='deal'}
function start(){
 const names=Q.names.map(s=>s.trim()).filter(Boolean);
 if(names.length<2){flash('Coloque pelo menos 2 jogadores (o ideal é 3 ou mais)');return}
 if(pool().length<5){flash('Faltam cartas');return}
 NJ.roster.merge(names);
 const order=[];for(let v=0;v<Q.voltas;v++)names.forEach((_,i)=>order.push(i));
 Q.g={pl:names.map(n=>({n,s:0,h:0})),order,k:0};deal();Q.view='game';render();
}
function score(){
 const g=Q.g,R=g.order[g.k];g.res={};g.rb=0;
 Object.entries(g.guesses).forEach(([pi,o])=>{const h=o.filter((x,pos)=>x===g.rank[pos]).length,p=h+(h===5?2:0);g.res[pi]={h,p};g.pl[pi].s+=p;g.pl[pi].h+=h;if(h>=3)g.rb++});
 g.pl[R].s+=g.rb;
}
function onClick(e){
 const b=e.target.closest('button,a');if(!b)return;
 if(b.dataset.confirm&&!b.dataset.armed){b.dataset.armed=1;const old=b.textContent;b.textContent=b.dataset.confirm+' Toque de novo';setTimeout(()=>{if(b.isConnected){delete b.dataset.armed;b.textContent=old}},3000);return}
 const d=b.dataset,id=b.id,g=Q.g;
 if(d.v){Q.view=d.v;render();return}
 if(id==='tqadd'){Q.names.push('');render();$('tq'+(Q.names.length-1))?.focus();return}
 if(d.tqrm){Q.names.splice(+d.tqrm,1);render();return}
 if(d.volta){Q.voltas=+d.volta;render();return}
 if(id==='tclear'){Q.seen={};render();flash('Todas as cartas liberadas');return}
 if(id==='tstart'){start();return}
 if(!g)return;
 if(d.tswap!=null){const i=+d.tswap,n=draw(1,g.items);if(!n.length){flash('Não tem outra carta');return}g.items[i]=n[0];render();return}
 if(id==='trank'){g.cur=[];g.stage='rank';render();return}
 if(d.tp5!=null){const i=+d.tp5,k=g.cur.indexOf(i);if(k>=0)g.cur.splice(k,1);else if(g.cur.length<5)g.cur.push(i);beep(700+g.cur.length*80,.06);render();return}
 if(id==='tclr'){g.cur=[];render();return}
 if(id==='tsave'){g.rank=g.cur.slice();g.cur=[];const R=g.order[g.k];g.gq=g.pl.map((_,i)=>i).filter(i=>i!==R);g.stage=g.gq.length?'pass':'reveal';render();return}
 if(id==='tme'){g.cur=[];g.stage='guess';render();return}
 if(id==='tskipg'){g.gq.shift();g.stage=g.gq.length?'pass':'reveal';render();return}
 if(id==='tgsave'){g.guesses[g.gq.shift()]=g.cur.slice();g.cur=[];g.stage=g.gq.length?'pass':'reveal';if(g.stage==='reveal')beep(880,.2);render();return}
 if(id==='trev'){g.rev++;beep(500+g.rev*120,.18);if(g.rev===5)score();render();return}
 if(id==='tscore'){g.stage='score';render();return}
 if(id==='tnext'){g.k++;if(g.k>=g.order.length){g.stage='end';beep(990,.4)}else deal();render();return}
 if(id==='tend'){g.stage='end';render();return}
 if(id==='tnew'||id==='tnew2'){Q.g=null;render();return}
 if(id==='tagain'){Q.names=g.pl.map(p=>p.n);start();return}
}
function onInput(e){
 const t=e.target,d=t.dataset;
 if(d.tq!=null){Q.names[+d.tq]=t.value;save();return}
 if(t.id==='tcustom'){Q.custom=t.value;save()}
}
function load(d){
 let src=d;if(!src){try{src=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){src={}}}
 Q.names=arr(src.names).length>=3?src.names.map(String):['','',''];
 Q.voltas=[1,2,3].includes(src.voltas)?src.voltas:1;
 Q.seen=src.seen&&typeof src.seen==='object'?src.seen:{};Q.custom=String(src.custom??'');
 Q.g=src.g&&arr(src.g.pl).length&&arr(src.g.items).length===5?src.g:null;
 Q.view=['game','cards','rules'].includes(src.view)?src.view:'game';
}
NJ.reg('top5',{title:'Meu Top 5',nav:[['game','Jogo'],['cards','Cartas da galera'],['rules','Como jogar']],load,snap,render,onClick,onInput,
 enter(){const ro=NJ.roster.get();if(!Q.g&&ro.length>=2&&Q.names.every(x=>!x.trim())){Q.names=ro.slice(0,10);while(Q.names.length<3)Q.names.push('')}}});
}
