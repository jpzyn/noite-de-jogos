/* Top 100: cite algo da lista; quanto mais perto do fim da lista, mais pontos */
{
const K=NJ.k,{$,esc,beep,sOk,sNo,flash,shuffle,norm,sim,arr,obj,navOn}=K,app=$('app');
const KEY='top100-v1',VIEWS=['game','cards','rules'];
let T={view:'game',names:['','',''],nl:3,per:2,off:{},seen:{},custom:[],g:null};
const save=()=>K.store.set(KEY,T);
function parse(l){
 const lines=String(l.t||'').split('\n').map(s=>s.trim()).filter(Boolean);
 return {id:l.id,n:l.n,src:l.src||'Lista da galera',items:lines.map((ln,i)=>{const names=ln.split('|').map(s=>s.trim()).filter(Boolean),al=new Set(names.map(norm));names.forEach(n=>{const a=n.split(' — ')[0],b=n.replace(/\s*\([^)]*\)/g,'');al.add(norm(a));al.add(norm(b))});al.delete('');return {name:names[0],al:[...al],r:arr(l.r)[i]||i+1}})};
}
const lists=()=>(window.LISTAS||[]).map(parse).concat(T.custom.filter(c=>c.n.trim()&&c.t.trim()).map((c,i)=>parse({id:'g'+i,n:c.n.trim(),t:c.t,src:'Lista da galera'})));
const byId=id=>lists().find(l=>l.id===id);
const ptsOf=(l,it)=>Math.max(1,Math.round(it.r*100/Math.max(l.items.length,1)));
const label=l=>`Top ${l.items.length}`;

function vSetup(){
 const ls=lists(),on=ls.filter(l=>!T.off[l.id]);
 return `<section class="setup"><h1>Top 100</h1><p class="lead">Sai uma lista de verdade, tipo “os 100 países mais populosos”. Na sua vez, fale um item que esteja na lista. Quanto mais lá pro fim da lista, mais pontos: o 87º vale 87, o 1º vale só 1. Errou, não ganha nada.</p>
 <h2>Jogadores</h2>${K.namesBox(T.names,{pre:'hn',min:1,max:12,ph:'Jogador',fill:'Usar a galera da noite'})}
 <h2>Quantas listas na partida</h2><div class="row">${[2,3,5].map(n=>`<button class="chip ${T.nl===n?'on':''}" data-hnl="${n}">${n} listas</button>`).join('')}</div>
 <h2>Respostas por pessoa em cada lista</h2><div class="row">${[1,2,3].map(n=>`<button class="chip ${T.per===n?'on':''}" data-hper="${n}">${n}</button>`).join('')}</div>
 <h2>Listas</h2><div class="catpick">${ls.map(l=>`<button class="chip ${T.off[l.id]?'':'on'}" data-hl="${esc(l.id)}" aria-pressed="${!T.off[l.id]}">${esc(l.n)}<small>${label(l)}</small></button>`).join('')}</div>
 <div class="row"><button class="ghost" id="hall">Todas</button><button class="ghost" id="hnone">Nenhuma</button></div>
 <p class="stats"><b>${on.length}</b> listas ligadas.</p>
 <button class="go big" id="hstart" style="margin-top:14px">Começar</button></section>`;
}
function vScores(){const g=T.g;return `<section class="scores">${g.pl.map((p,i)=>`<div class="pod ${i===g.turn&&g.stage==='ask'?'pick':''}"><div class="pn" style="min-height:0">${esc(p.n)}</div><div class="ps">${p.s}</div></div>`).join('')}
 <div class="tools"><button class="ghost" id="hend" data-confirm="Encerrar a partida agora?">Encerrar partida</button><button class="ghost" id="hnew" data-confirm="Apagar esta partida?">Novo jogo</button></div></section>`}
