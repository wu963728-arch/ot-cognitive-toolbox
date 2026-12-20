'use strict';
(()=>{
const {$,safeNum,escapeHtml:e,show,shuffle,choice,toast,download,csv,fullscreen,projectorLink,bridge}=GameShared;
const projector=new URLSearchParams(location.search).get('view')==='projector';

/* ── 難度 ── */
const LEVELS=[
 {name:'入門',n:5,cares:['machine'],colors:['light','dark'],clean:1,flags:[],bleach:false,priority:false,distract:false},
 {name:'基礎',n:6,cares:['machine','hand'],colors:['light','dark'],clean:1,flags:[],bleach:false,priority:false,distract:false},
 {name:'初階',n:7,cares:['machine','hand','dry'],colors:['light','dark'],clean:1,flags:['noTumble'],bleach:false,priority:false,distract:true},
 {name:'進階',n:8,cares:['machine','hand','dry'],colors:['light','dark'],clean:2,flags:['noTumble','gentle','noBleach'],bleach:true,priority:true,distract:true},
 {name:'挑戰',n:10,cares:['machine','hand','dry'],colors:['light','dark','bright'],clean:2,flags:['noTumble','gentle','noBleach'],bleach:true,priority:true,distract:true}];

/* ── 衣物：名稱、圖示、收納類別、可能的洗滌方式 ── */
const GARMENTS=[['T恤','👕','top',['machine']],['襯衫','👔','hang',['machine']],['牛仔褲','👖','bottom',['machine']],['短褲','🩳','bottom',['machine']],['襪子','🧦','small',['machine']],['運動服','🎽','top',['machine']],['白袍','🥼','hang',['machine'],'white'],['毛衣','🧶','top',['hand','machine']],['女上衣','👚','top',['hand','machine']],['圍巾','🧣','small',['hand']],['帽子','🧢','small',['hand','machine']],['外套','🧥','hang',['dry','machine']],['洋裝','👗','hang',['dry','hand']]];
const COLORS={light:[['白色','#ffffff'],['米色','#efe3c8'],['淺藍','#cfe6fb']],dark:[['黑色','#2b2b2b'],['深藍','#1e3a6b'],['咖啡色','#6b4226']],bright:[['紅色','#e0322b'],['亮橘','#f97316']],white:[['白色','#ffffff']]};
const COLOR_NAMES={light:'淺色',dark:'深色',bright:'鮮豔色'};
const BINS={store:{label:'直接收納',icon:'🗄️',note:'乾淨衣物'},light:{label:'淺色籃',icon:'🧺',note:'機洗・淺色'},dark:{label:'深色籃',icon:'🧺',note:'機洗・深色'},bright:{label:'鮮豔色籃',icon:'🧺',note:'機洗・易褪色'},hand:{label:'手洗盆',icon:'💧',note:'限手洗'},dryclean:{label:'送乾洗袋',icon:'👜',note:'不可水洗'}};
const STORAGE={hang:{label:'衣櫃吊掛',icon:'🚪',note:'襯衫・洋裝・外套・白袍'},top:{label:'上衣抽屜',icon:'🗃️',note:'T恤・毛衣・上衣・運動服'},bottom:{label:'褲子抽屜',icon:'🗃️',note:'長褲・短褲'},small:{label:'小物籃',icon:'🧺',note:'襪子・圍巾・帽子'}};
const STEPS={put:['放入衣物','👕'],detergent:['加洗衣精','🧴'],bleach:['加漂白水','🧪'],std:['選標準行程','⚙️'],gentle:['選柔洗行程','🌸'],start:['啟動洗衣機','▶️'],unload:['洗好取出','🧺'],tumble:['放入烘衣機','♨️'],hang:['掛起晾乾','☀️'],fold:['摺疊整理','🗂️'],water:['盆中放冷水','💧'],rub:['輕柔搓洗','🤲'],rinse:['清水沖洗','🚿'],press:['輕壓去水','👐'],wring:['用力擰乾','🌀'],flat:['平放晾乾','☀️']};
const ALT={std:'cycle',gentle:'cycle',tumble:'dry',hang:'dry'};
const GROUP_NAMES={cycle:'選擇洗衣行程',dry:'烘乾或晾乾'};
const DEPS={machine:{start:['put','detergent','cycle'],unload:['start'],tumble:['unload'],hang:['unload'],fold:['dry']},hand:{detergent:['water'],rub:['detergent'],rinse:['rub'],press:['rinse'],flat:['press'],fold:['flat']}};
const NATURAL={machine:['put','detergent','std','gentle','start','unload','hang','tumble','fold'],hand:['water','detergent','rub','rinse','press','flat','fold']};
const PRE_START=['put','detergent','bleach','std','gentle'];
const STAGES={sort:'分類',order:'洗衣',wash:'洗衣',store:'收納',done:'完成'};
const POINTS=10,HINT_POINTS=5;
const setupIds=['mode','people','level','rules','timer'];

let state=blank();
function blank(){return {phase:'idle',paused:false,config:null,items:[],sortQueue:[],sortIdx:0,bins:{},loads:[],cur:null,storeQueue:[],storeIdx:0,priority:null,log:[],score:0,hintKey:null,hints:0,feedback:null,clockStart:0,clockBefore:0,startedAt:null,stageTimes:{},erredOnTarget:false,hintUsedOnTarget:false}}
const level=()=>LEVELS[state.config?state.config.level:Number($('level').value)];
const running=()=>!['idle','done'].includes(state.phase);
const itemById=id=>state.items.find(x=>x.id===id);
function readConfig(){return {mode:$('mode').value,people:safeNum($('people').value,1,40),level:Number($('level').value),rules:$('rules').value,timer:$('timer').value}}

/* ── 出題 ── */
function makeItems(L){
 for(let attempt=0;attempt<300;attempt++){
  const pool=shuffle(GARMENTS.filter(g=>g[3].some(c=>L.cares.includes(c)))).slice(0,L.n);
  const cleanIdx=new Set(shuffle([...pool.keys()]).slice(0,L.clean));
  const items=pool.map(([name,icon,cat,cares,fixed],i)=>{const care=choice(cares.filter(c=>L.cares.includes(c)));const cls=fixed?'light':choice(L.colors);const [colorName,hex]=choice(COLORS[fixed||cls]);
   const it={id:'g'+i,name,icon,cat,care,colorClass:cls,colorName,hex,dirty:!cleanIdx.has(i),gentle:false,noTumble:false,noBleach:false};
   if(care==='machine'){if(L.flags.includes('gentle')&&(name==='毛衣'||name==='女上衣'||Math.random()<.2))it.gentle=true;if(L.flags.includes('noTumble')&&Math.random()<.35)it.noTumble=true;if(L.flags.includes('noBleach')&&Math.random()<.35)it.noBleach=true}
   if(care==='hand'&&L.flags.includes('noTumble'))it.noTumble=true;
   it.dest=!it.dirty?'store':care==='dry'?'dryclean':care==='hand'?'hand':cls;return it});
  const dirty=items.filter(x=>x.dirty),machine=dirty.filter(x=>x.care==='machine'),loads=new Set(machine.map(x=>x.dest));
  if(machine.length<2)continue;
  if(L.cares.includes('hand')&&!dirty.some(x=>x.care==='hand'))continue;
  if(L.cares.includes('dry')&&!dirty.some(x=>x.care==='dry'))continue;
  if(L.flags.includes('noTumble')&&!machine.some(x=>x.noTumble))continue;
  if(L.priority&&loads.size<2)continue;
  if(L.colors.includes('bright')&&!loads.has('bright'))continue;
  if(L.bleach&&!machine.some(x=>x.dest==='light'))continue;
  if(!items.some(x=>!x.dirty))continue;
  return items}
 throw new Error('無法產生題目')}

/* ── 流程 ── */
function start(replay=false){if(running())return;
 if(state.log.length&&!confirm('開始新任務會清除上一局紀錄，請先匯出。確定開始？'))return;
 const config=replay&&state.config?{...state.config}:readConfig();state=blank();state.config=config;
 const L=LEVELS[config.level];state.items=makeItems(L);state.sortQueue=shuffle(state.items.map(x=>x.id));
 state.bins=Object.fromEntries(binKeys(L).map(k=>[k,[]]));state.startedAt=new Date().toISOString();state.clockStart=performance.now();state.clockBefore=0;
 setPhase('sort');if(innerWidth<=680)$('game').scrollIntoView({block:'start'})}
function binKeys(L){return ['store',...L.colors,...(L.cares.includes('hand')?['hand']:[]),...(L.cares.includes('dry')?['dryclean']:[])]}
function setPhase(p){state.phase=p;state.hintKey=null;render()}
function elapsed(){return state.clockBefore+(state.paused?0:(performance.now()-state.clockStart)/1000)}
function totalElapsed(){return Object.values(state.stageTimes).reduce((a,b)=>a+b,0)+(running()?elapsed():0)}
function closeStage(name){state.stageTimes[name]=(state.stageTimes[name]||0)+elapsed();state.clockBefore=0;state.clockStart=performance.now()}

function record(stage,target,choiceLabel,ok,reason){const pts=ok?(state.hintUsedOnTarget?HINT_POINTS:(state.erredOnTarget?0:POINTS)):0;
 state.score+=pts;state.log.push({n:state.log.length+1,time:new Date().toISOString(),seconds:Math.round(totalElapsed()*10)/10,stage,target,choice:choiceLabel,ok,reason:reason||'',hinted:ok&&state.hintUsedOnTarget,firstTry:ok&&!state.erredOnTarget&&!state.hintUsedOnTarget,points:pts});
 if(ok){state.erredOnTarget=false;state.hintUsedOnTarget=false;state.hintKey=null}else state.erredOnTarget=true;
 state.feedback={ok,text:reason||(ok?'正確！':'')}}

function act(key){if(projector||state.paused||!running())return;
 if(state.phase==='sort')sortTo(key);else if(state.phase==='order')pickLoad(key);else if(state.phase==='wash')doStep(key);else if(state.phase==='store')storeTo(key);
 render()}

function describe(it){return it.colorName+it.name}
function sortReason(it){if(!it.dirty)return '這件是乾淨的，直接收納就好。';if(it.care==='dry')return '標示「不可水洗」，要送乾洗。';if(it.care==='hand')return '標示「限手洗」，放手洗盆。';return '可以機洗，'+it.colorName+'屬於'+COLOR_NAMES[it.colorClass]+'，放'+BINS[it.dest].label+'。'}
function sortTo(bin){const it=itemById(state.sortQueue[state.sortIdx]);if(!it||!BINS[bin])return;
 if(bin===it.dest){state.bins[bin].push(it.id);record('分類',describe(it),BINS[bin].label,true,'✓ '+describe(it)+' → '+BINS[bin].label);state.sortIdx++;
  if(state.sortIdx>=state.sortQueue.length){closeStage('分類');buildLoads();setPhase(state.loads.length?'order':'store');toast('分類完成！接著安排洗衣。')}}
 else record('分類',describe(it),BINS[bin].label,false,describe(it)+'不適合放'+BINS[bin].label+'。'+hintFor(it))}
function hintFor(it){return !it.dirty?'先看看：它髒了嗎？':it.care!=='machine'?'看看洗滌標示。':'看看衣服的顏色。'}

function buildLoads(){const L=level();state.loads=[];
 for(const k of [...L.colors,'hand']){const ids=state.bins[k]||[];if(ids.length)state.loads.push({key:k,name:BINS[k].label,type:k==='hand'?'hand':'machine',items:ids,done:false,steps:[],cards:[]})}
 for(const ld of state.loads){ld.cards=shuffle(cardsFor(ld,L))}
 if(L.priority){const machineLoads=state.loads.filter(l=>l.type==='machine');const ld=choice(machineLoads);state.priority=choice(ld.items)}
 state.storeQueue=shuffle(state.items.filter(x=>x.dest!=='dryclean').map(x=>x.id))}
function cardsFor(ld,L){if(ld.type==='hand')return ['water','detergent','rub','rinse','press','flat','fold',...(L.distract?['wring','tumble']:[])];return ['put','detergent','std','gentle','start','unload','tumble','hang','fold',...(L.bleach?['bleach']:[])]}
function loadItems(ld){return ld.items.map(itemById)}
function priorityLoad(){return state.priority?state.loads.find(l=>l.items.includes(state.priority)):null}

function pickLoad(key){const ld=state.loads.find(l=>l.key===key&&!l.done);if(!ld)return;const pl=priorityLoad();
 if(pl&&!pl.done&&ld!==pl){record('洗衣順序','先洗哪一籃',ld.name,false,'「'+describe(itemById(state.priority))+'」明天要穿，先處理'+pl.name+'。');return}
 record('洗衣順序','先洗哪一籃',ld.name,true,'✓ 開始處理'+ld.name+(ld.type==='hand'?'（手洗）':'（洗衣機）'));state.cur=ld.key;setPhase('wash')}

function curLoad(){return state.loads.find(l=>l.key===state.cur)}
function done(ld,s){return s==='cycle'||s==='dry'?ld.steps.some(x=>ALT[x]===s):ld.steps.includes(s)}
function forbidden(ld,s){const its=loadItems(ld);
 if(s==='std'&&its.some(x=>x.gentle))return '有「柔洗」標示（'+its.filter(x=>x.gentle).map(describe).join('、')+'），要選柔洗行程。';
 if(s==='tumble'&&its.some(x=>x.noTumble))return ld.type==='hand'?'手洗衣物不能放烘衣機，要平放晾乾。':'有「不可烘乾」標示（'+its.filter(x=>x.noTumble).map(describe).join('、')+'），要晾乾。';
 if(s==='tumble'&&ld.type==='hand')return '手洗衣物不能放烘衣機，要平放晾乾。';
 if(s==='wring')return '手洗衣物用力擰會變形，要輕壓去水。';
 if(s==='bleach'){if(ld.key!=='light')return COLOR_NAMES[ld.key]+'衣物加漂白水會褪色。';const nb=its.filter(x=>x.noBleach);if(nb.length)return '有「不可漂白」標示（'+nb.map(describe).join('、')+'），不能加漂白水。'}
 return null}
function missing(ld,s){return (DEPS[ld.type][s]||[]).filter(d=>!done(ld,d))}
function label(s){return GROUP_NAMES[s]||STEPS[s][0]}
function doStep(s){const ld=curLoad();if(!ld||!ld.cards.includes(s)||ld.steps.includes(s))return;
 if(ALT[s]&&done(ld,ALT[s])){state.feedback={ok:true,text:'已經完成「'+GROUP_NAMES[ALT[s]]+'」了，看看下一步。'};return}
 const f=forbidden(ld,s);if(f){record('洗衣步驟',ld.name,STEPS[s][0],false,f);return}
 if(ld.type==='machine'&&PRE_START.includes(s)&&ld.steps.includes('start')){record('洗衣步驟',ld.name,STEPS[s][0],false,'洗衣機已經啟動了，「'+STEPS[s][0]+'」要在啟動前做。');return}
 const m=missing(ld,s);if(m.length){record('洗衣步驟',ld.name,STEPS[s][0],false,'「'+STEPS[s][0]+'」之前，要先'+m.map(label).join('、')+'。');return}
 ld.steps.push(s);record('洗衣步驟',ld.name,STEPS[s][0],true,'✓ '+STEPS[s][0]);
 if(s==='fold'){ld.done=true;state.cur=null;state.feedback={ok:true,text:'✓ '+ld.name+'完成！'};
  const left=state.loads.filter(l=>!l.done);if(!left.length){closeStage('洗衣');setPhase('store');toast('全部洗好了！接著收納。')}else setPhase('order')}}

function storeTo(key){const it=itemById(state.storeQueue[state.storeIdx]);if(!it||!STORAGE[key])return;
 if(key===it.cat){record('收納',describe(it),STORAGE[key].label,true,'✓ '+describe(it)+' → '+STORAGE[key].label);state.storeIdx++;if(state.storeIdx>=state.storeQueue.length){closeStage('收納');finish()}}
 else record('收納',describe(it),STORAGE[key].label,false,it.name+'不放'+STORAGE[key].label+'。想想看：它要吊掛，還是上衣、褲子、小物？')}

function finish(){state.phase='done';state.paused=false;state.hintKey=null;state.feedback=null;render()}
function end(){if(!running())return;if(confirm('確定結束任務？已完成的紀錄會保留。')){closeStage(STAGES[state.phase]);finish()}}
function pause(force){if(!running())return;const p=force??!state.paused;if(p===state.paused)return;if(p){state.clockBefore=elapsed();state.paused=true}else{state.clockStart=performance.now();state.paused=false}render()}

function hint(){if(!running()||state.paused)return;let key=null,text='';
 if(state.phase==='sort'){const it=itemById(state.sortQueue[state.sortIdx]);key=it.dest;text=sortReason(it)}
 else if(state.phase==='order'){const pl=priorityLoad();const ld=pl&&!pl.done?pl:state.loads.find(l=>!l.done);key=ld.key;text=pl&&!pl.done?'有明天要穿的衣服，先處理'+pl.name+'。':'這次沒有特別急的衣服，任選一籃開始。'}
 else if(state.phase==='wash'){const ld=curLoad();key=NATURAL[ld.type].find(s=>ld.cards.includes(s)&&!ld.steps.includes(s)&&!(ALT[s]&&done(ld,ALT[s]))&&!forbidden(ld,s)&&!missing(ld,s).length);text='下一步可以：'+STEPS[key][0]}
 else if(state.phase==='store'){const it=itemById(state.storeQueue[state.storeIdx]);key=it.cat;text=it.name+'放'+STORAGE[it.cat].label+'。'}
 if(!key)return;state.hintKey=key;state.hintUsedOnTarget=true;state.hints++;state.feedback={ok:true,hint:true,text:'💡 '+text};render()}

/* ── 統計 ── */
function stats(){const by=stage=>{const rows=state.log.filter(r=>r.stage===stage),ok=rows.filter(r=>r.ok);return {stage,actions:ok.length,first:ok.filter(r=>r.firstTry).length,errors:rows.filter(r=>!r.ok).length,hinted:ok.filter(r=>r.hinted).length}};
 const st=['分類','洗衣順序','洗衣步驟','收納'].map(by).filter(s=>s.actions||s.errors);const ok=state.log.filter(r=>r.ok);
 return {score:state.score,errors:state.log.filter(r=>!r.ok).length,hints:state.hints,actions:ok.length,firstTry:ok.filter(r=>r.firstTry).length,rate:ok.length?Math.round(100*ok.filter(r=>r.firstTry).length/ok.length):null,stages:st,times:{...state.stageTimes},total:Math.round(totalElapsed())}}

/* ── 畫面資料 ── */
function itemCard(it,big){const badges=[it.dirty?'<span class="badge dirty">🟤 有污漬</span>':'<span class="badge clean">✨ 乾淨</span>'];
 badges.push('<span class="badge care">'+(it.care==='machine'?'洗衣機可洗':it.care==='hand'?'✋ 限手洗':'🚫 不可水洗（乾洗）')+'</span>');
 if(it.gentle)badges.push('<span class="badge care">🌸 柔洗</span>');if(it.noTumble)badges.push('<span class="badge warn">⊠ 不可烘乾</span>');if(it.noBleach)badges.push('<span class="badge warn">⨯ 不可漂白</span>');
 if(state.priority===it.id&&state.phase!=='sort')badges.push('<span class="badge urgent">⏰ 明天要穿</span>');
 return '<div class="garment'+(big?' big':'')+'"><div class="swatch" style="--hex:'+it.hex+'" title="顏色：'+e(it.colorName)+'"><span aria-hidden="true">'+it.icon+'</span></div><div class="gname">'+e(it.colorName)+' '+e(it.name)+'</div><div class="badges">'+badges.join('')+'</div></div>'}
function mini(it){return '<span class="mini-item" title="'+e(describe(it))+'" style="--hex:'+it.hex+'"><i>'+it.icon+'</i></span>'}
function btn(key,html,cls){const hinted=state.hintKey===key?' hinted':'';return '<button class="choice '+(cls||'')+hinted+'" data-key="'+key+'"'+(projector||state.paused?' disabled':'')+'>'+html+'</button>'}

function areaHtml(){const p=state.phase,L=p==='idle'?LEVELS[Number($('level').value)]:level();
 if(p==='idle')return '<div class="intro"><div class="intro-icons" aria-hidden="true">👕🧦👖🧺</div><p>'+L.name+'：'+L.n+' 件衣物。依序完成<b>分類 → 洗衣 → 收納</b>，每一步都有前後關係。</p></div>';
 if(p==='sort'){const it=itemById(state.sortQueue[state.sortIdx]);return '<div class="progress-note">第 '+(state.sortIdx+1)+' / '+state.sortQueue.length+' 件</div>'+itemCard(it,true)+'<div class="choices bins" style="--n:'+gridN(binKeys(L).length)+'">'+binKeys(L).map(k=>btn(k,'<span class="ci">'+BINS[k].icon+'</span><b>'+BINS[k].label+'</b><small>'+BINS[k].note+'</small><span class="bin-items">'+state.bins[k].map(id=>mini(itemById(id))).join('')+'</span>','bin-'+k)).join('')+'</div>'}
 if(p==='order'){const pl=priorityLoad();return (pl&&!pl.done?'<div class="urgent-note">⏰ 明天要穿：'+e(describe(itemById(state.priority)))+'</div>':'')+'<div class="choices loads">'+state.loads.map(ld=>ld.done?'<div class="choice done-load"><span class="ci">✅</span><b>'+ld.name+'</b><small>已完成</small></div>':btn(ld.key,'<span class="ci">'+BINS[ld.key].icon+'</span><b>'+ld.name+'</b><small>'+(ld.type==='hand'?'手洗':'洗衣機')+'・'+ld.items.length+' 件</small><span class="bin-items">'+loadItems(ld).map(mini).join('')+'</span>','bin-'+ld.key)).join('')+'</div>'}
 if(p==='wash'){const ld=curLoad();return '<div class="load-head"><b>'+ld.name+'</b>'+(ld.type==='hand'?'（手洗）':'（洗衣機）')+'<div class="load-items">'+loadItems(ld).map(it=>itemCard(it,false)).join('')+'</div></div><ol class="sequence">'+(ld.steps.length?ld.steps.map(s=>'<li>'+STEPS[s][1]+' '+STEPS[s][0]+'</li>').join(''):'<li class="empty">依序點選下方步驟</li>')+'</ol><div class="choices steps">'+ld.cards.map(s=>{const used=ld.steps.includes(s),skip=!used&&(ALT[s]&&done(ld,ALT[s])||ld.type==='machine'&&PRE_START.includes(s)&&ld.steps.includes('start'));return used||skip?'<div class="choice step '+(used?'used':'skipped')+'"><span class="ci">'+STEPS[s][1]+'</span><b>'+STEPS[s][0]+'</b><small>'+(used?'第 '+(ld.steps.indexOf(s)+1)+' 步':'不需要')+'</small></div>':btn(s,'<span class="ci">'+STEPS[s][1]+'</span><b>'+STEPS[s][0]+'</b>','step')}).join('')+'</div>'}
 if(p==='store'){const it=itemById(state.storeQueue[state.storeIdx]);const dc=state.items.filter(x=>x.dest==='dryclean');return '<div class="progress-note">第 '+(state.storeIdx+1)+' / '+state.storeQueue.length+' 件'+(dc.length?'・送乾洗：'+dc.map(describe).map(e).join('、')+'（取回後再收）':'')+'</div>'+itemCard(it,true).replace('🟤 有污漬','🧺 已洗好摺疊')+'<div class="choices bins" style="--n:4">'+Object.entries(STORAGE).map(([k,v])=>btn(k,'<span class="ci">'+v.icon+'</span><b>'+v.label+'</b><small>'+v.note+'</small>')).join('')+'</div>'}
 if(p==='done'){const s=stats();return '<div class="summary"><strong>'+s.score+' 分</strong><p>完成 '+s.actions+' 個動作・一次就對 '+s.firstTry+'（'+(s.rate??'—')+'%）・需修正 '+s.errors+' 次・提示 '+s.hints+' 次・用時 '+fmt(s.total)+'</p><table class="mini-table"><thead><tr><th>階段</th><th>完成</th><th>一次就對</th><th>需修正</th><th>提示</th></tr></thead><tbody>'+s.stages.map(g=>'<tr><td>'+g.stage+'</td><td>'+g.actions+'</td><td>'+g.first+'</td><td>'+g.errors+'</td><td>'+g.hinted+'</td></tr>').join('')+'</tbody></table><p class="small muted">「洗衣步驟」的修正次數反映步驟順序與前後依賴的掌握；可配合實際洗衣訓練討論。</p></div>'}
 return ''}
function rulesHtml(L){const r=['<h4>① 分類</h4><ul><li>乾淨的 → 直接收納</li>'+(L.cares.includes('dry')?'<li>有污漬＋不可水洗 → 送乾洗袋</li>':'')+(L.cares.includes('hand')?'<li>有污漬＋限手洗 → 手洗盆</li>':'')+'<li>有污漬＋洗衣機可洗 → 依顏色：'+L.colors.map(c=>COLOR_NAMES[c]+'籃').join('／')+'</li></ul>',
 '<h4>② 洗衣</h4><ul>'+(L.priority?'<li>⏰ 有「明天要穿」的那一籃先洗</li>':'')+'<li>洗衣機：放衣物、加洗衣精、選行程 → 啟動 → 取出 → 烘乾或晾乾 → 摺疊</li>'+(L.flags.includes('gentle')?'<li>有「柔洗」→ 選柔洗行程</li>':'')+(L.flags.includes('noTumble')?'<li>有「不可烘乾」→ 晾乾</li>':'')+(L.bleach?'<li>漂白水只用在淺色、且沒有「不可漂白」的衣物（可加可不加）</li>':'')+(L.cares.includes('hand')?'<li>手洗：放冷水 → 洗衣精 → 搓洗 → 沖洗 → 輕壓去水 → 平放晾乾 → 摺疊</li>':'')+'</ul>',
 '<h4>③ 收納</h4><ul>'+Object.values(STORAGE).map(v=>'<li>'+v.label+'：'+v.note+'</li>').join('')+'</ul>'];return r.join('')}
function gridN(n){return n<=4?n:Math.ceil(n/2)}
function fmt(sec){sec=Math.max(0,Math.floor(sec));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}

function publicState(){const c=state.phase==='idle'?readConfig():state.config,L=LEVELS[c.level],p=state.phase,s=stats();
 const titles={idle:['洗衣工作站','完成分類、洗衣與收納三個步驟。'],sort:['這件衣服要放哪裡？','看清楚：髒不髒、洗滌標示、顏色。'],order:['先洗哪一籃？',priorityLoad()&&!priorityLoad().done?'想一想：哪件衣服比較急？':'選一籃開始處理。'],wash:['依順序完成洗衣步驟','點選下一個要做的步驟；有些步驟順序可以互換。'],store:['收進哪裡？','把摺好的衣物放到對的位置。'],done:['洗衣任務完成！','辛苦了，看看這次的結果。']};
 return {phase:p,paused:state.paused,stage:STAGES[p]||'—',crumb:p==='order'?'wash':p,score:s.score,errors:s.errors,clock:c.timer==='hide'?'—':(p==='idle'?'—':fmt(s.total)),title:titles[p][0],sub:titles[p][1],area:areaHtml(),feedback:running()?state.feedback:null,rules:rulesHtml(L),rulesOpen:c.rules==='show'}}

function draw(d){$('stageDisplay').textContent=d.stage;$('scoreDisplay').textContent=d.score;$('errorDisplay').textContent=d.errors;$('clock').textContent=d.clock;$('stageTitle').textContent=d.title;$('stageInstruction').textContent=d.sub;
 [...$('steps').children].forEach((n,i)=>n.classList.toggle('current',['sort','wash','store','done'][i]===d.crumb));
 $('area').innerHTML=d.area;const fb=$('feedback');show(fb,!!d.feedback);if(d.feedback){fb.textContent=d.feedback.text;fb.className='feedback '+(d.feedback.hint?'is-hint':d.feedback.ok?'is-ok':'is-err')}
 $('rulesBody').innerHTML=d.rules;if(d.rulesOpen!==lastRulesOpen){$('rulesBox').open=d.rulesOpen;lastRulesOpen=d.rulesOpen}
 show($('pauseScreen'),d.paused);$('game').classList.toggle('is-paused',d.paused)}
let lastRulesOpen=null;

function renderControls(){const p=state.phase,run=running(),c=p==='idle'?readConfig():state.config,s=stats();
 setupIds.forEach(id=>$(id).disabled=run);show($('groupSetup'),c.mode==='group');
 const L=LEVELS[Number($('level').value)];$('levelInfo').textContent=L.n+' 件衣物・'+binKeys(L).length+' 個分類位置'+(L.flags.length?'・標示：'+L.flags.map(f=>({noTumble:'不可烘乾',gentle:'柔洗',noBleach:'不可漂白'}[f])).join('、'):'')+(L.priority?'・有優先順序':'');
 $('start').disabled=run;$('start').textContent=p==='done'?'開始新任務':'開始任務';$('hint').disabled=!run||state.paused;$('pause').disabled=!run;$('pause').textContent=state.paused?'繼續':'暫停';$('end').disabled=!run;$('restart').disabled=run||!state.config;
 $('controlHelp').textContent=run?(c.mode==='group'?'請成員討論後說出答案，由您點選；答錯會說明原因，可再試一次。':'點選答案；答錯會說明原因，可再試一次。'):p==='done'?'可匯出紀錄或再來一籃。':'設定完成後開始任務。';
 $('csv').disabled=!state.log.length;$('json').disabled=!state.log.length;
 $('recordInfo').textContent=state.log.length?'動作 '+s.actions+'・一次就對 '+s.firstTry+'・需修正 '+s.errors+'・提示 '+s.hints:'尚無紀錄。資料只存在此頁，不會上傳。';
 $('recordsBody').innerHTML=state.log.length?[...state.log].reverse().map(r=>'<tr class="'+(r.ok?'':'err-row')+'"><td>'+r.n+'</td><td>'+r.stage+'</td><td>'+e(r.target)+'</td><td>'+e(r.choice)+'</td><td>'+(r.ok?(r.hinted?'提示後完成':'正確'):'需修正')+'</td></tr>').join(''):'<tr><td colspan="5">尚未開始</td></tr>'}

const sync=bridge('laundry-station-v1',d=>{if(projector&&d?.phase){draw(d)}});
let lastKey='';
function render(){if(projector)return;const d=publicState(),key=JSON.stringify(d);if(key!==lastKey){lastKey=key;draw(d);sync.publish(d)}renderControls()}
function tick(){if(projector||!running()||state.paused||state.config.timer==='hide')return;const d=publicState();if(d.clock!==$('clock').textContent)render()}

function exports(type){if(!state.log.length)return;const date=new Date().toISOString().slice(0,10),c=state.config,s=stats();
 const items=state.items.map(it=>({衣物:describe(it),乾淨:!it.dirty,洗滌:{machine:'洗衣機',hand:'手洗',dry:'乾洗'}[it.care],柔洗:it.gentle,不可烘乾:it.noTumble,不可漂白:it.noBleach,正確分類:BINS[it.dest].label,明天要穿:state.priority===it.id}));
 if(type==='json'){download('洗衣工作站_'+date+'.json',JSON.stringify({game:'洗衣工作站 V1.0',startedAt:state.startedAt,settings:{...c,levelName:LEVELS[c.level].name},summary:s,items,loads:state.loads.map(l=>({name:l.name,items:loadItems(l).map(describe),steps:l.steps.map(x=>STEPS[x][0]),done:l.done})),records:state.log},null,2),'application/json;charset=utf-8');return}
 const headers=['序號','時間','累計秒數','模式','人數','難度','階段','對象','選擇','結果','說明','提示後完成','一次就對','得分'];
 const rows=state.log.map(r=>[r.n,r.time,r.seconds,c.mode==='group'?'團體':'個人',c.mode==='group'?c.people:1,c.level+1,r.stage,r.target,r.choice,r.ok?'正確':'需修正',r.reason.replace(/^✓ /,''),r.hinted?'是':'否',r.firstTry?'是':'否',r.points]);
 rows.push([],['摘要','','','','','','','','','一次就對率 '+(s.rate??'—')+'%','需修正 '+s.errors+'・提示 '+s.hints,'','用時 '+s.total+' 秒','總分 '+s.score]);
 download('洗衣工作站_'+date+'.csv',csv([headers,...rows]),'text/csv;charset=utf-8')}

/* ── 事件 ── */
$('full').addEventListener('click',fullscreen);
if(projector){document.body.classList.add('projector');sync.request();return}
$('projector').addEventListener('click',()=>{lastKey='';render();projectorLink('laundry_station_projector')});
setupIds.forEach(id=>$(id).addEventListener('change',()=>{if(running())return;if(state.phase==='done')state.phase='idle';lastRulesOpen=null;render()}));
$('start').onclick=()=>start();$('restart').onclick=()=>start(true);$('hint').onclick=hint;$('pause').onclick=()=>pause();$('resume').onclick=()=>pause(false);$('end').onclick=end;
$('csv').onclick=()=>exports('csv');$('json').onclick=()=>exports('json');
$('area').addEventListener('click',ev=>{const b=ev.target.closest('button[data-key]');if(b&&!b.disabled)act(b.dataset.key)});
document.addEventListener('keydown',ev=>{if(ev.repeat||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;const k=ev.key.toLowerCase();if(k==='p'&&running()){ev.preventDefault();pause()}else if(k==='h'){hint()}});
setInterval(tick,500);render();
})();
