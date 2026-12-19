/* Ponteiro: um médium vê onde está o alvo num espectro e dá uma pista; o time gira o ponteiro */
{
const K=NJ.k,{$,esc,beep,sOk,flash,shuffle,arr,obj,navOn,people}=K,app=$('app');
const KEY='ponteiro-v1',VIEWS=['game','cards','rules'];
let P={view:'game',teams:[{n:'Time 1',p:''},{n:'Time 2',p:''}],target:10,seen:{},custom:'',g:null};
const save=()=>K.store.set(KEY,P);
const cards=()=>(window.ESPECTROS||[]).concat(P.custom.split('\n')).map(l=>l.split('|').map(s=>s.trim())).filter(p=>p.length===2&&p[0]&&p[1]);
const ck=c=>c.join('|');
function buildDeck(){const a=cards(),un=a.filter(c=>!P.seen[ck(c)]),se=a.filter(c=>P.seen[ck(c)]);return shuffle(un).concat(shuffle(se))}
function nextCard(g){if(g.di>=g.deck.length){g.deck=buildDeck();g.di=0}g.card=g.deck[g.di++];P.seen[ck(g.card)]=1;g.tgt=Math.round((4+Math.random()*92)*2)/2}
const score=(dial,tgt)=>{const d=Math.abs(dial-tgt);return d<=2.5?4:d<=7.5?3:d<=12.5?2:0};

/* desenho do mostrador */
const pt=(v,r)=>{const a=Math.PI*(1-v/100);return [(100+r*Math.cos(a)).toFixed(2),(100-r*Math.sin(a)).toFixed(2)]};
function wedge(v1,v2,cls){v1=Math.max(0,v1);v2=Math.min(100,v2);if(v2<=v1)return '';const [x1,y1]=pt(v1,92),[x2,y2]=pt(v2,92);return `<path class="${cls}" d="M100 100 L${x1} ${y1} A92 92 0 0 1 ${x2} ${y2} Z"/>`}
function label(v,txt){if(v<1||v>99)return '';const [x,y]=pt(v,78);return `<text x="${x}" y="${y}" class="zl">${txt}</text>`}
function dial(card,needle,tgt){
 const z=tgt==null?'':wedge(tgt-12.5,tgt-7.5,'z2')+wedge(tgt-7.5,tgt-2.5,'z3')+wedge(tgt-2.5,tgt+2.5,'z4')+wedge(tgt+2.5,tgt+7.5,'z3')+wedge(tgt+7.5,tgt+12.5,'z2')+label(tgt-10,2)+label(tgt-5,3)+label(tgt,4)+label(tgt+5,3)+label(tgt+10,2);
 const [nx,ny]=needle==null?[0,0]:pt(needle,96);
 return `<div class="dialw"><svg viewBox="0 0 200 106" class="dial" role="img" aria-label="Espectro de ${esc(card[0])} até ${esc(card[1])}"><path class="dbg" d="M8 100 A92 92 0 0 1 192 100 Z"/>${z}${needle==null?'':`<line id="pneedle" x1="100" y1="100" x2="${nx}" y2="${ny}" class="needle"/><circle cx="100" cy="100" r="7" class="hub"/>`}</svg>
 <div class="ends"><span>← ${esc(card[0])}</span><span>${esc(card[1])} →</span></div></div>`;
}
const psychic=(g,i)=>{const t=g.teams[i];return t.pl.length?t.pl[t.ti%t.pl.length]:''};

/* ---------- telas ---------- */
function vSetup(){
 return `<section class="setup"><h1>Ponteiro</h1><p class="lead">Dois times. Em cada vez, o médium de um time vê em segredo onde está o alvo num espectro entre duas ideias opostas (tipo Frio e Quente) e dá uma pista. O time gira o ponteiro até onde acha que está o alvo. Quanto mais perto, mais pontos.</p>
 <h2>Times</h2>${K.teamsBox(P.teams,2)}
 <h2>Vence quem chegar a</h2><div class="row">${[10,15].map(s=>`<button class="chip ${P.target===s?'on':''}" data-ptg="${s}">${s} pontos</button>`).join('')}</div>
 <p class="stats"><b>${cards().length}</b> cartas de espectro.</p>
 <button class="go big" id="pnstart" style="margin-top:14px">Começar</button></section>`;
}
function vBoard(){const g=P.g;return `<section class="scores">${g.teams.map((t,i)=>`<div class="pod ${i===g.turn&&g.stage!=='end'?'pick':''}"><div class="pn" style="min-height:0">${esc(t.n)}</div><div class="ps">${t.s}</div><div class="pbar"><i style="width:${Math.min(100,t.s/g.target*100)}%"></i></div></div>`).join('')}
 ${g.stage!=='end'?'<div class="tools"><button class="ghost" id="pnend" data-confirm="Encerrar a partida agora?">Encerrar partida</button><button class="ghost" id="pnnew" data-confirm="Apagar esta partida?">Novo jogo</button></div>':''}</section>`}
function vGame(){
 const g=P.g,t=g.teams[g.turn],o=g.teams[1-g.turn],m=psychic(g,g.turn);
 if(g.stage==='ready')return `<section class="stage center"><div class="ch">Vez do ${esc(t.n)}${g.again?' · de novo, pela regra da virada':''}</div><div class="big">${m?esc(m)+' é o médium':'Escolham um médium do '+esc(t.n)}</div>
 <p class="lead">Só ${m?esc(m):'o médium'} olha a tela agora. O resto vira o rosto.</p><button class="go big" id="pnshow">Sou ${m?esc(m):'o médium'}, mostrar o alvo</button></section>`+vBoard();
 if(g.stage==='psy')return `<section class="stage center"><div class="ch">Só o médium olha · ${esc(t.n)}</div>${dial(g.card,null,g.tgt)}
 <p class="lead">Pense numa pista que mostre onde o alvo está entre <b>${esc(g.card[0])}</b> e <b>${esc(g.card[1])}</b>. Pode ser uma palavra, um nome ou uma coisa. Nada de números nem de dizer “mais pra esquerda”.</p>
 <div class="row"><button class="ghost" id="pnswap">Trocar carta</button><button class="go big" id="pnhide">Já tenho a pista, esconder</button></div></section>`;
 if(g.stage==='dial')return `<section class="stage center"><div class="ch">${esc(t.n)} gira o ponteiro</div>${NJ.sala?NJ.sala.widget({title:'Ponteiro · vez do '+t.n,text:g.card[0]+'  ⟷  '+g.card[1]+(g.clue?'\nPista: '+g.clue:'')}):''}
 <label class="wl" for="pnclue" style="max-width:520px">Pista do médium (opcional, só pra lembrar)<input id="pnclue" value="${esc(g.clue)}" maxlength="60" placeholder="Ex.: Café passado"></label>
 ${dial(g.card,g.dial,null)}
 <div class="dctl"><button class="ghost" data-nudge="-2" aria-label="Girar pra esquerda">◀</button><input type="range" id="pnrange" min="0" max="100" step="0.5" value="${g.dial}" aria-label="Posição do ponteiro"><button class="ghost" data-nudge="2" aria-label="Girar pra direita">▶</button></div>
 <p>Conversem e arrastem o ponteiro. O médium não pode dar mais nenhuma pista.</p><button class="go big" id="pnlock">Travar o ponteiro</button></section>`+vBoard();
 if(g.stage==='lr')return `<section class="stage center"><div class="ch">Agora é o ${esc(o.n)}</div>${NJ.sala?NJ.sala.widget({title:'Ponteiro · vez do '+t.n,text:g.card[0]+'  ⟷  '+g.card[1]+(g.clue?'\nPista: '+g.clue:'')}):''}${dial(g.card,g.dial,null)}
 <div class="big" style="font-size:clamp(24px,4vw,44px)">O alvo está mais pra esquerda ou mais pra direita do ponteiro?</div>
 <div class="row"><button class="go big" data-lr="l">← Esquerda</button><button class="go big" data-lr="r">Direita →</button></div><p class="stats">Acertou, ganha 1 ponto.</p></section>`+vBoard();
 if(g.stage==='rev'){const r=g.res;return `<section class="stage center"><div class="ch">${g.clue?`Pista: “${esc(g.clue)}”`:'Revelação'}</div>${dial(g.card,g.dial,g.tgt)}
 <div class="res" style="font-size:24px">${esc(t.n)}: <span class="${r.pts?'gold':''}">+${r.pts}</span> · ${esc(o.n)}: <span class="${r.lr?'gold':''}">+${r.lr}</span></div>
 <p>${r.pts===4?'Na mosca!':r.pts?'Chegou perto.':'Passou longe.'} ${r.lr?esc(o.n)+' acertou o lado.':esc(o.n)+' errou o lado.'}${r.again?` Pela regra da virada, o ${esc(t.n)} joga de novo.`:''}</p>
 <button class="go big" id="pnnext">${r.over?'Ver o resultado':'Próxima vez →'}</button></section>`+vBoard()}
 return `<section class="stage center">${K.champ(g.teams,'Time campeão')}${K.rank(g.teams)}<div class="row" style="margin-top:22px"><button class="go" id="pnagain">Jogar de novo com os mesmos times</button><button class="ghost" id="pnnew2">Mudar times</button></div></section>`;
}
function vCards(){return `<section><div class="bar"><h1>Cartas da galera</h1></div><p class="lead" style="margin:0;text-align:left">O jogo já vem com ${(window.ESPECTROS||[]).length} espectros. Crie os seus, um por linha, com as duas pontas separadas por uma barra vertical.</p>
 <textarea id="pncustom" rows="10" style="margin-top:14px;max-width:700px" placeholder="Rolê fraco | Rolê lendário&#10;Pedro sóbrio | Pedro na festa">${esc(P.custom)}</textarea><p class="note">Tudo é salvo enquanto você digita.</p></section>`}
function vRules(){return `<section class="rules"><h1>Como jogar</h1><ol>
<li><b>Times:</b> dois times. Em cada vez, uma pessoa do time da vez é o médium. O médium vai mudando.</li>
<li><b>O alvo:</b> só o médium olha a tela. Ele vê uma carta com duas pontas (tipo Frio e Quente) e onde o alvo caiu entre elas.</li>
<li><b>A pista:</b> o médium fala uma pista que fique naquele ponto. Exemplo: entre Frio e Quente, com o alvo quase no Quente, a pista pode ser “café recém-passado”.</li>
<li><b>O ponteiro:</b> o time conversa e gira o ponteiro. O médium fica quieto e não faz cara de nada.</li>
<li><b>O outro time:</b> chuta se o alvo está à esquerda ou à direita do ponteiro. Acertou, ganha 1 ponto.</li>
<li><b>Pontos:</b> no centro do alvo, 4 pontos; nas faixas do lado, 3; nas pontas, 2; fora, nada.</li>
<li><b>Regra da virada:</b> se o time acertou na mosca (4) e mesmo assim continua atrás, joga de novo.</li>
<li><b>Fim:</b> ganha quem chegar primeiro a 10 pontos (ou 15). Se os dois passarem juntos, ganha quem tiver mais.</li>
</ol><p class="note">É a nossa versão de jogos de espectro como o Sintonia, com cartas próprias.</p></section>`}
function render(){navOn(VIEWS,P.view);app.innerHTML=P.view==='cards'?vCards():P.view==='rules'?vRules():P.g?vGame():vSetup();save()}

/* ---------- ações ---------- */
function start(){
 const teams=P.teams.map((t,i)=>({n:t.n.trim()||'Time '+(i+1),pl:people(t.p),s:0,ti:0}));
 if(!cards().length){flash('Faltam cartas');return}
 NJ.roster.merge(teams.flatMap(t=>t.pl));
 P.g={teams,turn:0,stage:'ready',deck:buildDeck(),di:0,card:null,tgt:50,dial:50,clue:'',res:null,again:false,target:P.target};
 nextCard(P.g);P.view='game';render();
}
function reveal(lr){
 const g=P.g,t=g.teams[g.turn],o=g.teams[1-g.turn],pts=score(g.dial,g.tgt);
 const side=g.tgt<g.dial?'l':g.tgt>g.dial?'r':'';const lrp=side&&side===lr?1:0;
 t.s+=pts;o.s+=lrp;
 const over=g.teams.some(x=>x.s>=g.target)&&g.teams[0].s!==g.teams[1].s;
 const again=!over&&pts===4&&t.s<o.s;
 g.res={pts,lr:lrp,again,over};g.stage='rev';pts?sOk():beep(200,.3,'sawtooth');render();
}
function onClick(e){
 const b=e.target.closest('button,a');if(!b)return;if(K.arm(b))return;
 const d=b.dataset,id=b.id,g=P.g;
 if(d.v){P.view=d.v;render();return}
 if(K.teamsClick(b,P.teams)){render();return}
 if(d.ptg){P.target=+d.ptg;render();return}
 if(id==='pnstart'){start();return}
 if(!g)return;
 if(id==='pnshow'){g.stage='psy';beep(880,.12);render();return}
 if(id==='pnswap'){nextCard(g);render();return}
 if(id==='pnhide'){g.stage='dial';g.dial=50;g.clue='';render();return}
 if(d.nudge){g.dial=Math.max(0,Math.min(100,g.dial+ +d.nudge));render();return}
 if(id==='pnlock'){g.stage='lr';beep(600,.12);render();return}
 if(d.lr){reveal(d.lr);return}
 if(id==='pnnext'){const r=g.res,t=g.teams[g.turn];t.ti++;if(r.over){g.stage='end';sOk();render();return}if(!r.again)g.turn=1-g.turn;g.again=r.again;g.res=null;nextCard(g);g.stage='ready';render();return}
 if(id==='pnend'){g.stage='end';render();return}
 if(id==='pnnew'||id==='pnnew2'){P.g=null;render();return}
 if(id==='pnagain'){P.teams=g.teams.map(t=>({n:t.n,p:t.pl.join('\n')}));start();return}
}
function onInput(e){
 const t=e.target,g=P.g;
 if(K.teamsInput(t,P.teams)){save();return}
 if(t.id==='pncustom'){P.custom=t.value;save();return}
 if(!g)return;
 if(t.id==='pnclue'){g.clue=t.value;save();return}
 if(t.id==='pnrange'){g.dial=+t.value;const n=$('pneedle');if(n){const [x,y]=pt(g.dial,96);n.setAttribute('x2',x);n.setAttribute('y2',y)}save()}
}
function load(d){
 const s=d||K.store.get(KEY);
 P.teams=K.teamsLoad(s.teams).slice(0,2);P.target=[10,15].includes(s.target)?s.target:10;P.seen=obj(s.seen);P.custom=String(s.custom??'');
 P.g=s.g&&arr(s.g.teams).length===2&&arr(s.g.card).length===2?s.g:null;
 if(P.g&&P.g.stage==='psy')P.g.stage='ready';
 P.view=VIEWS.includes(s.view)?s.view:'game';
}
NJ.reg('ponteiro',{title:'Ponteiro',nav:[['game','Jogo'],['cards','Cartas da galera'],['rules','Como jogar']],load,snap:()=>JSON.parse(JSON.stringify(P)),render,onClick,onInput});
}