function vLog(g,l){if(!g.log.length)return '';return `<h2 style="text-align:left">Já falaram</h2><div class="qlist">${g.log.slice().reverse().map(x=>`<div class="ql" style="grid-template-columns:minmax(0,1fr) auto 4em"><span><b>${esc(x.who)}</b>: ${esc(x.txt)}</span><em>${x.r?x.r+'º lugar':x.rep?'já tinha saído':'não está na lista'}</em><span class="p">+${x.p}</span></div>`).join('')}</div>`}
function vGame(){
 const g=T.g;
 if(g.stage==='end')return `<section class="stage center">${K.champ(g.pl)}${K.rank(g.pl)}<div class="row" style="margin-top:22px"><button class="go" id="hagain">Jogar de novo</button><button class="ghost" id="hnew2">Mudar a configuração</button></div></section>`;
 const l=byId(g.lists[g.li]);if(!l)return `<section class="stage center"><p class="lead">Essa lista não existe mais.</p><button class="go" id="hskip">Próxima lista</button></section>`;
 const head=`<div class="ch">Lista ${g.li+1} de ${g.lists.length} · ${label(l)}</div><div class="big" style="font-size:clamp(28px,4.6vw,54px)">${esc(l.n)}</div><p class="stats" style="margin-top:-6px">Fonte: ${esc(l.src)}</p>`;
 if(g.stage==='ask'){const p=g.pl[g.turn],tot=g.pl.length*g.per;return `<section class="stage center">${head}${NJ.sala?NJ.sala.widget({title:`Top 100 · lista ${g.li+1} de ${g.lists.length}`,text:l.n}):''}
  <p class="lead">Vez de <b class="gold">${esc(p.n)}</b>. Fale em voz alta e alguém digita aqui. Resposta ${g.k+1} de ${tot}.</p>
  <div class="tin"><input id="hin" value="${esc(g.input)}" placeholder="O que ${esc(p.n)} falou?" aria-label="Resposta de ${esc(p.n)}" autocomplete="off"><button class="go" id="hchk">Conferir</button></div>
  <div class="row"><button class="ghost" id="hpass">${esc(p.n)} não sabe (0)</button></div>${vLog(g,l)}</section>`+vScores()}
 if(g.stage==='check')return `<section class="stage center">${head}<p class="lead">Não achei “${esc(g.input)}” exatamente. Era um desses?</p>
  <div class="who">${g.cand.map(i=>`<button class="chip" data-hpick="${i}">${esc(l.items[i].name)}</button>`).join('')}</div>
  <div class="row"><button class="no" id="hnot">Não está na lista</button><button class="ghost" id="hback">Digitar de novo</button></div></section>`+vScores();
 if(g.stage==='list'){
  const said=new Set(g.log.filter(x=>x.r).map(x=>x.i));
  return `<section class="stage center">${head}<p class="lead">Fim da lista! Abra pra ver o que ninguém lembrou.</p>${vLog(g,l)}
  <details class="full"><summary>Ver a lista inteira</summary><ol>${l.items.map((it,i)=>`<li value="${it.r}" class="${said.has(i)?'hit':''}">${esc(it.name)}</li>`).join('')}</ol></details>
  <div class="row" style="margin-top:16px"><button class="go big" id="hnextl">${g.li+1<g.lists.length?'Próxima lista →':'Ver o resultado'}</button></div></section>`+vScores();
 }
 return '';
}
function vCards(){return `<section><div class="bar"><h1>Listas da galera</h1><button class="go" id="hcadd">+ Nova lista</button></div>
 <p class="lead" style="margin:0;text-align:left">Monte uma lista em ordem, um item por linha, do 1º ao último. Pra aceitar outro jeito de falar, use a barra: Estados Unidos|EUA.</p>
 ${T.custom.length?'':'<div class="empty">Nenhuma lista da galera ainda.</div>'}
 <div class="egrid">${T.custom.map((c,i)=>`<div class="ecat"><div class="erh"><input class="ecn" id="hc${i}" data-hcn="${i}" value="${esc(c.n)}" placeholder="Nome da lista" aria-label="Nome da lista"><button class="x" data-hcdel="${i}" data-confirm="Apagar?" aria-label="Apagar lista">×</button></div><textarea id="hct${i}" data-hct="${i}" rows="8" placeholder="1º item&#10;2º item&#10;3º item" aria-label="Itens em ordem">${esc(c.t)}</textarea></div>`).join('')}</div>
 <p class="note">Tudo é salvo enquanto você digita.</p></section>`}
