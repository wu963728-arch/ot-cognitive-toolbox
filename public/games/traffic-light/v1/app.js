/* 紅綠燈快反應 V1 — 不需外部套件，支援離線瀏覽器與 Netlify */
'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const config = {mode:'group', colors:2, duration:4000, rounds:10, hints:true, sound:false, actionSet:'basic', motion:'fixed', fixedAction:'clap'};
  const state = {
    phase:'idle', paused:false, sequence:[], index:-1, signal:null,
    remaining:0, feedbackRemaining:0, score:0, successes:0, prompts:0,
    streak:0, bestStreak:0, reactions:[], logs:[], cueElapsed:0,
    animationId:0, lastTick:0, action:null, lastRandomAction:null
  };
  let audioContext;
  // 全部動作均可坐姿進行；左右方向以參與者本人為準。
  const actionLibrary = [
    {id:'clap',name:'拍手一次',icon:'👏',set:'basic',description:'兩手輕輕拍一下'},
    {id:'patBoth',name:'拍雙腿',icon:'🦵',set:'basic',description:'雙手輕拍自己的大腿'},
    {id:'wave',name:'揮手一次',icon:'👋',set:'basic',description:'單手輕揮'},
    {id:'thumb',name:'比讚',icon:'👍',set:'basic',description:'舉起拇指'},
    {id:'fist',name:'握拳',icon:'✊',set:'basic',description:'輕輕握拳'},
    {id:'raiseL',name:'舉左手',icon:'🙋',set:'direction',description:'舉起自己的左手'},
    {id:'raiseR',name:'舉右手',icon:'🙋',set:'direction',description:'舉起自己的右手'},
    {id:'patL',name:'拍左大腿',icon:'👈',set:'direction',description:'拍自己的左大腿'},
    {id:'patR',name:'拍右大腿',icon:'👉',set:'direction',description:'拍自己的右大腿'},
    {id:'pointL',name:'指向左邊',icon:'⬅️',set:'direction',description:'指向自己的左邊'},
    {id:'pointR',name:'指向右邊',icon:'➡️',set:'direction',description:'指向自己的右邊'},
    {id:'wash',name:'模仿洗手',icon:'🧼',set:'daily',description:'雙手做洗手動作'},
    {id:'wipe',name:'模仿擦桌子',icon:'🧽',set:'daily',description:'手掌在空中模擬擦桌'},
    {id:'stir',name:'模仿攪拌',icon:'🥣',set:'daily',description:'單手在空中輕輕畫圈'},
    {id:'book',name:'模仿翻書',icon:'📖',set:'daily',description:'雙手模仿翻開書本'},
    {id:'phone',name:'模仿打電話',icon:'📞',set:'daily',description:'手作打電話姿勢'}
  ];
  const actionSets = {basic:'基本手部動作',direction:'左右辨識',daily:'生活動作模仿',mixed:'全部混合'};
  const actionsForSet = (set) => actionLibrary.filter(a=>set==='mixed'||a.set===set);
  const findAction = (id) => actionLibrary.find(a=>a.id===id)||actionLibrary[0];
  const signals = {
    red: {title:'紅燈', action:'停！不要動', text:'STOP · 停止動作', symbol:'✋', label:'紅燈：停止'},
    yellow: {title:'黃燈',action:'等！保持不動',text:'WAIT · 等待',symbol:'⏳',label:'黃燈：等待'},
    green: {title:'綠燈',action:'做指定動作！',text:'GO · 現在動作',symbol:'👏',label:'綠燈：動作'}
  };
  const settingControls = [...document.querySelectorAll('.settings button, .settings select, .settings input')];
  const show = (el, yes) => {el.hidden = !yes;};
  function addClick(selector, fn){document.querySelectorAll(selector).forEach(el => el.addEventListener('click',() => fn(el)));}
  function setPressed(selector, active){document.querySelectorAll(selector).forEach(el=>{const on = el === active;el.classList.toggle(el.classList.contains('mode-option')?'active':'selected',on);el.setAttribute('aria-pressed',on?'true':'false');});}

  function drawActionOptions(){
    const pool=actionsForSet(config.actionSet);
    if(!pool.some(a=>a.id===config.fixedAction))config.fixedAction=pool[0].id;
    $('fixedActionSelect').innerHTML=pool.map(a=>`<option value="${a.id}">${a.icon} ${a.name}</option>`).join('');
    $('fixedActionSelect').value=config.fixedAction;
    $('fixedActionSelect').disabled=config.motion==='random';
    $('motionNote').textContent=config.motion==='fixed'
      ? '整局固定一種動作，建議先從「拍手一次」開始。'
      : '每次綠燈隨機變換動作，畫面一定會顯示動作提示。';
    $('actionPalette').innerHTML=pool.map(a=>`<span class="motion-chip" title="${a.description}">${a.icon} ${a.name}</span>`).join('');
  }
  function redrawSettings(){
    drawActionOptions();
    $('motionSettings').classList.toggle('motion-inactive',config.mode==='solo');
    $('modeDescription').textContent = config.mode === 'group'
      ? '全體坐姿參與：綠燈做指定動作；紅燈／黃燈不動。治療師觀察後紀錄全體表現。'
      : '請一位個案操作：只有綠燈才能按空白鍵或畫面按鈕；紅燈／黃燈要忍住不按。';
    $('stageMode').textContent = config.mode === 'group' ? '🙌 全體動作' : '👆 輪流按鍵';
    $('scoreLabel').textContent=config.mode==='group'?'團體得分':'個人得分';
    $('outcomeLabel').textContent=config.mode==='group'?'成功 / 提示':'成功 / 失誤';
    $('responseTitle').textContent = config.mode === 'group' ? '治療師即時紀錄' : '看準綠燈再按！';
    $('responseHelp').textContent = config.mode === 'group'
      ? '綠燈做指定動作；紅燈／黃燈都不動。治療師按「全體做到」或「需要提示」。'
      : '只有綠燈可以按按鈕或空白鍵；紅燈和黃燈不要按。';
    show($('groupButtons'),config.mode==='group');
    show($('soloButtons'),config.mode==='solo');
    $('roundDisplay').innerHTML = `0 <i>/ ${config.rounds}</i>`;
    $('lampHousing').classList.toggle('two-colors',config.colors===2);
    $('cueSub').textContent = config.colors===2 ? '綠燈做指定動作，紅燈不動' : '綠燈做指定動作；紅燈／黃燈不動';
  }
  function configureListeners(){
    addClick('[data-mode]',(el)=>{if(isRunning())return;config.mode=el.dataset.mode;setPressed('[data-mode]',el);redrawSettings();});
    addClick('[data-colors]',(el)=>{if(isRunning())return;config.colors=Number(el.dataset.colors);setPressed('[data-colors]',el);redrawSettings();});
    $('speedSelect').addEventListener('change',e=>config.duration=Number(e.target.value));
    $('roundSelect').addEventListener('change',e=>{config.rounds=Number(e.target.value);redrawSettings();});
    $('hintToggle').addEventListener('change',e=>config.hints=e.target.checked);
    $('soundToggle').addEventListener('change',e=>config.sound=e.target.checked);
    $('actionSetSelect').addEventListener('change',e=>{if(isRunning())return;config.actionSet=e.target.value;drawActionOptions();});
    $('fixedActionSelect').addEventListener('change',e=>{if(isRunning())return;config.fixedAction=e.target.value;});
    addClick('[data-motion]',el=>{if(isRunning())return;config.motion=el.dataset.motion;setPressed('[data-motion]',el);drawActionOptions();});
    $('startBtn').addEventListener('click',startGame);
    $('pauseBtn').addEventListener('click',togglePause);
    $('endBtn').addEventListener('click',()=>finishGame(true));
    $('correctBtn').addEventListener('click',()=>judge(true));
    $('promptBtn').addEventListener('click',()=>judge(false));
    $('reactBtn').addEventListener('click',react);
    $('skipBtn').addEventListener('click',()=>{if(state.phase==='feedback'&&!state.paused)nextRound();});
    $('exportBtn').addEventListener('click',exportCsv);
    document.addEventListener('keydown',ev=>{
      if(ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey)return;
      if(['INPUT','SELECT','TEXTAREA'].includes(ev.target.tagName))return;
      if(ev.code==='KeyP'&&isRunning()){ev.preventDefault();togglePause();return;}
      if(state.paused)return;
      if(config.mode==='group'&&(state.phase==='cue'||state.phase==='judging')){
        if(ev.code==='Digit1'||ev.code==='Numpad1'){ev.preventDefault();judge(true);return;}
        if(ev.code==='Digit2'||ev.code==='Numpad2'){ev.preventDefault();judge(false);return;}
      }
      if(config.mode==='solo'&&ev.code==='Space'&&state.phase==='cue'){ev.preventDefault();react();return;}
      if(ev.code==='KeyN'&&state.phase==='feedback'){ev.preventDefault();nextRound();}
    });
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&isRunning()&&!state.paused)togglePause();});
  }
  function isRunning(){return ['cue','judging','feedback'].includes(state.phase);}
  function lockSettings(locked){settingControls.forEach(el=>el.disabled=locked);document.querySelector('.settings').classList.toggle('is-locked',locked);}
  function shuffle(list){for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;}
  function createSequence(n,colors){
    let nGreen = Math.round(n*(colors===2?.5:.4));
    let nYellow = colors===3?Math.max(1,Math.round(n*.27)):0;
    let nRed = n-nGreen-nYellow;
    let base=[...Array(nGreen).fill('green'),...Array(nRed).fill('red'),...Array(nYellow).fill('yellow')];
    let candidate=base.slice();
    for(let t=0;t<150;t++){
      candidate=shuffle(base.slice());
      if(candidate[0]!=='green')continue;
      if(candidate.every((v,i)=>i<3||!(v===candidate[i-1]&&v===candidate[i-2]&&v===candidate[i-3])))return candidate;
    }
    return candidate;
  }
  function startGame(){
    if(isRunning())return;
    Object.assign(state,{phase:'idle',paused:false,sequence:createSequence(config.rounds,config.colors),index:-1,signal:null,remaining:0,feedbackRemaining:0,score:0,successes:0,prompts:0,streak:0,bestStreak:0,reactions:[],logs:[],cueElapsed:0,lastTick:0,action:null,lastRandomAction:null});
    show($('finishOverlay'),false);show($('pauseOverlay'),false);
    $('startBtn').disabled=true;$('pauseBtn').disabled=false;$('endBtn').disabled=false;$('exportBtn').disabled=true;
    lockSettings(true);updateScore();nextRound();
    if(window.innerWidth<=720){$('gameStage').scrollIntoView({behavior:'smooth',block:'start'});}
    if(!state.animationId)state.animationId=requestAnimationFrame(tick);
  }
  function nextRound(){
    if(state.phase==='finished')return;
    if(state.index+1>=state.sequence.length){finishGame(false);return;}
    state.index++;
    state.signal=state.sequence[state.index];
    state.phase='cue';state.paused=false;
    if(state.signal==='green' && config.mode==='group'){
      if(config.motion==='fixed'){state.action=findAction(config.fixedAction);}
      else{
        const pool=actionsForSet(config.actionSet);
        const candidates=pool.filter(a=>a.id!==state.lastRandomAction);
        state.action=(candidates.length?candidates:pool)[Math.floor(Math.random()*(candidates.length||pool.length))];
        state.lastRandomAction=state.action.id;
      }
    }else state.action=null;
    state.remaining=config.duration;state.cueElapsed=0;state.feedbackRemaining=0;
    $('stageStatus').textContent='ROUND '+(state.index+1)+' · 看燈號';
    const s=signals[state.signal];
    document.querySelectorAll('.lamp').forEach(l=>l.classList.toggle('is-on',l.dataset.lamp===state.signal));
    $('lampHousing').setAttribute('aria-label',s.label);
    const mustShowAction=state.signal==='green'&&config.mode==='group'&&(config.hints||config.motion==='random');
    const displayedAction=state.action||findAction(config.fixedAction);
    const directionNote=config.actionSet==='direction'?'左／右以參與者自己為準。':'';
    $('cueKicker').textContent = config.hints ? s.text : 'FOCUS · 觀察燈號';
    $('cueTitle').textContent = mustShowAction ? `綠燈\n${displayedAction.name}`
      : config.hints ? (config.mode==='solo'&&state.signal==='green'?'綠燈\n按下反應鍵':`${s.title}\n${s.action}`) : `${s.title}`;
    $('cueSub').textContent = mustShowAction ? `${displayedAction.description}。${directionNote} 治療師觀察後計分。`
      : (!config.hints ? '觀察燈號，保持專注' : config.mode==='group'?'治療師觀察全體動作並記錄結果':'只有綠燈要按，紅燈／黃燈忍住不按');
    $('cueSymbol').textContent = mustShowAction ? displayedAction.icon : s.symbol;
    $('signalCopy').className='signal-copy state-'+state.signal;
    $('roundDisplay').innerHTML = `${state.index+1} <i>/ ${config.rounds}</i>`;
    $('responseTitle').textContent = config.mode==='group'?'觀察大家的動作':'看到綠燈，立刻按下';
    $('responseHelp').textContent=config.mode==='group'?'可以在亮燈期間記錄；時間到後也能再評分。':'綠燈按空白鍵或大按鈕；紅燈／黃燈不按才能得分。';
    show($('skipBtn'),false);updateActionButtons();updateTimer();tone(state.signal);
  }
  function tone(signal){
    if(!config.sound)return;
    try{
      audioContext=audioContext||new (window.AudioContext||window.webkitAudioContext)();
      if(audioContext.state==='suspended') audioContext.resume().catch(()=>{});
      const osc=audioContext.createOscillator(),gain=audioContext.createGain(),now=audioContext.currentTime;
      osc.type='sine';osc.frequency.value=signal==='green'?660:signal==='red'?370:480;
      gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.065,now+.025);gain.gain.exponentialRampToValueAtTime(.0001,now+.18);
      osc.connect(gain);gain.connect(audioContext.destination);osc.start(now);osc.stop(now+.2);
    }catch(e){/* 靜音裝置不影響操作 */}
  }
  function updateTimer(){
    let percent=0;
    if(state.phase==='cue'){
      percent=Math.max(0,Math.min(100,state.remaining/config.duration*100));
      $('timerLabel').textContent='本題剩餘時間';$('timerValue').textContent=(Math.ceil(state.remaining/100)/10).toFixed(1)+' 秒';
    }else if(state.phase==='judging'){
      $('timerLabel').textContent='時間到，請治療師記錄這一題';$('timerValue').textContent='待評分';
    }else if(state.phase==='feedback'){
      $('timerLabel').textContent='即將進入下一回合';$('timerValue').textContent='✓';
    }else if(state.phase==='finished'){
      $('timerLabel').textContent='本次遊戲結束';$('timerValue').textContent='完成';
    }else{
      $('timerLabel').textContent='選好設定即可開始';$('timerValue').textContent='—';
    }
    $('timerFill').style.width=percent+'%';$('timerTrack').setAttribute('aria-valuenow',String(Math.round(percent)));
  }
  function tick(now){
    const dt=state.lastTick ? Math.max(0,Math.min(now-state.lastTick,200)) : 0;
    state.lastTick=now;
    if(!state.paused){
      if(state.phase==='cue'){
        state.remaining-=dt;state.cueElapsed+=dt;
        if(state.remaining<=0){state.remaining=0;if(config.mode==='group'){state.phase='judging';$('stageStatus').textContent='請治療師評分';$('responseTitle').textContent='時間到，請記錄表現';}else{judge(state.signal!=='green',{noInput:true});}}
        updateTimer();
      }else if(state.phase==='feedback'){
        state.feedbackRemaining-=dt;
        if(state.feedbackRemaining<=0)nextRound();
      }
    }
    if(isRunning())state.animationId=requestAnimationFrame(tick);else{state.animationId=0;state.lastTick=0;}
  }
  function react(){
    if(config.mode!=='solo'||state.phase!=='cue'||state.paused)return;
    judge(state.signal==='green',{reactionTime:Math.max(0,Math.round(state.cueElapsed))});
  }
  function judge(correct,{noInput=false,reactionTime=null}={}){
    if(!['cue','judging'].includes(state.phase)||state.paused)return;
    const cue=state.signal;
    const success=!!correct;
    const rt=success&&config.mode==='solo'&&cue==='green'&&!noInput?reactionTime:null;
    if(success){state.score+=10;state.successes++;state.streak++;state.bestStreak=Math.max(state.bestStreak,state.streak);}
    else{state.prompts++;state.streak=0;}
    if(rt!==null)state.reactions.push(rt);
    state.logs.push({round:state.index+1,signal:cue,expected:cue==='green'?(config.mode==='solo'?'按鍵':state.action?state.action.name:'指定動作'):'保持不動',result:success?'成功':'需提示／失誤',points:success?10:0,reactionMs:rt===null?'':rt,actionSet:config.mode==='group'?actionSets[config.actionSet]:'輪流按鍵',motion:config.mode==='group'?(config.motion==='fixed'?'固定':'每次綠燈變換'):'按鍵'});
    state.phase='feedback';state.feedbackRemaining=1500;
    $('stageStatus').textContent=success?'成功完成 · GOOD JOB':'一起再試一次';
    $('cueKicker').textContent=success?'SUCCESS · 完成':'TRY AGAIN · 再試試';
    $('cueTitle').textContent=success?'做到了！':'沒關係，下一題';
    $('cueSub').textContent=success?'這一回合 +10 分，繼續累積合作分數。':'先看清楚燈號，再決定要不要動作。';
    $('signalCopy').className='signal-copy '+(success?'state-green':'state-yellow');
    $('cueSymbol').textContent=success?'★':'♡';
    document.querySelectorAll('.lamp').forEach(l=>l.classList.remove('is-on'));
    $('lampHousing').setAttribute('aria-label','本回合已結束');
    show($('skipBtn'),true);updateScore();updateActionButtons();updateTimer();
  }
  function updateScore(){
    $('scoreDisplay').innerHTML=`${state.score} <i>分</i>`;
    $('outcomeDisplay').innerHTML=`${state.successes} <i>/ ${state.prompts}</i>`;
    $('streakDisplay').innerHTML=`${state.streak} <i>次</i>`;
  }
  function updateActionButtons(){
    const canRespond=(state.phase==='cue'||state.phase==='judging')&&!state.paused;
    $('correctBtn').disabled=!canRespond||config.mode!=='group';
    $('promptBtn').disabled=!canRespond||config.mode!=='group';
    $('reactBtn').disabled=state.phase!=='cue'||state.paused||config.mode!=='solo';
    $('skipBtn').disabled=state.phase!=='feedback'||state.paused;
  }
  function togglePause(){
    if(!isRunning())return;
    state.paused=!state.paused;
    $('pauseBtn').textContent=state.paused?'▶ 繼續':'⏸ 暫停';
    show($('pauseOverlay'),state.paused);updateActionButtons();
    state.lastTick=0;
  }
  function finishGame(early){
    if(state.phase==='finished'||state.phase==='idle')return;
    state.phase='finished';state.paused=false;
    lockSettings(false);$('startBtn').disabled=false;$('startBtnLabel').textContent='再玩一次';
    $('pauseBtn').disabled=true;$('pauseBtn').textContent='⏸ 暫停';$('endBtn').disabled=true;
    $('exportBtn').disabled=state.logs.length===0;
    show($('pauseOverlay'),false);show($('skipBtn'),false);updateActionButtons();
    document.querySelectorAll('.lamp').forEach(l=>l.classList.remove('is-on'));
    const played=state.logs.length;const accuracy=played?Math.round(state.successes/played*100):0;
    $('stageStatus').textContent='SESSION COMPLETE';
    $('finishScore').textContent=String(state.score);
    $('finishAccuracy').textContent=accuracy+'%';
    $('finishCorrect').textContent=`${state.successes} / ${state.prompts}`;
    $('finishSubtitle').textContent=early?'這次先到這裡，謝謝大家的參與！':'大家完成本次紅綠燈挑戰！';
    const meanReaction=state.reactions.length?Math.round(state.reactions.reduce((a,b)=>a+b,0)/state.reactions.length)+' 毫秒':'無按鍵反應樣本';
    $('finishDetails').textContent=`已完成 ${played} / ${config.rounds} 回合 · 最長連續成功 ${state.bestStreak} 次`+(config.mode==='solo'?` · 綠燈按鍵平均 ${meanReaction}`:' · 團體表現由治療師評分');
    show($('finishOverlay'),true);updateTimer();
  }
  function exportCsv(){
    if(state.logs.length===0)return;
    const mode=config.mode==='group'?'團體動作':'輪流按鍵';
    const header=['回合','燈號','應有動作','表現','得分','綠燈按鍵反應時間(毫秒)','模式','燈號數','每題秒數','動作主題','動作變化'];
    const rows=state.logs.map(x=>[x.round,signals[x.signal].title,x.expected,x.result,x.points,x.reactionMs,mode,config.colors,config.duration/1000,x.actionSet,x.motion]);
    const escape=x=>'"'+String(x).replaceAll('"','""')+'"';
    const csv='\uFEFF'+[header,...rows].map(r=>r.map(escape).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));
    const a=document.createElement('a');a.href=url;a.download=`紅綠燈反應V1_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  configureListeners();redrawSettings();
})();
