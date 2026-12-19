/* Base comum dos jogos novos: utilidades e o motor dos jogos de cartas com placar */
{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let ac;
function beep(f,d,type,when){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const t=ac.currentTime+(when||0),o=ac.createOscillator(),g=ac.createGain();o.type=type||'triangle';o.frequency.value=f;g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d+.05)}catch(e){}}
const sOk=()=>{beep(660,.1);beep(990,.2,'triangle',.1)},sNo=()=>beep(150,.45,'sawtooth'),sTick=()=>beep(1200,.06,'square');
let tt;
function flash(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,2800)}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/^(o|a|os|as|the) /,'');
function grams(s){s=s.replace(/ /g,'');const o=[];for(let i=0;i<s.length-1;i++)o.push(s.slice(i,i+2));return o}
function sim(a,b){a=norm(a);b=norm(b);if(!a||!b)return 0;if(a===b)return 1;if(Math.min(a.length,b.length)>=4&&(a.includes(b)||b.includes(a)))return .9;const x=grams(a),y=grams(b);if(!x.length||!y.length)return 0;const m=new Map();y.forEach(g=>m.set(g,(m.get(g)||0)+1));let h=0;x.forEach(g=>{const c=m.get(g);if(c){h++;m.set(g,c-1)}});return 2*h/(x.length+y.length)}
function scramble(w){const parts=String(w).toUpperCase().split(' ');const s=()=>parts.map(p=>p.length<2?p:shuffle([...p]).join('')).join(' ');let out=s(),k=0;while(norm(out)===norm(w)&&k++<30)out=s();return out}
function arm(b){if(!b.dataset.confirm||b.dataset.armed)return false;b.dataset.armed=1;const old=b.textContent;b.textContent=b.dataset.confirm+' Toque de novo';setTimeout(()=>{if(b.isConnected){delete b.dataset.armed;b.textContent=old}},3000);return true}
const store={get(k){try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return {}}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const arr=x=>Array.isArray(x)?x:[];
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const navOn=(views,cur)=>views.forEach(v=>$('nav-'+v)?.classList.toggle('on',cur===v));
const people=s=>String(s||'').split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean);
function pairs(names){const r=shuffle(names),o=[];for(let i=0;i<r.length;i+=2)o.push(r[i+1]?r[i]+' e '+r[i+1]:r[i]);return o}
const splitPair=s=>{const p=String(s).split(/\s+e\s+|\s*&\s*|\s*,\s*|\s*\/\s*/).map(x=>x.trim()).filter(Boolean);return [p[0]||'',p[1]||'']};
function rank(rows,suf){const r=rows.slice().sort((a,b)=>b.s-a.s);return `<div class="qlist" style="max-width:560px;margin:0 auto">${r.map((p,k)=>`<div class="ql" style="grid-template-columns:2.4em minmax(0,1fr) auto"><span class="p" style="text-align:left">${k+1}º</span><span>${esc(p.n)}</span><span class="p">${p.s}${suf||''}</span></div>`).join('')}</div>`}
function champ(rows,lab){const r=rows.slice().sort((a,b)=>b.s-a.s);if(!r.length)return '';const top=r.filter(p=>p.s===r[0].s);return `<div class="ch">${top.length>1?'Empate!':esc(lab||'Campeão')}</div><div class="champ">${top.map(p=>esc(p.n)).join(' e ')}</div>`}
function namesBox(names,o){return `<div class="names">${names.map((n,i)=>`<div class="nm"><input id="${o.pre}${i}" data-nm="${i}" value="${esc(n)}" placeholder="${esc(o.ph)} ${i+1}" maxlength="48" aria-label="${esc(o.ph)} ${i+1}">${names.length>o.min?`<button class="x" data-nmrm="${i}" aria-label="Remover ${esc(o.ph)} ${i+1}">×</button>`:''}</div>`).join('')}</div>
 <div class="row">${names.length<o.max?`<button class="ghost" id="nmadd">+ ${esc(o.ph)}</button>`:''}${o.fill?`<button class="ghost" id="nmfill">${esc(o.fill)}</button>`:''}</div>`}
/* times: editor e sorteio, usados por mais de um jogo */
function teamsBox(teams,max){return `<div class="teams">${teams.map((t,i)=>`<div class="ecat"><input class="ecn" id="tn${i}" data-tn="${i}" value="${esc(t.n)}" maxlength="24" aria-label="Nome do time ${i+1}"><textarea id="tp${i}" data-tp="${i}" rows="3" placeholder="Jogadores, um por linha ou separados por vírgula" aria-label="Jogadores do time ${i+1}">${esc(t.p)}</textarea>${teams.length>2?`<button class="x" data-trm="${i}">Remover time</button>`:''}</div>`).join('')}</div>
 <div class="row">${teams.length<max?'<button class="ghost" id="tadd">+ Time</button>':''}<button class="ghost" id="tdraw">Sortear times com a galera da noite</button></div>`}