function vRules(){return `<section class="rules"><h1>Como jogar</h1><ol>
<li><b>A lista:</b> aparece o nome de uma lista real, tipo “Países mais populosos”. Ninguém vê os itens.</li>
<li><b>Sua vez:</b> fale um item que você acha que está na lista. Alguém digita na tela e confere.</li>
<li><b>Pontos:</b> vale a posição do item. O 1º lugar vale 1 ponto e o 100º vale 100. A graça é arriscar algo que está lá no fim da lista. Em listas menores (Top 50), os pontos são dobrados.</li>
<li><b>Errou:</b> se não está na lista, ou se alguém já falou, vale 0.</li>
<li><b>Fim da lista:</b> depois que todo mundo respondeu, dá pra abrir a lista inteira. Ganha quem somar mais no fim das listas.</li>
</ol><p class="note">As listas vêm de rankings publicados (fontes aparecem em cada lista). Dá pra criar as suas na aba Listas da galera.</p></section>`}
function render(){navOn(VIEWS,T.view);app.innerHTML=T.view==='cards'?vCards():T.view==='rules'?vRules():T.g?vGame():vSetup();save();if(T.g?.stage==='ask'&&T.view==='game')$('hin')?.focus({preventScroll:true})}

function start(){
 const names=T.names.map(s=>s.trim()).filter(Boolean);if(!names.length){flash('Coloque pelo menos um nome');return}
 const on=lists().filter(l=>!T.off[l.id]);if(!on.length){flash('Ligue pelo menos uma lista');return}
 const pick=shuffle(on.filter(l=>!T.seen[l.id])).concat(shuffle(on.filter(l=>T.seen[l.id]))).slice(0,T.nl).map(l=>l.id);
 NJ.roster.merge(names);
 T.g={pl:names.map(n=>({n,s:0})),per:T.per,lists:pick,li:0,turn:0,first:0,k:0,log:[],stage:'ask',input:'',cand:[]};
 T.seen[pick[0]]=1;T.view='game';render();
}
function record(i,txt){
 const g=T.g,l=byId(g.lists[g.li]),p=g.pl[g.turn];
 let e={who:p.n,txt,p:0,r:0};
 if(i!=null){if(g.log.some(x=>x.i===i&&x.r)){e.rep=1;e.txt=l.items[i].name;sNo();flash('Esse já tinha saído!')}else{const it=l.items[i];e={who:p.n,txt:it.name,i,r:it.r,p:ptsOf(l,it)};p.s+=e.p;sOk();flash(`${it.name}: ${it.r}º lugar, +${e.p}`)}}
 else{sNo();if(txt)flash('Não está na lista')}
 g.log.push(e);g.input='';g.cand=[];g.k++;
 if(g.k>=g.pl.length*g.per)g.stage='list';else{g.turn=(g.turn+1)%g.pl.length;g.stage='ask'}
 render();
}
function check(){
 const g=T.g,l=byId(g.lists[g.li]),txt=($('hin')?.value||g.input).trim();g.input=txt;
 if(!txt){flash('Digite o que a pessoa falou');return}
 const n=norm(txt),ex=l.items.findIndex(it=>it.al.includes(n));
 if(ex>=0){record(ex,txt);return}
 const sc=l.items.map((it,i)=>({i,s:Math.max(...it.al.map(a=>sim(a,n)))})).filter(x=>x.s>=.5).sort((a,b)=>b.s-a.s);
 const strong=sc.filter(x=>x.s>=.9);
 if(strong.length===1){record(strong[0].i,txt);return}
 if(!sc.length){record(null,txt);return}
 g.cand=sc.slice(0,4).map(x=>x.i);g.stage='check';render();
}
function onClick(e){
 const b=e.target.closest('button,a,summary');if(!b||b.tagName==='SUMMARY')return;if(K.arm(b))return;
 const d=b.dataset,id=b.id,g=T.g;
 if(d.v){T.view=d.v;render();return}
 if(id==='nmadd'){T.names.push('');render();$('hn'+(T.names.length-1))?.focus();return}
 if(d.nmrm){T.names.splice(+d.nmrm,1);render();return}
 if(id==='nmfill'){const ro=NJ.roster.get();if(ro.length<1){flash('Coloque os nomes da galera na tela inicial');return}T.names=ro.slice(0,12);render();return}
 if(d.hnl){T.nl=+d.hnl;render();return}
 if(d.hper){T.per=+d.hper;render();return}
 if(d.hl){if(T.off[d.hl])delete T.off[d.hl];else T.off[d.hl]=1;render();return}
 if(id==='hall'){T.off={};render();return}
 if(id==='hnone'){lists().forEach(l=>T.off[l.id]=1);render();return}
 if(id==='hstart'){start();return}
 if(id==='hcadd'){T.custom.push({n:'',t:''});render();$('hc'+(T.custom.length-1))?.focus();return}
 if(d.hcdel){T.custom.splice(+d.hcdel,1);render();return}
 if(!g)return;
 if(id==='hchk'){check();return}
 if(id==='hpass'){record(null,'(passou)');return}
 if(d.hpick){record(+d.hpick,g.input);return}
 if(id==='hnot'){record(null,g.input);return}
 if(id==='hback'){g.stage='ask';render();return}
 if(id==='hnextl'||id==='hskip'){g.li++;if(g.li>=g.lists.length){g.stage='end';sOk();render();return}g.first=(g.first+1)%g.pl.length;g.turn=g.first;g.k=0;g.log=[];g.stage='ask';T.seen[g.lists[g.li]]=1;render();window.scrollTo(0,0);return}
 if(id==='hend'){g.stage='end';render();return}
 if(id==='hnew'||id==='hnew2'){T.g=null;render();return}
 if(id==='hagain'){T.names=g.pl.map(p=>p.n);start();return}
}
function onInput(e){
 const t=e.target,d=t.dataset;
 if(d.nm!=null){T.names[+d.nm]=t.value;save();return}
 if(d.hcn!=null){T.custom[+d.hcn].n=t.value;save();return}
 if(d.hct!=null){T.custom[+d.hct].t=t.value;save();return}
 if(t.id==='hin'&&T.g){T.g.input=t.value;save()}
}
function load(d){
 const s=d||K.store.get(KEY);
 T.names=arr(s.names).length?s.names.map(String):['','',''];T.nl=[2,3,5].includes(s.nl)?s.nl:3;T.per=[1,2,3].includes(s.per)?s.per:2;
 T.off=obj(s.off);T.seen=obj(s.seen);T.custom=arr(s.custom).map(c=>({n:String(c?.n??''),t:String(c?.t??'')}));
 T.g=s.g&&arr(s.g.pl).length&&arr(s.g.lists).length?s.g:null;T.view=VIEWS.includes(s.view)?s.view:'game';
}
NJ.reg('top100',{title:'Top 100',nav:[['game','Jogo'],['cards','Listas da galera'],['rules','Como jogar']],load,snap:()=>JSON.parse(JSON.stringify(T)),render,onClick,onInput,
 onKey(e){if(e.key==='Enter'&&e.target.id==='hin'){e.preventDefault();check()}},
 enter(){const ro=NJ.roster.get();if(!T.g&&T.names.every(x=>!x.trim())&&ro.length)T.names=ro.slice(0,12)}});
}
