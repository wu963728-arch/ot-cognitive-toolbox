(() => {
  'use strict';
  const W = 520, H = 550, TOFU_H = 43, BASE_Y = 417;
  const $ = (id) => document.getElementById(id);
  const canvas = $('gameCanvas');
  const ctx = canvas.getContext('2d');
  const stage = $('gameStage');
  const shopItems = {
    skins: [
      {id:'original',name:'草莓女孩',icon:'🎀',detail:'粉嫩經典造型',cost:0},
      {id:'cherry',name:'櫻桃女孩',icon:'🍒',detail:'紅色蝴蝶結',cost:30},
      {id:'space',name:'星際探險家',icon:'🚀',detail:'太空頭盔',cost:55},
      {id:'dino',name:'小恐龍女孩',icon:'🦖',detail:'恐龍連帽裝',cost:80}
    ],
    themes: [
      {id:'strawberry',name:'草莓晴空',icon:'🌸',detail:'甜甜的粉色天空',cost:0},
      {id:'mint',name:'薄荷森林',icon:'🌳',detail:'舒適的綠色山丘',cost:40},
      {id:'night',name:'銀河夜空',icon:'🌙',detail:'星星陪你疊豆腐',cost:70}
    ]
  };
  const defaultSave = {coins:0,ownedSkins:['original'],ownedThemes:['strawberry'],skin:'original',theme:'strawberry'};
  const difficultyPresets = {
    easy: {label:'簡單',speedPx:130,missLimit:5},
    advanced: {label:'進階',speedPx:195,missLimit:3},
    hard: {label:'困難',speedPx:275,missLimit:1}
  };
  let selectedDifficulty='advanced';
  const options = {mode:'practice',difficulty:'advanced',speedPx:195,missLimit:3,precision:'normal',balance:'normal',duration:300,sound:true,reduced:false};
  const soundFx = {ctx:null};
  let saved = loadSave();
  let phase = 'ready';
  let run = null;
  let anim = null;
  let lastFrame = 0;
  let timeVisual = 0;
  let cameraOffset = 0;
  let particles = [];
  let feedbackTimer = 0;
  let sceneryTime = 0;

  function loadSave(){
    try {
      const d = JSON.parse(localStorage.getItem('tofuTower-v1') || 'null');
      if(!d || typeof d !== 'object') return {...defaultSave};
      return {
        coins:Math.max(0,Math.floor(Number(d.coins)||0)),
        ownedSkins:Array.isArray(d.ownedSkins)?[...new Set(['original',...d.ownedSkins.filter(x=>shopItems.skins.some(i=>i.id===x))])]:['original'],
        ownedThemes:Array.isArray(d.ownedThemes)?[...new Set(['strawberry',...d.ownedThemes.filter(x=>shopItems.themes.some(i=>i.id===x))])]:['strawberry'],
        skin:shopItems.skins.some(i=>i.id===d.skin) && (d.ownedSkins||[]).includes(d.skin)?d.skin:'original',
        theme:shopItems.themes.some(i=>i.id===d.theme) && (d.ownedThemes||[]).includes(d.theme)?d.theme:'strawberry'
      };
    } catch(e) { return {...defaultSave}; }
  }
  function persist(){try{localStorage.setItem('tofuTower-v1',JSON.stringify(saved));}catch(e){ /* storage may be restricted */ }}
  const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
  const lerp = (a,b,t)=>a+(b-a)*t;
  const easeOut = t=>1-Math.pow(1-clamp(t,0,1),3);
  const fmtTime = (s)=> s<=0?'0:00':`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
  function setBadge(text,cls=''){$('stateBadge').textContent=text;$('stateBadge').className='status-badge '+cls;}
  function hideOverlay(){$('screenOverlay').hidden=true;}
  function showOverlay(title,message,button,extra='手機點畫面・電腦按 Space 空白鍵'){
    $('overlayTitle').textContent=title;$('overlayText').textContent=message;$('overlayAction').textContent=button;
    $('overlayExtra').textContent=extra;$('screenOverlay').hidden=false;
  }
  function syncDifficultyView(){
    const speedPx=Number($('speedRange').value);
    const missLimit=Number($('missLimitSelect').value);
    const found=Object.keys(difficultyPresets).find(k=>difficultyPresets[k].speedPx===speedPx && difficultyPresets[k].missLimit===missLimit);
    selectedDifficulty=found||'custom';
    $('speedValue').textContent=speedPx+' px/秒';
    const name=found?difficultyPresets[found].label:'自訂';
    $('difficultyCurrent').textContent='目前：'+name;
    $('difficultySummary').textContent=`${name}：${speedPx} px/秒；累積踩空達 ${missLimit} 次時結束。`;
    document.querySelectorAll('[data-difficulty]').forEach(btn=>{
      const active=btn.dataset.difficulty===found;
      btn.classList.toggle('selected',active);
      btn.setAttribute('aria-pressed',String(active));
    });
    if(!run || phase==='ready' || phase==='ended'){
      $('missProgress').textContent=`0 / ${missLimit}`;
      $('remainingBadge').textContent=`剩餘 ${missLimit} 次機會`;
    }
  }
  function chooseDifficulty(tier){
    const preset=difficultyPresets[tier];
    if(!preset)return;
    $('speedRange').value=String(preset.speedPx);
    $('missLimitSelect').value=String(preset.missLimit);
    syncDifficultyView();
  }
  function applyControls(){
    options.mode=$('modeSelect').value;
    options.difficulty=selectedDifficulty;
    options.speedPx=Number($('speedRange').value);
    options.missLimit=Number($('missLimitSelect').value);
    options.precision=$('precisionSelect').value;
    options.balance=$('balanceSelect').value;
    options.duration=Number($('durationSelect').value);
    options.sound=$('soundToggle').checked;
    options.reduced=$('motionToggle').checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  function speedForLevel(level){
    // 速度由難度預設或手動滑桿決定：在同一局內保持固定，便於比較訓練結果。
    return run.settings.speedPx;
  }
  function spawnIncoming(){
    const current=run.stack[run.stack.length-1];
    const fromLeft=run.stack.length%2===0;
    const width=current.width;
    run.active={x:fromLeft?-width/2-8:W+width/2+8,dir:fromLeft?1:-1,width,level:run.stack.length};
  }
  function newRun(){
    applyControls();
    const settings={...options};
    const started=new Date();
    run={settings,startedAt:started.toISOString(),clock:0,attempts:0,hits:0,perfect:0,misses:0,collapses:0,maxHeight:0,balanceScore:100,balanceRisk:0,balanceDirection:1,score:0,
      streak:0,bestStreak:0,coinsEarned:0,errorSum:0,errorCount:0,
      stack:[{cx:W/2,width:184,level:0}],active:null,events:[]};
    cameraOffset=0;particles=[];anim=null;feedbackTimer=0;timeVisual=0;
    spawnIncoming();phase='running';hideOverlay();setBadge('● 進行中','active');
    updateBalance(assessBalance(run.stack));
    $('jumpButton').disabled=false;$('pauseButton').disabled=false;$('pauseButton').textContent='⏸ 暫停';
    updateUI();
  }
  function playTone(type){
    if(!run?.settings.sound)return;
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      if(!soundFx.ctx)soundFx.ctx=new Audio();
      const audio=soundFx.ctx;
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      const tone=(freq,duration,delay=0)=>{
        const osc=audio.createOscillator(),gain=audio.createGain();
        osc.type='sine';osc.frequency.setValueAtTime(freq,audio.currentTime+delay);
        gain.gain.setValueAtTime(.0001,audio.currentTime+delay);
        gain.gain.exponentialRampToValueAtTime(.10,audio.currentTime+delay+.012);
        gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+delay+duration);
        osc.connect(gain);gain.connect(audio.destination);
        osc.start(audio.currentTime+delay);osc.stop(audio.currentTime+delay+duration+.012);
      };
      if(type==='perfect'){tone(660,.15);tone(880,.2,.10);}
      else if(type==='good'){tone(580,.16);}
      else if(type==='wobble'){tone(340,.15);tone(300,.15,.18);}
      else if(type==='collapse'){tone(215,.22);tone(170,.27,.15);}
      else{tone(250,.13);tone(210,.18,.13);}
    }catch(e){ /* audio permission can be unavailable */ }
  }
  function showFeedback(msg,type){
    const el=$('feedback');el.textContent=msg;el.className='feedback '+type;
    // Reset CSS keyframe so repeated results remain visible.
    void el.offsetWidth;el.className='feedback visible '+type;
    feedbackTimer=.85;
  }
  function confettiAt(cx,y){
    if(run.settings.reduced)return;
    const colors=['#ffb5aa','#eb8fb2','#f7cd81','#a2d7c0','#aa91e5'];
    for(let i=0;i<22;i++){
      const angle=(Math.PI*2*i)/22;
      particles.push({x:cx,y,vx:Math.cos(angle)*(45+Math.random()*150),vy:Math.sin(angle)*(48+Math.random()*100)-70,
        life:.8+Math.random()*.5,size:3+Math.random()*5,color:colors[i%colors.length]});
    }
  }
  // 每一層的實際支撐面，是相鄰豆腐的重疊區間。
  // 用上方所有豆腐依寬度加權的重心，檢查是否超出該支撐面。
  // 這是以靜態重心估算設計的遊戲化模型，不是結構工程或醫療評估。
  function assessBalance(stack){
    if(run.settings.balance==='off')return {risk:0,score:100,willCollapse:false,willWobble:false,direction:1};
    let worst=0,side=1;
    for(let i=0;i<stack.length-1;i++){
      const lower=stack[i],upper=stack[i+1];
      const left=Math.max(lower.cx-lower.width/2,upper.cx-upper.width/2);
      const right=Math.min(lower.cx+lower.width/2,upper.cx+upper.width/2);
      const support=Math.max(0,right-left);
      let mass=0,moment=0;
      for(let j=i+1;j<stack.length;j++){
        const weight=stack[j].width;
        moment+=stack[j].cx*weight;mass+=weight;
      }
      const com=moment/mass;
      const supportCenter=(left+right)/2;
      const risk=support<2?4:Math.abs(com-supportCenter)/(support/2);
      if(risk>worst){worst=risk;side=Math.sign(com-supportCenter)||1;}
    }
    const limit=({gentle:1.35,normal:1.02,hard:.76})[run.settings.balance]||1.02;
    const ratio=worst/limit;
    return {
      risk:worst,
      score:clamp(Math.round(100*(1-ratio)),0,100),
      willCollapse:ratio>=1,
      willWobble:ratio>=.58,
      direction:side
    };
  }
  function updateBalance(status){
    run.balanceRisk=status.risk;
    run.balanceScore=status.score;
    run.balanceDirection=status.direction;
    const label=run.settings.balance==='off'?'穩定模式':status.willCollapse?'快倒了！':status.willWobble?'小心搖晃':'穩固';
    $('balanceText').textContent=status.score+'% · '+label;
    $('balanceFill').style.width=status.score+'%';
    $('balanceTrack').setAttribute('aria-valuenow',String(status.score));
    $('balanceStatus').className='balance-status'+(status.willCollapse?' danger':status.willWobble?' warning':'');
  }
  function markCollapse(){
    run.collapses++;
    run.streak=0;
    const event=run.events[run.events.length-1];
    if(event){event.outcome='成功後倒塌';event.collapsed=1;}
    playTone('collapse');
    showFeedback('哎呀！豆腐塔倒下了！','miss');
    setBadge('↘ 豆腐塔倒塌','paused');
    anim={kind:'collapse',age:0,duration:run.settings.reduced?.60:1.55,direction:run.balanceDirection,
      pieces:run.stack.map((b,i)=>({...b,seed:(i*17%7)*.13}))};
    updateUI();
  }
  function resetTower(){
    run.stack=[{cx:W/2,width:184,level:0}];
    run.balanceScore=100;run.balanceRisk=0;
    updateBalance({risk:0,score:100,willWobble:false,willCollapse:false,direction:1});
    cameraOffset=0;
    spawnIncoming();
    setBadge('● 重新開始堆疊','active');
    showFeedback('重新堆疊，繼續加油！','good');
  }
  function onJump(){
    if(phase!=='running'||!run?.active||anim)return;
    const old=run.stack[run.stack.length-1];
    const move=run.active;
    const left=Math.max(old.cx-old.width/2,move.x-move.width/2);
    const right=Math.min(old.cx+old.width/2,move.x+move.width/2);
    const overlap=Math.max(0,right-left);
    const dx=move.x-old.cx;
    const tolerance=({wide:29,normal:17,tight:9})[run.settings.precision];
    const timeError=Math.round(Math.abs(dx)/speedForLevel(run.stack.length)*1000);
    const isPerfect=Math.abs(dx)<=tolerance;
    const good=overlap>=32;
    run.attempts++;
    run.errorSum+=timeError;run.errorCount++;
    const attempt={number:run.attempts,seconds:Number(run.clock.toFixed(2)),level:run.stack.length,
      outcome:!good?'重試':isPerfect?'Perfect':'成功',offsetPx:Math.round(dx),offsetMs:timeError,coins:0};
    run.events.push(attempt);
    if(!good){
      run.misses++;run.streak=0;
      anim={kind:'miss',age:0,duration:run.settings.reduced?.25:.6,startX:move.x,startingLevel:move.level};
      const left=Math.max(0,run.settings.missLimit-run.misses);
      playTone('miss');showFeedback(left===0?'踩空達上限！':`踩空！還有 ${left} 次機會`,'miss');
    }else{
      // 平衡模式：落地後保留部分凸出的豆腐，產生懸空與重心位移。
      // 關閉倒塌時則沿用原本裁切重疊區域的穩定玩法。
      const balanceOn=run.settings.balance!=='off';
      let newWidth=isPerfect?old.width:balanceOn?Math.max(50,old.width-Math.abs(dx)*.38):overlap;
      let newCenter=isPerfect?old.cx:balanceOn?old.cx+dx*.84:(left+right)/2;
      // 安心練習保留較大的踩踏面；但仍可能在偏斜累積後倒塌。
      if(run.settings.mode==='practice' && newWidth<96)newWidth=96;
      run.hits++;
      if(isPerfect){run.perfect++;run.streak++;run.bestStreak=Math.max(run.streak,run.bestStreak);}
      else run.streak=0;
      const points=isPerfect?20+Math.min(5,run.streak)*2:overlap>=old.width*.65?10:5;
      const coins=isPerfect?3:1;
      run.score+=points;run.coinsEarned+=coins;
      saved.coins+=coins;persist();
      attempt.coins=coins;
      anim={kind:'land',age:0,duration:run.settings.reduced?.18:.47,from:old.cx,to:newCenter,
        fromY:BASE_Y-old.level*TOFU_H,toY:BASE_Y-move.level*TOFU_H,
        piece:{cx:newCenter,width:newWidth,level:move.level},oldPiece:old,perfect:isPerfect,
        debris:isPerfect?null:{start:move.x,width:move.width}};
      if(isPerfect){playTone('perfect');showFeedback('PERFECT! +'+points,'perfect');confettiAt(newCenter,BASE_Y-move.level*TOFU_H+cameraOffset);}
      else{playTone('good');showFeedback(overlap>=old.width*.65?'GOOD! +'+points:'成功落地！ +'+points,'good');}
    }
    updateUI();
  }
  function completeAnimation(){
    const a=anim;
    if(!a)return;
    anim=null;
    if(a.kind==='land'){
      run.stack.push(a.piece);
      run.maxHeight=Math.max(run.maxHeight,run.stack.length-1);
      const status=assessBalance(run.stack);
      updateBalance(status);
      if(status.willWobble){
        anim={kind:'wobble',age:0,duration:run.settings.reduced?.35:.85,
          willCollapse:status.willCollapse,direction:status.direction};
        setBadge(status.willCollapse?'⚠ 即將倒塌':'⚖ 豆腐塔搖晃','paused');
        showFeedback(status.willCollapse?'小心！重心偏移！':'搖搖晃晃……','miss');
        playTone('wobble');
      }else{
        spawnIncoming();
        if(run.settings.duration>0&&run.clock>=run.settings.duration)endGame('time');
      }
    }else if(a.kind==='wobble'){
      if(a.willCollapse)markCollapse();
      else{
        setBadge('● 恢復平衡','active');
        showFeedback('站穩了！','good');
        spawnIncoming();
        if(run.settings.duration>0&&run.clock>=run.settings.duration)endGame('time');
      }
    }else if(a.kind==='collapse'){
      if(run.settings.mode==='challenge')endGame('collapse');
      else if(run.settings.duration>0&&run.clock>=run.settings.duration)endGame('time');
      else resetTower();
    }else if(run.misses>=run.settings.missLimit)endGame('misses');
    else{
      spawnIncoming();
      if(run.settings.duration>0&&run.clock>=run.settings.duration)endGame('time');
    }
    updateUI();
  }
  function pauseGame(){
    if(phase==='running'){
      phase='paused';setBadge('Ⅱ 已暫停','paused');
      $('jumpButton').disabled=true;$('pauseButton').textContent='▶ 繼續';
      showOverlay('休息一下也沒關係','準備好再繼續。暫停時倒數時間不會前進。','▶ 繼續遊戲','保留這一局的累積成績');
    }else if(phase==='paused')resumeGame();
  }
  function resumeGame(){
    if(phase!=='paused')return;
    phase='running';hideOverlay();setBadge('● 進行中','active');$('jumpButton').disabled=false;
    $('pauseButton').textContent='⏸ 暫停';lastFrame=0;
  }
  function endGame(reason){
    if(!run || (phase==='ended'))return;
    phase='ended';anim=null;
    setBadge('✓ 已完成');$('jumpButton').disabled=true;$('pauseButton').disabled=true;
    $('resultTitle').textContent=reason==='time'?'時間到！完成練習 🎉':reason==='collapse'?'豆腐塔倒下了！':reason==='misses'?'踩空次數達上限！':'本次挑戰結束！';
    $('resultSubtitle').textContent=reason==='time'?'謝謝你的專心參與，來看看本次的成果。':reason==='misses'?`本局設定第 ${run.settings.missLimit} 次踩空即結束，下次可調整難度再試。`:'這次挑戰告一段落，來看看已累積的成果。';
    $('resultHeight').textContent=String(run.maxHeight);
    $('resultScore').textContent=String(run.score);
    $('resultAccuracy').textContent=accuracy()+'%';
    $('resultPerfect').textContent=String(run.perfect);
    const successPct=run.attempts?Math.round(run.hits/run.attempts*100):0;
    $('resultInsight').textContent=`共嘗試 ${run.attempts} 次，成功堆疊 ${run.hits} 次（${successPct}%），本局收集 ${run.coinsEarned} 枚豆腐幣。`;
    $('resultCollapses').textContent=`🎯 踩空 ${run.misses} / ${run.settings.missLimit} 次；⚖ 倒塌 ${run.collapses} 次；最高 ${run.maxHeight} 層。`;
    $('resultDifficulty').textContent=`本局難度：${difficultyPresets[run.settings.difficulty]?.label||'自訂'}｜豆腐速度：${run.settings.speedPx} px/秒`;
    try{$('resultDialog').showModal();}catch(e){showOverlay('練習結束','點選開始可再玩一次。','▶ 再玩一次');}
    updateUI();
  }
  function accuracy(){return run&&run.attempts?Math.round(run.perfect/run.attempts*100):0;}
  function updateUI(){
    if(!run)return;
    $('hudHeight').innerHTML=(run.stack.length-1)+' <small>層</small>';
    $('hudScore').textContent=run.score;
    $('hudStreak').innerHTML=run.streak+' <small>次</small>';
    $('hudTime').textContent=run.settings.duration?fmtTime(Math.max(0,run.settings.duration-run.clock)):'∞';
    $('stageLevel').textContent='LEVEL '+String(run.stack.length).padStart(2,'0');
    $('stageCombo').textContent=run.streak>0?'✦ 連續 '+run.streak+' 次 PERFECT':'♡ 抓準時機';
    $('statAccuracy').textContent=run.attempts?accuracy()+'%':'—';
    $('statPerfect').textContent=run.perfect;
    $('statHits').textContent=run.hits;
    $('statMisses').textContent=run.misses;
    $('missProgress').textContent=`${run.misses} / ${run.settings.missLimit}`;
    const remain=Math.max(0,run.settings.missLimit-run.misses);
    $('remainingBadge').textContent=remain===0?'機會已用完':`剩餘 ${remain} 次機會`;
    $('attemptsStatus').classList.toggle('danger',remain===0);
    $('attemptsStatus').classList.toggle('warning',remain===1);
    $('statCollapses').textContent=run.collapses+' 次';
    $('statMaxHeight').textContent=run.maxHeight+' 層';
    $('statTiming').textContent=run.errorCount?Math.round(run.errorSum/run.errorCount)+' ms':'—';
    $('accuracyFill').style.width=accuracy()+'%';
    $('coinCount').textContent=saved.coins;
  }

  function drawRounded(x,y,w,h,r,fill,stroke=null,lw=1){
    if(w<=0||h<=0)return;
    ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke();}
  }
  function circle(x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
  function bgColors(){
    return saved.theme==='mint'?
      {top:'#dcf7e8',bottom:'#f5fff2',hill:'#bfe5d0',hill2:'#a8d7c7',cloud:'#ffffffd9',ground:'#a9d0bc'}:
      saved.theme==='night'?
      {top:'#32325d',bottom:'#756993',hill:'#606284',hill2:'#454d73',cloud:'#ffffff2b',ground:'#696684'}:
      {top:'#ffe5e1',bottom:'#fff7e9',hill:'#f8d3dd',hill2:'#efc3cd',cloud:'#ffffffda',ground:'#edc9ca'};
  }
  function drawBackground(t){
    const c=bgColors();
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,c.top);g.addColorStop(1,c.bottom);
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    if(saved.theme==='night'){
      for(let i=0;i<33;i++){
        let xx=(i*103+42)%W, yy=(i*61+19)%(H*.74);
        const alpha=run?.settings.reduced?.7:.55+.25*Math.sin(t*.0018+i);
        ctx.globalAlpha=alpha;circle(xx,yy,i%6===0?2.5:1.5,'#fdf4cd');
      }
      ctx.globalAlpha=1;circle(438,88,29,'#fff0c1');circle(450,78,26,c.top);
    }else{
      circle(420,97,41,saved.theme==='mint'?'#ffedb3':'#ffe5ac');
      for(let i=0;i<6;i++){
        let dx=run?.settings.reduced?0:Math.sin(t*.00016+i)*20;
        let x=((i*133+17+dx)%650)-35,y=76+(i%3)*69;
        drawCloud(x,y,c.cloud);
      }
    }
    ctx.fillStyle=c.hill;ctx.beginPath();ctx.moveTo(0,435);ctx.quadraticCurveTo(100,360,235,421);ctx.quadraticCurveTo(362,345,520,430);ctx.lineTo(520,H);ctx.lineTo(0,H);ctx.fill();
    ctx.fillStyle=c.hill2;ctx.beginPath();ctx.moveTo(0,475);ctx.quadraticCurveTo(105,418,245,481);ctx.quadraticCurveTo(360,425,520,467);ctx.lineTo(520,H);ctx.lineTo(0,H);ctx.fill();
    ctx.fillStyle=c.ground;ctx.globalAlpha=.46;ctx.fillRect(0,518,W,32);ctx.globalAlpha=1;
    for(let i=0;i<11;i++){
      const x=(i*83+35)%W;const y=468+(i%3)*13;
      if(saved.theme==='night'){
        circle(x,y,2.1,'#d5caed');
      }else{
        ctx.strokeStyle=saved.theme==='mint'?'#83b5a0':'#de9db3';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(x,y+8);ctx.lineTo(x-5,y);ctx.moveTo(x,y+8);ctx.lineTo(x+5,y+1);ctx.stroke();
      }
    }
  }
  function drawCloud(x,y,color){
    ctx.fillStyle=color;circle(x,y+8,19,color);circle(x+22,y,26,color);circle(x+49,y+9,18,color);
    drawRounded(x-2,y+5,54,19,9,color);
  }
  function drawGuide(x,y){
    if(y<-10||y>H+30)return;
    ctx.save();ctx.globalAlpha=saved.theme==='night'?.57:.68;ctx.strokeStyle=saved.theme==='night'?'#fef0d5':'#aa90b9';
    ctx.lineWidth=2;ctx.setLineDash([5,8]);ctx.beginPath();ctx.moveTo(x,y-49);ctx.lineTo(x,y+TOFU_H+10);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=saved.theme==='night'?'#faf0d6':'#927db2';
    ctx.beginPath();ctx.moveTo(x,y-54);ctx.lineTo(x-8,y-67);ctx.lineTo(x+8,y-67);ctx.closePath();ctx.fill();ctx.restore();
  }
  function drawTofu(cx,top,width,opts={}){
    const x=cx-width/2, w=width, h=TOFU_H;
    if(top>H+60||top<-90)return;
    ctx.save();
    if(opts.opacity!=null)ctx.globalAlpha=opts.opacity;
    ctx.fillStyle='#5b48601c';ctx.beginPath();ctx.ellipse(cx,top+h+5,Math.max(6,w*.44),7,0,0,Math.PI*2);ctx.fill();
    drawRounded(x,top+4,w,h,10,opts.active?'#fffdf1':'#fff9ea','#d5bbbd',2.2);
    drawRounded(x+5,top+5,Math.max(0,w-10),10,6,'#ffffffc7');
    drawRounded(x+6,top+27,Math.max(0,w-12),11,5,'#eedbcc57');
    if(w>68){
      const ox=cx;const eyeY=top+22;
      circle(ox-14,eyeY,2.8,'#8e7186');circle(ox+14,eyeY,2.8,'#8e7186');
      ctx.strokeStyle='#bd91a7';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();ctx.arc(ox,eyeY+1,5,.12,Math.PI-.12);ctx.stroke();
      circle(ox-24,eyeY+5,4.5,'#f9ced3a8');circle(ox+24,eyeY+5,4.5,'#f9ced3a8');
    }
    ctx.restore();
  }
  function drawCharacter(cx,feetY,t=0){
    const skin=saved.skin;
    const bob=run?.settings.reduced?0:Math.sin(sceneryTime*.004)*.85;
    const fy=feetY+bob;
    ctx.save();ctx.translate(cx,fy);
    // feet and shoes
    ctx.lineWidth=5;ctx.strokeStyle=skin==='dino'?'#629f73':'#8b6f9a';ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-9,-17);ctx.lineTo(-10,-4);ctx.moveTo(9,-17);ctx.lineTo(10,-4);ctx.stroke();
    drawRounded(-17,-7,14,8,4,'#7b5c90');drawRounded(3,-7,14,8,4,'#7b5c90');
    const dress=skin==='space'?'#acd7d4':skin==='dino'?'#a5d9a2':skin==='cherry'?'#ef9299':'#d5a4e1';
    ctx.fillStyle=dress;ctx.beginPath();ctx.moveTo(-12,-52);ctx.lineTo(12,-52);ctx.lineTo(20,-16);ctx.quadraticCurveTo(0,-9,-20,-16);ctx.closePath();ctx.fill();
    ctx.strokeStyle=skin==='dino'?'#9bcc9c':'#efc2ae';ctx.lineWidth=7;
    ctx.beginPath();ctx.moveTo(-12,-45);ctx.lineTo(-21,-27);ctx.moveTo(12,-45);ctx.lineTo(21,-27);ctx.stroke();
    circle(-21,-27,4.5,'#f4c4ab');circle(21,-27,4.5,'#f4c4ab');
    // hair / hat, neck and face
    circle(0,-67,26,skin==='dino'?'#78b98e':skin==='space'?'#d8edf0':'#6d526b');
    if(skin==='original'||skin==='cherry'){
      circle(-21,-63,12,'#6d526b');circle(21,-63,12,'#6d526b');
    }
    circle(0,-67,22,'#ffe3c6');
    // bangs, expression
    if(skin!=='space' && skin!=='dino'){
      ctx.fillStyle='#70536b';ctx.beginPath();ctx.arc(0,-74,22,Math.PI,2*Math.PI);ctx.lineTo(21,-73);ctx.quadraticCurveTo(9,-92,-4,-81);ctx.quadraticCurveTo(-15,-73,-22,-72);ctx.fill();
    }
    circle(-8,-65,2.2,'#795b70');circle(8,-65,2.2,'#795b70');
    circle(-14,-59,4.5,'#ffacb6aa');circle(14,-59,4.5,'#ffacb6aa');
    ctx.lineWidth=1.8;ctx.strokeStyle='#a56f84';ctx.beginPath();ctx.arc(0,-59,4.5,.1,Math.PI-.1);ctx.stroke();
    if(skin==='cherry'){
      circle(14,-90,8,'#e66b82');circle(25,-93,8,'#e66b82');
      ctx.strokeStyle='#629a6e';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(19,-93);ctx.lineTo(18,-105);ctx.stroke();
    }
    if(skin==='space'){
      ctx.strokeStyle='#b9dee6';ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,-66,31,0,Math.PI*2);ctx.stroke();
      drawRounded(-9,-37,18,9,4,'#6caabb');
    }
    if(skin==='dino'){
      ctx.fillStyle='#83bc8c';ctx.beginPath();ctx.arc(0,-71,27,Math.PI,Math.PI*2);ctx.lineTo(23,-64);ctx.quadraticCurveTo(0,-83,-23,-64);ctx.closePath();ctx.fill();
      ctx.fillStyle='#ecdf83';for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(i*12-5,-95);ctx.lineTo(i*12,-108);ctx.lineTo(i*12+5,-95);ctx.fill();}
    }
    ctx.restore();
  }
  function drawParticles(dt){
    for(const p of particles){
      ctx.globalAlpha=clamp(p.life,0,1);ctx.fillStyle=p.color;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.y*.015);ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size*.65);ctx.restore();
    }
    ctx.globalAlpha=1;
  }
  function drawScene(){
    ctx.clearRect(0,0,W,H);
    drawBackground(sceneryTime);
    if(!run){
      for(let i=0;i<4;i++)drawTofu(W/2,BASE_Y-i*TOFU_H+TOFU_H,205-i*6);
      drawCharacter(W/2,BASE_Y-3*TOFU_H+TOFU_H);
      return;
    }
    if(anim?.kind==='collapse'){
      const t=clamp(anim.age/anim.duration,0,1),move=easeOut(t);
      const side=anim.direction||1;
      // 逐塊傾斜、側移與落下，讓倒塌有可觀察的過程。
      for(const b of anim.pieces){
        const height=b.level;
        const centerY=BASE_Y-b.level*TOFU_H+cameraOffset+TOFU_H/2;
        const fall=run.settings.reduced?110*move:175*move*move;
        const drift=side*(25+height*16)*move;
        const angle=side*move*(.20+height*.085);
        ctx.save();ctx.translate(b.cx+drift,centerY+fall);ctx.rotate(angle);
        drawTofu(0,-TOFU_H/2,b.width);ctx.restore();
      }
      const top=anim.pieces[anim.pieces.length-1];
      const feet=BASE_Y-top.level*TOFU_H+cameraOffset;
      const drift=side*(25+top.level*16)*move;
      ctx.save();ctx.translate(top.cx+drift,feet+(run.settings.reduced?110:175)*move*move);
      ctx.rotate(side*move*.24);
      drawCharacter(0,0);ctx.restore();
      drawParticles();return;
    }
    const current=run.stack[run.stack.length-1];
    const active=run.active;
    const targetY=BASE_Y-run.stack.length*TOFU_H+cameraOffset;
    drawGuide(current.cx,targetY);
    const wobble=anim?.kind==='wobble'&&!run.settings.reduced;
    const sway=wobble?anim.direction*Math.sin(anim.age*23)*(1-anim.age/anim.duration):0;
    for(const b of run.stack){
      const y=BASE_Y-b.level*TOFU_H+cameraOffset;
      if(wobble && b.level>0){
        ctx.save();ctx.translate(b.cx+sway*b.level*1.65,y+TOFU_H/2);
        ctx.rotate(sway*.02*b.level);
        drawTofu(0,-TOFU_H/2,b.width);
        ctx.restore();
      }else drawTofu(b.cx,y,b.width);
    }
    if(active && (!anim||anim.kind==='miss')){
      let y=targetY;
      if(anim?.kind==='miss')y+=easeOut(anim.age/anim.duration)*200;
      drawTofu(active.x,y,active.width,{active:true,opacity:anim?.kind==='miss'?.9:1});
    }
    let charX=current.cx,charFeet=BASE_Y-current.level*TOFU_H+cameraOffset;
    if(anim?.kind==='land'){
      const t=clamp(anim.age/anim.duration,0,1);
      drawTofu(anim.piece.cx,BASE_Y-anim.piece.level*TOFU_H+cameraOffset,anim.piece.width,{active:true});
      charX=lerp(anim.from,anim.to,easeOut(t));
      charFeet=lerp(anim.fromY,anim.toY,easeOut(t))+cameraOffset - (run.settings.reduced?12:64)*Math.sin(Math.PI*t);
    }else if(anim?.kind==='miss'){
      const t=clamp(anim.age/anim.duration,0,1);
      charFeet-= (run.settings.reduced?9:34)*Math.sin(Math.PI*t);
    }
    drawCharacter(charX+(wobble?sway*run.stack.length*1.65:0),charFeet);
    drawParticles();
  }
  function animate(ts){
    if(!lastFrame)lastFrame=ts;
    const dt=clamp((ts-lastFrame)/1000,0,.05);lastFrame=ts;
    if(phase==='running'&&run){
      run.clock+=dt;
      if(!run.settings.reduced)sceneryTime+=dt*1000;
      if(anim){anim.age+=dt;if(anim.age>=anim.duration)completeAnimation();}
      else if(run.active){
        const a=run.active;
        a.x+=a.dir*speedForLevel(run.stack.length)*dt;
        if(a.dir<0 && a.x<-a.width/2-13){a.x=-a.width/2-13;a.dir=1;}
        if(a.dir>0 && a.x>W+a.width/2+13){a.x=W+a.width/2+13;a.dir=-1;}
      }
      const goal=Math.max(0,(run.stack.length-4)*TOFU_H);
      cameraOffset+=clamp((goal-cameraOffset)*dt*5,-12,12);
      for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=220*dt;p.life-=dt;}
      particles=particles.filter(p=>p.life>0);
      if(feedbackTimer>0){feedbackTimer-=dt;if(feedbackTimer<=0)$('feedback').className='feedback';}
      if(run.settings.duration>0&&run.clock>=run.settings.duration && !anim){endGame('time');}
      const visual=Math.floor(run.clock*5);
      if(visual!==timeVisual){timeVisual=visual;$('hudTime').textContent=run.settings.duration?fmtTime(Math.max(0,run.settings.duration-run.clock)):'∞';}
    }
    drawScene();
    requestAnimationFrame(animate);
  }
  function resizeCanvas(){
    const r=stage.getBoundingClientRect();
    const ratio=Math.min(window.devicePixelRatio||1,2);
    const cw=Math.max(1,Math.round(r.width*ratio)),ch=Math.max(1,Math.round(r.height*ratio));
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    ctx.setTransform(cw/W,0,0,ch/H,0,0);
    drawScene();
  }

  function renderShop(){
    $('coinCount').textContent=saved.coins;
    for(const [kind,items] of [['skin',shopItems.skins],['theme',shopItems.themes]]){
      const list=$(kind==='skin'?'skinShop':'themeShop');list.textContent='';
      for(const item of items){
        const purchased=(kind==='skin'?saved.ownedSkins:saved.ownedThemes).includes(item.id);
        const equipped=saved[kind]===item.id;
        const row=document.createElement('div');row.className='shop-item';
        const emoji=document.createElement('div');emoji.className='shop-emoji';emoji.textContent=item.icon;
        const desc=document.createElement('div');desc.className='shop-desc';
        const name=document.createElement('div');name.className='shop-name';name.textContent=item.name;
        const hint=document.createElement('div');hint.className='shop-hint';hint.textContent=item.detail;
        desc.append(name,hint);
        const button=document.createElement('button');button.className='shop-action'+(equipped?' equipped':'');
        button.type='button';button.textContent=equipped?'✓ 使用中':purchased?'套用':'🟡 '+item.cost;
        button.disabled=equipped;
        button.setAttribute('aria-label',`${item.name}：${button.textContent}`);
        button.addEventListener('click',()=>{
          if(!purchased){
            if(saved.coins<item.cost){
              button.textContent='金幣不足';setTimeout(()=>renderShop(),950);return;
            }
            saved.coins-=item.cost;
            (kind==='skin'?saved.ownedSkins:saved.ownedThemes).push(item.id);
          }
          saved[kind]=item.id;persist();renderShop();
        });
        row.append(emoji,desc,button);list.append(row);
      }
    }
  }
  function toggleTab(which){
    const shop=which==='shop';
    $('settingsPanel').hidden=shop;$('shopPanel').hidden=!shop;
    $('settingsTab').classList.toggle('active',!shop);$('shopTab').classList.toggle('active',shop);
    $('settingsTab').setAttribute('aria-selected',String(!shop));$('shopTab').setAttribute('aria-selected',String(shop));
    if(shop)renderShop();
  }
  function toCSV(){
    if(!run)return;
    const headers=['開始時間','遊戲模式','難度級別','豆腐移動速度(px/秒)','踩空結束上限(次)','Perfect判定','倒塌難度','設定秒數','嘗試次序','累計遊玩秒數','嘗試前層數','結果','水平偏差像素(帶方向)','估算點擊時機偏差毫秒','本次所得豆腐幣','此步是否造成倒塌','目前最高層數','總嘗試次數','Perfect次數','失誤次數','剩餘踩空機會','倒塌次數','精準成功率百分比','最終得分','本局豆腐幣'];
    const labelMode=run.settings.mode==='practice'?'安心練習':'闖關挑戰';
    const common=[run.startedAt,labelMode,difficultyPresets[run.settings.difficulty]?.label||'自訂',run.settings.speedPx,run.settings.missLimit,run.settings.precision,run.settings.balance,run.settings.duration];
    const finish=[run.maxHeight,run.attempts,run.perfect,run.misses,Math.max(0,run.settings.missLimit-run.misses),run.collapses,accuracy(),run.score,run.coinsEarned];
    const records=run.events.length?run.events:[{number:'',seconds:0,level:0,outcome:'沒有嘗試',offsetPx:'',offsetMs:'',coins:0}];
    const q=s=>'"'+String(s??'').replace(/"/g,'""')+'"';
    const rows=[headers.map(q).join(',')];
    for(const e of records){rows.push([...common,e.number,e.seconds,e.level,e.outcome,e.offsetPx,e.offsetMs,e.coins,e.collapsed||0,...finish].map(q).join(','));}
    const csv='\ufeff'+rows.join('\r\n')+'\r\n';
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');
    a.href=url;a.download='tofu-training-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.csv';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  function closeResults(){if($('resultDialog').open)$('resultDialog').close();if(phase==='ended')showOverlay('再來挑戰一次嗎？','這局的成果已經整理完成，可以調整難度後開始新的一局。','▶ 再玩一次','上一局已結束');}
  function restart(){if($('resultDialog').open)$('resultDialog').close();newRun();}
  function initialize(){
    $('overlayAction').addEventListener('click',(e)=>{e.stopPropagation();if(phase==='paused')resumeGame();else newRun();});
    $('jumpButton').addEventListener('click',onJump);
    stage.addEventListener('pointerdown',(e)=>{
      if(e.target.closest('button')||e.target.closest('.screen-overlay'))return;
      onJump();
    });
    stage.addEventListener('keydown',(e)=>{
      if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();onJump();}
    });
    window.addEventListener('keydown',(e)=>{
      if(e.key!==' '||e.repeat)return;
      if($('helpDialog').open||$('resultDialog').open)return;
      const tag=document.activeElement?.tagName;
      if(['BUTTON','SELECT','INPUT','TEXTAREA'].includes(tag))return;
      e.preventDefault();onJump();
    });
    $('pauseButton').addEventListener('click',pauseGame);
    $('restartButton').addEventListener('click',restart);
    $('settingsTab').addEventListener('click',()=>toggleTab('settings'));
    $('shopTab').addEventListener('click',()=>toggleTab('shop'));
    document.querySelectorAll('[data-difficulty]').forEach(button=>button.addEventListener('click',()=>chooseDifficulty(button.dataset.difficulty)));
    $('speedRange').addEventListener('input',syncDifficultyView);
    $('missLimitSelect').addEventListener('change',syncDifficultyView);
    syncDifficultyView();
    $('howButton').addEventListener('click',()=>{if(phase==='running')pauseGame();$('helpDialog').showModal();});
    $('closeHelp').addEventListener('click',()=>$('helpDialog').close());
    $('doneHelp').addEventListener('click',()=>$('helpDialog').close());
    $('downloadResult').addEventListener('click',toCSV);
    $('resultClose').addEventListener('click',closeResults);
    $('resultPlayAgain').addEventListener('click',restart);
    $('resultDialog').addEventListener('close',()=>{if(phase==='ended')showOverlay('再來挑戰一次嗎？','調整好設定後，點擊按鈕即可開始下一局。','▶ 再玩一次','保留這一局的本機成果紀錄請先匯出 CSV');});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='running')pauseGame();});
    window.addEventListener('resize',resizeCanvas);
    if(typeof ResizeObserver!=='undefined')new ResizeObserver(resizeCanvas).observe(stage);
    renderShop();resizeCanvas();requestAnimationFrame(animate);
  }
  initialize();
})();
