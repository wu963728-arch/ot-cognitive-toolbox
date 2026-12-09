/* 紅綠燈快反應 V3 | 原創靜態網頁，不使用伺服器或外部套件 */
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const config = { mode:'group', signals:3, mappingMode:'demo', actionSet:'mixed', displayMode:'guided', duration:5000, cycles:4, hints:true, board:true, sound:false };
  const state = { phase:'idle', paused:false, mappings:[], cycle:-1, trial:-1, order:[], signal:null,
    remaining:0, elapsed:0, feedbackTime:0, points:0, successes:0, prompted:0, missed:0,
    logs:[], frame:0, lastTick:0, completed:0, readyForNext:false };
  const ACTIONS = [
    {id:'clap', name:'拍手一次', icon:'👏', set:'basic', detail:'雙手輕輕拍一下'},
    {id:'patBoth', name:'拍雙腿', icon:'🦵', set:'basic', detail:'雙手輕拍大腿'},
    {id:'wave', name:'揮手一次', icon:'👋', set:'basic', detail:'單手輕輕揮動'},
    {id:'thumb', name:'比讚', icon:'👍', set:'basic', detail:'做出比讚手勢'},
    {id:'fist', name:'握拳', icon:'✊', set:'basic', detail:'輕輕握拳，勿過度用力'},
    {id:'raiseL', name:'舉左手', icon:'🙋', set:'direction', detail:'舉自己的左手'},
    {id:'raiseR', name:'舉右手', icon:'🙋', set:'direction', detail:'舉自己的右手'},
    {id:'patL', name:'拍左大腿', icon:'⬅️', set:'direction', detail:'輕拍自己的左大腿'},
    {id:'patR', name:'拍右大腿', icon:'➡️', set:'direction', detail:'輕拍自己的右大腿'},
    {id:'pointL', name:'指向左邊', icon:'👈', set:'direction', detail:'指出自己左側'},
    {id:'pointR', name:'指向右邊', icon:'👉', set:'direction', detail:'指出自己右側'},
    {id:'wash', name:'模仿洗手', icon:'🧼', set:'daily', detail:'雙手做搓洗的動作'},
    {id:'wipe', name:'模仿擦桌', icon:'🧽', set:'daily', detail:'手掌在空中模擬擦桌'},
    {id:'stir', name:'模仿攪拌', icon:'🥣', set:'daily', detail:'單手在空中輕輕畫圈'},
    {id:'book', name:'模仿翻書', icon:'📖', set:'daily', detail:'雙手模擬翻書'},
    {id:'phone', name:'模仿打電話', icon:'📞', set:'daily', detail:'做出手持電話的姿勢'}
  ];
  const byId = id => ACTIONS.find(x => x.id === id) || ACTIONS[0];
  const pool = () => ACTIONS.filter(x => config.actionSet === 'mixed' || x.set === config.actionSet);
  const choose = items => items[Math.floor(Math.random() * items.length)];
  const label = {red:'紅燈',yellow:'黃燈',green:'綠燈'};
  const lightIcon = {red:'🔴',yellow:'🟡',green:'🟢'};
  const signalsPerCycle = () => config.signals;
  const isActive = () => ['cue','judging','feedback'].includes(state.phase);
  const show = (node, visible) => { node.hidden = !visible; };
  const allSettings = [...document.querySelectorAll('.settings button,.settings input,.settings select')];
  let audio;

  function setActive(selector, active){
    document.querySelectorAll(selector).forEach(b=>{
      const on=b===active;
      b.classList.toggle(b.classList.contains('mode-option')?'active':'selected',on);
      b.setAttribute('aria-pressed',String(on));
    });
  }
  function preventWhenActive(fn){ return (...args)=>{if(state.phase==='idle'||state.phase==='finished')fn(...args);}; }
  function lockSettings(on){
    allSettings.forEach(el=>el.disabled=on);
    document.querySelector('.settings').classList.toggle('is-locked',on);
  }
  function currentMap(){return state.mappings[state.cycle] || {yellow:'clap',green:'fist'};}
  function mappingFor(i, last){
    if(config.mappingMode==='demo'){
      if(i===0)return {yellow:'clap',green:'fist'};
      if(i===1)return {yellow:'stir',green:'wash'};
    }
    if(config.mappingMode==='fixed' && i>0)return {...last};
    if(config.mappingMode==='fixed')return {yellow:'clap',green:'fist'};
    const choices=pool();
    let y, g;
    for(let tries=0;tries<70;tries++){
      y=choose(choices).id;
      g=choose(choices.filter(a=>a.id!==y)).id;
      if(!last || y!==last.yellow || g!==last.green)break;
    }
    return {yellow:y,green:g};
  }
  function buildMaps(){
    const maps=[];
    for(let i=0;i<config.cycles;i++)maps.push(mappingFor(i,maps[i-1]));
    return maps;
  }
  function setLamps(signal){
    document.querySelectorAll('[data-lamp]').forEach(el=>el.classList.toggle('is-on',el.dataset.lamp===signal));
    $('lampHousing').setAttribute('aria-label',signal?label[signal]+'亮起':'燈號未亮');
  }
  function drawBoard(){
    const map=currentMap();
    const pairs=[['yellow',byId(map.yellow).name],['green',byId(map.green).name]];
    if(config.signals===3)pairs.push(['red','停止動作']);
    $('boardPairs').innerHTML=pairs.map(([light,text])=>`<span class="board-item ${light}">${lightIcon[light]} ${text}</span>`).join('');
    show($('mappingBoard'),state.phase!=='idle'&&state.phase!=='finished'&&(state.phase==='preview'||(config.board && config.displayMode!=='lights')));
  }
  function drawRule(){
    const map=currentMap();
    $('previewCycle').textContent=`第 ${state.cycle+1} / ${config.cycles} 輪`;
    const items=[['yellow',byId(map.yellow)],['green',byId(map.green)]];
    $('previewMap').innerHTML=items.map(([light,a])=>`<div class="preview-card"><span class="preview-color">${lightIcon[light]} ${label[light]}</span><span class="preview-emoji">${a.icon}</span><strong>${a.name}</strong></div>`).join('')+(config.signals===3?'<div class="preview-card"><span class="preview-color">🔴 紅燈</span><span class="preview-emoji">✋</span><strong>停止動作</strong></div>':'');
    for(const color of ['yellow','green']){
      const el=$(color+'Action');
      el.replaceChildren(...ACTIONS.map(a=>{
        const option=document.createElement('option');
        option.value=a.id;
        option.textContent=`${a.icon} ${a.name}`;
        return option;
      }));
      el.value=map[color];
    }
    drawBoard();
  }
  function totals(){
    $('cycleDisplay').innerHTML=`${Math.max(0,state.cycle+1)} <i>/ ${config.cycles}</i>`;
    $('trialDisplay').innerHTML=`${state.completed} <i>/ ${config.cycles * signalsPerCycle()}</i>`;
    $('scoreDisplay').innerHTML=`${state.points} <i>分</i>`;
    $('outcomeDisplay').innerHTML=`${state.successes} <i>/ ${state.prompted}</i>`;
  }
  function redrawIdle(){
    if(state.phase!=='idle'&&state.phase!=='finished')return;
    $('cycleDisplay').innerHTML=`0 <i>/ ${config.cycles}</i>`;
    $('trialDisplay').innerHTML=`0 <i>/ ${config.cycles*config.signals}</i>`;
    $('stageMode').textContent=config.displayMode==='lights'?'💡 只亮燈':(config.mode==='group'?'🙌 全體動作':'👆 個人按鍵');
    $('scoreDisplay').innerHTML=`0 <i>分</i>`;
    $('outcomeDisplay').innerHTML=`0 <i>/ 0</i>`;
    show($('groupButtons'),config.mode==='group');
    show($('soloButtons'),config.mode==='solo');
    $('responseHelp').textContent=config.mode==='group'
      ?'看燈號做本輪指定動作，治療師評分。紅燈要停止動作。'
      :'黃燈或綠燈完成動作後按空白鍵；紅燈不要按。系統無法驗證實際肢體動作。';
    $('responseTitle').textContent=config.mode==='group'?'治療師紀錄':'個人反應紀錄';
    $('lampHousing').classList.toggle('two-colors',config.signals===2);
  }
  function enableButtons(){
    const groupReady=config.mode==='group'&&['cue','judging'].includes(state.phase)&&!state.paused;
    $('correctBtn').disabled=!groupReady;
    $('promptBtn').disabled=!groupReady;
    $('missBtn').disabled=!groupReady;
    $('reactBtn').disabled=config.mode!=='solo'||state.phase!=='cue'||state.paused;
    $('nextBtn').disabled=state.phase!=='feedback'||state.paused;
    show($('nextBtn'),state.phase==='feedback');
    $('pauseBtn').disabled=!isActive();
  }
  function setStage(text,kicker,title,sub,symbol='',color=''){
    $('stageStatus').textContent=text;
    $('cueKicker').textContent=kicker;
    $('cueTitle').textContent=title;
    $('cueSub').textContent=sub;
    $('cueSymbol').textContent=symbol;
    $('signalCopy').className='signal-copy'+(color?' state-'+color:'');
    $('gameStage').classList.toggle('lamps-only',config.displayMode==='lights'&&['cue','judging'].includes(state.phase));
  }
  function updateTimer(){
    let percent=0;
    if(state.phase==='cue'){
      percent=Math.max(0,Math.min(100,state.remaining/config.duration*100));
      $('timerLabel').textContent='本次亮燈剩餘時間';
      $('timerValue').textContent=(Math.max(0,state.remaining)/1000).toFixed(1)+' 秒';
    }else if(state.phase==='judging'){
      $('timerLabel').textContent='時間到 · 等治療師評分';$('timerValue').textContent='待評分';
    }else if(state.phase==='preview'){
      $('timerLabel').textContent='先示範本輪新規則';$('timerValue').textContent='未計時';
    }else if(state.phase==='feedback'){
      $('timerLabel').textContent='下一個燈號';$('timerValue').textContent='✓';
    }else if(state.phase==='finished'){
      $('timerLabel').textContent='活動已結束';$('timerValue').textContent='完成';
    }else{$('timerLabel').textContent='設定好後開始';$('timerValue').textContent='—';}
    $('timerFill').style.width=percent+'%';
    $('timerTrack').setAttribute('aria-valuenow',String(Math.round(percent)));
  }
  function playTone(signal){
    if(!config.sound)return;
    try{
      audio=audio||new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended')void audio.resume();
      const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
      o.type='sine';o.frequency.value={red:380,yellow:520,green:680}[signal];
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.045,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.17);
      o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.2);
    }catch(_err){}
  }
  function showPreview(){
    state.phase='preview';state.paused=false;state.trial=-1;state.signal=null;
    state.order=config.signals===3?['yellow','green','red']:['yellow','green'];
    setLamps(null);
    show($('pauseOverlay'),false);show($('ruleOverlay'),true);
    drawRule();totals();
    setStage(`第 ${state.cycle+1} 輪 · 新動作規則`,'先看規則','黃燈和綠燈\n換新動作','由治療師確認準備好再開始','✦');
    $('responseHelp').textContent='先向全體示範這一輪的動作，再按「開始這一輪」。';
    enableButtons();updateTimer();
  }
  function startGame(){
    if(!['idle','finished'].includes(state.phase))return;
    Object.assign(state,{phase:'idle',paused:false,mappings:buildMaps(),cycle:0,trial:-1,order:[],signal:null,
      remaining:0,elapsed:0,feedbackTime:0,points:0,successes:0,prompted:0,missed:0,logs:[],completed:0,lastTick:0,readyForNext:false});
    document.querySelector('.app-shell').classList.toggle('blind-game-active',config.displayMode==='lights');
    show($('finishOverlay'),false);show($('pauseOverlay'),false);
    $('startBtn').disabled=true;$('endBtn').disabled=false;$('exportBtn').disabled=true;
    lockSettings(true);
    $('startLabel').textContent='新一局';
    showPreview();
    if(window.innerWidth<721)$('gameStage').scrollIntoView({behavior:'smooth',block:'start'});
    ensureFrame();
  }
  function ensureFrame(){if(!state.frame){state.lastTick=0;state.frame=requestAnimationFrame(tick);}}
  function beginCycle(){
    if(state.phase!=='preview')return;
    show($('ruleOverlay'),false);
    nextTrial();
  }
  function nextTrial(){
    if(state.phase==='finished')return;
    if(state.trial+1>=state.order.length){
      if(state.cycle+1>=config.cycles){finishGame(false);return;}
      state.cycle++;showPreview();return;
    }
    state.trial++;
    state.phase='cue';state.paused=false;state.remaining=config.duration;state.elapsed=0;
    state.signal=state.order[state.trial];
    const signal=state.signal, a=signal==='red'?null:byId(currentMap()[signal]);
    setLamps(signal);
    const onlyLamp=config.displayMode==='lights';
    const instruction=signal==='red'?'停止動作':a.name;
    const title=onlyLamp?'':(config.hints?`${label[signal]}\n${instruction}`:label[signal]);
    const subtitle=onlyLamp?'':(config.hints?(signal==='red'?'雙手放在膝蓋上，暫停原本的動作。':a.detail+'。左右以個案自己的方向為準。'):'看燈號，回想本輪動作規則');
    setStage(`第 ${state.cycle+1} 輪 · 第 ${state.trial+1}/${config.signals} 個燈號`,
      onlyLamp?'':`${lightIcon[signal]} ${label[signal]} · ${signal==='red'?'停止': '做動作'}`,
      title,subtitle,onlyLamp?'':(a?.icon||'✋'),signal);
    $('responseTitle').textContent=config.mode==='group'?'請觀察全體表現':'看燈號，做完動作再按';
    $('responseHelp').textContent=config.mode==='group'
      ?'可以亮燈期間評分；時間到仍會等治療師記錄。'
      :'黃／綠燈完成指定動作後按鍵；紅燈保持不動。';
    drawBoard();totals();enableButtons();updateTimer();playTone(signal);ensureFrame();
  }
  function record(result, reactionMs=null){
    if(!['cue','judging'].includes(state.phase)||state.paused)return;
    const points=result==='correct'?10:result==='prompt'?5:0;
    state.points+=points;
    if(result==='correct')state.successes++;
    else if(result==='prompt')state.prompted++;
    else state.missed++;
    const signal=state.signal, map=currentMap();
    state.logs.push({cycle:state.cycle+1,trial:state.trial+1,signal,expected:signal==='red'?'停止動作':byId(map[signal]).name,
      yellow:byId(map.yellow).name,green:byId(map.green).name,result,points,reactionMs:reactionMs??'',mode:config.mode,
      durationSec:config.duration/1000,signalCount:config.signals,configMode:config.mappingMode,displayMode:config.displayMode});
    state.completed++;
    state.phase='feedback';state.feedbackTime=900;
    setLamps(null);
    const ok=result==='correct';
    setStage('本題已記錄',ok?'GOOD JOB · 完成':result==='prompt'?'WITH HELP · 提示後完成':'NEXT TIME · 繼續練習',
      ok?'完成！':result==='prompt'?'有提示，也做到了！':'再試下一題',`本題 +${points} 分；本輪配對不變。`,ok?'★':'♡',ok?'green':'yellow');
    totals();enableButtons();updateTimer();ensureFrame();
  }
  function respond(){
    if(config.mode!=='solo'||state.phase!=='cue'||state.paused)return;
    const valid=state.signal!=='red';
    record(valid?'correct':'miss',valid?Math.round(state.elapsed):null);
  }
  function nextAfterFeedback(){
    if(state.phase==='feedback'&&!state.paused)nextTrial();
  }
  function tick(now){
    state.frame=0;
    const dt=state.lastTick?Math.min(Math.max(now-state.lastTick,0),300):0;
    state.lastTick=now;
    if(!state.paused){
      if(state.phase==='cue'){
        state.remaining=Math.max(0,state.remaining-dt);state.elapsed+=dt;
        if(state.remaining<=0){
          if(config.mode==='group'){
            state.phase='judging';
            $('stageStatus').textContent='時間到 · 可慢慢評分';
            $('responseTitle').textContent='請記錄這一個燈號';
            enableButtons();
          }else record(state.signal==='red'?'correct':'miss');
        }
        updateTimer();
      }else if(state.phase==='feedback'){
        state.feedbackTime-=dt;
        if(state.feedbackTime<=0)nextAfterFeedback();
      }
    }
    if(['preview','cue','judging','feedback'].includes(state.phase)){
      // 保留單一 RAF；在 preview 與 judging 狀態也可處理鍵盤／隱藏頁面時的暫停
      state.frame=requestAnimationFrame(tick);
    }else state.lastTick=0;
  }
  function togglePause(){
    if(!isActive())return;
    state.paused=!state.paused;
    $('pauseBtn').textContent=state.paused?'▶ 繼續':'⏸ 暫停';
    show($('pauseOverlay'),state.paused);
    state.lastTick=0;
    enableButtons();
  }
  function finishGame(early){
    if(state.phase==='idle'||state.phase==='finished')return;
    state.phase='finished';state.paused=false;
    document.querySelector('.app-shell').classList.remove('blind-game-active');
    lockSettings(false);
    $('startBtn').disabled=false;$('startLabel').textContent='再玩一次';
    $('endBtn').disabled=true;$('pauseBtn').disabled=true;$('pauseBtn').textContent='⏸ 暫停';
    $('exportBtn').disabled=state.logs.length===0;
    show($('pauseOverlay'),false);show($('ruleOverlay'),false);show($('mappingBoard'),false);
    setLamps(null);
    const total=state.logs.length;
    const percent=total?Math.round(state.successes/total*100):0;
    $('finishScore').textContent=String(state.points);
    $('finishAccuracy').textContent=percent+'%';
    $('finishCorrect').textContent=`${state.successes} / ${state.prompted}`;
    $('finishSubtitle').textContent=early?'已儲存本次已完成的紀錄':'本次燈號挑戰完成！';
    $('finishDetails').textContent=`完成 ${total} 個燈號 · 未完成 ${state.missed} 次 · ${config.mode==='group'?'團體評分由治療師登錄':'按鍵結果不等於肢體動作正確率'}`;
    show($('finishOverlay'),true);
    $('gameStage').classList.remove('lamps-only');
    $('stageStatus').textContent='活動結束';
    enableButtons();updateTimer();
  }
  function exportCsv(){
    if(!state.logs.length)return;
    const header=['規則輪數','本輪第幾個燈號','燈號','應做動作','本輪黃燈動作','本輪綠燈動作','評分結果','得分','按鍵反應毫秒','參與模式','燈號秒數','燈色數量','配對模式','亮燈呈現模式'];
    const displaySignal={red:'紅燈',yellow:'黃燈',green:'綠燈'};
    const resultLabel={correct:'正確',prompt:'提示後完成',miss:'未完成／誤按'};
    const rows=state.logs.map(e=>[e.cycle,e.trial,displaySignal[e.signal],e.expected,e.yellow,e.green,resultLabel[e.result],e.points,e.reactionMs,e.mode==='group'?'全體動作':'個人按鍵',e.durationSec,e.signalCount,e.configMode,e.displayMode==='lights'?'只亮燈不提示':'一般提示']);
    const escapeCsv=v=>`"${String(v??'').replace(/"/g,'""')}"`;
    const csv='\uFEFF'+[header,...rows].map(r=>r.map(escapeCsv).join(',')).join('\r\n');
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='traffic-light-v3-'+new Date().toISOString().slice(0,10)+'.csv';
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  function bind(){
    document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',preventWhenActive(()=>{
      config.mode=b.dataset.mode;setActive('[data-mode]',b);redrawIdle();
    })));
    document.querySelectorAll('[data-signals]').forEach(b=>b.addEventListener('click',preventWhenActive(()=>{
      config.signals=Number(b.dataset.signals);setActive('[data-signals]',b);redrawIdle();
    })));
    document.querySelectorAll('[data-display]').forEach(b=>b.addEventListener('click',preventWhenActive(()=>{
      config.displayMode=b.dataset.display;setActive('[data-display]',b);redrawIdle();
    })));
    const setters={mappingMode:'mappingMode',actionSet:'actionSet',durationSelect:'duration',cyclesSelect:'cycles'};
    Object.entries(setters).forEach(([id,key])=>$(id).addEventListener('change',()=>{
      config[key]=['duration','cycles'].includes(key)?Number($(id).value):$(id).value;
      redrawIdle();
    }));
    ['hint','board','sound'].forEach(k=>$(k+'Toggle').addEventListener('change',()=>{config[k==='hint'?'hints':k]=$(k+'Toggle').checked;drawBoard();}));
    for(const color of ['yellow','green'])$(color+'Action').addEventListener('change',()=>{
      if(state.phase!=='preview')return;
      const mapping=currentMap();
      const other=color==='yellow'?'green':'yellow';
      const prev=mapping[color];
      mapping[color]=$(color+'Action').value;
      if(mapping[color]===mapping[other])mapping[other]=prev;
      if(config.mappingMode==='fixed'){
        for(let j=state.cycle+1;j<state.mappings.length;j++)state.mappings[j]={...mapping};
      }
      drawRule();
    });
    $('startBtn').addEventListener('click',startGame);
    $('beginCycleBtn').addEventListener('click',beginCycle);
    $('pauseBtn').addEventListener('click',togglePause);
    $('endBtn').addEventListener('click',()=>finishGame(true));
    $('correctBtn').addEventListener('click',()=>record('correct'));
    $('promptBtn').addEventListener('click',()=>record('prompt'));
    $('missBtn').addEventListener('click',()=>record('miss'));
    $('reactBtn').addEventListener('click',respond);
    $('nextBtn').addEventListener('click',nextAfterFeedback);
    $('exportBtn').addEventListener('click',exportCsv);
    document.addEventListener('keydown',ev=>{
      if(ev.repeat||ev.ctrlKey||ev.metaKey||ev.altKey)return;
      if(['INPUT','TEXTAREA','SELECT','BUTTON'].includes(ev.target.tagName))return;
      if(ev.code==='KeyP'&&isActive()){ev.preventDefault();togglePause();return;}
      if(state.paused)return;
      if(config.mode==='group'&&['cue','judging'].includes(state.phase)){
        if(['Digit1','Numpad1'].includes(ev.code)){ev.preventDefault();record('correct');}
        if(['Digit2','Numpad2'].includes(ev.code)){ev.preventDefault();record('prompt');}
        if(['Digit3','Numpad3'].includes(ev.code)){ev.preventDefault();record('miss');}
      }else if(config.mode==='solo'&&state.phase==='cue'&&ev.code==='Space'){
        ev.preventDefault();respond();
      }else if(state.phase==='preview'&&ev.code==='Enter'){
        ev.preventDefault();beginCycle();
      }else if(state.phase==='feedback'&&ev.code==='KeyN'){
        ev.preventDefault();nextAfterFeedback();
      }
    });
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&isActive()&&!state.paused)togglePause();});
  }
  bind();redrawIdle();setLamps(null);enableButtons();updateTimer();
  // 僅供本機功能驗證；不含個案資訊與任何網路傳輸。
  window.__trafficV3Test={config,state,buildMaps,beginCycle,nextTrial,record,respond};
})();
