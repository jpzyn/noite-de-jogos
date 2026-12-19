/* Jogo do Impostor: modo Padrão (impostor sem a palavra) e modo Perguntas (impostor recebe outra pergunta e não sabe) */
{
const K=NJ.k,{$,esc,beep,sOk,sNo,flash,shuffle,arr,obj,navOn}=K,app=$('app');
const KEY='impostor-v1',VIEWS=['game','cards','rules'];
let I={view:'game',names:['','','',''],mode:'padrao',dica:true,online:true,off:{},seen:{},cw:'',cp:'',g:null};
const save=()=>K.store.set(KEY,I);
const split=l=>l.split(/\s*[;|]\s*/).map(s=>s.trim());
const themes=()=>(window.CARTAS||[]).map(t=>({id:t.id,n:t.n,w:t.c.map(c=>[c[0],t.n])})).concat([{id:'galera',n:'Da galera',w:I.cw.split('\n').map(split).filter(p=>p[0]).map(p=>[p[0],p[1]||'Da galera'])}]).filter(t=>t.w.length);
const pairs=()=>(window.IMP_PERG||[]).concat(I.cp.split('\n')).map(split).filter(p=>p.length>=2&&p[0]&&p[1]).map(p=>[p[0],p[1]]);
function pickFrom(list,key){const un=list.filter(x=>!I.seen[key(x)]),o=shuffle(un.length?un:list)[0];if(o)I.seen[key(o)]=1;return o}
const online=()=>NJ.sala&&NJ.sala.hosting()&&I.online;

function vSetup(){
 const host=NJ.sala&&NJ.sala.hosting(),sp=host?NJ.sala.players():[];
 return `<section class="setup"><h1>Jogo do Impostor</h1><p class="lead">Todo mundo recebe a mesma informação secreta, menos uma pessoa: o impostor. A galera conversa, desconfia e vota em quem acha que é o impostor.</p>
 <h2>Modo</h2><div class="row"><button class="chip ${I.mode==='padrao'?'on':''}" data-imode="padrao">Padrão</button><button class="chip ${I.mode==='perg'?'on':''}" data-imode="perg">Perguntas (impostor oculto)</button></div>
 <p class="stats" style="margin:0 auto 6px;max-width:60ch">${I.mode==='padrao'?'Todos recebem a mesma palavra. O impostor só sabe que é o impostor e tenta disfarçar.':'Todos recebem a mesma pergunta, menos o impostor, que recebe uma parecida e nem sabe que é o impostor. Ele só descobre quando o mediador revela a pergunta original.'}</p>
 ${I.mode==='padrao'?`<label class="chk" for="idica"><input type="checkbox" id="idica" ${I.dica?'checked':''}> Dar uma dica pro impostor (o tema da palavra)</label>`:''}
 <h2>Jogadores</h2>
 ${host?`<label class="chk" for="ionline"><input type="checkbox" id="ionline" ${I.online?'checked':''}> Mandar as cartas pros celulares da sala (${sp.length} ${sp.length===1?'celular':'celulares'})</label>${sp.length?`<div class="row"><button class="ghost" id="iusesala">Usar quem está na sala</button></div>`:''}`:''}
 ${K.namesBox(I.names,{pre:'in',min:3,max:16,ph:'Jogador',fill:'Usar a galera da noite'})}
 ${I.mode==='padrao'?`<h2>Temas das palavras</h2><div class="catpick">${themes().map(t=>`<button class="chip ${I.off[t.id]?'':'on'}" data-ith="${esc(t.id)}" aria-pressed="${!I.off[t.id]}">${esc(t.n)}<small>${t.w.length}</small></button>`).join('')}</div>`:`<p class="stats"><b>${pairs().length}</b> pares de perguntas.</p>`}
 <button class="go big" id="istart" style="margin-top:16px">Começar</button>
 ${NJ.sala&&!host?'<p class="note">Quer que cada um veja a carta no próprio celular? Crie uma <a href="#sala">Sala online</a> antes.</p>':''}</section>`;
}
function vScores(){const g=I.g;return `<section class="scores">${g.pl.map(p=>`<div class="pod"><div class="pn" style="min-height:0">${esc(p.n)}</div><div class="ps">${p.s}</div></div>`).join('')}
 <div class="tools"><button class="ghost" id="iend" data-confirm="Encerrar a partida agora?">Encerrar partida</button><button class="ghost" id="inew" data-confirm="Apagar esta partida?">Novo jogo</button></div></section>`}
function cardFor(g,i){
 if(g.mode==='padrao')return i===g.imp?{t:'Você é o IMPOSTOR',x:g.dica?`Dica: o tema é ${g.word[1]}`:'Sem dica. Finja que sabe a palavra!'}:{t:'A palavra secreta é',x:g.word[0]};
 return {t:'Sua pergunta',x:i===g.imp?g.pair[1]:g.pair[0]};
}
function vGame(){
 const g=I.g,head=`<div class="ch">Rodada ${g.round} · ${g.mode==='padrao'?'Modo padrão':'Modo perguntas'}</div>`;
 if(g.stage==='end')return `<section class="stage center">${K.champ(g.pl)}${K.rank(g.pl)}<div class="row" style="margin-top:22px"><button class="go" id="iagain">Jogar de novo</button><button class="ghost" id="inew2">Mudar a configuração</button></div></section>`;
 if(g.stage==='pass'){const i=g.local[g.di];return `<section class="stage center">${head}<div class="big">Passe pra ${esc(g.pl[i].n)}</div><p class="lead">Só ${esc(g.pl[i].n)} olha a tela.${g.online?' (Essa pessoa não está com celular na sala.)':''}</p><button class="go big" id="ime">Sou ${esc(g.pl[i].n)}, mostrar</button></section>`+vScores()}
 if(g.stage==='peek'){const i=g.local[g.di],c=cardFor(g,i);return `<section class="stage center">${head}<div class="pcard" style="max-width:560px;margin:0 auto"><div class="ch" style="color:#a30d25">${esc(c.t)}</div><div class="pword" style="border:0;padding:0;margin:0;font-size:clamp(28px,6vw,48px)">${esc(c.x)}</div></div>
  <button class="go big" id="ihide" style="margin-top:18px">Decorei, esconder</button></section>`}
 const widget=NJ.sala?NJ.sala.widget(g.mode==='perg'?{title:'Responda a sua pergunta',text:''}:{title:'Jogo do Impostor',text:'Fale uma palavra que tenha a ver com a sua carta.'}):'';
 if(g.stage==='talk')return `<section class="stage center">${head}<div class="big">${g.mode==='padrao'?'Hora das pistas':'Hora das respostas'}</div>
  <p class="lead">${g.mode==='padrao'?`Em ordem, cada um fala uma palavra que tenha a ver com a palavra secreta, sem entregar demais. Começa <b class="gold">${esc(g.pl[g.first].n)}</b>. Podem fazer mais de uma volta.`:`Cada um responde a sua pergunta em voz alta${g.online?' ou pelo celular, em “Pedir respostas”':''}. Começa <b class="gold">${esc(g.pl[g.first].n)}</b>. Depois o mediador revela a pergunta original.`}</p>
  <div class="row">${g.mode==='perg'?'<button class="go big" id="iorig">Revelar a pergunta original</button>':'<button class="go big" id="ivote">Ir pra votação</button>'}</div></section>${widget}`+vScores();
 if(g.stage==='orig')return `<section class="stage center">${head}<div class="ch">A pergunta original era</div><div class="q">${esc(g.pair[0])}</div>
  <p class="lead">Alguém respondeu outra coisa? O impostor recebeu uma pergunta diferente e só agora pode perceber. Hora de se defender e votar.</p><button class="go big" id="ivote">Ir pra votação</button></section>${widget}`+vScores();
 if(g.stage==='vote')return `<section class="stage center">${head}<div class="big">Quem é o impostor?</div><p class="lead">Contem até 3 e todo mundo aponta. Toque em quem recebeu mais votos.</p>
  <div class="who">${g.pl.map((p,i)=>`<button class="chip" data-ivt="${i}">${esc(p.n)}</button>`).join('')}</div></section>`+vScores();
 if(g.stage==='reveal'){const caught=g.voted===g.imp,imp=g.pl[g.imp].n;return `<section class="stage center">${head}<div class="ch">${caught?'Pegaram!':'O impostor escapou!'}</div><div class="champ" style="font-size:clamp(34px,7vw,72px)">${esc(imp)}</div>
  <p class="lead">${g.mode==='padrao'?`A palavra era <b class="gold">${esc(g.word[0])}</b>.`:`A pergunta do impostor era: <b class="gold">${esc(g.pair[1])}</b>`}</p>
  ${caught&&g.mode==='padrao'?`<p>Última chance: ${esc(imp)} tenta adivinhar a palavra.</p><div class="row"><button class="ok" id="iguessok">Adivinhou (+2 pro impostor)</button><button class="no" id="iguessno">Errou (+1 pra cada um da galera)</button></div>`
  :`<p>${caught?'+1 ponto pra cada um da galera.':`+2 pontos pra ${esc(imp)}.`}</p><button class="go big" id="inext">Próxima rodada →</button>`}
  </section>`+vScores();}
 return '';
}
function vCards(){return `<section><div class="bar"><h1>Cartas da galera</h1></div>
 <h2>Palavras do modo padrão</h2><p class="stats" style="margin:0 0 8px">Uma por linha. Opcional: palavra; tema (o tema é a dica do impostor).</p>
 <textarea id="icw" rows="7" style="max-width:700px" placeholder="Churrasco do Pedro; Rolês&#10;Viagem pra Ubatuba; Viagens">${esc(I.cw)}</textarea>
 <h2>Pares do modo perguntas</h2><p class="stats" style="margin:0 0 8px">Uma por linha: pergunta da galera | pergunta parecida do impostor. A resposta das duas precisa ser do mesmo tipo (um nome, um número, um lugar).</p>
 <textarea id="icp" rows="7" style="max-width:700px" placeholder="Qual o melhor rolê do ano? | Qual rolê você faria de novo amanhã?">${esc(I.cp)}</textarea><p class="note">Tudo é salvo enquanto você digita.</p></section>`}
function vRules(){return `<section class="rules"><h1>Como jogar</h1>
<h2>Modo padrão</h2><ol><li><b>Cartas:</b> todo mundo vê a mesma palavra secreta, menos o impostor. Se a dica estiver ligada, o impostor vê o tema da palavra.</li>
<li><b>Pistas:</b> em ordem, cada um fala uma palavra que tenha a ver com a secreta. Sem entregar demais, senão o impostor descobre.</li>
<li><b>Votação:</b> todo mundo aponta pra quem acha que é o impostor.</li>
<li><b>Pontos:</b> se o impostor escapar, ganha 2. Se for pego, ainda pode adivinhar a palavra: acertou, ganha 2; errou, cada um da galera ganha 1.</li></ol>
<h2>Modo perguntas (impostor oculto)</h2><ol><li><b>Cartas:</b> todo mundo recebe a mesma pergunta, menos o impostor, que recebe uma parecida. Ninguém sabe quem é o impostor, nem ele mesmo.</li>
<li><b>Respostas:</b> cada um responde a sua pergunta, em voz alta ou pelo celular na sala online.</li>
<li><b>Revelação:</b> o mediador revela a pergunta original. Quem respondeu algo estranho precisa se defender.</li>
<li><b>Pontos:</b> se a galera votar no impostor, cada um ganha 1. Se errar, o impostor ganha 2.</li></ol>
<p class="note">Com a Sala online aberta, as cartas aparecem no celular de cada um e ninguém precisa passar o aparelho. O mediador não joga.</p></section>`}
function render(){navOn(VIEWS,I.view);app.innerHTML=I.view==='cards'?vCards():I.view==='rules'?vRules():I.g?vGame():vSetup();save()}

function newRound(){
 const g=I.g;g.imp=Math.floor(Math.random()*g.pl.length);g.first=Math.floor(Math.random()*g.pl.length);g.voted=-1;g.di=0;
 if(g.mode==='padrao'){const w=themes().filter(t=>!I.off[t.id]).flatMap(t=>t.w);g.word=pickFrom(w,x=>'w:'+x[0])||['Praia','Lugares']}
 else g.pair=pickFrom(pairs(),x=>'p:'+x[0])||['Qual a melhor comida do mundo?','Qual comida você comeria todo dia?'];
 g.local=g.pl.map((_,i)=>i);
 if(g.online){const by={};g.pl.forEach((p,i)=>by[p.n]=cardFor(g,i));const miss=NJ.sala.deal(by,g.mode==='padrao'?'Jogo do Impostor':'Jogo do Impostor · perguntas');g.local=g.pl.map((p,i)=>i).filter(i=>miss.includes(g.pl[i].n));
  if(g.local.length<g.pl.length)flash(`Cartas enviadas pra ${g.pl.length-g.local.length} celulares`)}
 g.stage=g.local.length?'pass':'talk';
}
function start(){
 const names=I.names.map(s=>s.trim()).filter(Boolean);if(names.length<3){flash('Precisa de pelo menos 3 jogadores');return}
 if(I.mode==='padrao'&&!themes().some(t=>!I.off[t.id])){flash('Ligue pelo menos um tema');return}
 NJ.roster.merge(names);
 I.g={pl:names.map(n=>({n,s:0})),mode:I.mode,dica:I.dica,online:!!online(),round:1,stage:'pass'};newRound();I.view='game';render();
}
function score(caught,guessed){const g=I.g;if(!caught||guessed)g.pl[g.imp].s+=2;else g.pl.forEach((p,i)=>{if(i!==g.imp)p.s+=1});}
function onClick(e){
 const b=e.target.closest('button,a');if(!b)return;if(K.arm(b))return;
 const d=b.dataset,id=b.id,g=I.g;
 if(d.v){I.view=d.v;render();return}
 if(d.imode){I.mode=d.imode;render();return}
 if(id==='nmadd'){I.names.push('');render();$('in'+(I.names.length-1))?.focus();return}
 if(d.nmrm){I.names.splice(+d.nmrm,1);render();return}
 if(id==='nmfill'){const ro=NJ.roster.get();if(ro.length<3){flash('Coloque os nomes da galera na tela inicial');return}I.names=ro.slice(0,16);render();return}
 if(id==='iusesala'){const sp=NJ.sala.players();I.names=sp.slice(0,16);while(I.names.length<3)I.names.push('');render();return}
 if(d.ith){if(I.off[d.ith])delete I.off[d.ith];else I.off[d.ith]=1;render();return}
 if(id==='istart'){start();return}
 if(!g)return;
 if(id==='ime'){g.stage='peek';render();return}
 if(id==='ihide'){g.di++;g.stage=g.di<g.local.length?'pass':'talk';render();return}
 if(id==='iorig'){g.stage='orig';if(g.online)NJ.sala.show('A pergunta original era',g.pair[0]);beep(700,.2);render();return}
 if(id==='ivote'){g.stage='vote';render();return}
 if(d.ivt!=null){g.voted=+d.ivt;g.stage='reveal';const caught=g.voted===g.imp;caught?sOk():sNo();if(!caught||g.mode==='perg')score(caught,false);
  if(g.online)NJ.sala.show(caught?'Pegaram o impostor!':'O impostor escapou!',`Era ${g.pl[g.imp].n}. `+(g.mode==='padrao'?`A palavra: ${g.word[0]}`:`A pergunta dele: ${g.pair[1]}`));render();return}
 if(id==='iguessok'){score(true,true);next();return}
 if(id==='iguessno'){score(true,false);next();return}
 if(id==='inext'){next();return}
 if(id==='iend'){g.stage='end';render();return}
 if(id==='inew'||id==='inew2'){I.g=null;render();return}
 if(id==='iagain'){I.names=g.pl.map(p=>p.n);start();return}
}
function next(){const g=I.g;g.round++;g.online=!!online();newRound();render();window.scrollTo(0,0)}
function onInput(e){const t=e.target,d=t.dataset;if(d.nm!=null){I.names[+d.nm]=t.value;save();return}if(t.id==='icw'){I.cw=t.value;save();return}if(t.id==='icp'){I.cp=t.value;save()}}
function load(d){
 const s=d||K.store.get(KEY);
 I.names=arr(s.names).length?s.names.map(String):['','','',''];I.mode=s.mode==='perg'?'perg':'padrao';I.dica=s.dica!==false;I.online=s.online!==false;
 I.off=obj(s.off);I.seen=obj(s.seen);I.cw=String(s.cw??'');I.cp=String(s.cp??'');
 I.g=s.g&&arr(s.g.pl).length>=3?s.g:null;if(I.g&&I.g.stage==='peek')I.g.stage='pass';I.view=VIEWS.includes(s.view)?s.view:'game';
}
NJ.reg('impostor',{title:'Jogo do Impostor',nav:[['game','Jogo'],['cards','Cartas da galera'],['rules','Como jogar']],load,snap:()=>JSON.parse(JSON.stringify(I)),render,onClick,onInput,
 onChange(e){if(e.target.id==='idica'){I.dica=e.target.checked;save()}if(e.target.id==='ionline'){I.online=e.target.checked;save()}},
 enter(){const ro=NJ.roster.get();if(!I.g&&I.names.every(x=>!x.trim())&&ro.length>=3)I.names=ro.slice(0,16)}});
}
