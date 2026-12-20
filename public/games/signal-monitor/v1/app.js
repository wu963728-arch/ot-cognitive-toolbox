'use strict';
(()=>{
const {$,safeNum,escapeHtml:e,show,choice,rand,toast,download,csv,fullscreen,projectorLink,bridge}=GameShared;
const projector=new URLSearchParams(location.search).get('view')==='projector';

/* ── 難度：燈數、可出現的異常、反應時窗、間隔、同時異常數 ── */
const LEVELS=[
 {name:'入門',count:4,cols:2,types:['color'],window:12,gap:[7,10],concurrent:1,blinkShare:0,bases:1,shift:false},
 {name:'基礎',count:6,cols:3,types:['color','symbol'],window:10,gap:[6,9],concurrent:1,blinkShare:0,bases:1,shift:false},
 {name:'初階',count:9,cols:3,types:['color','symbol','blink'],window:9,gap:[5,8],concurrent:1,blinkShare:.5,bases:2,shift:false},
 {name:'進階',count:12,cols:4,types:['color','symbol','blink'],window:8,gap:[4,7],concurrent:2,blinkShare:.5,bases:3,shift:false},
 {name:'挑戰',count:16,cols:4,types:['color','symbol','blink'],window:7,gap:[3,6],concurrent:2,blinkShare:.5,bases:3,shift:true}];
const PACE={slow:1.35,normal:1,fast:.75};
const COLORS={green:{name:'綠',hex:'#1f9d55',shape:'●'},blue:{name:'藍',hex:'#2563eb',shape:'■'},purple:{name:'紫',hex:'#7c3aed',shape:'◆'},red:{name:'紅',hex:'#dc2626',shape:'▲'},amber:{name:'橘',hex:'#f59e0b',shape:'★'}};
const BASES=['green','blue','purple'],ALERTS=['red','amber'],SYMBOLS=['⚠','✖','?','!'];
const PLACES=[['車站','🚉'],['醫院','🏥'],['學校','🏫'],['公園','🌳'],['市場','🧺'],['銀行','🏦'],['郵局','🏤'],['圖書館','📚'],['消防局','🚒'],['警察局','🚓'],['公車站','🚏'],['超市','🛒'],['廟口','🏮'],['便利商店','🏪'],['停車場','🅿️'],['加油站','⛽']];
const TYPE_NAMES={color:'變色',symbol:'符號',blink:'停閃'};
const READY_SECONDS=3, HIT=10, HIT_HINTED=5, FA_PENALTY=3;
const setupIds=['mode','people','level','duration','pace','hint','penalty','shapes','labels'];

let state=fresh();
function fresh(){return {phase:'idle',paused:false,config:null,lights:[],events:[],falseAlarms:[],score:0,time:0,ready:0,last:0,nextAt:0,startedAt:null,feedback:'',autoPaused:false}}
const level=()=>LEVELS[state.config?.level??Number($('level').value)];
const running=()=>state.phase==='ready'||state.phase==='run';
function readConfig(){return {mode:$('mode').value,people:safeNum($('people').value,1,40),level:Number($('level').value),duration:Number($('duration').value),pace:$('pace').value,hint:Number($('hint').value),penalty:$('penalty').value,shapes:$('shapes').value==='yes',labels:$('labels').value==='yes'}}
function sideOf(col,cols){const x=(col+.5)/cols;return x<.4?'左':x>.6?'右':'中'}

function makeLights(config){const L=LEVELS[config.level];const bases=BASES.slice(0,L.bases);
 const blinkIdx=new Set([...Array(L.count).keys()].sort(()=>Math.random()-.5).slice(0,Math.round(L.count*L.blinkShare)));
 return PLACES.slice(0,L.count).map(([name,icon],i)=>{const base=bases[i%bases.length];return {i,name,icon,row:Math.floor(i/L.cols),col:i%L.cols,base,color:base,blink:blinkIdx.has(i),blinking:blinkIdx.has(i),symbol:null,eventId:null,flash:null,flashUntil:0,cooldown:0}})}

function start(replay=false){if(running())return;
 if((state.events.length||state.falseAlarms.length)&&!confirm('開始新活動會清除上一局紀錄，請先匯出。確定開始？'))return;
 const config=replay&&state.config?{...state.config}:readConfig();
 state=fresh();state.config=config;state.lights=makeLights(config);state.startedAt=new Date().toISOString();state.phase='ready';state.last=performance.now();
 const L=LEVELS[config.level];state.nextAt=rand(3,5);// 第一個異常在開始 3–5 秒後
 buildBoard(L.cols,state.lights.length);render(true);if(innerWidth<=680)$('game').scrollIntoView({block:'start'})}

function activeEvents(){return state.events.filter(ev=>ev.outcome===null)}
function spawn(){const L=level(),c=state.config;
 const free=state.lights.filter(l=>l.eventId===null&&!l.flash&&state.time>=l.cooldown);if(!free.length)return false;
 const light=choice(free),types=L.types.filter(t=>t!=='blink'||light.blink),type=choice(types);let detail='';
 if(type==='color'){const pool=(L.shift?[...ALERTS,...BASES.slice(0,L.bases)]:ALERTS).filter(x=>x!==light.base);const to=choice(pool);detail=COLORS[light.base].name+'→'+COLORS[to].name;light.color=to}
 else if(type==='symbol'){light.symbol=choice(SYMBOLS);detail='出現 '+light.symbol}
 else{light.blinking=false;detail='閃爍→恆亮'}
 const ev={id:state.events.length+1,light:light.i,place:light.name,row:light.row+1,col:light.col+1,side:sideOf(light.col,L.cols),type,detail,spawn:state.time,deadline:state.time+L.window,hintAt:c.hint?state.time+c.hint:null,hinted:false,outcome:null,rt:null,points:0,concurrent:activeEvents().length+1,wall:new Date().toISOString()};
 light.eventId=ev.id;state.events.push(ev);return true}
function restore(light,flash,secs){light.color=light.base;light.blinking=light.blink;light.symbol=null;light.eventId=null;light.flash=flash;light.flashUntil=state.time+secs;light.cooldown=state.time+secs+2}
function resolve(ev,outcome){const light=state.lights[ev.light];ev.outcome=outcome;
 if(outcome==='hit'){ev.rt=Math.round((state.time-ev.spawn)*100)/100;ev.points=ev.hinted?HIT_HINTED:HIT;state.score+=ev.points;state.feedback='✓ 找到了！'+ev.place+'（'+TYPE_NAMES[ev.type]+'），反應 '+ev.rt.toFixed(1)+' 秒'+(ev.hinted?'（提示後）':'')}
 else if(outcome==='miss')state.feedback='剛才 '+ev.place+' 的訊號'+TYPE_NAMES[ev.type]+'了，下次留意看看。';
 restore(light,outcome,outcome==='hit'?1.2:1.8)}

function press(i){if(projector||state.phase!=='run'||state.paused)return;const light=state.lights[i];if(!light)return;
 if(light.eventId!==null){resolve(state.events.find(ev=>ev.id===light.eventId),'hit')}
 else if(light.flash){return}
 else{const pts=state.config.penalty==='std'?Math.min(FA_PENALTY,state.score):0;state.score-=pts;
  state.falseAlarms.push({n:state.falseAlarms.length+1,time:Math.round(state.time*100)/100,place:light.name,row:light.row+1,col:light.col+1,side:sideOf(light.col,level().cols),points:-pts,wall:new Date().toISOString()});
  light.flash='fa';light.flashUntil=state.time+.9;state.feedback=light.name+' 目前正常'+(pts?'（-'+pts+' 分）':'')+'，繼續觀察。'}
 render()}

function tick(){if(projector||!running())return;const now=performance.now();let dt=Math.min(2,(now-state.last)/1000);state.last=now;if(state.paused)return;
 if(state.phase==='ready'){state.ready+=dt;if(state.ready>=READY_SECONDS){state.phase='run';state.feedback=''}render();return}
 state.time+=dt;const L=level(),c=state.config;let changed=false;
 for(const l of state.lights)if(l.flash&&state.time>=l.flashUntil){l.flash=null;changed=true}
 for(const ev of activeEvents()){if(state.time>=ev.deadline){resolve(ev,'miss');changed=true}else if(ev.hintAt!==null&&!ev.hinted&&state.time>=ev.hintAt){ev.hinted=true;changed=true}}
 if(state.time>=state.nextAt&&state.time<c.duration-L.window){if(activeEvents().length<L.concurrent&&spawn()){state.nextAt=state.time+rand(...L.gap)*PACE[c.pace];changed=true}else state.nextAt=state.time+1}
 if(state.time>=c.duration&&!activeEvents().length){finish();return}
 render(changed)}

function finish(){for(const ev of activeEvents())ev.outcome='ended';state.phase='done';state.paused=false;for(const l of state.lights){l.color=l.base;l.blinking=l.blink;l.symbol=null;l.eventId=null;l.flash=null}state.feedback='';render(true)}
function end(){if(!running())return;if(confirm('確定提前結束？已完成的紀錄會保留。'))finish()}
function pause(force){if(!running())return;state.paused=force??!state.paused;state.last=performance.now();state.autoPaused=false;render(true)}

/* ── 統計 ── */
function pct(a,b){return b?Math.round(100*a/b):null}
function mean(xs){return xs.length?Math.round(100*xs.reduce((a,b)=>a+b,0)/xs.length)/100:null}
function stats(){const done=state.events.filter(ev=>ev.outcome==='hit'||ev.outcome==='miss'),hits=done.filter(ev=>ev.outcome==='hit');
 const group=(key,vals)=>vals.map(v=>{const rows=done.filter(ev=>ev[key]===v);return {label:key==='type'?TYPE_NAMES[v]:v,n:rows.length,hits:rows.filter(r=>r.outcome==='hit').length,rate:pct(rows.filter(r=>r.outcome==='hit').length,rows.length),rt:mean(rows.filter(r=>r.outcome==='hit').map(r=>r.rt))}}).filter(g=>g.n);
 const half=(state.config?.duration??0)/2,halves=[['前半段',ev=>ev.spawn<half],['後半段',ev=>ev.spawn>=half]].map(([label,f])=>{const rows=done.filter(f),h=rows.filter(r=>r.outcome==='hit');return {label,n:rows.length,hits:h.length,rate:pct(h.length,rows.length),rt:mean(h.map(r=>r.rt))}}).filter(g=>g.n);
 return {score:state.score,total:done.length,hits:hits.length,misses:done.length-hits.length,hinted:hits.filter(h=>h.hinted).length,rate:pct(hits.length,done.length),rt:mean(hits.map(h=>h.rt)),falseAlarms:state.falseAlarms.length,byType:group('type',['color','symbol','blink']),bySide:group('side',['左','中','右']),halves}}

/* ── 畫面 ── */
function buildBoard(cols,n){const b=$('board');b.style.setProperty('--cols',cols);b.dataset.n=n;
 b.innerHTML=Array.from({length:n},(_,i)=>'<button class="light" data-i="'+i+'" type="button"><span class="flag"></span><span class="bulb"><span class="shape"></span><span class="sym"></span></span><span class="place"><span class="pi" aria-hidden="true"></span><span class="pn"></span></span></button>').join('')}
function publicState(){const c=state.phase==='idle'?readConfig():state.config,L=LEVELS[c.level],p=state.phase,s=stats();
 const hintRows=new Set(activeEvents().filter(ev=>ev.hinted).map(ev=>ev.row-1));
 if(!state.lights.length)state.lights=makeLights(c);const lights=state.lights.map(l=>({name:l.name,icon:l.icon,color:l.color,blinking:l.blinking,symbol:l.symbol,flash:l.flash,hint:hintRows.has(l.row)}));
 const remaining=p==='run'?Math.max(0,Math.ceil(c.duration-state.time)):p==='ready'?c.duration:null;
 const titles={idle:['準備中','城市監控中心','注意每一盞訊號燈，發現異常就點選確認。'],ready:['即將開始',String(Math.max(1,Math.ceil(READY_SECONDS-state.ready))),'先看清楚每盞燈現在的樣子（顏色、閃不閃）。'],run:['監控中','發現異常就點它！',c.mode==='group'?'看到異常請說出地點或指出來，由帶領者點選。':'燈號變色、停止閃爍或出現符號時，點選那一盞。'],done:['監控結束','今日監控完成！','辛苦了，看看這次的結果。']};
 const [phaseName,title,sub]=titles[p];
 return {phase:p,paused:state.paused,cols:L.cols,labels:c.labels,shapes:c.shapes,lights,stats:s,clock:remaining===null?'—':fmt(remaining),pct:p==='run'?100*Math.max(0,c.duration-state.time)/c.duration:p==='ready'?100:0,phaseName,title,sub,feedback:p==='run'?state.feedback:'',summary:p==='done'?summaryHtml(s,c):''}}
function fmt(sec){return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
function summaryHtml(s,c){const row=g=>'<tr><td>'+e(g.label)+'</td><td>'+g.hits+' / '+g.n+'</td><td>'+(g.rate??'—')+'%</td><td>'+(g.rt??'—')+'</td></tr>';
 const table=(title,rows)=>rows.length?'<div><h3>'+title+'</h3><table class="mini-table"><thead><tr><th></th><th>察覺</th><th>察覺率</th><th>平均秒數</th></tr></thead><tbody>'+rows.map(row).join('')+'</tbody></table></div>':'';
 return '<strong>'+s.score+' 分</strong><p>察覺 '+s.hits+' / '+s.total+' 個異常（'+(s.rate??'—')+'%）'+(s.hinted?'，其中提示後 '+s.hinted+' 個':'')+'・平均反應 '+(s.rt??'—')+' 秒・誤按 '+s.falseAlarms+' 次</p><div class="summary-grid">'+table('依異常類型',s.byType)+table('依畫面位置',s.bySide)+table('持續注意（前後半段）',s.halves)+'</div><p class="small muted">'+LEVELS[c.level].name+'・'+c.duration/60+' 分鐘。後半段察覺率明顯下降可能代表持續注意力疲乏；左右差異可作為觀察參考，不作診斷。</p>'}

function draw(d){$('phaseText').textContent=d.phaseName;$('stageTitle').textContent=d.title;$('stageInstruction').textContent=d.sub;$('clock').textContent=d.clock;$('scoreDisplay').textContent=d.stats.score;$('hitDisplay').textContent=d.stats.hits+' / '+d.stats.total;$('rtDisplay').textContent=d.stats.rt===null?'—':d.stats.rt+' 秒';$('progressBar').style.width=d.pct+'%';
 const b=$('board');if(Number(b.dataset.n)!==d.lights.length||b.style.getPropertyValue('--cols')!==String(d.cols))buildBoard(d.cols,d.lights.length);
 b.classList.toggle('no-labels',!d.labels);b.classList.toggle('shapes',d.shapes);show(b,d.phase!=='done');show($('legend'),d.phase!=='done');
 [...b.children].forEach((btn,i)=>{const l=d.lights[i],c=COLORS[l.color];btn.style.setProperty('--c',c.hex);btn.classList.toggle('blink',l.blinking);btn.classList.toggle('hint-row',l.hint);
  for(const f of ['hit','miss','fa'])btn.classList.toggle('flash-'+f,l.flash===f);
  btn.querySelector('.flag').textContent=l.flash==='hit'?'✓ 已確認':l.flash==='miss'?'錯過':l.flash==='fa'?'正常':'';
  btn.querySelector('.shape').textContent=d.shapes?c.shape:'';btn.querySelector('.sym').textContent=l.symbol??'';btn.querySelector('.pi').textContent=l.icon;btn.querySelector('.pn').textContent=l.name;
  btn.setAttribute('aria-label',l.name+'，'+c.name+'燈'+(l.blinking?'，閃爍中':'')+(l.symbol?'，出現符號 '+l.symbol:''));btn.disabled=projector||d.phase!=='run'||d.paused});
 $('feedback').textContent=d.feedback;show($('feedback'),!!d.feedback);$('summary').innerHTML=d.summary;show($('summary'),!!d.summary);
 const cd=$('countdown');show(cd,d.phase==='ready'&&!d.paused);cd.textContent=d.phase==='ready'?d.title:'';
 show($('pauseScreen'),d.paused);$('game').classList.toggle('is-paused',d.paused)}

function renderControls(){const p=state.phase,run=running(),c=p==='idle'?readConfig():state.config,s=stats();
 setupIds.forEach(id=>$(id).disabled=run);show($('groupSetup'),(run?c.mode:$('mode').value)==='group');
 const L=LEVELS[Number($('level').value)];$('levelInfo').textContent=L.count+' 盞燈・異常：'+L.types.map(t=>TYPE_NAMES[t]).join('、')+'・每次 '+L.window+' 秒內點選'+(L.concurrent>1?'・可能同時 2 個':'');
 $('start').disabled=run;$('start').textContent=p==='done'?'開始新活動':'開始監控';$('pause').disabled=!run;$('pause').textContent=state.paused?'繼續':'暫停';$('end').disabled=!run;$('restart').disabled=run||!state.config;
 $('controlHelp').textContent=p==='ready'?'倒數後開始，請先觀察燈號原本的樣子。':p==='run'?(c.mode==='group'?'成員發現異常時，由您點選該燈。':'發現異常就點選。'):p==='done'?'可匯出紀錄或同設定重玩。':'設定完成後開始監控。';
 const has=state.events.length||state.falseAlarms.length;$('csv').disabled=!has;$('json').disabled=!has;
 $('recordInfo').textContent=has?'異常 '+s.total+' 個・察覺 '+s.hits+'・錯過 '+s.misses+'・誤按 '+s.falseAlarms:'尚無紀錄。資料只存在此頁，不會上傳。';
 const rows=[...state.events.filter(ev=>ev.outcome&&ev.outcome!=='ended').map(ev=>({t:ev.spawn,html:'<tr><td>'+ev.id+'</td><td>'+ev.spawn.toFixed(1)+'</td><td>'+e(ev.place)+'</td><td>第'+ev.row+'排・'+ev.side+'</td><td>'+TYPE_NAMES[ev.type]+'</td><td>'+(ev.outcome==='hit'?'察覺'+(ev.hinted?'（提示）':''):'錯過')+'</td><td>'+(ev.rt??'—')+'</td></tr>'})),...state.falseAlarms.map(f=>({t:f.time,html:'<tr class="fa-row"><td>誤</td><td>'+f.time.toFixed(1)+'</td><td>'+e(f.place)+'</td><td>第'+f.row+'排・'+f.side+'</td><td>—</td><td>誤按</td><td>—</td></tr>'}))].sort((a,b)=>b.t-a.t);
 $('recordsBody').innerHTML=rows.length?rows.map(r=>r.html).join(''):'<tr><td colspan="7">尚未開始</td></tr>'}

let lastKey='';
const sync=bridge('signal-monitor-v1',d=>{if(projector&&d?.phase){document.body.classList.add('projector');draw(d)}});
function render(force){if(projector)return;const d=publicState(),key=JSON.stringify(d);if(!force&&key===lastKey)return;lastKey=key;draw(d);renderControls();sync.publish(d)}

function exports(type){const has=state.events.length||state.falseAlarms.length;if(!has)return;const date=new Date().toISOString().slice(0,10),c=state.config,s=stats();
 const events=state.events.filter(ev=>ev.outcome!=='ended');
 if(type==='json'){download('城市訊號監控員_'+date+'.json',JSON.stringify({game:'城市訊號監控員 V1.0',startedAt:state.startedAt,settings:{...c,levelName:LEVELS[c.level].name},summary:s,events,falseAlarms:state.falseAlarms},null,2),'application/json;charset=utf-8');return}
 const headers=['紀錄類型','序號','時間','遊戲秒數','模式','人數','難度','地點','排','欄','左右','異常類型','變化內容','同時異常數','結果','反應秒數','是否提示','得分'];
 const rows=[...events.map(ev=>[ev.wall,'異常',ev.id,ev.wall,ev.spawn.toFixed(2),c.mode==='group'?'團體':'個人',c.mode==='group'?c.people:1,c.level+1,ev.place,ev.row,ev.col,ev.side,TYPE_NAMES[ev.type],ev.detail,ev.concurrent,ev.outcome==='hit'?'察覺':'錯過',ev.rt??'',ev.hinted?'是':'否',ev.points]),
  ...state.falseAlarms.map(f=>[f.wall,'誤按',f.n,f.wall,f.time.toFixed(2),c.mode==='group'?'團體':'個人',c.mode==='group'?c.people:1,c.level+1,f.place,f.row,f.col,f.side,'','','','誤按','','',f.points])].sort((a,b)=>a[0].localeCompare(b[0])).map(r=>r.slice(1));
 rows.push([],['摘要','','','','','','','','','','','','','','察覺率 '+(s.rate??'—')+'%','平均 '+(s.rt??'—')+' 秒','誤按 '+s.falseAlarms,'總分 '+s.score]);
 download('城市訊號監控員_'+date+'.csv',csv([headers,...rows]),'text/csv;charset=utf-8')}

/* ── 事件綁定 ── */
$('full').addEventListener('click',fullscreen);
if(projector){document.body.classList.add('projector');buildBoard(LEVELS[2].cols,LEVELS[2].count);sync.request();return}
$('projector').addEventListener('click',()=>{render(true);projectorLink('signal_monitor_projector')});
setupIds.forEach(id=>$(id).addEventListener('change',()=>{if(running())return;if(state.phase==='done')state.phase='idle';state.lights=[];render(true)}));
$('start').onclick=()=>start();$('restart').onclick=()=>start(true);$('pause').onclick=()=>pause();$('resume').onclick=()=>pause(false);$('end').onclick=end;
$('csv').onclick=()=>exports('csv');$('json').onclick=()=>exports('json');
$('board').addEventListener('click',ev=>{const b=ev.target.closest('button.light');if(b)press(Number(b.dataset.i))});
document.addEventListener('keydown',ev=>{if(ev.repeat||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;if(ev.key.toLowerCase()==='p'&&running()){ev.preventDefault();pause()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running()&&!state.paused){pause(true);state.autoPaused=true;toast('視窗切換，已自動暫停')}});
setInterval(tick,100);render(true);
})();
