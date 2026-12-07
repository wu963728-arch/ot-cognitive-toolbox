'use strict';
const el=id=>document.getElementById(id);
const names=['方向拍拍','彩蛋找同色'];
const palette=['#f4c332','#3476cd','#c63446','#258352','#9656ba','#f6f6f2'];
let mode=0, deck=[], index=0, phase='home', remaining=0, deadline=0, timer=0, seen=new Set();
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const ranges=[[1,2],[2,4],[3,5],[4,6],[6,8]];
const arrows=[
 {name:'左',angle:180,action:'拍左腿'}, {name:'右',angle:0,action:'拍右腿'},
 {name:'上',angle:-90,action:'拍手'}, {name:'下',angle:90,action:'拍手'},
 {name:'左上',angle:-135,action:'拍手'}, {name:'右上',angle:-45,action:'拍手'},
 {name:'左下',angle:135,action:'拍手'}, {name:'右下',angle:45,action:'拍手'}
];
function arrowTile(arrow, answered){
 const icon='<i role="img" aria-label="'+arrow.name+'" class="pointer" style="transform:rotate('+arrow.angle+'deg)"></i>';
 return '<div class="step">'+icon+(answered?'<b>'+arrow.action+'</b>':'')+'</div>';
}
let duration=12000;
const speeds=[{preset:'12',seconds:'12'},{preset:'12',seconds:'12'}];
el('speed').onchange=()=>{
 const setting=speeds[mode];
 setting.preset=el('speed').value;
 if(setting.preset==='custom')el('seconds').focus();
 else {setting.seconds=setting.preset;el('seconds').value=setting.seconds}
};
el('seconds').oninput=()=>{
 speeds[mode]={preset:'custom',seconds:el('seconds').value};
 el('speed').value='custom';
};
const minEggs=[2,3,4,5,6];
function syncCounts(changed){
 const eggs=el('eggLevel'), targets=el('targetCount');
 let message='';
 if(Number(targets.value)>minEggs[eggs.selectedIndex]){
  if(changed==='targets'){
   eggs.selectedIndex=minEggs.indexOf(Number(targets.value));
   message='已調整下方彩蛋數量，讓每張色票都有同色蛋。';
  }else{
   targets.value=String(minEggs[eggs.selectedIndex]);
   message='已配合彩蛋數量調整上方色票。';
  }
 }
 el('compat').textContent=message;
 el('compat').hidden=!message;
}
el('targetCount').onchange=()=>syncCounts('targets');
el('eggLevel').onchange=()=>syncCounts('eggs');
function select(m){mode=m;
 for(const id of ['quantityLabel','directionsLabel'])el(id).hidden=Boolean(m);
 el('eggLevelLabel').hidden=!m;el('targetLabel').hidden=!m;el('compat').hidden=true;
 el('speed').value=speeds[m].preset;
 el('seconds').value=speeds[m].seconds;
['direction','color'].forEach((id,i)=>el(id).setAttribute('aria-pressed',String(i===m)))}
function screen(id){for(const name of ['home','play','done'])el(name).hidden=name!==id}
function start(){
 if(!el('seconds').reportValidity()){screen('home');return}
 duration=Number(el('seconds').value)*1000;
 const [min,max]=ranges[el('quantity').selectedIndex];
 deck=shuffle([0,1,0,1,0,1,0,1]).map(side=>({side}));
 if(mode){
  const level=el('eggLevel').selectedIndex;
  const counts=level===1?shuffle([3,3,3,3,4,4,4,4]):Array(8).fill([2,3,4,5,6][level]);
  deck.forEach((q,i)=>{
   const count=counts[i];
   q.colors=shuffle([...palette]).slice(0,count);
   q.split=Math.floor(count/2)+(count%2)*Math.floor(Math.random()*2);
   const offset=q.side?q.split:0;
   const width=q.side?count-q.split:q.split;
   const first=offset+Math.floor(Math.random()*width);
   const others=shuffle(q.colors.map((_,j)=>j).filter(j=>j!==first));
   q.targets=[first,...others.slice(0,Number(el('targetCount').value)-1)];
  });
 }
 if(!mode){
  const available=arrows.slice(0,Number(el('directions').value));
  let bag=[];
  for(const q of deck){
   const length=min+Math.floor(Math.random()*(max-min+1));
   q.sequence=Array.from({length},()=>{
    if(!bag.length)bag=shuffle([...available]);
    return bag.pop();
   });
  }
 }
 index=0;seen=new Set();screen('play');el('title').textContent=names[mode];el('meta').textContent=mode?duration/1000+' 秒／題　｜　'+el('eggLevel').selectedOptions[0].textContent+'　｜　'+el('targetCount').value+' 張色票':duration/1000+' 秒／題　｜　'+el('quantity').selectedOptions[0].textContent+'　｜　方向分級 '+(el('directions').selectedIndex+1);reset();
}
function reset(){remaining=duration;phase='ask';run();render()}
function run(){clearInterval(timer);deadline=performance.now()+remaining;timer=setInterval(tick,80)}
function tick(){if(phase!=='ask')return;remaining=Math.max(0,deadline-performance.now());el('bar').style.width=100*remaining/(duration)+'%';if(!remaining)reveal()}
function reveal(){clearInterval(timer);phase='answer';seen.add(index);render()}
function render(){
 const q=deck[index], answered=phase==='answer',paused=phase==='paused';
 const actions=mode?q.targets.map(i=>i<q.split?'拍左腿':'拍右腿'):[];
 el('count').textContent='第 '+(index+1)+' / '+deck.length+' 題';
 const label=mode?'從左到右，依序找同色蛋':'從左到右，每個箭頭拍一下';
 const cue=mode?'<div class="swatches">'+q.targets.map((t,i)=>'<div class="sample"><span>第 '+(i+1)+' 拍</span><i class="swatch" style="background:'+q.colors[t]+'"></i></div>').join('')+'</div>':'<div class="sequence">'+q.sequence.map(arrow=>arrowTile(arrow,answered)).join('')+'</div>';
 const tiles=mode?[0,1].map(group=>{
  const start=group?q.split:0;
  const colors=group?q.colors.slice(start):q.colors.slice(0,q.split);
  const eggs=colors.map((color,i)=>{
   const step=q.targets.indexOf(start+i)+1;
   return '<i class="egg '+(answered&&step?'match':'')+'" data-step="'+(answered?step:'')+'" style="--egg:'+color+'"></i>';
  }).join('');
  return '<div class="choice '+(answered&&q.targets.some(t=>(t>=q.split)===Boolean(group))?'win':'')+'"><div class="eggGroup">'+eggs+'</div>'+(group?'右':'左')+'邊</div>';
 }).join(''):'';
 el('board').innerHTML='<div class="question">'+label+(mode?cue:'')+'</div>'+(mode?'':cue)+(mode?'<div class="choices">'+tiles+'</div>':'');
 el('status').textContent=answered?(mode?actions.join(' → '):'照順序再拍一次'):paused?'已暫停':mode?'每張色票拍一下':el('directions').value==='2'?'左箭頭拍左腿，右箭頭拍右腿':'← 拍左腿　→ 拍右腿　其他方向拍手';
 el('advance').textContent=answered?(index===deck.length-1?'完成回合':'下一題'):'揭曉';
 el('pause').textContent=paused?'繼續':'暫停';el('pause').disabled=answered;el('advance').disabled=paused;
 el('bar').style.width=(answered?0:100*remaining/(duration))+'%';
}
function advance(){if(phase==='ask')reveal();else if(phase==='answer'){if(index===deck.length-1)finish();else{index++;reset()}}}
function pause(){if(phase==='ask'){tick();if(phase!=='ask')return;clearInterval(timer);phase='paused'}else if(phase==='paused'){phase='ask';run()}else return;render()}
function finish(){clearInterval(timer);phase='done';screen('done');el('meta').textContent='回合小結';el('summary').textContent=names[mode]+'　｜　已揭曉 '+seen.size+' / 8 題';el('reflection').textContent=mode?'哪些人能在提示前拍向同色蛋？最後兩題還有哪些人願意拍？':'哪些人能看著箭頭拍？哪些人看到示範後才跟拍？最後兩題還有哪些人願意拍？';el('swap').textContent='接著玩'+names[1-mode]}
el('direction').onclick=()=>select(0);el('color').onclick=()=>select(1);el('start').onclick=start;el('advance').onclick=advance;el('pause').onclick=pause;el('redo').onclick=reset;el('end').onclick=finish;el('swap').onclick=()=>{select(1-mode);start()};el('back').onclick=()=>{phase='home';screen('home');el('meta').textContent='團體活動室'};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='ask')pause()});
