/* 紅綠燈快反應 V0 — 不需外部套件，支援離線瀏覽器與 Netlify */
'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const config = {mode:'group', colors:2, duration:4000, rounds:10, hints:true, sound:false};
  const state = {
    phase:'idle', paused:false, sequence:[], index:-1, signal:null,
    remaining:0, feedbackRemaining:0, score:0, successes:0, prompts:0,
    streak:0, bestStreak:0, reactions:[], logs:[], cueElapsed:0,
    animationId:0, lastTick:0
  };
  let audioContext;
  const signals = {
    red: {title:'紅燈', action:'停！不要拍手', text:'STOP · 停止動作', symbol:'✋', label:'紅燈：停止'},
    yellow: {title:'黃燈',action:'等！保持不動',text:'WAIT · 等待',symbol:'⏳',label:'黃燈：等待'},
    green: {title:'綠燈',action:'拍手一次！',text:'GO · 現在拍手',symbol:'👏',label:'綠燈：拍手'}
  };
  const settingControls = [...document.querySelectorAll('.settings button, .settings select, .settings input')];
  const show = (el, yes) => {el.hidden = !yes;};
  function addClick(selector, fn){document.querySelectorAll(selector).forEach(el => el.addEventListener('click',() => fn(el)));}
  function setPressed(selector, active){document.querySelectorAll(selector).forEach(el=>{const on = el === active;el.classList.toggle(el.classList.contains('mode-option')?'active':'selected',on);el.setAttribute('aria-pressed',on?'true':'false');});}

  function redrawSettings(){
    $('modeDescription').textContent = config.mode === 'group'
      ? '全體坐姿參與：綠燈拍手一次；紅燈／黃燈保持不動。治療師觀察後按「全體做到」或「需要提示」。'
      : '請一位個案操作：只有綠燈才能按空白鍵或畫面按鈕；紅燈／黃燈要忍住不按。';
    $('stageMode').textContent = config.mode === 'group' ? '🙌 全體動作' : '👆 輪流按鍵';
    $('scoreLabel').textContent=config.mode==='group'?'團體得分':'個人得分';
    $('outcomeLabel').textContent=config.mode==='group'?'成功 / 提示':'成功 / 失誤';
    $('responseTitle').textContent = config.mode === 'group' ? '治療師即時紀錄' : '看準綠燈再按！';
    $('responseHelp').textContent = config.mode === 'group'
      ? '綠燈全體拍手一次；紅燈／黃燈都不動。治療師按「全體做到」或「需要提示」。'
      : '只有綠燈可以按按鈕或空白鍵；紅燈和黃燈不要按。';
    show($('groupButtons'),config.mode==='group');
    show($('soloButtons'),config.mode==='solo');
    $('roundDisplay').innerHTML = `0 <i>/ ${config.rounds}</i>`;
    $('lampHousing').classList.toggle('two-colors',config.colors===2);
    $('cueSub').textContent = config.colors===2 ? '綠燈拍手一次，紅燈保持不動' : '綠燈拍手；紅燈和黃燈保持不動';
  }
  function configureListeners(){
    addClick('[data-mode]',(el)=>{if(isRunning())return;config.mode=el.dataset.mode;setPressed('[data-mode]',el);redrawSettings();});
    addClick('[data-colors]',(el)=>{if(isRunning())return;config.colors=Number(el.dataset.colors);setPressed('[data-colors]',el);redrawSettings();});
    $('speedSelect').addEventListener('change',e=>config.duration=Number(e.target.value));
    $('roundSelect').addEventListener('change',e=>{config.rounds=Number(e.target.value);redrawSettings();});
    $('hintToggle').addEventListener('change',e=>config.hints=e.target.checked);
    $('soundToggle').addEventListener('change',e=>config.sound=e.target.checked);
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
    Object.assign(state,{phase:'idle',paused:false,sequence:createSequence(config.rounds,config.colors),index:-1,signal:null,remaining:0,feedbackRemaining:0,score:0,successes:0,prompts:0,streak:0,bestStreak:0,reactions:[],logs:[],cueElapsed:0,lastTick:0});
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
    state.remaining=config.duration;state.cueElapsed=0;state.feedbackRemaining=0;
    $('stageStatus').textContent='ROUND '+(state.index+1)+' · 看燈號';
    const s=signals[state.signal];
    document.querySelectorAll('.lamp').forEach(l=>l.classList.toggle('is-on',l.dataset.lamp===state.signal));
    $('lampHousing').setAttribute('aria-label',s.label);
    $('cueKicker').textContent = config.hints ? s.text : 'FOCUS · 觀察燈號';
    $('cueTitle').textContent = config.hints ? `${s.title}\n${s.action}` : `${s.title}`;
    $('cueSub').textContent = !config.hints ? '觀察燈號，保持專注' : config.mode==='group'?'治療師觀察全體動作並記錄結果':'只有綠燈要按，紅燈／黃燈忍住不按';
    $('cueSymbol').textContent = s.symbol;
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
    state.logs.push({round:state.index+1,signal:cue,expected:cue==='green'?'拍手／按鍵':'保持不動',result:success?'成功':'需提示／失誤',points:success?10:0,reactionMs:rt===null?'':rt});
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
    const header=['回合','燈號','應有動作','表現','得分','綠燈按鍵反應時間(毫秒)','模式','燈號數','每題秒數'];
    const rows=state.logs.map(x=>[x.round,signals[x.signal].title,x.expected,x.result,x.points,x.reactionMs,mode,config.colors,config.duration/1000]);
    const escape=x=>'"'+String(x).replaceAll('"','""')+'"';
    const csv='\uFEFF'+[header,...rows].map(r=>r.map(escape).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));
    const a=document.createElement('a');a.href=url;a.download=`紅綠燈反應V0_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  configureListeners();redrawSettings();
})();
