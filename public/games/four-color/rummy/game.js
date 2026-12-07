'use strict';
const $=id=>document.getElementById(id), main=$('main'), dialog=$('dialog');
const colors=['紅','藍','黃','綠'], marks=['●','◆','▲','■'], inks=['#ae383d','#265ca0','#856000','#26704f'];
const levels=[[4,24],[5,35],[5,35],[6,42],[7,56]], seconds=[60,40,30,20,15];
const modes=['雙人對戰','對抗電腦','對抗治療師'], teams=[['玩家一','玩家二'],['團體','電腦'],['團體','治療師']];
let mode=1,level=0,speed=0,min=4,g=null,phase='setup',pick=[],target=-1,feedback='',remaining=0,lastTick=0;
function btn(id,label,cls=''){return '<button id="'+id+'" class="'+cls+'">'+label+'</button>'}
function on(id,fn){$(id).onclick=fn}
function options(items,index){return items.map((s,i)=>'<option value="'+i+'" '+(i===index?'selected':'')+'>'+s+'</option>').join('')}
function tile(c,action='',chosen=false){const tag=action?'button':'span';return '<'+tag+' class="card '+(chosen?'selected':'')+'" style="--c:'+inks[c.c]+'" '+action+' aria-label="'+colors[c.c]+c.n+'"><b>'+c.n+'</b><small>'+marks[c.c]+' '+colors[c.c]+'</small></'+tag+'>'}
function setup(){phase='setup';g=null;
main.innerHTML='<div class="hero"><div><h1>四色排排隊</h1><p>找相同數字，或把同色數字排成一列。</p></div><div aria-hidden="true" class="sample">'+[0,1,2,3].map(c=>tile({c,n:4})).join('')+'</div></div><section class="panel"><h2>選擇對戰方式</h2><div class="modes">'+modes.map((s,i)=>'<button class="mode" data-mode="'+i+'" aria-pressed="'+(mode===i)+'">'+s+'<small>'+['兩位玩家輪流操作','全體一起挑戰電腦','團體與治療師輪流出牌'][i]+'</small></button>').join('')+'</div><div class="grid"><label>手牌分級<select id="level">'+options(levels.map(([h,d],i)=>'第 '+(i+1)+' 級 · 手牌 '+h+'／共 '+d+' 張'),level)+'</select></label><label>思考時間<select id="speed">'+options(seconds.map((s,i)=>'第 '+(i+1)+' 級 · '+s+' 秒以上'),speed)+'</select></label><label>新牌組最少張數<select id="minimum">'+options(['4 張','3 張'],min===4?0:1)+'</select></label></div>'+btn('start','洗牌並抽先手　→','primary')+'</section>';
main.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=+b.dataset.mode;setup()});
$('level').onchange=e=>level=+e.target.value;$('speed').onchange=e=>speed=+e.target.value;$('minimum').onchange=e=>min=e.target.value==='0'?4:3;on('start',start)}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function start(){const [h,total]=levels[level],limit=Math.min(9,Math.ceil(total/4));let pack=[];
while(pack.length<total){let layer=[];for(let n=1;n<=limit;n++)for(let c=0;c<4;c++)layer.push({n,c});pack.push(...shuffle(layer).slice(0,total-pack.length))}
pack.forEach((c,i)=>c.id=i);let a,b;do{shuffle(pack);[a,b]=pack}while(a.n===b.n);shuffle(pack);
g={deck:pack,hands:[pack.splice(0,h),pack.splice(0,h)],who:a.n>b.n?0:1,piles:[],score:[0,0],passes:0,turn:0};gate(teams[mode][0]+'抽到 '+a.n+'，'+teams[mode][1]+'抽到 '+b.n+'。')}
function name(){return teams[mode][g.who]}
function gate(msg){phase='gate';g.turn++;target=-1;pick=[];feedback='';main.innerHTML='<section class="hero center" style="display:block"><p>'+msg+'</p><h1>輪到'+name()+'</h1><p>第 '+g.turn+' 回合</p><br>'+btn('ready',mode===1&&g.who===1?'觀看電腦出牌':'打開手牌','gold')+'</section>';const cpu=mode===1&&g.who===1;const ready=()=>{phase='play';remaining=seconds[speed];lastTick=performance.now();if(cpu)computer();else render()};on('ready',ready);if(cpu){const match=g,turn=g.turn;setTimeout(function autoPlay(){if(phase!=='gate'||g!==match||g.turn!==turn||g.who!==1)return;if(dialog.open||document.hidden){setTimeout(autoPlay,500);return}ready()},2200)}}
function sorted(a){return [...a].sort((x,y)=>x.n-y.n||x.c-y.c)}
function valid(a){if(a.length<min)return false;let s=sorted(a);return s.every(c=>c.n===s[0].n)&&new Set(s.map(c=>c.c)).size===s.length||s.every((c,i)=>c.c===s[0].c&&(!i||c.n===s[i-1].n+1))}
function label(c){return colors[c.c]+c.n}
function moves(){const hand=g.hands[g.who];for(let p=0;p<g.piles.length;p++)for(let c of hand)if(valid([...g.piles[p],c]))return {p,cards:[c]};
for(let c of hand){let group=[...new Map(hand.filter(x=>x.n===c.n).map(x=>[x.c,x])).values()];if(valid(group))return {p:-1,cards:group};
let run=[c];for(let n=c.n+1;;n++){let next=hand.find(x=>x.c===c.c&&x.n===n);if(!next)break;run.push(next)}if(valid(run))return {p:-1,cards:run}}
return null}
function chosen(){return g.hands[g.who].filter(c=>pick.includes(c.id))}
function stage(){return sorted([...(g.piles[target]||[]),...chosen()])}
function commit(){let a=stage();if(!pick.length||!valid(a)){feedback=!pick.length?'先從手牌點一張牌。':a.length<min?'還差 '+(min-a.length)+' 張。試著找同數異色，或同色連號。':'看看顏色和數字：同數要不同色，同色要逐張連號。';render();return}
let n=pick.length,hand=g.hands[g.who];if(target<0)g.piles.push(a);else g.piles[target]=a;
g.hands[g.who]=hand.filter(c=>!pick.includes(c.id));let add=g.deck.splice(0,n);g.hands[g.who].push(...add);g.score[g.who]+=n;g.passes=0;
finishTurn(name()+'出了 '+chosenLabels(a)+'，得 '+n+' 分，補 '+add.length+' 張。');
function chosenLabels(a){return a.filter(c=>pick.includes(c.id)).map(label).join('、')}}
function draw(){let card=g.deck.pop();if(card){g.hands[g.who].push(card);g.passes=0}else g.passes++;finishTurn(name()+(card?'抽了 1 張。':'跳過此回合。'))}
function finishTurn(msg){if(!g.hands[g.who].length||g.passes>=2){end(msg);return}g.who=1-g.who;gate(msg)}
function computer(){let move=moves();if(!move){draw();return}target=move.p;pick=move.cards.map(c=>c.id);commit()}
function end(msg){phase='end';let [a,b]=g.score;main.innerHTML='<section class="hero center" style="display:block"><p>本局結算</p><h1>'+(a===b?'雙方平手':teams[mode][+(b>a)]+'獲勝')+'</h1><p>'+teams[mode][0]+' '+a+' 分　／　'+teams[mode][1]+' '+b+' 分</p><p>'+msg+'</p><br>'+btn('again','回到遊戲設定','gold')+'</section>';on('again',setup)}
function render(){const h=g.hands[g.who],a=stage();main.innerHTML='<div class="row spread"><h2>'+name()+'的回合</h2><div class="status stats">牌堆 '+g.deck.length+' 張　｜　'+teams[mode].map((t,i)=>t+' '+g.score[i]+' 分').join(' · ')+'</div></div><div class="board"><strong>桌面牌組　</strong><button data-p="-1" aria-pressed="'+(target===-1)+'">＋ 開新組</button>'+g.piles.map((p,i)=>'<button data-p="'+i+'" aria-pressed="'+(target===i)+'">接第 '+(i+1)+' 組 · '+p.map(label).join(' ' )+'</button>').join('')+'</div><section class="felt"><div class="row spread"><h2>'+(target<0?'排一組新牌':'接第 '+(target+1)+' 組')+'</h2><span id="clock" class="stats"></span></div><div class="cards">'+a.map(c=>tile(c,pick.includes(c.id)?'data-remove="'+c.id+'"':'')).join('')+Array.from({length:Math.max(0,min-a.length)},()=>'<span class="slot">＋</span>').join('')+'</div><p class="feedback" role="status">'+(feedback||'同數字、不同色　／　同顏色、數字連號')+'</p><div class="row">'+btn('submit','確認出牌','gold')+btn('clear','清空選牌')+'</div></section><section class="panel"><div class="row spread"><h2>點選手牌</h2><span>'+h.length+' 張</span></div><div class="cards hand">'+sorted(h).map(c=>tile(c,'data-card="'+c.id+'" aria-pressed="'+pick.includes(c.id)+'"',pick.includes(c.id))).join('')+'</div><div class="row">'+btn('hint','給我提示')+btn('draw',g.deck.length?'抽 1 張並換人':'跳過並換人')+'</div></section><div class="row spread">'+btn('pause','暫停')+btn('stop','結束本局')+'</div>';
clock();main.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{target=+b.dataset.p;feedback='';render()});
function toggle(id){pick=pick.includes(id)?pick.filter(x=>x!==id):[...pick,id];feedback='';render()}
main.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>toggle(+b.dataset.card));main.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>toggle(+b.dataset.remove));
on('submit',commit);on('clear',()=>{pick=[];feedback='';render()});on('draw',()=>{if(pick.length)confirmAction('放回選好的牌並換人？',draw);else draw()});on('pause',()=>modal('<h2>遊戲暫停</h2><p>準備好後繼續這一手。</p>','繼續遊戲'));on('stop',()=>confirmAction('現在依已出牌張數結算？',()=>end('帶領者結束本局。')));
on('hint',()=>{let m=moves();feedback=m?(m.p<0?'試著開新組，找找 ':'試著接第 '+(m.p+1)+' 組，找找 ')+m.cards.map(label).join('、')+'。':'目前沒有可出的組合，試著'+(g.deck.length?'抽一張牌。':'跳過此回合。');render()})}
function clock(){if($('clock'))$('clock').textContent=remaining>0?'思考時間　'+Math.ceil(remaining)+' 秒':'時間到 · 可繼續思考'}
setInterval(()=>{let now=performance.now();if(phase==='play'&&!dialog.open&&!document.hidden){remaining=Math.max(0,remaining-(now-lastTick)/1000);clock()}lastTick=now},200);
function modal(html,close='知道了'){$('dialogBody').innerHTML=html;$('close').textContent=close;dialog.showModal()}
function confirmAction(title,fn){modal('<h2>'+title+'</h2>'+btn('yes','確定','primary'),'取消');on('yes',()=>{dialog.close();fn()})}
on('close',()=>dialog.close());on('guide',()=>modal('<h2>怎麼排牌？</h2><ol><li>抽數字比大小，大的人先手。平手重抽。</li><li>點手牌放進排牌區，點第二次可拿回。</li><li><b>群組</b>：相同數字、不同顏色。例如紅 4、藍 4、黃 4、綠 4。</li><li><b>順子</b>：同色且連號。例如藍 2、3、4、5。</li><li>新組至少 '+min+' 張。也可選桌上的牌組接牌，整組合法就能確認。</li><li>每出一張得一分並補一張，牌堆不足就補到用完。無牌可出時抽一張換人。</li><li>有人出清、牌堆空後雙方連續跳過，或帶領者結束時，以分數最高者獲勝。倒數歸零仍可出牌。</li></ol>'));setup();
