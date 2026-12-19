/* Top 5 em Dupla: os dois da dupla escrevem seus 5 favoritos do tema; quanto mais combinarem, mais pontos */
{
const K=NJ.k,{$,esc,beep,sOk,flash,shuffle,sim,arr,obj,navOn,splitPair}=K,app=$('app');
const KEY='top5-dupla-v1',VIEWS=['game','cards','rules'];
let D={view:'game',names:['',''],rounds:3,seen:{},custom:'',g:null};
const save=()=>K.store.set(KEY,D);
const themes=()=>[...new Set(D.custom.split('\n').map(s=>s.trim()).filter(Boolean).concat(window.TEMAS5||[]))];
function pickTheme(except){const a=themes().filter(t=>t!==except),un=a.filter(t=>!D.seen[t]);const t=shuffle(un.length?un:a)[0]||'Coisas favoritas';D.seen[t]=1;return t}
const ptsFor=(i,j)=>j<0?0:i===j?(i===0?15:10):5;
function automatch(A,B){
 const m=A.map(()=>-1),used=new Set(),ok=(a,b)=>a&&b&&sim(a,b)>=.8;
 A.forEach((a,i)=>{if(ok(a,B[i])){m[i]=i;used.add(i)}});
 A.forEach((a,i)=>{if(m[i]>=0)return;let best=-1,bs=0;B.forEach((b,j)=>{if(used.has(j)||!ok(a,b))return;const s=sim(a,b);if(s>bs){bs=s;best=j}});if(best>=0){m[i]=best;used.add(best)}});
 return m;
}
const total=g=>g.match.reduce((s,j,i)=>s+ptsFor(i,j),0);
const who=(g)=>g.pairs[g.pi].m[g.w];

function vSetup(){
 return `<section class="setup"><h1>Top 5 em Dupla</h1><p class="lead">Sai um tema, tipo “séries de TV”. Cada pessoa da dupla escreve em segredo o seu top 5. Depois a dupla compara: o mesmo item na mesma posição vale 10 pontos (15 se for o 1º lugar), e o mesmo item em posições diferentes vale 5.</p>
 <h2>Duplas</h2><p class="stats" style="margin:0 0 8px">Escreva cada dupla assim: Ana e Beto.</p>
 ${K.namesBox(D.names,{pre:'dn',min:1,max:8,ph:'Dupla',fill:'Formar duplas com a galera da noite'})}
 <h2>Quantas rodadas</h2><div class="row">${[3,5,8].map(n=>`<button class="chip ${D.rounds===n?'on':''}" data-drn="${n}">${n} rodadas</button>`).join('')}</div>
 <p class="stats"><b>${themes().length}</b> temas.</p>
 <button class="go big" id="dstart" style="margin-top:14px">Começar</button></section>`;
}
function vScores(){const g=D.g;return `<section class="scores">${g.pairs.map((p,i)=>`<div class="pod ${i===g.pi&&g.stage!=='end'?'pick':''}"><div class="pn" style="min-height:0">${esc(p.n)}</div><div class="ps">${p.s}</div></div>`).join('')}
 <div class="tools"><button class="ghost" id="dend" data-confirm="Encerrar a partida agora?">Encerrar partida</button><button class="ghost" id="dnew" data-confirm="Apagar esta partida?">Novo jogo</button></div></section>`}
function vGame(){
 const g=D.g,head=`<div class="ch">Rodada ${g.r+1} de ${g.rounds}</div>`;
 if(g.stage==='end')return `<section class="stage center">${K.champ(g.pairs,'Dupla mais afinada')}${K.rank(g.pairs)}<div class="row" style="margin-top:22px"><button class="go" id="dagain">Jogar de novo</button><button class="ghost" id="dnew2">Mudar duplas</button></div></section>`;
 const p=g.pairs[g.pi];
 if(g.stage==='theme')return `<section class="stage center">${head}${NJ.sala?NJ.sala.widget({title:'Top 5 em Dupla',text:'Tema: '+g.theme}):''}<div class="big">${esc(g.theme)}</div><p class="lead">Todas as duplas jogam com esse tema. Cada um pensa no seu top 5 sem combinar com o parceiro.</p>
 <div class="row"><button class="ghost" id="dswap">Trocar tema</button><button class="go big" id="dgo">Começar com a dupla ${esc(p.n)}</button></div></section>`+vScores();
 if(g.stage==='pass')return `<section class="stage center">${head}${NJ.sala?NJ.sala.widget({title:'Top 5 em Dupla',text:'Tema: '+g.theme}):''}<div class="ch">Tema: ${esc(g.theme)}</div><div class="big">Vez de ${esc(who(g))} escrever</div><p class="lead">Só ${esc(who(g))} olha a tela.${g.w===0?` Depois passa pra ${esc(p.m[1])}.`:''}</p><button class="go big" id="dme">Sou ${esc(who(g))}, mostrar</button></section>`+vScores();
 if(g.stage==='write')return `<section class="stage center">${head}<div class="ch">Só ${esc(who(g))} olha</div><div class="big" style="font-size:clamp(26px,4vw,44px)">Seu top 5: ${esc(g.theme)}</div>
 <div class="w5">${[0,1,2,3,4].map(i=>`<label for="dw${i}"><b>${i+1}º</b><input id="dw${i}" data-dw="${i}" value="${esc(g.cur[i])}" maxlength="60" autocomplete="off" aria-label="${i+1}º lugar"></label>`).join('')}</div>
 <button class="go big" id="dsave">Guardar e esconder</button></section>`;
 if(g.stage==='cmp'){const A=g.lists[0],B=g.lists[1],tot=total(g);return `<section class="stage center">${head}<div class="ch">Tema: ${esc(g.theme)}</div><div class="big" style="font-size:clamp(26px,4vw,44px)">${esc(p.n)}</div>
 <div class="cmp"><div class="cmph"><span></span><b>${esc(p.m[0])}</b><b>${esc(p.m[1])}</b><span></span></div>
 ${A.map((a,i)=>{const j=g.match[i],pts=ptsFor(i,j);return `<div class="cmpr ${j>=0?'hit':''}"><span class="p">${i+1}º</span><span>${esc(a||'—')}</span><span>${esc(B[i]||'—')}</span><button class="sw" data-dmt="${i}" aria-label="Trocar o par do ${i+1}º item">${j<0?'Sem par':j===i?'+'+pts+' mesma posição':`+5 com o ${j+1}º`}</button></div>`}).join('')}</div>
 <p class="stats">O jogo junta os iguais sozinho. Se não pegou algum (tipo “GTA 5” e “GTA V”), toque no botão da linha pra escolher o par.</p>
 <div class="tot">+${tot} pontos</div><button class="go big" id="dconf">Confirmar pontos</button></section>`+vScores()}
 if(g.stage==='round')return `<section class="stage center">${head}<div class="big">Fim da rodada</div>${K.rank(g.pairs)}<div class="row" style="margin-top:16px"><button class="go big" id="dnext">${g.r+1<g.rounds?'Próxima rodada →':'Ver o resultado'}</button></div></section>`;
 return '';
}
function vCards(){return `<section><div class="bar"><h1>Temas da galera</h1></div><p class="lead" style="margin:0;text-align:left">O jogo já vem com ${(window.TEMAS5||[]).length} temas. Escreva os seus, um por linha. Eles têm prioridade no sorteio.</p>
 <textarea id="dcustom" rows="10" style="margin-top:14px;max-width:700px" placeholder="Rolês da galera em 2026&#10;Comidas da vó do Pedro">${esc(D.custom)}</textarea><p class="note">Tudo é salvo enquanto você digita.</p></section>`}
function vRules(){return `<section class="rules"><h1>Como jogar</h1><ol>
<li><b>Tema:</b> cada rodada tem um tema igual pra todas as duplas.</li>
<li><b>Escrever:</b> uma pessoa da dupla escreve o seu top 5 em segredo, do 1º ao 5º, e esconde. Depois a outra faz o mesmo.</li>
<li><b>Comparar:</b> a tela mostra as duas listas lado a lado e junta os itens iguais.</li>
<li><b>Pontos:</b> mesmo item na mesma posição vale 10 (no 1º lugar vale 15). Mesmo item em posições diferentes vale 5.</li>
<li><b>Fim:</b> depois das rodadas, ganha a dupla mais afinada.</li></ol></section>`}
function render(){navOn(VIEWS,D.view);app.innerHTML=D.view==='cards'?vCards():D.view==='rules'?vRules():D.g?vGame():vSetup();save()}

function start(){
 const names=D.names.map(s=>s.trim()).filter(Boolean);if(!names.length){flash('Coloque pelo menos uma dupla');return}
 const pairs=names.map(n=>{const m=splitPair(n);return {n,m:[m[0]||'Pessoa 1',m[1]||'Pessoa 2'],s:0}});
 NJ.roster.merge(names.flatMap(splitPair).filter(Boolean));
 D.g={pairs,rounds:D.rounds,r:0,pi:0,w:0,theme:pickTheme(),stage:'theme',lists:[[],[]],cur:['','','','',''],match:[]};D.view='game';render();
}
function onClick(e){
 const b=e.target.closest('button,a');if(!b)return;if(K.arm(b))return;
 const d=b.dataset,id=b.id,g=D.g;
 if(d.v){D.view=d.v;render();return}
 if(id==='nmadd'){D.names.push('');render();$('dn'+(D.names.length-1))?.focus();return}
 if(d.nmrm){D.names.splice(+d.nmrm,1);render();return}
 if(id==='nmfill'){const ro=NJ.roster.get();if(ro.length<2){flash('Coloque os nomes da galera na tela inicial');return}D.names=K.pairs(ro).slice(0,8);render();return}
 if(d.drn){D.rounds=+d.drn;render();return}
 if(id==='dstart'){start();return}
 if(!g)return;
 if(id==='dswap'){g.theme=pickTheme(g.theme);render();return}
 if(id==='dgo'){g.w=0;g.stage='pass';render();return}
 if(id==='dme'){g.cur=['','','','',''];g.stage='write';render();$('dw0')?.focus();return}
 if(id==='dsave'){const v=[0,1,2,3,4].map(i=>($('dw'+i)?.value??g.cur[i]).trim());if(!v.some(Boolean)){flash('Escreva pelo menos um');return}g.lists[g.w]=v;g.cur=['','','','',''];
  if(g.w===0){g.w=1;g.stage='pass'}else{g.match=automatch(g.lists[0],g.lists[1]);g.stage='cmp';total(g)?sOk():beep(300,.2)}render();window.scrollTo(0,0);return}
 if(d.dmt!=null){const i=+d.dmt,B=g.lists[1],used=new Set(g.match.filter((j,k)=>k!==i&&j>=0));const opts=[-1,...B.map((x,j)=>j).filter(j=>B[j]&&!used.has(j))];const k=opts.indexOf(g.match[i]);g.match[i]=opts[(k+1)%opts.length];render();return}
 if(id==='dconf'){g.pairs[g.pi].s+=total(g);g.pi++;g.lists=[[],[]];g.match=[];if(g.pi<g.pairs.length){g.w=0;g.stage='pass'}else g.stage='round';render();return}
 if(id==='dnext'){g.r++;if(g.r>=g.rounds){g.stage='end';sOk()}else{g.pi=0;g.theme=pickTheme(g.theme);g.stage='theme'}render();return}
 if(id==='dend'){g.stage='end';render();return}
 if(id==='dnew'||id==='dnew2'){D.g=null;render();return}
 if(id==='dagain'){D.names=g.pairs.map(p=>p.n);start();return}
}
function onInput(e){
 const t=e.target,d=t.dataset;
 if(d.nm!=null){D.names[+d.nm]=t.value;save();return}
 if(t.id==='dcustom'){D.custom=t.value;save();return}
 if(d.dw!=null&&D.g){D.g.cur[+d.dw]=t.value}
}
function load(d){
 const s=d||K.store.get(KEY);
 D.names=arr(s.names).length?s.names.map(String):['',''];D.rounds=[3,5,8].includes(s.rounds)?s.rounds:3;D.seen=obj(s.seen);D.custom=String(s.custom??'');
 D.g=s.g&&arr(s.g.pairs).length?s.g:null;if(D.g&&D.g.stage==='write'){D.g.stage='pass';D.g.cur=['','','','','']}
 D.view=VIEWS.includes(s.view)?s.view:'game';
}
NJ.reg('dupla5',{title:'Top 5 em Dupla',nav:[['game','Jogo'],['cards','Temas da galera'],['rules','Como jogar']],load,snap:()=>JSON.parse(JSON.stringify(D)),render,onClick,onInput,
 onKey(e){if(e.key==='Enter'&&e.target.dataset.dw!=null){e.preventDefault();const i=+e.target.dataset.dw;if(i<4)$('dw'+(i+1))?.focus();else $('dsave')?.click()}},
 enter(){const ro=NJ.roster.get();if(!D.g&&D.names.every(x=>!x.trim())&&ro.length>=2)D.names=K.pairs(ro).slice(0,8)}});
}
