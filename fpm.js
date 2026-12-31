/* Frase, Palavra, Mímica: 3 rodadas com frase, uma palavra e mímica. Dois jeitos (todo mundo na mesma rodada ou revezando a cada vez)
   e palavras iguais nas 3 rodadas ou novas a cada rodada. Inclui um sorteador avulso. */
{
const K=NJ.k,{$,esc,beep,sOk,sNo,sTick,flash,shuffle,arr,obj,navOn,people}=K,app=$('app');
const KEY='frase-palavra-mimica-v1',VIEWS=['game','sort','rules'];
const ROUNDS=[['Frase','Explique com quantas palavras quiser, sem falar a palavra nem pedaços dela.'],['Uma palavra','Só UMA palavra por carta. Pode repetir a mesma palavra, mas nada além dela.'],['Mímica','Só gestos. Nada de som, nem apontar pra objetos da sala.']];
let F={view:'game',teams:[{n:'Time 1',p:''},{n:'Time 2',p:''}],secs:45,size:30,mode:'rod',fresh:false,off:{},seen:{},sort:{off:{},mix:false,hide:false,cur:null},g:null};
const save=()=>K.store.set(KEY,F);
const themes=()=>(window.CARTAS||[]).map(t=>({id:t.id,n:t.n,w:t.c.map(c=>c[0])})).concat([{id:'filmes',n:'Filmes',w:(window.FILMES||[]).filter(l=>l[0]==='e').map(l=>l.split('|')[1])},{id:'series',n:'Séries',w:(window.FILMES||[]).filter(l=>l[0]==='s').map(l=>l.split('|')[1])}]);
const words=off=>[...new Set(themes().filter(t=>!off[t.id]).flatMap(t=>t.w))];
const themeOf=w=>themes().find(t=>t.w.includes(w))?.n||'';
function draw(n,off,seen){const a=words(off),un=shuffle(a.filter(w=>!seen[w])),se=shuffle(a.filter(w=>seen[w]));const o=un.concat(se).slice(0,n);o.forEach(w=>seen[w]=1);return o}
/* Jeito da vez: por rodada, todo mundo faz o mesmo; revezando, cada vez muda (Frase, Uma palavra, Mímica, e volta) */
const sty=g=>g.mode==='rev'?(g.k||0)%3:Math.min(g.round,2);
const pick=g=>{const t=g.teams[g.turn];return t.pl.length?t.pl[t.ti%t.pl.length]:''};

function vSetup(){
 return `<section class="setup"><h1>Frase, Palavra, Mímica</h1><p class="lead">O jogo sorteia um monte de palavras e cada time tenta adivinhar o máximo na sua vez. São três jeitos de explicar: com frases, com uma palavra só e com mímica.</p>
 <h2>Times</h2>${K.teamsBox(F.teams,4)}
 <h2>Jeito de jogar</h2><div class="row"><button class="chip ${F.mode==='rod'?'on':''}" data-fmode="rod">Por rodada</button><button class="chip ${F.mode==='rev'?'on':''}" data-fmode="rev">Revezando</button></div>
 <p class="stats">${F.mode==='rev'?'<b>Revezando:</b> cada vez é de um jeito. Um faz frase, o próximo faz uma palavra, o seguinte faz mímica, e volta pra frase.':'<b>Por rodada:</b> todo mundo faz frase na 1ª rodada, uma palavra na 2ª e mímica na 3ª.'}</p>
 <h2>Palavras</h2><div class="row"><button class="chip ${F.fresh?'':'on'}" data-ffresh="0">As mesmas nas 3 rodadas</button><button class="chip ${F.fresh?'on':''}" data-ffresh="1">Novas a cada rodada</button></div>
 <p class="stats">${F.fresh?'Quando o monte acaba, a próxima rodada sorteia palavras novas.':'As palavras voltam na rodada seguinte: a memória da galera ajuda (e atrapalha).'}</p>
 <h2>Tempo por vez</h2><div class="row">${[30,45,60].map(s=>`<button class="chip ${F.secs===s?'on':''}" data-fsecs="${s}">${s} s</button>`).join('')}</div>
 <h2>Quantas palavras${F.fresh?' por rodada':''}</h2><div class="row">${[20,30,40].map(s=>`<button class="chip ${F.size===s?'on':''}" data-fsize="${s}">${s}</button>`).join('')}</div>
 <h2>Temas</h2><div class="catpick">${themes().map(t=>`<button class="chip ${F.off[t.id]?'':'on'}" data-fth="${t.id}" aria-pressed="${!F.off[t.id]}">${esc(t.n)}<small>${t.w.length}</small></button>`).join('')}</div>
 <p class="stats"><b>${words(F.off).length}</b> palavras ligadas. Quer só sortear palavras pra outro jogo? Use a aba <b>Só sortear</b>.</p>
 <button class="go big" id="fstart" style="margin-top:14px">Começar</button></section>`;
}
function vBoard(){const g=F.g;return `<section class="scores">${g.teams.map((t,i)=>`<div class="pod ${i===g.turn&&g.stage!=='end'?'pick':''}"><div class="pn" style="min-height:0">${esc(t.n)}</div><div class="ps">${t.s}</div></div>`).join('')}
 ${g.stage!=='end'?'<div class="tools"><button class="ghost" id="fend" data-confirm="Encerrar a partida agora?">Encerrar partida</button><button class="ghost" id="fnew" data-confirm="Apagar esta partida?">Novo jogo</button></div>':''}</section>`}
function vGame(){
 const g=F.g,t=g.teams[g.turn],ex=pick(g),R=ROUNDS[sty(g)],rev=g.mode==='rev';
 const wn=g.round?(g.fresh?' Palavras novas nesta rodada.':' As mesmas palavras da rodada anterior.'):'';
 const head=`<div class="ch">Rodada ${g.round+1} de 3 · ${rev?'revezando':R[0]} · faltam ${g.left.length} de ${g.pool.length} palavras</div>`;
 if(g.stage==='intro')return rev?`<section class="stage center"><div class="ch">Rodada ${g.round+1} de 3</div><div class="big">Revezando</div><p class="lead">Cada vez é de um jeito, nesta ordem: <b>Frase</b>, <b>Uma palavra</b>, <b>Mímica</b>, e volta. A tela avisa antes de cada vez.${wn}</p><button class="go big" id="fok">Entendi</button></section>`+vBoard()
  :`<section class="stage center"><div class="ch">Rodada ${g.round+1} de 3</div><div class="big">${R[0]}</div><p class="lead">${R[1]}${wn}</p><button class="go big" id="fok">Entendi</button></section>`+vBoard();
 if(g.stage==='ready')return `<section class="stage center">${head}${rev?`<div class="ch" style="font-size:clamp(20px,4vw,30px)">Nesta vez: <b class="gold">${R[0]}</b></div>`:''}<div class="big">${ex?esc(ex)+' joga pelo '+esc(t.n):'Vez do '+esc(t.n)}</div>
 <p class="lead">${R[1]} Só quem joga olha a tela. ${g.secs} segundos.</p>${rev?`<p class="stats">Depois: ${ROUNDS[(sty(g)+1)%3][0]}, e então ${ROUNDS[(sty(g)+2)%3][0]}.</p>`:''}<button class="go big" id="fgo">Valendo!</button></section>`+vBoard();
 if(g.stage==='run'){const w=g.pool[g.cur];return `<section class="prun"><div class="ptop"><span class="pclock" id="fclk">${g.secs}</span><span>${esc(R[0])} · ${esc(t.n)} <b class="gold">+${g.log.filter(x=>x.ok).length}</b></span></div>
 <div class="pcard"><div class="pword" style="border:0;padding:0;margin:0">${esc(w)}</div></div>
 <div class="pbtns" style="grid-template-columns:1fr 1fr"><button class="ghost" id="fskip">Pular</button><button class="ok" id="fhit">Acertou</button></div></section>`}
 if(g.stage==='sum'){const oks=g.log.filter(x=>x.ok);return `<section class="stage center">${head}<div class="ch">Fim da vez do ${esc(t.n)}</div><div class="big">+${oks.length} ${oks.length===1?'ponto':'pontos'}</div>
 <p>Errou algum toque? Toque na palavra pra desfazer o acerto.</p>
 <div class="who">${g.log.map((x,i)=>x.ok?`<button class="chip on" data-fun="${i}">${esc(g.pool[x.i])}</button>`:'').join('')||'<p>Nenhum acerto nessa vez.</p>'}</div>
 <button class="go big" id="fconf">Confirmar</button></section>`+vBoard()}
 return `<section class="stage center">${K.champ(g.teams,'Time campeão')}${K.rank(g.teams)}<div class="row" style="margin-top:22px"><button class="go" id="fagain">Jogar de novo com os mesmos times</button><button class="ghost" id="fnew2">Mudar times</button></div></section>`;
}
function vSort(){
 const s=F.sort,c=s.cur;
 return `<section class="stage center"><h1>Só sortear</h1><p class="lead">Sorteia uma palavra pra qualquer brincadeira: mímica, desenho, explicar, fazer uma frase. Com “Embaralhar letras” ligado, vira um desafio de desembaralhar.</p>
 <div class="catpick">${themes().map(t=>`<button class="chip ${s.off[t.id]?'':'on'}" data-sth="${t.id}" aria-pressed="${!s.off[t.id]}">${esc(t.n)}</button>`).join('')}</div>
 <div class="row"><button class="chip ${s.mix?'on':''}" id="smix" aria-pressed="${s.mix}">Embaralhar letras</button><button class="chip ${s.hide?'on':''}" id="shid" aria-pressed="${s.hide}">Esconder até tocar</button></div>
 <div class="pcard" style="max-width:640px;margin:18px auto">${c?(s.hide&&!c.open?`<button class="go big" id="sopen">Mostrar a palavra</button>`:`<div class="ch" style="color:#a30d25">${esc(c.t)}</div><div class="pword" style="border:0;padding:0;margin:0">${esc(s.mix?c.x:c.w)}</div>${s.mix?`<details class="full" style="margin-top:10px"><summary>Ver a resposta</summary><p style="font-weight:800">${esc(c.w)}</p></details>`:''}`):'<p style="font-weight:800">Toque em sortear</p>'}</div>
 <button class="go big" id="sdraw">Sortear palavra</button></section>`;
}
function vRules(){return `<section class="rules"><h1>Como jogar</h1><ol>
<li><b>Palavras:</b> o jogo sorteia de 20 a 40 palavras. No começo dá pra escolher se as mesmas valem pras três rodadas ou se cada rodada sorteia palavras novas.</li>
<li><b>Jeito de jogar:</b> <i>Por rodada</i>, todo mundo faz frase na 1ª rodada, uma palavra na 2ª e mímica na 3ª. <i>Revezando</i>, cada vez é de um jeito: um faz frase, o próximo uma palavra, o seguinte mímica, e volta pra frase.</li>
<li><b>Vez:</b> uma pessoa do time segura a tela e faz o time adivinhar o máximo de palavras antes do tempo acabar. Pode pular e a palavra volta pro monte.</li>
<li><b>Frase:</b> pode falar à vontade, menos a palavra.</li>
<li><b>Uma palavra:</b> só uma palavra por carta. Com as mesmas palavras, lembrar das rodadas anteriores ajuda muito.</li>
<li><b>Mímica:</b> só gestos, sem nenhum som.</li>
<li><b>Fim da rodada:</b> quando acabam as palavras do monte, a vez termina e começa a próxima rodada, com as mesmas palavras de novo ou com palavras novas.</li>
<li><b>Pontos:</b> 1 por acerto. Depois das três rodadas, ganha o time com mais pontos.</li>
</ol></section>`}
function render(){navOn(VIEWS,F.view);app.innerHTML=F.view==='sort'?vSort():F.view==='rules'?vRules():F.g?vGame():vSetup();save()}

function start(){
 const teams=F.teams.map((t,i)=>({n:t.n.trim()||'Time '+(i+1),pl:people(t.p),s:0,ti:0}));
 const pool=draw(F.size,F.off,F.seen);if(pool.length<5){flash('Ligue mais temas');return}
 NJ.roster.merge(teams.flatMap(t=>t.pl));
 F.g={teams,turn:0,round:0,k:0,mode:F.mode,fresh:F.fresh,pool,left:shuffle(pool.map((_,i)=>i)),cur:-1,stage:'intro',end:0,log:[],secs:F.secs};F.view='game';render();
}
function endTurn(){const g=F.g;if(g.cur>=0&&!g.log.some(x=>x.i===g.cur&&x.ok)&&!g.left.includes(g.cur))g.left.push(g.cur);g.cur=-1;g.end=0;g.stage='sum';sNo();render()}
function nextWord(){const g=F.g;if(!g.left.length){endTurn();return}g.cur=g.left.shift();render()}
function onClick(e){
 const b=e.target.closest('button,a');if(!b)return;if(K.arm(b))return;
 const d=b.dataset,id=b.id,g=F.g,s=F.sort;
 if(d.v){F.view=d.v;render();return}
 if(K.teamsClick(b,F.teams)){render();return}
 if(d.fsecs){F.secs=+d.fsecs;render();return}
 if(d.fsize){F.size=+d.fsize;render();return}
 if(d.fmode){F.mode=d.fmode==='rev'?'rev':'rod';render();return}
 if(d.ffresh){F.fresh=d.ffresh==='1';render();return}
 if(d.fth){if(F.off[d.fth])delete F.off[d.fth];else F.off[d.fth]=1;render();return}
 if(id==='fstart'){start();return}
 if(d.sth){if(s.off[d.sth])delete s.off[d.sth];else s.off[d.sth]=1;render();return}
 if(id==='smix'){s.mix=!s.mix;render();return}
 if(id==='shid'){s.hide=!s.hide;render();return}
 if(id==='sopen'){if(s.cur)s.cur.open=true;render();return}
 if(id==='sdraw'){const w=draw(1,s.off,F.seen)[0];if(!w){flash('Ligue pelo menos um tema');return}s.cur={w,t:themeOf(w),x:K.scramble(w),open:false};beep(700,.08);render();return}
 if(!g)return;
 if(id==='fok'){g.stage='ready';render();return}
 if(id==='fgo'){g.log=[];g.end=Date.now()+g.secs*1000;g.stage='run';beep(880,.15);nextWord();return}
 if(id==='fhit'){g.log.push({i:g.cur,ok:1});sOk();g.cur=-1;nextWord();return}
 if(id==='fskip'){g.log.push({i:g.cur,ok:0});g.left.push(g.cur);g.cur=-1;beep(500,.08);nextWord();return}
 if(d.fun!=null){const x=g.log[+d.fun];x.ok=0;if(!g.left.includes(x.i))g.left.push(x.i);render();return}
 if(id==='fconf'){const t=g.teams[g.turn];t.s+=g.log.filter(x=>x.ok).length;t.ti++;g.log=[];g.turn=(g.turn+1)%g.teams.length;g.k=(g.k||0)+1;
  if(!g.left.length){g.round++;if(g.round>=3){g.stage='end';sOk();render();return}
   if(g.fresh){const np=draw(g.pool.length,F.off,F.seen);if(np.length>=5)g.pool=np}
   g.left=shuffle(g.pool.map((_,i)=>i));g.stage='intro'}else g.stage='ready';render();return}
 if(id==='fend'){g.stage='end';g.end=0;render();return}
 if(id==='fnew'||id==='fnew2'){F.g=null;render();return}
 if(id==='fagain'){F.teams=g.teams.map(t=>({n:t.n,p:t.pl.join('\n')}));start();return}
}
function onInput(e){if(K.teamsInput(e.target,F.teams))save()}
let last=0;
setInterval(()=>{
 const g=F.g;if(NJ.active!=='fpm'||!g||g.stage!=='run'||!g.end)return;
 const rem=g.end-Date.now(),s=Math.max(0,Math.ceil(rem/1000)),el=$('fclk');
 if(el){el.textContent=s;el.classList.toggle('low',s<=10)}
 if(s<=5&&s>0&&s!==last)sTick();last=s;
 if(rem<=0)endTurn();
},200);
function load(d){
 const s=d||K.store.get(KEY);
 F.teams=K.teamsLoad(s.teams);F.secs=[30,45,60].includes(s.secs)?s.secs:45;F.size=[20,30,40].includes(s.size)?s.size:30;F.mode=s.mode==='rev'?'rev':'rod';F.fresh=!!s.fresh;F.off=obj(s.off);F.seen=obj(s.seen);
 const so=obj(s.sort);F.sort={off:obj(so.off),mix:!!so.mix,hide:!!so.hide,cur:so.cur&&so.cur.w?so.cur:null};
 F.g=s.g&&arr(s.g.pool).length&&arr(s.g.left)?s.g:null;
 if(F.g&&F.g.stage==='run'&&(!F.g.end||F.g.end<Date.now())){if(F.g.cur>=0&&!F.g.left.includes(F.g.cur))F.g.left.push(F.g.cur);F.g.cur=-1;F.g.stage='sum'}
 F.view=VIEWS.includes(s.view)?s.view:'game';
}
NJ.reg('fpm',{title:'Frase, Palavra, Mímica',nav:[['game','Jogo'],['sort','Só sortear'],['rules','Como jogar']],load,snap:()=>JSON.parse(JSON.stringify(F)),render,onClick,onInput});
}