function teamsClick(b,teams){const d=b.dataset;
 if(b.id==='tadd'){teams.push({n:'Time '+(teams.length+1),p:''});return true}
 if(d.trm){teams.splice(+d.trm,1);return true}
 if(b.id==='tdraw'){const ro=shuffle(NJ.roster.get());if(ro.length<2){flash('Coloque os nomes da galera na tela inicial');return false}teams.forEach(t=>t.p='');ro.forEach((n,i)=>{const t=teams[i%teams.length];t.p+=(t.p?'\n':'')+n});flash('Times sorteados');return true}
 return false}
function teamsInput(t,teams){const d=t.dataset;if(d.tn!=null){teams[+d.tn].n=t.value;return true}if(d.tp!=null){teams[+d.tp].p=t.value;return true}return false}
const teamsLoad=x=>arr(x).length>=2?x.slice(0,4).map(t=>({n:String(t?.n??''),p:String(t?.p??'')})):[{n:'Time 1',p:''},{n:'Time 2',p:''}];
NJ.k={$,esc,beep,sOk,sNo,sTick,flash,shuffle,norm,sim,scramble,arm,store,arr,obj,navOn,people,pairs,splitPair,rank,champ,namesBox,teamsBox,teamsClick,teamsInput,teamsLoad};

/* Motor dos jogos em que alguém lê a carta e o resto grita a resposta */
NJ.quiz=function(c){
 const KEY=c.key,ID=c.id,app=$('app');
 const def=()=>({view:'game',unit:c.units[0],names:['','',''],count:c.counts[1],off:{},seen:{},custom:'',free:!!c.freeDefault,g:null});
 let S=def();
 const views=['game',...(c.custom?['cards']:[]),'rules'];
 const save=()=>store.set(KEY,S);
 const isFree=()=>!!(c.free&&S.free);
 const cus=()=>c.custom?S.custom.split('\n').map(l=>l.trim()).filter(Boolean).map(c.custom.parse).filter(Boolean):[];
 const cats=()=>{const b=c.cats(),cu=cus();return cu.length?b.concat([{id:'galera',n:'Da galera',items:cu}]):b};
 const pool=()=>cats().filter(t=>!S.off[t.id]).flatMap(t=>t.items);
 const deck=()=>{const p=pool(),un=p.filter(x=>!S.seen[c.keyOf(x)]),se=p.filter(x=>S.seen[c.keyOf(x)]);return shuffle(un).concat(shuffle(se))};
 const uname=()=>S.unit==='duplas'?'Dupla':'Jogador';
 function fill(){const ro=NJ.roster.get();if(ro.length<2){flash('Coloque os nomes da galera na tela inicial');return false}S.names=S.unit==='duplas'?pairs(ro):ro.slice(0,12);while(S.names.length<2)S.names.push('');return true}
 function vSetup(){
  const p=pool(),nov=p.filter(x=>!S.seen[c.keyOf(x)]).length,cs=cats();
  return `<section class="setup"><h1>${esc(c.title)}</h1><p class="lead">${c.lead}</p>
  ${c.free?`<h2>Modo</h2><div class="row"><button class="chip ${S.free?'on':''}" data-free="1">${esc(c.free[0])}</button><button class="chip ${S.free?'':'on'}" data-free="0">${esc(c.free[1])}</button></div>`:''}
  ${isFree()?'':`${c.units.length>1?`<h2>Como jogar</h2><div class="row">${c.units.map(u=>`<button class="chip ${S.unit===u?'on':''}" data-unit="${u}">${u==='duplas'?'Em duplas':'Cada um por si'}</button>`).join('')}</div>`:''}
  <h2>${S.unit==='duplas'?'Duplas':'Jogadores'}</h2>${S.unit==='duplas'?'<p class="stats" style="margin:0 0 8px">Escreva cada dupla assim: Ana e Beto.</p>':''}
  ${namesBox(S.names,{pre:'qn',min:1,max:12,ph:uname(),fill:S.unit==='duplas'?'Formar duplas com a galera da noite':'Usar a galera da noite'})}`}
  <h2>Quantas cartas</h2><div class="row">${c.counts.map(n=>`<button class="chip ${S.count===n?'on':''}" data-count="${n}">${n}</button>`).join('')}</div>
  ${cs.length>1?`<h2>${esc(c.catLabel||'Temas')}</h2><div class="catpick">${cs.map(t=>`<button class="chip ${S.off[t.id]?'':'on'}" data-qcat="${esc(t.id)}" aria-pressed="${!S.off[t.id]}">${esc(t.n)}<small>${t.items.length}</small></button>`).join('')}</div><div class="row"><button class="ghost" id="qall">Todos</button><button class="ghost" id="qnone">Nenhum</button></div>`:''}
  <p class="stats"><b>${p.length}</b> cartas ligadas, <b>${nov}</b> ainda não saíram.</p>
  <button class="go big" id="qstart" style="margin-top:14px">Começar</button>
  <div class="row" style="margin-top:18px"><button class="ghost" id="qclear" data-confirm="Liberar todas as cartas de novo?">Zerar cartas já usadas</button></div></section>`;
 }
 function vScores(){const g=S.g;return `<section class="scores">${g.parts.map((p,i)=>`<div class="pod"><div class="pn" style="min-height:0">${esc(p.n)}</div><div class="ps ${p.s<0?'neg':''}">${p.s}</div><div class="adj"><button data-adj="${i}:-1" aria-label="Tirar 1 ponto de ${esc(p.n)}">−1</button><button data-adj="${i}:1" aria-label="Dar 1 ponto pra ${esc(p.n)}">+1</button></div></div>`).join('')}<div class="tools"><button class="ghost" id="qend" data-confirm="Encerrar a partida agora?">Encerrar partida</button><button class="ghost" id="qnew" data-confirm="Apagar esta partida?">Novo jogo</button></div></section>`}
 function vGame(){
  const g=S.g;
  if(g.end)return `<section class="stage center">${g.free?`<div class="big">Fim das cartas!</div><p class="lead">Foram ${g.i} cartas.</p>`:champ(g.parts)+rank(g.parts)}<div class="row" style="margin-top:22px"><button class="go" id="qagain">Jogar de novo</button><button class="ghost" id="qnew2">Mudar a configuração</button></div></section>`;
  const it=g.deck[g.i],max=c.steps(it),pts=g.free?0:c.pts(it,g.step);
  return `<section class="stage center"><div class="ch">Carta ${g.i+1} de ${g.deck.length}</div>
  ${c.card(it,g.step,g.rev,g.x)}
  <div class="row">${g.step<max?`<button class="go" id="qstep">${esc(c.stepLabel(it,g.step))}</button>`:''}${!g.rev&&c.answer!==false?'<button class="ghost" id="qrev">Mostrar resposta</button>':''}</div>
  ${NJ.sala?NJ.sala.widget(c.ctx?c.ctx(it,g.step,g.x):{title:c.title,text:NJ.sala.plain(c.card(it,g.step,false,g.x))}):''}
  ${g.free?'':`<p class="stats">${esc(c.awardLabel||'Quem acertou? Toque no nome.')} Agora vale <b>${pts} ${pts===1?'ponto':'pontos'}</b>.</p>
  <div class="who">${g.parts.map((p,i)=>`<button class="chip ${g.aw[i]!=null?'on':''}" data-aw="${i}" aria-pressed="${g.aw[i]!=null}">${esc(p.n)}${g.aw[i]!=null?` <small>+${g.aw[i]}</small>`:''}</button>`).join('')}</div>`}
  <div class="row" style="margin-top:16px"><button class="go big" id="qnext">${g.i+1<g.deck.length?'Próxima carta →':'Ver resultado'}</button></div></section>
  ${g.free?'<div class="row"><button class="ghost" id="qend" data-confirm="Encerrar agora?">Encerrar</button></div>':vScores()}`;
 }
 function vCards(){return `<section><div class="bar"><h1>Cartas da galera</h1></div><p class="lead" style="margin:0;text-align:left">${esc(c.custom.help)}</p>
  <textarea id="qcustom" rows="12" style="margin-top:14px;max-width:760px" placeholder="${esc(c.custom.ex)}">${esc(S.custom)}</textarea>
  <p class="stats">${cus().length} cartas da galera válidas.</p><p class="note">Tudo é salvo enquanto você digita. As cartas entram no tema “Da galera”.</p></section>`}
 function render(){navOn(views,S.view);app.innerHTML=S.view==='cards'&&c.custom?vCards():S.view==='rules'?`<section class="rules"><h1>Como jogar</h1>${c.rules}</section>`:S.g?vGame():vSetup();save()}
 function begin(){const g=S.g,it=g.deck[g.i];g.step=0;g.rev=false;g.aw={};g.x=c.prep?c.prep(it):null;S.seen[c.keyOf(it)]=1}
 function start(){
  const free=isFree(),names=S.names.map(s=>s.trim()).filter(Boolean);
  if(!free&&!names.length){flash('Coloque pelo menos um nome');return}
  const d=deck().slice(0,S.count);if(!d.length){flash('Ligue pelo menos um tema');return}
  if(!free)NJ.roster.merge(S.unit==='duplas'?names.flatMap(splitPair).filter(Boolean):names);
  S.g={free,parts:free?[]:names.map(n=>({n,s:0})),deck:d,i:0,step:0,rev:false,aw:{},x:null,end:false};
  begin();S.view='game';render();
 }
 function next(){const g=S.g;const ks=Object.keys(g.aw);ks.forEach(i=>g.parts[i].s+=g.aw[i]);if(ks.length)sOk();g.i++;if(g.i>=g.deck.length){g.end=true;beep(990,.4)}else begin();render();window.scrollTo(0,0)}
 let cdT;
 function countdown(done){let n=3;const tick=()=>{const el=$('qcd');if(n>0){if(el)el.textContent=n;beep(600,.12);n--;cdT=setTimeout(tick,750)}else{beep(1000,.35);done()}};clearTimeout(cdT);tick()}
 function onClick(e){
  const b=e.target.closest('button,a');if(!b)return;if(arm(b))return;
  const d=b.dataset,id=b.id,g=S.g;
  if(d.v){S.view=d.v;render();return}
  if(d.free!=null){S.free=d.free==='1';render();return}
  if(d.unit){if(S.unit!==d.unit){S.unit=d.unit;S.names=['','',''];if(NJ.roster.get().length>=2)fill()}render();return}
  if(id==='nmadd'){S.names.push('');render();$('qn'+(S.names.length-1))?.focus();return}
  if(d.nmrm){S.names.splice(+d.nmrm,1);render();return}
  if(id==='nmfill'){if(fill())render();return}
  if(d.count){S.count=+d.count;render();return}
  if(d.qcat){if(S.off[d.qcat])delete S.off[d.qcat];else S.off[d.qcat]=1;render();return}
  if(id==='qall'){S.off={};render();return}
  if(id==='qnone'){cats().forEach(t=>S.off[t.id]=1);render();return}
  if(id==='qclear'){S.seen={};render();flash('Todas as cartas liberadas');return}
  if(id==='qstart'){start();return}
  if(!g)return;
  if(id==='qstep'){if(c.countdown&&g.step===0){b.disabled=true;countdown(()=>{if(S.g===g){g.step=1;render()}});return}g.step++;beep(520+g.step*120,.1);render();return}
  if(id==='qrev'){g.rev=true;beep(660,.15);render();return}
  if(d.aw!=null){const i=+d.aw;if(g.aw[i]!=null)delete g.aw[i];else{g.aw[i]=c.pts(g.deck[g.i],g.step);beep(880,.08)}render();return}
  if(d.adj){const [i,v]=d.adj.split(':').map(Number);g.parts[i].s+=v;render();return}
  if(id==='qnext'){next();return}
  if(id==='qend'){g.end=true;render();return}
  if(id==='qnew'||id==='qnew2'){S.g=null;render();return}
  if(id==='qagain'){if(!g.free)S.names=g.parts.map(p=>p.n);start();return}
 }
 function onInput(e){const t=e.target,d=t.dataset;if(d.nm!=null){S.names[+d.nm]=t.value;save();return}if(t.id==='qcustom'){S.custom=t.value;save()}}
 function load(d){
  const src=d||store.get(KEY);const o=def();
  o.view=views.includes(src.view)?src.view:'game';o.unit=c.units.includes(src.unit)?src.unit:c.units[0];
  o.names=arr(src.names).length?src.names.map(String):o.names;o.count=c.counts.includes(src.count)?src.count:o.count;
  o.off=obj(src.off);o.seen=obj(src.seen);o.custom=String(src.custom??'');o.free=c.free?(src.free==null?o.free:!!src.free):false;
  o.g=src.g&&arr(src.g.deck).length&&typeof src.g.i==='number'?src.g:null;S=o;
 }
 NJ.reg(ID,{title:c.title,nav:[['game','Jogo'],...(c.custom?[['cards','Cartas da galera']]:[]),['rules','Como jogar']],load,snap:()=>JSON.parse(JSON.stringify(S)),render,onClick,onInput,
  enter(){if(!S.g&&S.names.every(x=>!x.trim())&&NJ.roster.get().length>=2)fill()}});
};
}
