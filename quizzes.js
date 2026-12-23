/* Cinco jogos que usam o motor NJ.quiz: Três Dicas, Que Filme É Esse?, Embaralhou, Palpite Certo e Quem é Mais Provável? */
{
const K=NJ.k,esc=K.esc;
const split=l=>l.split(/\s*[;|]\s*/).map(s=>s.trim());

/* ---------- Três Dicas ---------- */
const dicas=(window.DICAS||[]).map(l=>l.split('|'));
NJ.quiz({id:'dicas',key:'tres-dicas-v1',title:'Três Dicas',
 lead:'Uma palavra secreta e até três dicas, da mais difícil pra mais fácil. Quem gritar a resposta certa primeiro leva: 3 pontos na primeira dica, 2 na segunda, 1 na terceira.',
 units:['solo','duplas'],counts:[10,20,30],
 cats:()=>[{id:'all',n:'Todas',items:dicas}],keyOf:it=>it[0],
 steps:()=>2,stepLabel:(it,s)=>`Dar a ${s+2}ª dica`,pts:(it,s)=>3-s,
 ctx:(it,s)=>({title:'Três Dicas',text:[1,2,3].filter(k=>k-1<=s).map(k=>`${k}ª dica: ${it[k]}`).join('\n')}),
 card:(it,s,rev)=>`<div class="dcard">${[1,2,3].map(k=>`<div class="dica ${k-1<=s?'':'off'}"><span>${k}ª dica</span><b>${k-1<=s?esc(it[k]):'?'}</b></div>`).join('')}</div>${rev?`<div class="a">${esc(it[0])}</div>`:''}`,
 custom:{help:'Uma carta por linha: resposta; dica 1; dica 2; dica 3 (da mais difícil pra mais fácil). Bom pra apelidos e piadas internas.',ex:'Churrasco do Pedro; Sempre atrasa; Linguiça; Casa do Pedro',parse:l=>{const p=split(l);return p.length>=4&&p[0]?p.slice(0,4):null}},
 rules:`<ol><li><b>Quem lê:</b> uma pessoa cuida da tela e lê as dicas em voz alta. Ela não joga nessa carta (ou joguem todo mundo junto, olhando a TV).</li>
 <li><b>Dicas:</b> comece pela 1ª dica. Cada pessoa pode chutar uma vez por dica; errou, espera a próxima.</li>
 <li><b>Pontos:</b> acertou na 1ª dica, 3 pontos; na 2ª, 2 pontos; na 3ª, 1 ponto. Toque no nome de quem acertou antes de abrir a próxima dica.</li>
 <li><b>Ninguém acertou:</b> mostre a resposta e passe pra próxima carta.</li></ol>`});

/* ---------- Que Filme É Esse? ---------- */
const filmes=(window.FILMES||[]).map(l=>l.split('|'));
const EQ=it=>it[0]==='s'?'Que série é essa?':'Que filme é esse?';
NJ.quiz({id:'filme',key:'que-filme-v1',title:'Que Filme É Esse?',
 lead:'Três tipos de carta: adivinhar o filme ou a série pelos emojis (com mais pistas se ninguém acertar) e perguntas de cinema. Quem gritar a resposta certa primeiro pontua.',
 units:['solo','duplas'],counts:[10,20,30],catLabel:'Tipos de carta',
 cats:()=>[{id:'e',n:'Que filme é esse?',items:filmes.filter(f=>f[0]==='e')},{id:'s',n:'Que série é essa?',items:filmes.filter(f=>f[0]==='s')},{id:'t',n:'Perguntas de cinema',items:filmes.filter(f=>f[0]==='t')}],
 keyOf:it=>it.join('|'),
 steps:it=>it[0]!=='t'?2:0,stepLabel:(it,s)=>s===0?'Contar a história':'Dar a dica final',pts:(it,s)=>it[0]!=='t'?3-s:2,
 ctx:(it,s)=>it[0]!=='t'?{title:EQ(it),text:[it[2],s>=1?it[3]:'',s>=2?'Dica: '+it[4]:''].filter(Boolean).join('\n')}:{title:'Pergunta de cinema',text:it[2]},
 card:(it,s,rev)=>(it[0]!=='t'?`<div class="ch">${EQ(it)}</div><div class="emo" aria-label="Emojis ${it[0]==='s'?'da série':'do filme'}">${esc(it[2])}</div>${s>=1?`<p class="q2">${esc(it[3])}</p>`:''}${s>=2?`<p class="hint" style="font-size:18px">Dica: <b>${esc(it[4])}</b></p>`:''}`
  :`<div class="ch">Pergunta de cinema</div><div class="q" style="font-size:clamp(24px,3.6vw,44px)">${esc(it[2])}</div>`)+(rev?`<div class="a">${esc(it[1])}</div>`:''),
 custom:{help:'Uma carta por linha. Pra adivinhar pelo emoji: filme; emojis; história; dica. Pra pergunta: resposta; pergunta.',ex:'Shrek; 👹🐴👸; Um ogro vai resgatar uma princesa; DreamWorks\nTom Hanks; Quem fez Forrest Gump?',
  parse:l=>{const p=split(l);if(p.length>=4&&p[0])return ['e',p[0],p[1],p[2],p[3]];if(p.length>=2&&p[0]&&p[1])return ['t',p[0],p[1]];return null}},
 rules:`<ol><li><b>Emojis:</b> a carta começa só com emojis. Ninguém acertou? Toque pra contar a história do filme ou da série, e depois a dica final. Vale 3, 2 ou 1 ponto.</li>
 <li><b>Perguntas:</b> uma pergunta direta sobre cinema, sem alternativas. Vale 2 pontos.</li>
 <li><b>Quem acertou:</b> toque no nome de quem gritou primeiro com a resposta certa. Vale o nome em português ou em inglês.</li></ol>`});

/* ---------- Embaralhou ---------- */
const emb=(window.CARTAS||[]).map(t=>({id:t.id,n:t.n,items:t.c.map(c=>[c[0],t.n])}));
NJ.quiz({id:'embaralha',key:'embaralhou-v1',title:'Embaralhou',
 lead:'As letras de uma palavra aparecem fora de ordem. Quem desembaralhar primeiro e gritar a palavra certa pontua. Se travar, dá pra pedir o tema e a primeira letra.',
 units:['solo','duplas'],counts:[10,20,30],
 cats:()=>emb,keyOf:it=>it[0],prep:it=>K.scramble(it[0]),
 steps:()=>2,stepLabel:(it,s)=>s===0?'Mostrar o tema':'Mostrar a primeira letra',pts:(it,s)=>3-s,
 ctx:(it,s,x)=>{const w=String(it[0]);return {title:'Embaralhou'+(s>=1?' · tema: '+it[1]:''),text:String(x||'').split(' ').map(p=>[...p].join(' ')).join('   /   ')+'\n'+w.replace(/ /g,'').length+' letras'+(w.includes(' ')?', '+w.split(' ').length+' palavras':'')+(s>=2?'\nComeça com '+w[0].toUpperCase():'')}},
 card:(it,s,rev,x)=>`<div class="tiles" aria-label="Letras embaralhadas: ${esc(x)}">${[...(x||'')].map(ch=>ch===' '?'<i class="sp"></i>':`<span>${esc(ch)}</span>`).join('')}</div>
  <p class="stats">${String(it[0]).replace(/ /g,'').length} letras${String(it[0]).includes(' ')?`, ${String(it[0]).split(' ').length} palavras`:''}</p>
  ${s>=1?`<p class="hint" style="font-size:18px">Tema: <b>${esc(it[1])}</b></p>`:''}${s>=2?`<p class="hint" style="font-size:18px">Começa com <b>${esc(String(it[0])[0].toUpperCase())}</b></p>`:''}${rev?`<div class="a">${esc(it[0])}</div>`:''}`,
 custom:{help:'Uma palavra ou expressão por linha. Opcional: palavra; tema.',ex:'Churrasqueira; Casa\nPraia Grande',parse:l=>{const p=split(l);return p[0]?[p[0],p[1]||'Da galera']:null}},
 rules:`<ol><li><b>Letras:</b> a palavra aparece embaralhada. Acentos ficam no lugar da letra.</li>
 <li><b>Pontos:</b> sem ajuda vale 3; depois do tema, 2; depois da primeira letra, 1.</li>
 <li><b>Quem acertou:</b> toque no nome de quem gritou certo primeiro, depois passe pra próxima.</li>
 <li><b>Junto com outro jogo:</b> no Frase, Palavra, Mímica há um sorteador que também embaralha palavras.</li></ol>`});

/* ---------- Palpite Certo ---------- */
const B=window.BANK||{cats:[],finals:[]};
const pcats=()=>B.cats.map(c=>({id:c.id,n:c.n,items:c.q.map(q=>[c.n,q[0],q[1],q[2]])})).concat([{id:'perto',n:'Chute numérico',items:B.finals.filter(f=>f.length>3).map(f=>['Chute numérico: mais perto ganha',3,f[1],f[2]])}]);
NJ.quiz({id:'palpite',key:'palpite-certo-v1',title:'Palpite Certo',
 lead:'Quiz sem alternativas, em duplas. A dupla cochicha, escreve a resposta num papel e todo mundo mostra ao mesmo tempo. Quem acertou ganha os pontos do nível da pergunta.',
 units:['duplas','solo'],counts:[10,20,30],catLabel:'Assuntos',
 cats:pcats,keyOf:it=>it[2],
 steps:()=>0,stepLabel:()=>'',pts:it=>+it[1]||1,awardLabel:'Quem acertou? Toque em todas as duplas que acertaram.',
 ctx:it=>({title:it[0]+(String(it[0]).startsWith('Chute')?'':' · nível '+it[1]),text:it[2]}),
 card:(it,s,rev)=>`<div class="ch">${esc(it[0])}${it[0].startsWith('Chute')?'':` · nível ${esc(it[1])}`}</div><div class="q" style="font-size:clamp(24px,3.8vw,46px)">${esc(it[2])}</div>${rev?`<div class="a">${esc(it[3])}</div>`:''}`,
 custom:{help:'Uma pergunta por linha: pergunta; resposta; nível de 1 a 5 (opcional).',ex:'Em que ano a galera se conheceu?; 2015; 3',parse:l=>{const p=split(l);if(!(p[0]&&p[1]))return null;const n=Math.min(5,Math.max(1,parseInt(p[2])||2));return ['Da galera',n,p[0],p[1]]}},
 rules:`<ol><li><b>Duplas:</b> cada dupla tem papel e caneta. A pergunta aparece sem alternativas.</li>
 <li><b>Responder:</b> a dupla conversa baixinho e escreve uma resposta só. Quando todas escreverem, mostram juntas.</li>
 <li><b>Pontos:</b> a pergunta vale o nível dela, de 1 a 5. Toque em todas as duplas que acertaram e depois mostre a resposta.</li>
 <li><b>Chute numérico:</b> nessas, ganha 3 pontos a dupla que chegar mais perto do número.</li>
 <li><b>Sem papel?</b> Joguem em ordem: cada dupla responde em voz alta uma pergunta por vez.</li></ol>`});

/* ---------- Quem é Mais Provável? ---------- */
NJ.quiz({id:'provavel',key:'mais-provavel-v1',title:'Quem é Mais Provável?',
 lead:'Uma pergunta pro grupo, uma contagem de 3 e todo mundo aponta ao mesmo tempo pra pessoa mais provável. No modo livre é só pra rir e discutir. No modo em duplas, a dupla pontua se os dois apontarem pra mesma pessoa.',
 units:['duplas'],counts:[15,30,50],free:['Livre, só pra conversar','Em duplas, valendo ponto'],freeDefault:true,
 cats:()=>[{id:'all',n:'Todas',items:window.PROVAVEL||[]}],keyOf:it=>it,
 steps:()=>1,countdown:true,stepLabel:()=>'3, 2, 1… apontem!',pts:()=>1,answer:false,
 awardLabel:'Quais duplas apontaram as duas pra mesma pessoa?',
 ctx:it=>({title:'Quem é mais provável de…',text:it+'?'}),
 card:(it,s)=>`<div class="ch">Quem é mais provável de…</div><div class="q" style="font-size:clamp(28px,4.4vw,56px)">${esc(it)}?</div><div id="qcd" class="cd" aria-live="polite">${s>=1?'Apontem!':''}</div>`,
 custom:{help:'Uma pergunta por linha, só o final da frase (o jogo já põe “Quem é mais provável de…”).',ex:'chegar atrasado no churrasco\nesquecer o próprio aniversário',parse:l=>{const t=l.replace(/^quem (é|e) (o |a )?mais prov[aá]vel de\s*/i,'').replace(/\?+$/,'').trim();return t||null}},
 rules:`<ol><li><b>Pergunta:</b> leia em voz alta. Toque em “3, 2, 1… apontem!” e, no fim da contagem, todo mundo aponta pra alguém ao mesmo tempo.</li>
 <li><b>Modo livre:</b> não tem ponto. Quem recebeu mais dedos explica (ou se defende).</li>
 <li><b>Modo em duplas:</b> a dupla que apontou as duas pra mesma pessoa ganha 1 ponto. Sem combinar antes!</li></ol>`});
}
