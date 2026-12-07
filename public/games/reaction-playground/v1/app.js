(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const refs = {
    stage: $('stage'), balloonLayer: $('balloonLayer'), balloonScene: $('balloonScene'), trafficScene: $('trafficScene'), penguinScene: $('penguinScene'),
    trafficSign: $('trafficSign'), trafficWord: $('trafficWord'), trafficHelp: $('trafficHelp'),
    iceMover: $('iceMover'), iceZone: $('iceZone'), penguinBody: $('penguinBody'),
    score: $('scoreStat'), success: $('successStat'), miss: $('missStat'), time: $('timeStat'),
    levelSelect: $('levelSelect'), durationSelect: $('durationSelect'), gentleToggle: $('gentleToggle'), largeToggle: $('largeToggle'), soundToggle: $('soundToggle'),
    levelHint: $('levelHint'), startBtn: $('startBtn'), pauseBtn: $('pauseBtn'), resetBtn: $('resetBtn'), exportBtn: $('exportBtn'), actionBtn: $('actionBtn'),
    gameKicker: $('gameKicker'), gameTitle: $('gameTitle'), gameStatus: $('gameStatus'), taskLine: $('taskLine'), shortcut: $('shortcut'),
    skillLine: $('skillLine'), therapistLine: $('therapistLine'), feedback: $('feedback'), toast: $('stageToast'),
    overlay: $('overlay'), overlayIcon: $('overlayIcon'), overlayTitle: $('overlayTitle'), overlayText: $('overlayText')
  };
  const info = {
    balloon: {
      emoji:'🎈', name:'氣球拍拍樂', kicker:'VISUAL ATTENTION',
      task:'點擊飄上來的氣球，每拍中一顆就加分！',
      skill:'視覺追視、視覺掃描、選擇性注意力與觸控反應。',
      therapist:'先示範點 1 顆氣球。入門與基礎只需拍氣球；進階再加入指定顏色。',
      shortcut:'🖱️ 直接點擊畫面中的氣球', intro:'看見氣球就點擊，拍中就能得分！'
    },
    traffic: {
      emoji:'🚦', name:'紅綠燈快反應', kicker:'GO / NO-GO',
      task:'看到「綠燈」才按按鈕；紅燈（及黃燈）不要按！',
      skill:'簡單反應、持續注意力、反應抑制與規則維持。',
      therapist:'先用綠燈做 2 次示範，確定理解後再加入紅燈。可由大家口頭提示一位操作者。',
      shortcut:'⌨️ 按空白鍵，或點擊下方大按鈕', intro:'綠燈按一下；紅燈不要按。先看清楚再反應！'
    },
    penguin: {
      emoji:'🐧', name:'企鵝跳冰塊', kicker:'TIMING & TRACKING',
      task:'冰塊滑到虛線框中間時按一下，讓企鵝成功跳上冰塊！',
      skill:'移動物體追視、動作時機預測、反應調節與挫折耐受。',
      therapist:'先用手指追著冰塊移動，接近中央時喊「跳！」，再讓個案嘗試自行操作。',
      shortcut:'⌨️ 按空白鍵，或點擊下方大按鈕', intro:'看準冰塊滑到中央，按一下幫企鵝跳過去！'
    }
  };
  const labels = ['入門','基礎','初階','進階','高階'];
  const colors = [
    {name:'紅色',hex:'#ff8199'}, {name:'黃色',hex:'#f9d86a'}, {name:'藍色',hex:'#79b8fa'},
    {name:'綠色',hex:'#76d9af'}, {name:'橘色',hex:'#ffc078'}
  ];
  const balloonParams = [
    {speed:58, gap:2.25, count:1, exact:false},
    {speed:76, gap:1.95, count:3, exact:false},
    {speed:92, gap:1.70, count:3, exact:true},
    {speed:113, gap:1.42, count:4, exact:true},
    {speed:142, gap:1.16, count:5, exact:true}
  ];
  const iceParams = [
    {speed:90, tolerance:95}, {speed:120, tolerance:78}, {speed:155, tolerance:61},
    {speed:195, tolerance:47}, {speed:240, tolerance:34}
  ];
  const random = (lo, hi) => lo + Math.random() * (hi-lo);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const secondsFmt = (sec) => { const n=Math.max(0,Math.ceil(sec)); return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`; };
  const escapeCSV = (x) => `"${String(x ?? '').replace(/"/g, '""')}"`;

  const s = {
    mode:'balloon', level:1, duration:120, running:false, paused:false, ended:false,
    score:0, successes:0, misses:0, perfect:0, greenTimes:[], records:[], seconds:120, elapsed:0,
    lastFrame:0, spawnElapsed:0, spawnCount:0, balloons:[], target:0,
    trafficCue:'waiting', cueElapsed:0, cueStart:0, cueDelay:1.4,
    iceX:0, iceDir:1, iceActive:false, round:0, streak:0, lastToast:0
  };
  let audioCtx = null;
  function sound(type='good') {
    if (!refs.soundToggle.checked) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc=audioCtx.createOscillator(), gain=audioCtx.createGain(), at=audioCtx.currentTime;
      osc.type='sine'; osc.frequency.setValueAtTime(type==='good'?660:350,at);
      osc.frequency.exponentialRampToValueAtTime(type==='good'?830:255,at+.13);
      gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.065,at+.025);
      gain.gain.exponentialRampToValueAtTime(.0001,at+.16);
      osc.connect(gain);gain.connect(audioCtx.destination);osc.start(at);osc.stop(at+.17);
    }catch(_e){/* optional audio */}
  }
  function showToast(message, good=true){
    refs.toast.textContent=message;refs.toast.style.color=good?'#245c91':'#ac5864';
    refs.toast.classList.add('visible');const token=++s.lastToast;
    setTimeout(()=>{if(token===s.lastToast)refs.toast.classList.remove('visible')},870);
    refs.feedback.textContent=message;
  }
  function status(text, state=''){
    refs.gameStatus.textContent=text;refs.gameStatus.className='status-pill'+(state?` ${state}`:'');
  }
  function overlay(icon,title,body){
    refs.overlayIcon.textContent=icon;refs.overlayTitle.textContent=title;refs.overlayText.textContent=body;
    refs.overlay.hidden=false;
  }
  function updateStats(){
    refs.score.textContent=s.score;refs.success.textContent=s.successes;
    refs.miss.textContent=s.misses;refs.time.textContent=s.duration===0?'∞':secondsFmt(s.seconds);
  }
  function getTargetText(){
    if(s.mode!=='balloon') return info[s.mode].task;
    const p=balloonParams[s.level-1];
    return p.exact?`只拍「${colors[s.target].name}」氣球！其他顏色先不要點。`:'看見任何氣球都可以拍！每拍中一顆加 10 分。';
  }
  function hintForLevel(){
    const byMode={
      balloon:['單一顏色、慢速、無干擾','三種顏色、都可以點','三色中指定一色','四色中指定一色、速度加快','五色中指定一色、快速出現'],
      traffic:['只有綠燈、先建立成功經驗','加入少量紅燈','紅綠燈交替、需抑制誤按','紅綠黃三色、增加干擾','等待時間更短、紅黃燈比例提高'],
      penguin:['冰塊緩慢移動、成功範圍大','移動略快、成功範圍稍小','中速，需要預判','高速、需要更精準的時間點','高速且成功範圍較窄']
    };
    refs.levelHint.textContent=byMode[s.mode][s.level-1];
  }
  function updateInfo(){
    const obj=info[s.mode];
    refs.gameKicker.textContent=obj.kicker;refs.gameTitle.textContent=obj.name;
    refs.taskLine.textContent=getTargetText();refs.shortcut.textContent=obj.shortcut;
    refs.skillLine.textContent=obj.skill;refs.therapistLine.textContent=obj.therapist;
    refs.stage.dataset.mode=s.mode;
    refs.balloonScene.hidden=s.mode!=='balloon';
    refs.trafficScene.hidden=s.mode!=='traffic';
    refs.penguinScene.hidden=s.mode!=='penguin';
    refs.actionBtn.hidden=s.mode==='balloon';
    refs.actionBtn.textContent=s.mode==='traffic'?'✋ 我看到了！':'🐧 跳一下！';
    refs.feedback.textContent='每一次成功，都值得鼓勵 ✨';
    hintForLevel();
  }
  function clearBalloons(){
    for (const b of s.balloons) b.el.remove();
    s.balloons=[];refs.balloonLayer.replaceChildren();
  }
  function reset(setOverlay=true){
    s.level=Number(refs.levelSelect.value);s.duration=Number(refs.durationSelect.value);
    s.running=false;s.paused=false;s.ended=false;
    s.score=0;s.successes=0;s.misses=0;s.perfect=0;s.greenTimes=[];s.records=[];
    s.seconds=s.duration;s.elapsed=0;s.lastFrame=0;s.spawnElapsed=0;s.spawnCount=0;s.target=Math.floor(random(0,balloonParams[s.level-1].count));
    s.trafficCue='waiting';s.cueElapsed=0;s.cueStart=0;s.cueDelay=1.2;s.iceActive=false;s.round=0;s.streak=0;
    refs.pauseBtn.disabled=true;refs.pauseBtn.textContent='Ⅱ 暫停';refs.startBtn.textContent='▶ 開始遊戲';
    refs.trafficSign.className='traffic-sign';refs.trafficWord.textContent='準備好了嗎？';
    refs.trafficHelp.textContent='看到綠燈才按「我看到了」';
    refs.iceMover.style.left='-140px';refs.penguinBody.classList.remove('jump');
    clearBalloons();updateInfo();updateStats();status('準備開始');
    if(setOverlay)overlay(info[s.mode].emoji,'開始一場有趣的反應練習',info[s.mode].intro);
  }
  function setMode(mode){
    if(!info[mode])return;s.mode=mode;
    document.querySelectorAll('[data-mode]').forEach((el)=>{if(el.classList.contains('mode-btn')){let active=el.dataset.mode===mode;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));}});
    reset();
  }
  function start(){
    reset(false);s.running=true;refs.overlay.hidden=true;refs.startBtn.textContent='↻ 重新開局';
    refs.pauseBtn.disabled=false;status('遊戲進行中','running');
    if(s.mode==='balloon'){s.spawnElapsed=balloonParams[s.level-1].gap;}
    if(s.mode==='traffic'){startTrafficWait();}
    if(s.mode==='penguin'){newIce();}
    updateStats();
    if(window.innerWidth<=790){
      setTimeout(()=>refs.stage.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'}),90);
    }
  }
  function pause(){
    if(!s.running)return;
    s.paused=!s.paused;
    if(s.paused){refs.pauseBtn.textContent='▶ 繼續';status('已暫停','paused');overlay('⏸️','遊戲暫停','需要時可以稍作休息，再按「繼續」恢復。');}
    else{refs.pauseBtn.textContent='Ⅱ 暫停';status('遊戲進行中','running');refs.overlay.hidden=true;s.lastFrame=0;}
  }
  function finish(reason='時間到'){ 
    if(!s.running)return;s.running=false;s.ended=true;s.paused=false;refs.pauseBtn.disabled=true;
    const total=s.successes+s.misses;
    const rate=total?Math.round(s.successes/total*100):0;
    const reaction=s.greenTimes.length?`｜綠燈平均回應 ${Math.round(s.greenTimes.reduce((a,b)=>a+b,0)/s.greenTimes.length)} 毫秒`:'';
    const perfect=s.mode==='penguin'?`｜Perfect ${s.perfect} 次`:'';
    status('本局結束');
    overlay('🏆',reason,`獲得 ${s.score} 分、成功 ${s.successes} 次、失誤 ${s.misses} 次，練習成功率 ${rate}%${perfect}${reaction}。`);
    refs.startBtn.textContent='▶ 再玩一次';
    refs.feedback.textContent='可以鼓勵大家說出剛剛最有效的策略 ✨';
  }
  function record(action, outcome, extra={}){
    s.records.push({timestamp:new Date().toISOString(),game:info[s.mode].name,level:labels[s.level-1],duration:s.duration||'不限時間',elapsed:Math.round(s.elapsed*10)/10,action,outcome,score:s.score,success:s.successes,miss:s.misses,...extra});
  }
  function hit(amount,action='成功',extra={}){
    s.successes++;s.score+=amount;s.streak++;sound('good');record(action,'成功',extra);updateStats();
  }
  function miss(action='失誤',extra={}){
    s.misses++;s.streak=0;if(!refs.gentleToggle.checked)s.score=Math.max(0,s.score-5);
    sound('miss');record(action,'失誤',extra);updateStats();
  }
  // 玩法一：氣球拍拍樂（點擊目標；中高級加入干擾顏色）
  function spawnBalloon(){
    const cfg=balloonParams[s.level-1];
    if(s.balloons.length>=5)return;
    const colorIndex=cfg.exact?(s.spawnCount%3===0?s.target:Math.floor(random(0,cfg.count))):Math.floor(random(0,cfg.count));
    const size=refs.largeToggle.checked?88:72;
    const width=Math.max(refs.stage.clientWidth,200);
    const x=random(size/2+9,width-size/2-9);
    const b={x,y:refs.stage.clientHeight+size, colorIndex, size, speed:cfg.speed*random(.92,1.08), el:document.createElement('button')};
    b.el.type='button';b.el.className='balloon'+(refs.largeToggle.checked?' deco-big':'');
    b.el.style.setProperty('--balloon',colors[colorIndex].hex);
    b.el.style.setProperty('--size',size+'px');
    b.el.setAttribute('aria-label',colors[colorIndex].name+'氣球');
    b.el.textContent=colors[colorIndex].name;
    b.el.addEventListener('click',(e)=>{
      e.stopPropagation();if(!s.running||s.paused)return;
      const correct=!cfg.exact||b.colorIndex===s.target;
      removeBalloon(b);
      if(correct){hit(10,'點氣球',{color:colors[b.colorIndex].name});showToast('太棒了！ +10');}
      else{miss('點錯顏色',{color:colors[b.colorIndex].name,target:colors[s.target].name});showToast('這不是指定顏色，再試一次',false);}
    });
    s.balloons.push(b);refs.balloonLayer.append(b.el);
    renderBalloon(b);s.spawnCount++;
  }
  function renderBalloon(b){b.el.style.left=`${b.x}px`;b.el.style.top=`${b.y}px`;}
  function removeBalloon(b){const index=s.balloons.indexOf(b);if(index>=0)s.balloons.splice(index,1);b.el.remove();}
  function tickBalloon(dt){
    const cfg=balloonParams[s.level-1];
    s.spawnElapsed+=dt;
    if(s.spawnElapsed>=cfg.gap){s.spawnElapsed=0;spawnBalloon();}
    for(const b of [...s.balloons]){
      b.y-=b.speed*dt;renderBalloon(b);
      if(b.y<-b.size){removeBalloon(b);if(!cfg.exact||b.colorIndex===s.target){miss('目標氣球飄走',{target:colors[s.target].name});}}
    }
  }
  // 玩法二：紅綠燈 Go/No-go（有文字提示，不單純依賴顏色）
  function startTrafficWait(){
    s.trafficCue='waiting';s.cueElapsed=0;
    s.cueDelay=random(s.level===1?.8:.75,s.level===5?1.25:1.7);
    refs.trafficSign.className='traffic-sign';refs.trafficWord.textContent='請看燈號…';
    refs.trafficHelp.textContent='只有綠燈可以按；紅燈、黃燈要停住';
  }
  function chooseCue(){
    const p=[0,.27,.40,.55,.67][s.level-1];
    if(Math.random()>=p)return 'green';
    return s.level>=4 && Math.random()<.27?'yellow':'red';
  }
  function cueOn(){
    s.trafficCue=chooseCue();s.cueElapsed=0;s.cueStart=performance.now();
    refs.trafficSign.className=`traffic-sign ${s.trafficCue}`;
    const dict={red:['紅燈｜停！','不要按'],yellow:['黃燈｜等！','不要按'],green:['綠燈｜按！','現在按下按鈕']};
    refs.trafficWord.textContent=dict[s.trafficCue][0];refs.trafficHelp.textContent=dict[s.trafficCue][1];
  }
  function tickTraffic(dt){
    s.cueElapsed+=dt;
    if(s.trafficCue==='waiting'){if(s.cueElapsed>=s.cueDelay)cueOn();return;}
    const maxTime=s.trafficCue==='green'?3.2:2.1;
    if(s.cueElapsed>=maxTime){
      if(s.trafficCue==='green'){miss('綠燈未反應');showToast('下一次再試試！',false);}
      else{hit(5,'成功停住',{cue:s.trafficCue});showToast('有忍住！ +5');}
      startTrafficWait();
    }
  }
  function pressTraffic(){
    if(s.trafficCue==='waiting'){
      if(s.level>=3){miss('太早按');showToast('先看燈號喔',false);}
      else showToast('看見綠燈再按喔',false);
      return;
    }
    if(s.trafficCue==='green'){
      const latency=Math.round(performance.now()-s.cueStart);
      s.greenTimes.push(latency);hit(10,'綠燈正確按',{latency_ms:latency});
      showToast(`答對了！ +10`);
    }else{miss('禁止燈號誤按',{cue:s.trafficCue});showToast('紅燈／黃燈不能按',false);}
    startTrafficWait();
  }
  // 玩法三：企鵝跳冰塊（以冰塊中心對齊的誤差估算動作時機）
  function newIce(){
    const w=refs.stage.clientWidth;
    s.iceDir=Math.random()>.5?1:-1;
    s.iceX=s.iceDir===1?-92:w+92;
    s.iceActive=true;s.round++;
    refs.iceMover.style.left=`${s.iceX}px`;
    refs.iceZone.style.width=`${iceParams[s.level-1].tolerance*2+24}px`;
    refs.penguinBody.classList.remove('jump');
  }
  function tickIce(dt){
    if(!s.iceActive)return;
    const cfg=iceParams[s.level-1];
    s.iceX+=s.iceDir*cfg.speed*dt;
    refs.iceMover.style.left=`${s.iceX}px`;
    const w=refs.stage.clientWidth;
    if((s.iceDir===1&&s.iceX>w+110)||(s.iceDir===-1&&s.iceX< -110)){
      miss('冰塊滑走');showToast('冰塊滑走了，下一塊再試！',false);newIce();
    }
  }
  function pressIce(){
    if(!s.iceActive)return;
    const delta=Math.abs(s.iceX-refs.stage.clientWidth/2);
    const threshold=iceParams[s.level-1].tolerance+(refs.largeToggle.checked?13:0);
    if(delta<=threshold){
      const perfect=delta<=Math.min(23,threshold/2);
      if(perfect)s.perfect++;
      hit(perfect?15:10,'企鵝跳躍',{center_error_px:Math.round(delta),perfect:perfect?'是':'否'});
      refs.penguinBody.classList.add('jump');
      showToast(perfect?'Perfect！ +15':'接得漂亮！ +10');
      setTimeout(()=>refs.penguinBody.classList.remove('jump'),210);
    }else{miss('跳躍時間偏差',{center_error_px:Math.round(delta)});showToast('時機再調整一下',false);}
    newIce();
  }
  function handleAction(){if(!s.running||s.paused)return;if(s.mode==='traffic')pressTraffic();if(s.mode==='penguin')pressIce();}

  function frame(t){
    const dt=s.lastFrame?Math.min(.07,(t-s.lastFrame)/1000):0;
    s.lastFrame=t;
    if(s.running&&!s.paused&&dt>0){
      s.elapsed+=dt;
      if(s.duration>0){s.seconds=Math.max(0,s.duration-s.elapsed);refs.time.textContent=secondsFmt(s.seconds);}
      if(s.duration>0&&s.seconds<=0){finish('時間到！');}
      else if(s.mode==='balloon')tickBalloon(dt);
      else if(s.mode==='traffic')tickTraffic(dt);
      else if(s.mode==='penguin')tickIce(dt);
    }
    requestAnimationFrame(frame);
  }
  function csvDownload(){
    const headers=['時間（ISO）','遊戲','難度','單局秒數','當局經過秒數','操作','結果','累積分數','成功次數','失誤次數','目標顏色','實際顏色','燈號','回應時間毫秒（非標準化）','中心偏差像素','Perfect'];
    const csvRows=s.records.map(r=>[r.timestamp,r.game,r.level,r.duration,r.elapsed,r.action,r.outcome,r.score,r.success,r.miss,r.target||'',r.color||'',r.cue||'',r.latency_ms??'',r.center_error_px??'',r.perfect||'']);
    const summary=['', '','','','', '合計',`成功${s.successes}／失誤${s.misses}`,s.score,s.successes,s.misses];
    const text='\ufeff'+[headers,...csvRows,summary].map(row=>row.map(escapeCSV).join(',')).join('\r\n');
    const href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=href;a.download=`反應力遊樂園_${s.mode}_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),3000);
    if(!s.records.length)refs.feedback.textContent='本局尚未有操作紀錄，已產生空白紀錄表。';
  }
  document.querySelectorAll('.mode-btn').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
  refs.levelSelect.addEventListener('change',()=>reset());
  refs.durationSelect.addEventListener('change',()=>reset());
  refs.startBtn.addEventListener('click',start);
  refs.pauseBtn.addEventListener('click',pause);
  refs.resetBtn.addEventListener('click',()=>reset());
  refs.exportBtn.addEventListener('click',csvDownload);
  refs.actionBtn.addEventListener('click',handleAction);
  window.addEventListener('keydown',(e)=>{
    if(e.code==='Space' && !['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement.tagName)){
      e.preventDefault();handleAction();
    }
  });
  window.addEventListener('blur',()=>{if(s.running&&!s.paused)pause();});
  reset();requestAnimationFrame(frame);
})();
