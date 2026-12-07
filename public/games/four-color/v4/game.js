'use strict';
const $=id=>document.getElementById(id);
const levels=[[4,24],[5,35],[5,35],[6,42],[7,56]], times=[60,40,30,20,15];
const drawOpeningChance=[0,0,0.25,0.4,0.55];
const colors=['紅','藍','黃','綠'], inks=['#a53238','#236486','#90600b','#306c4a'];
levels.forEach(([h,n],i)=>$('level').add(new Option('第 '+(i+1)+' 級 · '+h+' 張／共 '+n+' 張',i)));
times.forEach((n,i)=>$('speed').add(new Option('第 '+(i+1)+' 級 · '+n+' 秒',n)));
let g,deadline,remaining=0,paused=false;
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function openingHands(deck,count,answers,level){
 if(Math.random()<drawOpeningChance[level]){
  // Reserve both answers for the first draws, and reject hands with a legal new meld.
  for(let attempt=0;attempt<40;attempt++){
   const hands=[[],[]];
   const rest=[];
   for(const x of shuffle([...deck])){
    const matchesHole=answers.some(a=>a.n===x.n&&a.c===x.c);
    const hand=hands.find(h=>h.length<count && !matchesHole &&
     !h.some((a,i)=>h.slice(i+1).some(b=>legalNew([a,b,x]))));
    if(hand)hand.push(x);else rest.push(x);
   }
   if(hands.every(h=>h.length===count)){
    deck.splice(0,deck.length,...rest,answers[1],answers[0]);
    return hands;
   }
  }
 }
 return answers.map(x=>shuffle([x,...deck.splice(0,count-1)]));
}
function deal(){
 const [count,total]=levels[+$('level').value], deck=[],max=Math.min(9,Math.floor(total/4));
 for(let i=0;i<total;i++) deck.push({id:i,n:1+Math.floor(i/4)%max,c:i%4});
 shuffle(deck);
 const base=1+Math.floor(Math.random()*(max-3)),color=Math.floor(Math.random()*4);
 const sequence=Array.from({length:4},(_,i)=>base+i);
 // Both puzzles use real cards from the deck, even at the smallest level.
 const num=shuffle(Array.from({length:max},(_,i)=>i+1).filter(n=>!sequence.includes(n)))[0];
 const order=shuffle([0,1,2,3]);
 function take(n,c){return deck.splice(deck.findIndex(x=>x.n===n&&x.c===c),1)[0]}
 const set=order.slice(0,3).map(c=>take(num,c)),seed=take(num,order[3]);
 const gap=1+Math.floor(Math.random()*2);
 const run=sequence.filter((_,i)=>i!==gap).map(n=>take(n,color)),missing=take(sequence[gap],color);
 const mode=$('mode').value;
 g={names:mode==='ot'?['團體','治療師']:mode==='cpu'?['玩家','電腦']:['玩家一','玩家二'],mode,sec:+$('speed').value,deck,max,score:[0,0],played:[],
 hands:openingHands(deck,count,[seed,missing],+$('level').value),
 rows:[{kind:'set',cards:set,goal:4},{kind:'run',cards:run,start:base,goal:4}],p:0,turn:1,pass:0,selected:[],msg:'',over:false};
 $('setup').hidden=true;$('game').hidden=false;begin()
}
function begin(){
 paused=false;deadline=Date.now()+g.sec*1000;g.selected=[];g.msg='點手牌試填空格，再確認出牌；也可選三張以上另組一列。';render();
}
function clock(){
 if(!g||g.over||paused)return;
 const cpu=isCPU(),left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
 $('clock').textContent=cpu?'電腦選牌中…':left?'思考時間　'+left+' 秒':'可以出牌，也可繼續想';
 $('play').disabled=cpu;$('draw').disabled=cpu;
 if(cpu&&Date.now()>=deadline-g.sec*1000+1000)computer()
}
function isCPU(){return g.mode==='cpu'&&g.p===1}
function legalNew(cards){
 if(cards.length<3)return '';
 if(cards.every(x=>x.n===cards[0].n)&&new Set(cards.map(x=>x.c)).size===cards.length)return 'set';
 const s=[...cards].sort((a,b)=>a.n-b.n);
 return s.every((x,i)=>x.c===s[0].c&&x.n===s[0].n+i)?'run':''
}
function fits(row,x){
 if(row.kind==='set')return row.cards[0].n===x.n&&!row.cards.some(y=>y.c===x.c);
 if(row.cards[0].c!==x.c||row.cards.some(y=>y.n===x.n))return false;
 if(row.goal)return x.n>=row.start&&x.n<row.start+row.goal&&row.cards.length<row.goal;
 return !!legalNew([...row.cards,x])
}
function moveFor(cards){
 if(cards.length===1){const at=g.rows.findIndex(r=>fits(r,cards[0]));if(at>=0)return {cards,at}}
 const kind=legalNew(cards);return kind?{cards,kind}:null
}
function suggested(){
 const h=g.hands[g.p];
 for(const x of h){const m=moveFor([x]);if(m)return m}
 for(let i=0;i<h.length;i++)for(let j=i+1;j<h.length;j++)for(let k=j+1;k<h.length;k++){
 const m=moveFor([h[i],h[j],h[k]]);if(m)return m}
 return null
}
function nextPuzzle(previous){
 const nextHand=shuffle([...g.hands[1-g.p]]);
 // Prefer a fresh answer, so a replacement looks different even with duplicate cards.
 const oldAnswer=previous.answer;
 const answer=nextHand.find(x=>x.n!==oldAnswer.n||x.c!==oldAnswer.c)||nextHand[0];
 let kind=previous.kind;
 if(answer.n===oldAnswer.n&&answer.c===oldAnswer.c)kind=kind==='set'?'run':'set';
 if(kind==='set'){
  const cards=colors.flatMap((_,c)=>c===answer.c?[]:[{n:answer.n,c}]);
  return {kind,cards,goal:4};
 }
 const starts=Array.from({length:g.max-3},(_,i)=>i+1)
  .filter(n=>n<=answer.n&&answer.n<n+4);
 const interior=starts.filter(n=>answer.n>n&&answer.n<n+3);
 const start=shuffle(interior.length?interior:starts)[0];
 const cards=Array.from({length:4},(_,i)=>({n:start+i,c:answer.c})).filter(x=>x.n!==answer.n);
 return {kind,cards,start,goal:4};
}
function scoreLine(){return g.names.map((n,i)=>n+' '+g.score[i]+' 分').join('　／　')}
function commit(m){
 let earned=false;
 if(m.at===undefined){
  g.rows.push({kind:m.kind,cards:[...m.cards]});
  earned=true;
 }else{
  const row=g.rows[m.at];
  row.cards.push(...m.cards);
  if(row.goal&&row.cards.length===row.goal){
   // Printed clues on replacement puzzles do not consume draw-pile cards.
   g.played.push(...row.cards.filter(x=>x.id!==undefined));
   g.rows[m.at]=nextPuzzle({...row,answer:m.cards[0]});
   earned=true;
  }
 }
 g.hands[g.p]=g.hands[g.p].filter(x=>!m.cards.includes(x));g.pass=0;
 let note=g.names[g.p]+'出了 '+m.cards.map(name).join('、');
 if(earned){g.score[g.p]+=5;note+='，完成一組，＋5 分'}
 endTurn(note);
}
function name(x){return colors[x.c]+x.n}
function draw(){
 let note=g.names[g.p];
 if(g.deck.length){g.hands[g.p].push(g.deck.pop());g.pass=0;note+='抽了一張牌'}
 else{g.pass++;note+='跳過本回合'}
 endTurn(note)
}
function endTurn(note){
 if(!g.hands[g.p].length||g.pass===2){result();return}
 g.p=1-g.p;g.turn++;
 if(g.mode!=='cpu'){
 paused=true;$('hand').replaceChildren();
 modal('輪到'+g.names[g.p],note+'。請將操作交給'+g.names[g.p]+'。',[['顯示手牌',begin]])
 }else{begin();g.msg=note+'。'+(isCPU()?'':'請選牌。');render()}
}
function computer(){const m=suggested();if(m)commit(m);else draw()}
function tile(x,click){
 const t=document.createElement(click?'button':'span');t.className='tile';t.style.setProperty('--ink',inks[x.c]);
 t.innerHTML='<b>'+x.n+'</b><small>'+colors[x.c]+'</small>';
 if(click){const chosen=g.selected.includes(x);t.classList.toggle('selected',chosen);t.setAttribute('aria-pressed',chosen);t.setAttribute('aria-label',name(x));t.onclick=()=>{g.selected=chosen?g.selected.filter(y=>y!==x):[...g.selected,x];const move=moveFor(g.selected);
 g.msg=g.selected.length===1&&move?.at!==undefined?'已試放到第 '+(move.at+1)+' 列，按「確認出牌」送出。':'已選 '+g.selected.length+' 張';render()}}
 return t
}
function render(){
 $('turn').textContent='輪到'+g.names[g.p];$('round').textContent='第 '+g.turn+' 回合　／　'+$('mode').selectedOptions[0].text;
 $('score').textContent=scoreLine();$('deckCount').textContent='牌庫 '+g.deck.length+' 張';$('rows').replaceChildren();
 const preview=g.selected.length===1?moveFor(g.selected):null;
 g.rows.forEach((r,i)=>{
 const row=document.createElement('div');row.className='boardRow';
 const label=document.createElement('div');label.className='rowName';label.textContent=(i+1)+' · '+(r.kind==='set'?'同數字':'同色連號');
 const sub=document.createElement('small');sub.textContent=r.goal?(r.cards.length===r.goal?'已集滿四張':r.kind==='set'?'補一張不同色的 '+r.cards[0].n:'找出缺的數字'):'可以接牌';label.append(sub);
 const group=document.createElement('div');group.className='cards';const trial=preview?.at===i?g.selected[0]:null;let slots=trial?[...r.cards,trial]:[...r.cards];
 if(r.kind==='run'){slots.sort((a,b)=>a.n-b.n);if(r.goal)slots=Array.from({length:r.goal},(_,j)=>slots.find(x=>x.n===r.start+j))}
 else if(r.goal)while(slots.length<r.goal)slots.push(null);
 slots.forEach(x=>{if(x){const card=tile(x);if(x===trial){card.classList.add('trial');card.querySelector('small').append('・試放')}group.append(card)}else{const hole=document.createElement('span');hole.className='tile hole';hole.textContent='？';group.append(hole)}});
 row.append(label,group);$('rows').append(row)
 });
 $('handTitle').textContent=g.names[g.p]+'的手牌 · '+g.hands[g.p].length+' 張';$('hand').replaceChildren();
 if(!isCPU())g.hands[g.p].forEach(x=>$('hand').append(tile(x,true)));
 $('message').textContent=g.msg;$('draw').textContent=g.deck.length?'抽一張':'跳過回合';
 $('hint').disabled=$('clear').disabled=isCPU();clock()
}
function modal(title,body,buttons){
 $('dt').textContent=title;$('dd').replaceChildren();body.split('\n').forEach(s=>{const p=document.createElement('p');p.textContent=s;$('dd').append(p)});
 $('db').replaceChildren();buttons.forEach(([label,fn],i)=>{const b=document.createElement('button');b.textContent=label;if(!i)b.className='primary';b.onclick=()=>{$('modal').close();fn()};$('db').append(b)});$('modal').showModal()
}
function freeze(){if(g&&!g.over){remaining=Math.max(0,deadline-Date.now());paused=true}}
function resume(){if(g&&!g.over){deadline=Date.now()+remaining;paused=false;clock()}}
function result(){
 g.over=true;g.selected=[];render();const [a,b]=g.hands.map(h=>h.length);
 modal(a===b?'本局平手':g.names[a<b?0:1]+'獲勝！',g.names[0]+'剩 '+a+' 張，'+g.names[1]+'剩 '+b+' 張。共進行 '+g.turn+' 回合。\n'+scoreLine(),[['再玩一局',deal],['回到設定',()=>{g=null;$('setup').hidden=false;$('game').hidden=true}]])
}
$('modal').oncancel=e=>e.preventDefault();
$('start').onclick=deal;
$('rules').onclick=()=>{freeze();modal('怎麼玩？','① 每個題組只缺一張。補齊後得 5 分，原位立即換新題。點手牌可直接試填空格，選錯可取消。同數字要配不同顏色，連號要配同一種顏色。\n② 也可以一次選三張以上，另組同數字或同色連號。例如紅 3、紅 4、紅 5。另組成功得 5 分，可以繼續接牌。延長同一列不重複計分。\n③ 自己的回合隨時可以確認出牌或抽一張。倒數只作提醒。選錯可以重試。\n④ 先出完手牌者勝。若牌庫用盡且雙方連續跳過，或提早結束，手牌較少者勝。',[['知道了',resume]])};
$('pause').onclick=()=>{freeze();modal('遊戲已暫停','繼續後會接著剛才的時間。',[['繼續遊戲',resume]])};
$('finish').onclick=()=>{freeze();modal('要結束本局嗎？','將以目前的剩餘手牌數結算。',[['繼續遊戲',resume],['結算本局',result]])};
$('clear').onclick=()=>{g.selected=[];g.msg='已取消選牌。';render()};
$('hint').onclick=()=>{const m=suggested();g.msg=m?(m.at!==undefined?'看第 '+(m.at+1)+' 列，試著找 '+name(m.cards[0])+'。':'試著另組一列：'+m.cards.map(name).join('、')+'。'):'這手牌目前無法組合。可以'+(g.deck.length?'抽一張。':'跳過回合。');render()};
$('play').onclick=()=>{if(paused||isCPU()||g.over)return;const m=moveFor(g.selected);if(m)commit(m);else{g.msg='再看看：一張要能補入牌列；三張以上要同數不同色，或同色且連號。';render()}};
$('draw').onclick=()=>{if(!paused&&!isCPU()&&!g.over)draw()};
setInterval(clock,200);
