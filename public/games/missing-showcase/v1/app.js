'use strict';
(()=>{
const {$,safeNum,escapeHtml:e,show,shuffle,choice,toast,download,csv,fullscreen,projectorLink,bridge}=GameShared;
const projector=new URLSearchParams(location.search).get('view')==='projector';
const LEVELS=[{name:'入門',count:3,cells:4,cols:2,options:2},{name:'基礎',count:4,cells:6,cols:3,options:3},{name:'初階',count:6,cells:9,cols:3,options:3},{name:'進階',count:8,cells:12,cols:4,options:4},{name:'挑戰',count:10,cells:12,cols:4,options:4}];
const THEMES={daily:[['杯子','☕'],['鑰匙','🔑'],['牙刷','🪥'],['書本','📕'],['雨傘','☂️'],['眼鏡','👓'],['帽子','🧢'],['剪刀','✂️'],['襪子','🧦'],['手提袋','👜'],['電話','☎️'],['時鐘','⏰'],['錢包','👛'],['肥皂','🧼'],['鉛筆','✏️'],['茶壺','🫖'],['手電筒','🔦'],['鞋子','👟'],['衛生紙','🧻'],['手錶','⌚']],food:[['蘋果','🍎'],['香蕉','🍌'],['葡萄','🍇'],['橘子','🍊'],['草莓','🍓'],['西瓜','🍉'],['鳳梨','🍍'],['胡蘿蔔','🥕'],['番茄','🍅'],['玉米','🌽'],['麵包','🍞'],['雞蛋','🥚'],['起司','🧀'],['飯糰','🍙'],['甜甜圈','🍩'],['櫻桃','🍒'],['梨子','🍐'],['茄子','🍆'],['香菇','🍄'],['檸檬','🍋']],transport:[['汽車','🚗'],['公車','🚌'],['火車','🚆'],['飛機','✈️'],['腳踏車','🚲'],['機車','🛵'],['計程車','🚕'],['卡車','🚚'],['船','🚢'],['直升機','🚁'],['消防車','🚒'],['救護車','🚑'],['警車','🚓'],['帆船','⛵'],['拖拉機','🚜'],['滑板','🛹'],['滑板車','🛴'],['纜車','🚠'],['獨木舟','🛶'],['火箭','🚀']]};
const ITEMS=Object.entries(THEMES).flatMap(([theme,items])=>items.map(([name,icon],i)=>({id:theme+i,name,icon,theme})));
const byId=id=>ITEMS.find(x=>x.id===id), TYPES={missing:'消失',move:'移位',replace:'替換'}, themeNames={daily:'生活用品',food:'食物與水果',transport:'交通工具',mixed:'混合題庫'};
const titles={missing:'哪一個物品消失了？',move:'哪一個物品移動了位置？',replace:'哪一個原本的物品被替換了？'};
const setupIds=['mode','people','level','change','theme','observe','cover','timer','limit','rounds','labels'];
let state={phase:'idle',paused:false,config:null,round:0,active:20,current:null,selected:null,hints:0,logs:[],attendance:[],score:0,startedAt:null,phaseStart:0,elapsedBefore:0,remainingAtPause:0,firstResponse:null,lastTarget:null};
const activeGame=()=>!['idle','done'].includes(state.phase);
const profile=()=>LEVELS[state.config?.level??Number($('level').value)];
function readConfig(){return {mode:$('mode').value,people:safeNum($('people').value,1,40),level:Number($('level').value),change:$('change').value,theme:$('theme').value,observe:Number($('observe').value),cover:Number($('cover').value),timer:$('timer').value,limit:Number($('limit').value),rounds:Number($('rounds').value),labels:$('labels').value==='yes'}}
function getPool(config){return ITEMS.filter(x=>config.theme==='mixed'||x.theme===config.theme)}
function makeQuestion(config,lastTarget){
 const level=LEVELS[config.level],pool=getPool(config),type=config.change==='mixed'?choice(Object.keys(TYPES)):config.change;
 const picked=shuffle(pool).slice(0,level.count),before=Array(level.cells).fill(null);
 const slots=shuffle(Array.from({length:level.cells},(_,i)=>i)); picked.forEach((it,i)=>before[slots[i]]=it.id);
 const from=choice(slots.slice(0,level.count).filter(i=>before[i]!==lastTarget).length?slots.slice(0,level.count).filter(i=>before[i]!==lastTarget):slots.slice(0,level.count));
 const target=before[from],after=[...before];let to=null,replacement=null;
 const outside=pool.filter(it=>!before.includes(it.id));
 if(type==='missing')after[from]=null;
 else if(type==='move'){to=choice(slots.slice(level.count));after[to]=target;after[from]=null}
 else{replacement=choice(outside).id;after[from]=replacement}
 // 消失／替換使用未出現在原展示櫃的物品當干擾項，不能僅靠看新櫃排除。
 const foilPool=type==='move'?picked.filter(x=>x.id!==target):outside.filter(x=>x.id!==replacement);
 const options=shuffle([target,...shuffle(foilPool).slice(0,level.options-1).map(x=>x.id)]);
 return {type,before,after,from,to,replacement,target,options,people:config.mode==='solo'?1:state.active}
}
const elapsed=()=>state.elapsedBefore+(state.paused?0:Math.max(0,performance.now()-state.phaseStart)/1000);
function phase(p){state.phase=p;state.phaseStart=performance.now();state.elapsedBefore=0;state.paused=false;render()}
function resetGrading(){for(const id of ['correct','prompted','wrong'])$(id).value='0';$('participation').value='未評';$('completion').value='未評';$('note').value='';$('gradeError').textContent=''}
function start(replay=false){if(activeGame())return;if((state.logs.length||state.attendance.length)&&!confirm('新活動會清除上一局的畫面紀錄，請先匯出。確定開始？'))return;
 const config=replay&&state.config?{...state.config}:readConfig();
 Object.assign(state,{config,round:0,active:config.mode==='solo'?1:config.people,score:0,logs:[],attendance:[],startedAt:new Date().toISOString(),lastTarget:null,current:null,selected:null,hints:0,firstResponse:null});$('people').value=config.people;
 next();if(innerWidth<=680)$('game').scrollIntoView({block:'start'});}
function next(){if(!state.config)return;if(state.round>=state.config.rounds){finish();return}
 if(state.active<1){toast('目前無人在場，請先加入參與者再下一題。');return}
 state.round++;state.current=makeQuestion(state.config,state.lastTarget);state.lastTarget=state.current.target;state.selected=null;state.hints=0;state.firstResponse=null;resetGrading();phase('observe')}
function cover(){if(state.phase==='observe'&&!state.paused)phase('cover')}
function ask(){if(state.phase==='cover'&&!state.paused)phase('answer')}
function select(id){if(projector||state.phase!=='answer'||state.paused||!state.current.options.includes(id))return;
 if(state.firstResponse===null)state.firstResponse=elapsed();state.selected=id;
 if(state.config.mode==='solo'){const ok=id===state.current.target;finalize({correct:ok&&!state.hints?1:0,prompted:ok&&state.hints?1:0,wrong:ok?0:1,missed:0,participation:'已作答',completion:'完成',note:''})}else render()}
function hint(){if(state.phase!=='answer'||state.paused||state.hints)return;state.hints=1;render()}
function validateGrades(){const q=state.current;if(!q)return false;const nums=['correct','prompted','wrong'].map(id=>Number($(id).value));const valid=nums.every(n=>Number.isInteger(n)&&n>=0&&n<=q.people)&&nums.reduce((a,b)=>a+b,0)<=q.people;
 $('missed').textContent=valid?String(q.people-nums.reduce((a,b)=>a+b,0)):'—';$('gradeError').textContent=valid?'':'請輸入非負整數，合計不得超過當題在場人數。';$('grade').disabled=!valid||state.paused||state.phase!=='answer';return valid}
function grade(){if(state.phase!=='answer'||state.paused||state.config.mode!=='group'||!validateGrades())return;const [correct,prompted,wrong]=['correct','prompted','wrong'].map(id=>Number($(id).value));finalize({correct,prompted,wrong,missed:state.current.people-correct-prompted-wrong,participation:$('participation').value,completion:$('completion').value,note:$('note').value.trim()})}
function reveal(){if(state.phase!=='answer'||state.paused)return;if(state.config.mode==='group'&&!confirm('不記錄人數直接揭曉？本題將標為未評分，不納入正確率。'))return;finalize(null)}
function finalize(grades){if(state.phase!=='answer'||state.paused)return;
 const q=state.current,t=Math.round(elapsed()*10)/10,points=grades?grades.correct*10+grades.prompted*5:0, scored=!!grades;
 state.logs.push({time:new Date().toISOString(),round:state.round,level:state.config.level+1,theme:themeNames[state.config.theme],type:TYPES[q.type],target:byId(q.target).name,selected:state.selected?byId(state.selected).name:'',original:q.before.map(id=>byId(id)?.name??''),changed:q.after.map(id=>byId(id)?.name??''),people:q.people,scored,correct:grades?.correct??null,prompted:grades?.prompted??null,wrong:grades?.wrong??null,missed:grades?.missed??null,hints:state.hints,seconds:t,firstResponse:state.firstResponse===null?null:Math.round(state.firstResponse*10)/10,timedOut:state.config.timer==='down'&&t>=state.config.limit,points,participation:grades?.participation??'未評',completion:grades?.completion??'未評',note:grades?.note??''});
 state.score+=points;phase('review')}
function finish(){state.phase='done';state.paused=false;state.current=null;render()}
function end(){if(!activeGame())return;if(confirm('確定提前結束？已完成題目的紀錄將保留，未完成題目不計分。'))finish()}
function pause(){if(!activeGame()||state.phase==='review')return;if(state.paused){state.phaseStart=performance.now();state.paused=false}else{state.elapsedBefore=elapsed();state.paused=true}render()}
function attendance(delta){if(!activeGame()||state.config.mode!=='group')return;const n=state.active+delta;if(n<0||n>40)return;state.active=n;state.attendance.push({time:new Date().toISOString(),round:state.round,event:delta>0?'加入':'離席',active:n,effectiveRound:state.round+1});renderControls();toast(delta>0?'已記錄加入，下題生效':'已記錄離席，下題生效')}
function rate(){const rows=state.logs.filter(r=>r.scored),n=rows.reduce((a,r)=>a+r.people,0);return n?Math.round(100*rows.reduce((a,r)=>a+r.correct+r.prompted,0)/n):null}
function totals(){const rows=state.logs.filter(r=>r.scored);return {score:state.score,completed:state.logs.length,scored:rows.length,rate:rate(),correct:rows.reduce((a,r)=>a+r.correct,0),prompted:rows.reduce((a,r)=>a+r.prompted,0),wrong:rows.reduce((a,r)=>a+r.wrong,0),missed:rows.reduce((a,r)=>a+r.missed,0)}}
function timerData(){let secs=elapsed(),c=state.config;if(!c||!activeGame()||state.phase==='review')return {label:'計時',clock:'—',pct:null};if(state.phase==='observe'||state.phase==='cover'){let duration=state.phase==='observe'?c.observe:c.cover;return {label:state.phase==='observe'?'觀察':'遮蔽',clock:duration?Math.max(0,Math.ceil(duration-secs))+' 秒':'手動',pct:duration?Math.max(0,100*(duration-secs)/duration):null}}
 if(c.timer==='none')return {label:'作答',clock:'不限時',pct:null};if(c.timer==='up')return {label:'作答',clock:Math.floor(secs)+' 秒',pct:null};return {label:'作答',clock:Math.max(0,Math.ceil(c.limit-secs))+' 秒',pct:Math.max(0,100*(c.limit-secs)/c.limit),timeout:secs>=c.limit}}
function publicState(){const q=state.current,p=state.phase,config=state.config??readConfig(),level=LEVELS[config.level],t=totals(),data={phase:p,paused:state.paused,round:state.round,rounds:config.rounds,cols:level.cols,mode:config.mode,labels:config.labels,stats:t,timer:timerData(),board:null,options:[],selected:state.selected,hint:'',questionType:null,answer:null,changed:[],feedback:'',target:null};
 if(p==='idle'){data.board=Array(level.cells).fill(null);const preview=getPool(config).slice(0,level.count);preview.forEach((x,i)=>data.board[i]=x.id);return data}
 if(p==='done')return data;
 if(p==='observe')data.board=q.before;
 if(p==='answer'||p==='review'){data.questionType=q.type;data.board=q.after;data.options=q.options;if(state.hints){data.hint='提示：回想原本第 '+(Math.floor(q.from/level.cols)+1)+' 排的物品。'}if(p==='review'){data.answer=q.target;data.changed=[q.from,...(q.to===null?[]:[q.to])];const row=state.logs[state.logs.length-1];data.feedback=(row?.scored?('本題 +' + row.points+' 分。'): '本題未評分。')+' 正確答案：'+byId(q.target).name+(q.type==='replace'?' → '+byId(q.replacement).name:q.type==='move'?'（由第 '+(q.from+1)+' 格移至第 '+(q.to+1)+' 格）':'（已消失）');data.target=q.target}}
 return data}
let projectionKey='';const sync=bridge('missing-showcase-v1',data=>{if(projector&&data?.phase){const key=JSON.stringify({...data,timer:null});if(key!==projectionKey){projectionKey=key;draw(data)}else{ $('timerLabel').textContent=data.timer.label;$('clock').textContent=data.timer.clock;$('progressBar').style.width=(data.timer.pct??0)+'%';if(data.timer.timeout&&data.phase==='answer')$('stageInstruction').textContent=(data.mode==='group'?'大家一起回想，口頭回答或由教師代選。':'點選下方一個答案。')+' 時間到，仍可繼續作答。'}}});
function card(id,i,highlight,labels){let it=byId(id);return '<div class="cell '+(!it?'empty ':'')+(highlight?'changed':'')+'" data-slot="'+i+'" aria-label="'+(it?e(it.name):'空格')+'">'+(highlight?'<span class="changed-label">變化</span>':'')+(it?'<span class="item-icon" aria-hidden="true">'+it.icon+'</span>'+(labels?'<span class="item-name">'+e(it.name)+'</span>':''):'<span class="empty-line" aria-hidden="true"></span>')+'</div>'}
function draw(d){const p=d.phase;const titlesMap={idle:['準備中','展示櫃裡有什麼？','先記住物品與位置，再找出發生變化的物品。'],observe:['觀察階段','記住這些物品和位置','先仔細看看，不必急著回答。'],cover:['遮蔽階段','展示櫃暫時關上','在心裡回想物品的位置。'],answer:['回答階段',titles[d.questionType]??'發現了什麼？',d.mode==='group'?'大家一起回想，口頭回答或由教師代選。':'點選下方一個答案。'],review:['揭曉階段','答案揭曉','一起回想物品原來的位置。'],done:['活動結束','展示櫃挑戰完成！','謝謝你的參與。']};
 const [phaseName,title,sub]=titlesMap[p]??titlesMap.idle;
 $('phaseText').textContent=phaseName;$('stageTitle').textContent=title;$('stageInstruction').textContent=sub+(d.timer.timeout?' 時間到，仍可繼續作答。':'');$('roundDisplay').textContent=d.round+' / '+d.rounds;$('scoreDisplay').textContent=d.stats.score;$('rateDisplay').textContent=d.stats.rate===null?'—':d.stats.rate+'%';$('timerLabel').textContent=d.timer.label;$('clock').textContent=d.timer.clock;show($('progress'),d.timer.pct!==null);$('progressBar').style.width=(d.timer.pct??0)+'%';
 [...$('steps').children].forEach((n,i)=>n.classList.toggle('current',['observe','cover','answer','review'][i]===p));
 const cabinet=$('cabinet');cabinet.style.setProperty('--cols',d.cols);show(cabinet,p!=='done');
 if(p==='cover')cabinet.innerHTML='<div class="curtain"><strong>暫時關閉</strong><span>回想剛才看到的物品</span></div>';
 else if(d.board)cabinet.innerHTML=d.board.map((id,i)=>card(id,i,d.changed.includes(i),d.labels||p==='review')).join('');
 else cabinet.innerHTML='';
 $('options').style.setProperty('--choices',d.options.length||2);$('options').innerHTML=d.options.map((id,i)=>{const item=byId(id),cls=id===d.answer?'answer':p==='review'&&id===d.selected?'incorrect':id===d.selected?'selected':'';
 return '<button class="option '+cls+'" data-option="'+id+'" aria-label="'+(i+1)+' '+e(item.name)+'" '+(projector||p!=='answer'||d.paused?'disabled':'')+'><span class="choice-number">'+(i+1)+'</span><span class="choice-icon" aria-hidden="true">'+item.icon+'</span>'+(d.labels||p==='review'?'<span>'+e(item.name)+'</span>':'')+(id===d.answer?'<span>✓ 正確答案</span>':'')+'</button>'}).join('');
 $('hintText').textContent=d.hint;show($('hintText'),!!d.hint);$('feedback').textContent=d.feedback;show($('feedback'),!!d.feedback);show($('summary'),p==='done');$('summary').innerHTML=p==='done'?'<strong>'+d.stats.score+' 分</strong><p>完成 '+d.stats.completed+' 題（已評分 '+d.stats.scored+' 題）</p><p>獨立答對 '+d.stats.correct+' ・提示後答對 '+d.stats.prompted+' ・答錯 '+d.stats.wrong+' ・未完成 '+d.stats.missed+'</p>':'';
 show($('pauseScreen'),d.paused);$('game').classList.toggle('is-paused',d.paused);
}
function renderControls(){if(projector)return;
 const c=state.config??readConfig(),p=state.phase,running=activeGame(),paused=state.paused,ans=p==='answer',group=c.mode==='group',t=totals();
 setupIds.forEach(id=>$(id).disabled=running);if(!running)$('limit').disabled=$('timer').value!=='down';
 show($('groupSetup'),(running?c.mode:$('mode').value)==='group');show($('attendance'),(running?c.mode:$('mode').value)==='group');
 const l=LEVELS[Number($('level').value)];$('levelInfo').textContent=l.count+' 個物品、'+l.cells+' 格、'+l.options+' 選 1';
 $('start').disabled=running;$('start').textContent=p==='done'?'開始新活動':'開始活動';$('pause').disabled=!running||p==='review';$('pause').textContent=paused?'繼續':'暫停';
 $('advance').disabled=paused||!['observe','cover','review'].includes(p)||p==='review'&&state.active<1&&state.round<c.rounds;$('advance').textContent=p==='observe'?'關上展示櫃':p==='cover'?'揭開展示櫃':p==='review'?(state.round>=c.rounds?'完成活動':'下一題'):'下一步';
 $('reveal').disabled=!ans||paused;$('hint').disabled=!ans||paused||state.hints>0;$('hint').textContent=state.hints?'已提供提示':'給予提示';$('end').disabled=!running;$('restart').disabled=running||!state.config;
 $('controlHelp').textContent=p==='observe'?'可等待倒數或手動關櫃。':p==='cover'?'可等待倒數或手動揭開。':p==='answer'?group?'輸入團體觀察結果後記錄並揭曉；也可直接揭曉。':'點選答案即可計分。':p==='review'?'核對答案後，手動進入下一題。':p==='done'?'可匯出紀錄或重玩。':'設定完成後開始活動。';
 $('activeCount').textContent=running?state.active:safeNum($('people').value,1,40);$('attendanceNext').textContent=running&&state.current?'本題 '+state.current.people+' 人':'';$('leave').disabled=!running||state.active===0;$('join').disabled=!running||state.active>=40;
 show($('grading'),ans&&group);if(ans&&group){$('gradeTotal').textContent='（'+state.current.people+' 人）';['correct','prompted','wrong','participation','completion','note'].forEach(id=>$(id).disabled=paused);validateGrades()}
 $('csv').disabled=!state.logs.length&&!state.attendance.length;$('json').disabled=$('csv').disabled;
 $('recordInfo').textContent=state.logs.length?'完成 '+t.completed+' 題；正確率 '+(t.rate===null?'—':t.rate+'%')+'（已評分答對／在場人次）':'尚無作答紀錄。請於結束前下載保存。';
 $('recordsBody').innerHTML=state.logs.length?state.logs.map(r=>'<tr><td>'+r.round+'</td><td>'+e(r.type)+'</td><td>'+(r.scored?r.correct+' / '+r.prompted:'未評分')+'</td><td>'+r.seconds+'</td><td>'+r.points+'</td></tr>').join(''):'<tr><td colspan="5">尚未作答</td></tr>';
}
let lastClock='';
function render(){if(projector)return;const d=publicState();draw(d);renderControls();sync.publish(d);lastClock=JSON.stringify(d.timer)}
function tick(){if(projector||state.paused||!activeGame())return;
 if(state.phase==='observe'&&state.config.observe&&elapsed()>=state.config.observe){cover();return}
 if(state.phase==='cover'&&state.config.cover&&elapsed()>=state.config.cover){ask();return}
 const d=publicState(),key=JSON.stringify({...d.timer,pct:d.timer.pct===null?null:Math.floor(d.timer.pct)});if(key!==lastClock){lastClock=key;$('timerLabel').textContent=d.timer.label;$('clock').textContent=d.timer.clock;$('progressBar').style.width=(d.timer.pct??0)+'%';if(d.timer.timeout)$('stageInstruction').textContent=(d.mode==='group'?'大家一起回想，口頭回答或由教師代選。':'點選下方一個答案。')+' 時間到，仍可繼續作答。';sync.publish(d)}}
function advance(){if(state.paused)return;if(state.phase==='observe')cover();else if(state.phase==='cover')ask();else if(state.phase==='review')next();if(document.activeElement===$('advance'))$('advance').blur()}
function exports(type){if(!state.logs.length&&!state.attendance.length)return;const date=new Date().toISOString().slice(0,10);
 if(type==='json'){download('消失的展示櫃_'+date+'.json',JSON.stringify({game:'消失的展示櫃 V1.0',startedAt:state.startedAt,settings:state.config,totals:totals(),records:state.logs,attendance:state.attendance},null,2),'application/json;charset=utf-8');return}
 const headers=['時間','紀錄類型','題次','難度','題型','主題','正確答案','選擇','在場人數','已評分','獨立答對','提示後答對','答錯','未完成','提示次數','作答至揭曉秒數','首次選擇秒數','倒數時間到','得分','參與度','完成度','匿名備註','原盤面','新盤面','人數事件','下題生效'];
 const rows=state.logs.map(r=>[r.time,'作答',r.round,r.level,r.type,r.theme,r.target,r.selected,r.people,r.scored?'是':'否',r.correct,r.prompted,r.wrong,r.missed,r.hints,r.seconds,r.firstResponse,r.timedOut?'是':'否',r.points,r.participation,r.completion,r.note,r.original.join('|'),r.changed.join('|'),'','']);
 state.attendance.forEach(a=>rows.push([a.time,'人數',a.round,'','','','','',a.active,'','','','','','','','','','','','','','','',a.event,a.effectiveRound]));rows.sort((a,b)=>a[0].localeCompare(b[0]));download('消失的展示櫃_'+date+'.csv',csv([headers,...rows]),'text/csv;charset=utf-8')}
 $('full').addEventListener('click',fullscreen);
 if(projector){document.body.classList.add('projector');sync.request();return}
 $('projector').addEventListener('click',()=>{render();projectorLink()});
 setupIds.forEach(id=>$(id).addEventListener('change',()=>{if(!activeGame()){if(id==='level'){const l=Number($('level').value);$('observe').value=['15','15','10','10','5'][l]}render()}}));
 $('start').onclick=()=>start();$('restart').onclick=()=>start(true);$('pause').onclick=pause;$('resume').onclick=pause;$('advance').onclick=advance;$('hint').onclick=hint;$('reveal').onclick=reveal;$('grade').onclick=grade;$('end').onclick=end;
 $('join').onclick=()=>attendance(1);$('leave').onclick=()=>attendance(-1);$('csv').onclick=()=>exports('csv');$('json').onclick=()=>exports('json');
 ['correct','prompted','wrong'].forEach(id=>$(id).addEventListener('input',validateGrades));
 $('options').addEventListener('click',ev=>{const b=ev.target.closest('button[data-option]');if(b&&!b.disabled)select(b.dataset.option)});
 document.addEventListener('keydown',ev=>{if(ev.repeat||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;const k=ev.key.toLowerCase();if(k==='p'&&activeGame()){ev.preventDefault();pause()}else if(k==='h'){hint()}else if(k==='enter'&&document.activeElement?.tagName!=='BUTTON'){ev.preventDefault();advance()}else if(/^[1-4]$/.test(k)&&state.phase==='answer'&&state.current.options[Number(k)-1])select(state.current.options[Number(k)-1])});
 setInterval(tick,150);render();
})();
