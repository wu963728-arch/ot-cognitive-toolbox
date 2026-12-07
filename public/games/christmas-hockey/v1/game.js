"use strict";
const el=id=>document.getElementById(id), canvas=el("ice"), ctx=canvas.getContext("2d");
const ranges=[[5,10,0,0],[10,25,1,1],[20,35,1,2],[40,55,2,3],[55,70,3,4]];
const symbols=["🎁","🔔","🧤","🎄"],rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const options=(id,values)=>values.forEach(([v,s])=>el(id).add(new Option(s,v)));
options("level",ranges.map(([a,b],i)=>[i,'等級 '+(i+1)+'｜'+a+'–'+b+' 顆']));
options("speed",[4.5,3.8,3.3,2.5,2].map((n,i)=>[n,'等級 '+(i+1)+'｜'+n+' 秒']).concat([["custom","自訂秒數"]]));
options("duration",[120,80,60,40,30].map(n=>[n,n+' 秒']).concat([["custom","自訂秒數"]]));
el("duration").value=30;
let mode="ready",elapsed=0,previous=0,limit=30,travel=4.5,amount=0,score=0,issued=0,wrong=0,next=0,queue=[],objects=[],shots=[],swing=null,feedbackUntil=0;
const band=.68, bottom=.98;
const dragMode=()=>el("method").value==="drag";
const instruction=()=>dragMode()?"按住球桿，拖動紅色桿頭碰黑冰球。":"看黑冰球，進黃區，拍那一道。";
let head={x:.46,y:.72}, grip=null;
function configure(){
 el("laneControls").hidden=dragMode();
 canvas.classList.toggle("drag-mode",dragMode());
 if(mode==="ready"){
  el("desc").textContent=instruction();
  el("message").textContent=instruction();
  canvas.setAttribute("aria-label",instruction());
 }
 const r=ranges[+el("level").value];
 el("noise").textContent=r[3]===0?"無干擾物":'每回合 '+(r[2]===r[3]?r[2]:r[2]+'–'+r[3])+' 種聖誕干擾物';
 for(const [id,box] of [["speed","speedBox"],["duration","timeBox"]])el(box).hidden=el(id).value!=="custom";
 const speed=Number(el("speed").value==="custom"?el("seconds").value:el("speed").value);
 const duration=Number(el("duration").value==="custom"?el("length").value:el("duration").value);
 el("tip").textContent=dragMode()?"按住桿身或紅色桿頭拖曳，全冰場都能擊球。放開滑鼠即可停下。":duration<=speed*(band-.07)/.91?"這個回合太短，第一顆球還沒進黃區就會結束。請延長回合或縮短滑行秒數。":"點冰球所在的球道，或按鍵盤 ← ↓ → 對應左、中、右道。";
 if(mode==="ready")el("clock").textContent=el("duration").value==="custom"?el("length").value:el("duration").value;
}
el("settings").oninput=configure;
function controls(){
 if(mode!=="play")releaseGrip();
 const live=mode==="play"||mode==="pause";
 document.body.classList.toggle("live",live||mode==="done");
 el("cover").hidden=mode==="play";el("settings").disabled=live;
 el("back").hidden=mode!=="done";el("pause").disabled=mode!=="play";el("end").disabled=!live;
 document.querySelectorAll("[data-lane]").forEach(b=>b.disabled=mode!=="play");
}
function start(){
 for(const [s,i] of [["speed","seconds"],["duration","length"]]){
  if(el(s).value==="custom"&&(!el(i).value||!el(i).reportValidity())){if(!el(i).value){el(i).required=true;el(i).reportValidity()}return}
 }
 travel=Number(el("speed").value==="custom"?el("seconds").value:el("speed").value);
 limit=Number(el("duration").value==="custom"?el("length").value:el("duration").value);
 const [a,b,c,d]=ranges[+el("level").value];amount=rand(a,b);
 const kinds=symbols.slice();for(let j=kinds.length-1;j>0;j--){const k=rand(0,j);[kinds[j],kinds[k]]=[kinds[k],kinds[j]]}
 kinds.length=rand(c,d);
 let events=[];
 for(let i=0;i<amount;i++){
  events.push(null);
  if(kinds.length&&i%4===1)events.push(kinds[Math.floor(i/4)%kinds.length]);
 }
 const span=limit-Math.min(travel||2,limit*.75);
 queue=events.map((kind,i)=>({kind,time:span*i/Math.max(1,events.length-1),lane:rand(0,2)}));
 head={x:.46,y:.72};
 elapsed=score=wrong=issued=next=feedbackUntil=0;objects=[];shots=[];swing=null;mode="play";
 el("score").textContent=0;el("total").textContent=' / '+amount;el("message").textContent=instruction();
 previous=performance.now();controls();advance(0);
}
function advance(delta){
 elapsed=Math.min(limit,elapsed+delta);
 while(next<queue.length&&queue[next].time<=elapsed){let item=queue[next++];objects.push(item);if(!item.kind)issued++}
 objects=objects.filter(o=>elapsed-o.time<(travel||2));
 if(grip)checkContact(head,head);
 shots=shots.filter(s=>elapsed-s.t<.34);
 el("issued").textContent=issued;el("clock").textContent=Math.ceil(limit-elapsed);
 if(feedbackUntil&&elapsed>=feedbackUntil){el("message").textContent=instruction();feedbackUntil=0}
 if(elapsed>=limit)finish();
}
function yOf(o){return travel > 0 ? .07 + .91 * (elapsed-o.time) / travel : .81}
function hit(lane){
 if(mode!=="play"||dragMode())return;
 swing={lane,t:elapsed};
 const candidates=objects.filter(o=>o.lane===lane&&yOf(o)>=band&&yOf(o)<=bottom);
 const item=candidates.find(o=>!o.kind)||candidates[0];
 if(item)strike(item);
 else el("message").textContent="等黑冰球進入黃區，再揮桿。";
 feedbackUntil=elapsed+1;
}
function strike(item){
 objects.splice(objects.indexOf(item),1);
 if(!item.kind){shots.push({lane:item.lane,t:elapsed,y:yOf(item)});el("score").textContent=++score;el("message").textContent="進球！＋1"}
 else{wrong++;el("message").textContent="找黑色冰球，再試一次。"}
 feedbackUntil=elapsed+1;
}
function pause(){
 if(mode!=="play")return;mode="pause";el("title").textContent="回合暫停";el("desc").textContent="球的位置與剩餘時間已保留。";el("go").textContent="繼續回合";controls();
}
function finish(){mode="done";el("title").textContent='進了 '+score+' 球！';el("desc").textContent='已出 '+issued+' 顆冰球，共有 '+(issued-score)+' 顆未進球，碰到干擾物 '+wrong+' 次。';el("go").textContent="同設定再玩";controls()}
el("go").onclick=()=>{if(mode==="pause"){mode="play";previous=performance.now();controls()}else start()};
el("pause").onclick=pause;el("end").onclick=finish;
el("back").onclick=()=>{mode="ready";objects=[];shots=[];swing=null;el("score").textContent=el("issued").textContent=0;el("total").textContent="";el("title").textContent="準備開球";el("desc").textContent="看黑冰球，進黃區，拍那一道。";el("go").textContent="開始回合";el("message").textContent="找黑冰球，等它進黃區。";configure();controls()};
document.querySelectorAll("[data-lane]").forEach(b=>b.onclick=()=>hit(+b.dataset.lane));
function distanceToSegment(x,y,ax,ay,bx,by){
 const dx=bx-ax,dy=by-ay,length=dx*dx+dy*dy;
 const t=length?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/length)):0;
 return Math.hypot(x-ax-t*dx,y-ay-t*dy);
}
function stickShape(){
 const w=canvas.clientWidth,h=canvas.clientHeight,size=Math.min(w,h)*.17;
 const x=head.x*w,y=head.y*h,bend=el("stick").selectedIndex===0?size*.4:0;
 return {x,y,kx:x+bend,ky:y+bend*.12,gx:x+bend+size*.65,gy:y+size,radius:Math.max(8,size*.14)};
}
function checkContact(from,to){
 const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(w*.042,h*.055),tip=stickShape().radius;
 for(const item of objects.slice()){
  const x=(item.lane+.5)*w/3,y=yOf(item)*h;
  if(distanceToSegment(x/(r+tip),y/(r*.68+tip),from.x*w/(r+tip),from.y*h/(r*.68+tip),to.x*w/(r+tip),to.y*h/(r*.68+tip))<=1)strike(item);
 }
}
function releaseGrip(){
 if(!grip)return;
 const id=grip.id;grip=null;
 if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
}
canvas.onpointerdown=e=>{
 if(mode!=="play"||e.button!==0||grip)return;
 const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 if(!dragMode()){hit(Math.min(2,Math.floor(3*x/r.width)));return}
 const s=stickShape();
 if(Math.min(distanceToSegment(x,y,s.x,s.y,s.kx,s.ky),distanceToSegment(x,y,s.kx,s.ky,s.gx,s.gy))>s.radius+15)return;
 grip={id:e.pointerId,dx:head.x-x/r.width,dy:head.y-y/r.height};
 canvas.setPointerCapture(e.pointerId);e.preventDefault();
};
canvas.onpointermove=e=>{
 if(!grip||e.pointerId!==grip.id||mode!=="play")return;
 const r=canvas.getBoundingClientRect(),clamp=n=>Math.max(0,Math.min(1,n));
 const target={x:clamp((e.clientX-r.left)/r.width+grip.dx),y:clamp((e.clientY-r.top)/r.height+grip.dy)};
 checkContact(head,target);head=target;
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(grip&&e.pointerId===grip.id)releaseGrip()};
document.addEventListener("keydown",e=>{if(mode!=="play"||e.repeat)return;const i=["ArrowLeft","ArrowDown","ArrowRight"].indexOf(e.key);if(i>=0){e.preventDefault();hit(i)}else if(e.key==="Escape")pause()});
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
el("full").onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{el("message").textContent="此瀏覽器無法使用全螢幕。"}};
document.onfullscreenchange=()=>el("full").textContent=document.fullscreenElement?"離開全螢幕":"全螢幕";
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.min(window.devicePixelRatio||1,2);
 if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)}
 ctx.setTransform(scale,0,0,scale,0,0);
 ctx.fillStyle="#e5f4f0";ctx.fillRect(0,0,w,h);
 ctx.fillStyle="#ffdfa0";if(!dragMode())ctx.fillRect(0,h*band,w,h*(1-band));
 const line=(x,y,X,Y,color,width)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()};
 for(let i=1;i<3;i++)line(w*i/3,0,w*i/3,h,"#aac8bc",2);
 if(!dragMode())line(0,h*band,w,h*band,"#a7691c",3);
 const gw=w*.25,gx=(w-gw)/2,gh=h*.12;
 ctx.fillStyle="#fffdf6";ctx.fillRect(gx,2,gw,gh);
 for(let i=1;i<12;i++)line(gx+gw*i/12,2,gx+gw*i/12,gh,"#abc3bc",1);
 for(let i=1;i<=3;i++)line(gx,i*gh/4,gx+gw,i*gh/4,"#abc3bc",1);
 ctx.strokeStyle="#b33d37";ctx.lineWidth=5;ctx.strokeRect(gx,2,gw,gh);
 ctx.textAlign="center";ctx.textBaseline="middle";
 const radius=Math.min(w*.042,h*.055);
 function puck(x,y){ctx.fillStyle="#142829";ctx.beginPath();ctx.ellipse(x,y,radius,radius*.68,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#48605c";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y-radius*.13,radius*.88,radius*.43,0,0,Math.PI*2);ctx.stroke()}
 for(const o of objects){const x=(o.lane+.5)*w/3,y=yOf(o)*h;if(o.kind){ctx.font=(radius*1.9)+'px sans-serif';ctx.fillText(o.kind,x,y)}else puck(x,y)}
 for(const s of shots){let p=Math.min(1,(elapsed-s.t)/.34);puck(w*((s.lane+.5)/3*(1-p)+.5*p),h*(s.y*(1-p)+.06*p))}
 if(dragMode()&&(mode==="play"||mode==="pause")){
  const s=stickShape();ctx.lineCap="round";
  line(s.gx,s.gy,s.kx,s.ky,"#563824",s.radius*1.65);
  line(s.gx,s.gy,s.kx,s.ky,"#bb7840",s.radius);
  line(s.kx,s.ky,s.x,s.y,"#244a42",s.radius*1.4);
  ctx.beginPath();ctx.arc(s.x,s.y,s.radius,0,2*Math.PI);ctx.fillStyle="#a92c2a";ctx.fill();ctx.strokeStyle="white";ctx.lineWidth=2;ctx.stroke();ctx.lineCap="butt";
 }
 if(swing&&elapsed-swing.t<.25){let x=(swing.lane+.5)*w/3;ctx.lineCap="round";line(x+w*.07,h*.98,x,h*.83,"#845730",9);if(el("stick").selectedIndex===0)line(x,h*.83,x-w*.05,h*.82,"#28534c",10);ctx.lineCap="butt"}
}
function frame(now){if(mode==="play")advance(Math.max(0,(now-previous)/1000));previous=now;draw();requestAnimationFrame(frame)}
configure();controls();requestAnimationFrame(frame);
