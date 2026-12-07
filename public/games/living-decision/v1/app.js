'use strict';
/* 生活決策室 v1.0 — offline first, no external dependencies, no patient data. */
const CATEGORIES=['食品','飲料','乳品','清潔','紙品','日用'];
const FAMILY={食品:'食品',飲料:'飲料',乳品:'飲料',清潔:'清潔',紙品:'紙品',日用:'清潔'};
const EMOJI={食品:'🍞',飲料:'🥤',乳品:'🥛',清潔:'🧴',紙品:'🧻',日用:'🛒'};
const INITIAL_PRODUCTS=[
 {id:'px001',name:'統一麵（大號）',category:'食品',price:68,unit:'75g × 5包',page:32},
 {id:'px002',name:'味王香辣牛肉湯麵',category:'食品',price:64,unit:'87g × 5包',page:32},
 {id:'px003',name:'維力炸醬湯麵',category:'食品',price:72,unit:'95g × 5包',page:32},
 {id:'px004',name:'維力杯麵',category:'食品',price:19,unit:'56–58g／杯',page:32},
 {id:'px005',name:'五木蔬麥麵',category:'食品',price:85,unit:'750g／包',page:32},
 {id:'px006',name:'咖啡菠蘿麵包',category:'食品',price:35,unit:'120g／包',page:50},
 {id:'px007',name:'咖啡香可頌',category:'食品',price:45,unit:'120g／包',page:50},
 {id:'px008',name:'摩卡咖啡麵包',category:'食品',price:39,unit:'120g／包',page:50},
 {id:'px009',name:'咖啡雙色吐司',category:'食品',price:59,unit:'4片／206g',page:50},
 {id:'px010',name:'原味奶油餐包',category:'食品',price:49,unit:'1份',page:50},
 {id:'px011',name:'維大力汽水',category:'飲料',price:27,unit:'600ml／瓶',page:31},
 {id:'px012',name:'寶礦力水得',category:'飲料',price:38,unit:'1460ml／瓶',page:31},
 {id:'px013',name:'BIOES 100%蘋果汁',category:'飲料',price:89,unit:'1000ml／瓶',page:31},
 {id:'px014',name:'Only 100%蘋果汁',category:'飲料',price:89,unit:'900ml／瓶',page:31},
 {id:'px015',name:'Sparkle礦泉水',category:'飲料',price:119,unit:'330ml × 20瓶',page:5},
 {id:'px016',name:'義美全脂鮮乳',category:'乳品',price:86,unit:'1000ml／瓶',page:38},
 {id:'px017',name:'林鳳營鮮乳',category:'乳品',price:85,unit:'936ml／瓶',page:38},
 {id:'px018',name:'光泉鮮乳',category:'乳品',price:88,unit:'936ml／瓶',page:38},
 {id:'px019',name:'乳香世家鮮乳',category:'乳品',price:169,unit:'1857ml／瓶',page:38},
 {id:'px020',name:'義美益生菌優酪乳',category:'乳品',price:119,unit:'1700ml／瓶',page:38},
 {id:'px021',name:'一匙靈洗衣粉',category:'清潔',price:99,unit:'1.6–1.7kg／包',page:44},
 {id:'px022',name:'妙管家洗衣粉',category:'清潔',price:129,unit:'4.5kg／包',page:44},
 {id:'px023',name:'加倍潔洗衣粉',category:'清潔',price:149,unit:'4.5kg／包',page:44},
 {id:'px024',name:'超能洗衣精補充包',category:'清潔',price:89,unit:'1000g／包',page:44},
 {id:'px025',name:'白帥帥洗衣粉補充包',category:'清潔',price:59,unit:'1650g／包',page:44},
 {id:'px026',name:'水晶肥皂洗衣液',category:'清潔',price:169,unit:'1600g／包',page:44},
 {id:'px027',name:'ARIEL抗菌洗衣精',category:'清潔',price:119,unit:'800g／瓶',page:44},
 {id:'px028',name:'一滴淨親膚洗手乳',category:'清潔',price:139,unit:'500ml／瓶',page:44},
 {id:'px029',name:'柔情抽取式衛生紙',category:'紙品',price:79,unit:'100抽 × 8包',page:46},
 {id:'px030',name:'情人抽取式衛生紙',category:'紙品',price:99,unit:'110抽 × 10包',page:46},
 {id:'px031',name:'唯潔雅抽取式衛生紙',category:'紙品',price:125,unit:'140抽 × 10包',page:46},
 {id:'px032',name:'五月花抽取式衛生紙',category:'紙品',price:145,unit:'110抽 × 10包',page:46},
 {id:'px033',name:'五月花廚房紙巾',category:'紙品',price:115,unit:'130抽 × 6捲',page:46},
 {id:'px034',name:'春風便抽式面紙',category:'紙品',price:105,unit:'120抽 × 10包',page:46},
 {id:'px035',name:'乖乖濕式巾',category:'日用',price:29,unit:'88抽／包',page:46},
 {id:'px036',name:'日光生活陶瓷削皮刀',category:'日用',price:99,unit:'1個',page:46}
];
const DEFAULT_STORAGE='life_decision_catalogue_v1';
const SESSION_STORAGE='life_decision_session_v1';
const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number.isInteger(+n)?String(+n):(+n).toFixed(1);
const money=n=>'NT$ '+Number(n||0).toLocaleString('zh-TW',{minimumFractionDigits:Number.isInteger(n)?0:1,maximumFractionDigits:1});
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b};
const round10=n=>Math.ceil(n/10)*10;
const finite=n=>typeof n==='number' && Number.isFinite(n);
const CAT_FAMILIES=['食品','飲料','清潔','紙品'];
const LEVELS={easy:{name:'簡單任務',points:10},medium:{name:'進階任務',points:15},hard:{name:'困難任務',points:20}};
function copyProducts(a){return JSON.parse(JSON.stringify(a))}
function validateProduct(p){return p&&typeof p.name==='string'&&p.name.trim().length>0&&p.name.length<100&&CATEGORIES.includes(p.category)&&Number.isFinite(Number(p.price))&&Number(p.price)>0&&Number(p.price)<=99999&&typeof p.id==='string'&&p.id.length<100}
function loadProducts(){try{const raw=JSON.parse(localStorage.getItem(DEFAULT_STORAGE));if(Array.isArray(raw)&&raw.length>=5&&raw.every(validateProduct)&&new Set(raw.map(x=>x.id)).size===raw.length)return raw.map(cleanProduct)}catch(e){}return copyProducts(INITIAL_PRODUCTS)}
function cleanProduct(p){return {id:String(p.id),name:String(p.name).trim(),category:p.category,price:Math.round(Number(p.price)*2)/2,unit:String(p.unit||'1件').slice(0,60),page:(String(p.page||'自訂')).slice(0,15)}}
let products=loadProducts();
let state={mode:'teams',level:'easy',rounds:10,round:1,scores:{left:0,right:0},turn:0,task:null,cart:{},answered:false,revealed:false,history:[],finished:false};
let stagedProducts=[];let toastTimer=null;
function itemById(id){return products.find(p=>p.id===id)}
function getFamily(item){return FAMILY[item.category]||'食品'}
function uniqueSample(a,n){return shuffle(a).slice(0,n)}
function getAllowedPool(){return products.filter(validateProduct)}
function shelfForHard(all){let chosen=[];for(const group of CAT_FAMILIES){const grp=all.filter(p=>getFamily(p)===group);if(grp.length<3)return null;chosen.push(...uniqueSample(grp,3))}return shuffle(chosen)}
function createTask(){
 const all=getAllowedPool();const level=state.level;let shelf=[],type='exact',requirements=[],budget=0,title='',description='',goal='',event=null;
 if(all.length<6)throw Error('題庫至少需要6件商品，請在「編輯商品與價格」新增。');
 if(level==='hard')shelf=shelfForHard(all);
 if(!shelf || !shelf.length){shelf=uniqueSample(all,level==='easy'?6:level==='medium'?9:12);if(shelf.length<6)throw Error('可出題商品不足。');}
 if(level==='hard'&&shelfForHard(all)){
   type='family';title='家庭採購計畫';description='請從四種商品類別各選1件，且不可超出預算。不同商品有不同價格，請思考怎麼組合。';goal='每類別各1件';
   const minCost=CAT_FAMILIES.reduce((sum,f)=>sum+Math.min(...shelf.filter(p=>getFamily(p)===f).map(p=>p.price)),0);
   const gaps=CAT_FAMILIES.map(f=>{const prices=shelf.filter(p=>getFamily(p)===f).map(p=>p.price).sort((a,b)=>a-b);return prices[1]-prices[0]});
   budget=round10(minCost+Math.max(...gaps)+pick([40,50,60,80]));
 }else{
   const n=level==='easy'?2:level==='medium'?3:4;
   const reqProducts=uniqueSample(shelf,n);
   requirements=reqProducts.map((p,i)=>({id:p.id,qty:(level!=='easy'&&i===0)?2:1}));
   const total=requirements.reduce((s,r)=>s+itemById(r.id).price*r.qty,0);
   const extras=shelf.filter(p=>!requirements.some(r=>r.id===p.id));
   const maxExtra=extras.length?Math.max(...extras.map(p=>p.price)):40;
   budget=round10(total+maxExtra+pick([30,40,50,60]));
   if(level==='easy') {title='採購清單核對';description='依照清單找出2種商品，各買1件，計算付款總金額與找零。';}
   else if(level==='medium'){title='多件採購計算';description='依照清單購物，注意其中一種商品需要買2件。請算出總金額與找零。';}
   else {title='進階採購組合';description='依照清單購物，注意數量與總預算。請先逐項計算，再核對找零。';}
   goal=`指定 ${requirements.length} 種商品`;
 }
 return {id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),level,mode:state.mode,type,shelf:shelf.map(p=>p.id),requirements,budget,title,description,goal,event,eventDone:false,solved:false,recorded:false,skipped:false,createdAt:new Date().toLocaleString('zh-TW')};
}
function showToast(message){const node=$('#toast');node.textContent=message;node.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove('show'),2600)}
function persist(){try{localStorage.setItem(SESSION_STORAGE,JSON.stringify(state))}catch(e){}}
function restore(){try{const s=JSON.parse(localStorage.getItem(SESSION_STORAGE));if(!s||!s.task||!['teams','coop'].includes(s.mode)||!LEVELS[s.level])return false;
 if(!Array.isArray(s.task.shelf)||!s.task.shelf.every(id=>!!itemById(id))||!Array.isArray(s.history))return false;
 state={...state,...s};state.scores={left:Number(s.scores?.left)||0,right:Number(s.scores?.right)||0};state.cart=s.cart||{};return true;
 }catch(e){return false}}
function cartCount(cart=state.cart){return Object.values(cart).reduce((s,q)=>s+(+q||0),0)}
function cartTotal(cart=state.cart){return Math.round(Object.entries(cart).reduce((sum,[id,q])=>sum+(itemById(id)?.price||0)*q,0)*2)/2}
function changeDue(cart=state.cart){return Math.round((state.task.budget-cartTotal(cart))*2)/2}
function categoryCartCounts(cart=state.cart){const result={食品:0,飲料:0,清潔:0,紙品:0};Object.entries(cart).forEach(([id,q])=>{const p=itemById(id);if(p)result[getFamily(p)]+=Number(q)});return result}
function checkShopping(cart=state.cart){const task=state.task;
 if(task.type==='exact'){
   const ideal=Object.fromEntries(task.requirements.map(r=>[r.id,r.qty]));
   return Object.keys({...ideal,...cart}).every(id=>(Number(cart[id]||0)===Number(ideal[id]||0)));
 }
 const counts=categoryCartCounts(cart);
 return CAT_FAMILIES.every(f=>counts[f]===1)&&cartCount(cart)===4&&cartTotal(cart)<=task.budget&&!Object.keys(cart).some(id=>task.event?.kind==='unavailable'&&id===task.event.productId);
}
function sourceLabel(p){const txt=String(p.page||'自訂');return /^\d+$/.test(txt)?`DM 第${txt}頁`:'教師自訂'}
function render(){
 const task=state.task; if(!task)return;
 $$('#modeChoices .choice').forEach(b=>b.classList.toggle('active',b.dataset.mode===state.mode));
 $$('#levelChoices .choice').forEach(b=>b.classList.toggle('active',b.dataset.level===state.level));
 $('#roundCount').value=String(state.rounds);
 $('#levelSummary').textContent=state.level==='easy'?'從6件商品中選指定2件，練習金額加總與找零。':state.level==='medium'?'從9件商品中買指定3種，其中一種買2件。':'從12件商品中每類選1件，達到採購目標且不超支。';
 $('#roundIndicator').innerHTML=`${String(state.round).padStart(2,'0')} <small>/ ${state.rounds}</small>`;
 $('#levelIndicator').textContent=LEVELS[state.level].name;
 const coop=state.mode==='coop'; const teamName=state.turn%2?'橘隊':'藍隊';
 $('#leftScoreName').textContent=coop?'全體合作 TEAM':'藍隊 BLUE';
 $('#rightScoreName').textContent=coop?'電腦老師 TEACHER':'橘隊 ORANGE';
 $('#scoreVs').textContent=coop?'挑戰':'VS';
 $('#leftScore').textContent=state.scores.left;$('#rightScore').textContent=state.scores.right;
 $('#turnTitle').textContent=coop?'本題作答':'本題作答';
 $('#turnIndicator').textContent=state.finished?'已完成':coop?'全體合作':teamName;
 $('#taskName').textContent=state.finished?'本次活動完成':task.title;
 $('#taskDescription').textContent=state.finished?'你可以查看紀錄、匯出成績，或重設開始新的活動。':task.description;
 $('#rewardChip').textContent=`答對 +${LEVELS[state.level].points} 分`;
 $('#budgetText').textContent=money(task.budget);
 $('#taskKind').textContent=task.type==='family'?'四類任務':'指定商品';
 $('#eventStatus').textContent=task.event?task.event.kind==='unavailable'?'部分缺貨':'追加需求':'正常供貨';
 if(task.type==='exact')$('#requirementList').innerHTML=task.requirements.map(r=>`<span class="req">${escapeHTML(itemById(r.id)?.name||'已刪除')} × ${r.qty}</span>`).join('');
 else $('#requirementList').innerHTML=CAT_FAMILIES.map(c=>`<span class="req">${c} × 1件</span>`).join('')+'<span class="req">不得超過預算</span>';
 $('#eventBanner').hidden=!task.event;
 if(task.event){let t=task.event.kind==='extra'?`模擬情境｜臨時追加：還需要 ${itemById(task.event.productId)?.name||'指定商品'} 1件，請重新計算總價與找零。`:`模擬情境｜${itemById(task.event.productId)?.name||'某商品'} 暫時缺貨，請改選其他同類商品，預算不變。`;
  $('#eventBanner').textContent=t;}
 $('#productCount').textContent=`${task.shelf.length} 件可選`;
 $('#productGrid').innerHTML=task.shelf.map(id=>{const p=itemById(id);if(!p)return '';const un=task.event?.kind==='unavailable'&&task.event.productId===id;const fam=getFamily(p);return `<article class="product-card${un?' unavailable':''}"><div class="product-top"><div class="product-icon" aria-hidden="true">${EMOJI[p.category]||'🛒'}</div><span class="product-cat">${escapeHTML(p.category)}</span></div><div class="product-name">${escapeHTML(p.name)}${un?'（缺貨）':''}</div><div class="product-spec">${escapeHTML(p.unit||'1件')}</div><div class="source">${escapeHTML(sourceLabel(p))}</div><div class="product-foot"><div class="price"><small>$</small> ${num(p.price)}</div><button class="add-btn" type="button" data-add="${escapeHTML(id)}" ${un||state.answered||state.finished?'disabled':''}>＋ 加入</button></div></article>`}).join('');
 renderBasket();$('#eventBtn').disabled=task.eventDone||state.answered||state.finished;
 $('#hintBtn').disabled=state.finished;
 $('#checkBtn').disabled=state.answered||state.finished;
 $('#nextBtn').textContent=state.round===state.rounds?'完成活動 ✓':'下一題 →';
 $('#nextBtn').disabled=state.finished;
 $('#skipBtn').disabled=state.answered||state.finished;
 $('#revealBtn').disabled=state.finished;
 $('#clearCartBtn').disabled=state.answered||state.finished;
 $('#totalInput').disabled=state.answered||state.finished;
 $('#changeInput').disabled=state.answered||state.finished;
 persist();
}
function renderBasket(){const ids=Object.keys(state.cart).filter(id=>Number(state.cart[id])>0&&itemById(id));
 $('#basketList').innerHTML=ids.length?ids.map(id=>{const p=itemById(id);const q=state.cart[id];return `<div class="cart-row"><div class="cart-row-name"><strong>${escapeHTML(p.name)}</strong><small>${num(p.price)}元／件</small></div><div class="qty"><button type="button" aria-label="減少${escapeHTML(p.name)}" data-qty="${escapeHTML(id)}" data-qchange="-1" ${state.answered||state.finished?'disabled':''}>−</button><strong>${q}</strong><button type="button" aria-label="增加${escapeHTML(p.name)}" data-qty="${escapeHTML(id)}" data-qchange="1" ${state.answered||state.finished?'disabled':''}>＋</button></div></div>`}).join(''):'<p class="empty-cart">購物車尚未加入商品</p>';
 $('#cartCount').textContent=`${cartCount()} 件`;
}
function addProduct(id,delta){if(state.answered||state.finished)return;const task=state.task;if(!task.shelf.includes(id))return;if(task.event?.kind==='unavailable'&&task.event.productId===id)return;
 const next=Math.min(10,Math.max(0,(Number(state.cart[id])||0)+delta));if(next)state.cart[id]=next;else delete state.cart[id];$('#resultBox').hidden=true;render();}
function checkAnswer(){if(state.answered||state.finished)return;
 const totalEntered=Number($('#totalInput').value),changeEntered=Number($('#changeInput').value);
 if($('#totalInput').value.trim()===''||$('#changeInput').value.trim()===''||!finite(totalEntered)||!finite(changeEntered)){showToast('請先填寫總金額與找零金額。');return;}
 const correctCart=checkShopping(),sum=cartTotal(),change=changeDue();
 const mathOkay=Math.abs(totalEntered-sum)<.001&&Math.abs(changeEntered-change)<.001&&sum<=state.task.budget;
 const res=$('#resultBox');res.hidden=false;res.classList.toggle('ok',correctCart&&mathOkay);
 if(correctCart&&mathOkay){const gain=LEVELS[state.level].points;const who=state.mode==='coop'?'left':state.turn%2?'right':'left';state.scores[who]+=gain;state.answered=true;state.task.solved=true;
   res.innerHTML=`<strong>✓ 採購及計算都正確！</strong><div>商品合計 ${money(sum)}，${money(state.task.budget)} 找零 ${money(change)}。本隊獲得 ${gain} 分。</div>`;recordTask('正確',gain);showToast(`答對！獲得 ${gain} 分`);
 }else{let tips=[];if(!correctCart)tips.push('購物商品或件數尚未符合任務要求。');if(!mathOkay)tips.push('請再核對乘法、加總或找零。');if(sum>state.task.budget)tips.push('目前購物車超過預算，請調整。');
   res.innerHTML=`<strong>還差一點，請再試一次</strong><ul>${tips.map(t=>`<li>${escapeHTML(t)}</li>`).join('')}</ul>`;
 }
 render();}
function recordTask(result,points){if(state.task.recorded)return;state.task.recorded=true;
 state.history.push({round:state.round,mode:state.mode,level:state.level,title:state.task.title,team:state.mode==='coop'?'團體':state.turn%2?'橘隊':'藍隊',result,points,amount:cartTotal(),budget:state.task.budget,when:new Date().toLocaleString('zh-TW')});
}
function makeEvent(){const t=state.task;if(t.eventDone||state.answered||state.finished)return;
 if(t.type==='exact'){
  const choices=t.shelf.map(itemById).filter(p=>p&&!t.requirements.some(r=>r.id===p.id)&&p.price<=t.budget-t.requirements.reduce((s,r)=>s+itemById(r.id).price*r.qty,0));
  if(!choices.length){showToast('此題無法安全追加需求，換下一題即可。');return;}
  const extra=pick(choices);t.requirements.push({id:extra.id,qty:1});t.event={kind:'extra',productId:extra.id};
 }else{
  const candidates=t.shelf.map(itemById).filter(Boolean);
  // Removing one item never makes the task impossible: each family has 3 choices and the budget reserves the next-cheapest gap.
  const unavailable=pick(candidates);t.event={kind:'unavailable',productId:unavailable.id};if(state.cart[unavailable.id]){delete state.cart[unavailable.id];showToast('原本選的商品缺貨了，已從購物車移除。');}
 }
 t.eventDone=true;$('#resultBox').hidden=true;render();}
function hint(){const t=state.task;let text='';if(t.type==='exact'){const first=t.requirements[0];const p=itemById(first.id);text=`提示：先找「${p.name}」，單價 ${money(p.price)}；如果要買 ${first.qty} 件，請先用單價 × 件數。再逐項相加。`;}else{text='提示：先把食品、飲料、清潔、紙品四類分開；各挑1件，先從價格較低的選項開始，再核對預算。';}
 const res=$('#resultBox');res.hidden=false;res.classList.remove('ok');res.textContent=text;showToast('提示已顯示，沒有扣分。');}
function reveal(){const t=state.task;let proposed={};if(t.type==='exact'){for(const r of t.requirements)proposed[r.id]=r.qty;}else{
  CAT_FAMILIES.forEach(f=>{const arr=t.shelf.map(itemById).filter(p=>p&&getFamily(p)===f&&!(t.event?.kind==='unavailable'&&p.id===t.event.productId));const best=arr.sort((a,b)=>a.price-b.price)[0];if(best)proposed[best.id]=1;});
 }
 const sum=cartTotal(proposed);const change=t.budget-sum;
 const rows=Object.entries(proposed).map(([id,q])=>`${escapeHTML(itemById(id)?.name||'商品')} × ${q} = ${money((itemById(id)?.price||0)*q)}`).join('<br>');
 const res=$('#resultBox');res.hidden=false;res.classList.add('ok');res.innerHTML=`<strong>參考解答（老師公布）</strong><div style="margin-top:7px">${rows}</div><div style="margin-top:7px"><b>總價 ${money(sum)}｜找零 ${money(change)}</b></div>${t.type==='family'?'<small>此為一組符合條件的參考解；其他組合也可能正確。</small>':''}`;
 t.revealed=true;persist();}
function skipTask(){if(state.answered||state.finished)return;const yes=confirm(state.mode==='coop'?'確定略過？電腦老師將加5分。':'確定略過這題並繼續下一題？');if(!yes)return;
 if(state.mode==='coop')state.scores.right+=5;
 state.task.skipped=true;state.answered=true;recordTask('略過',0);render();showToast('本題已略過，可按下一題。');}
function nextRound(){if(state.finished)return;if(!state.task.recorded)recordTask(state.answered?'已完成':'未作答',0);
 if(state.round>=state.rounds){state.finished=true;render();openHistory();showToast('活動已完成，可以匯出團體紀錄。');return;}
 state.round++;state.turn++;state.answered=false;state.revealed=false;state.cart={};
 $('#totalInput').value='';$('#changeInput').value='';$('#resultBox').hidden=true;
 try{state.task=createTask()}catch(e){showToast(e.message);state.round--;return;}render();window.scrollTo({top:0,behavior:'smooth'});
}
function resetSession(message='確定重新開始嗎？目前團體計分與紀錄將清除。',force=false){
 if(!force&&state.history.length&&!confirm(message))return;
 state.round=1;state.turn=0;state.scores={left:0,right:0};state.cart={};state.answered=false;state.revealed=false;state.history=[];state.finished=false;
 try{state.task=createTask()}catch(e){showToast(e.message);return;}
 $('#totalInput').value='';$('#changeInput').value='';$('#resultBox').hidden=true;render();showToast('已建立新的活動。');
}
function changeSetting(type,value){if(state[type]===value)return;const old=state[type];state[type]=value;
 if(type==='level'&&value==='hard'&&!shelfForHard(getAllowedPool())){state[type]=old;showToast('困難模式需要食品、飲料、清潔、紙品各至少3項商品。');return;}
 if(state.history.length&&!confirm('更改模式／難度將重新開始並清除本次計分，確定嗎？')){state[type]=old;render();return;}
 resetSession(undefined,true);}
function scoreManual(side,delta){state.scores[side]=Math.max(0,state.scores[side]+delta);render();}
function makeCSV(){const lines=[['題號','模式','難度','任務','作答組別','結果','獲得分數','採購金額','預算','時間'],...state.history.map(h=>[h.round,h.mode==='coop'?'合作':'雙隊',LEVELS[h.level]?.name||h.level,h.title,h.team,h.result,h.points,h.amount,h.budget,h.when])];
 const csv='\uFEFF'+lines.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');downloadFile('living_decision_scores.csv',csv,'text/csv;charset=utf-8');}
function downloadFile(name,body,type){const blob=new Blob([body],{type});const href=URL.createObjectURL(blob);const a=document.createElement('a');a.href=href;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),5000);}
function openDialog(id){$('#overlay').hidden=false;$(id).hidden=false; if(id==='#productDialog')renderProductEditor();if(id==='#historyDialog')renderHistory();}
function closeDialogs(){['#overlay','#productDialog','#historyDialog'].forEach(id=>$(id).hidden=true)}
function renderHistory(){const h=state.history;const leader=state.scores.left>state.scores.right?state.mode==='coop'?'全體合作分數較高':'藍隊領先':state.scores.left<state.scores.right?state.mode==='coop'?'電腦老師分數較高':'橘隊領先':'目前平手';
 $('#historyContent').innerHTML=`<div style="background:#edf5f4;border-radius:8px;padding:15px;margin:15px 0"><strong>目前得分：${state.scores.left} : ${state.scores.right}</strong><div style="margin-top:5px;font-size:12px">${leader} · 已紀錄 ${h.length} 題</div></div>`+(h.length?h.map(r=>`<div class="history-row"><strong>第${r.round}題</strong><span>${escapeHTML(r.title)} · ${escapeHTML(r.team)}</span><strong>${escapeHTML(r.result)}　+${r.points}</strong></div>`).join(''):'<p style="font-size:13px;color:#789">尚無已完成的任務。</p>');}
function renderProductEditor(){stagedProducts=copyProducts(products);updateRows();}
function updateRows(){const tbody=$('#productEditRows');tbody.innerHTML=stagedProducts.map((p,i)=>`<tr data-i="${i}"><td><input aria-label="商品名稱" data-field="name" value="${escapeHTML(p.name)}"></td><td><select aria-label="類別" data-field="category">${CATEGORIES.map(c=>`<option value="${c}"${p.category===c?' selected':''}>${c}</option>`).join('')}</select></td><td><input aria-label="價格" data-field="price" type="number" min="0.5" step="0.5" value="${num(p.price)}"></td><td><input aria-label="規格" data-field="unit" value="${escapeHTML(p.unit)}"></td><td><input aria-label="來源頁" data-field="page" value="${escapeHTML(p.page)}"></td><td><button type="button" data-remove="${i}" class="del" aria-label="刪除商品">✕</button></td></tr>`).join('');$('#editCount').textContent=`${stagedProducts.length} 件商品`;}
function collectEdit(){ $$('#productEditRows tr').forEach((tr)=>{let i=Number(tr.dataset.i);if(!stagedProducts[i])return;tr.querySelectorAll('[data-field]').forEach(el=>{let field=el.dataset.field;stagedProducts[i][field]=field==='price'?Number(el.value):el.value;});});}
function saveEdits(){collectEdit();if(stagedProducts.length<6||!stagedProducts.every(validateProduct)){showToast('請至少保留6件商品，並確認名稱、類別及正確價格。');return;}
 if(state.level==='hard'&&!shelfForHard(stagedProducts)){showToast('目前是困難模式：食品、飲料、清潔、紙品各需至少3件，請補足後儲存。');return;}
 products=stagedProducts.map(cleanProduct);try{localStorage.setItem(DEFAULT_STORAGE,JSON.stringify(products))}catch(e){showToast('瀏覽器儲存空間不足。');}
 closeDialogs();resetSession(undefined,true);showToast('題庫已儲存，已更新新的出題內容。');}
function init(){if(!restore())state.task=createTask();
 // settings: buttons are separate from the playing surface
 $$('#modeChoices .choice').forEach(btn=>btn.addEventListener('click',()=>changeSetting('mode',btn.dataset.mode)));
 $$('#levelChoices .choice').forEach(btn=>btn.addEventListener('click',()=>changeSetting('level',btn.dataset.level)));
 $('#roundCount').addEventListener('change',e=>changeSetting('rounds',Number(e.target.value)));
 $('#productGrid').addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(b)addProduct(b.dataset.add,1)});
 $('#basketList').addEventListener('click',e=>{const b=e.target.closest('[data-qty]');if(b)addProduct(b.dataset.qty,Number(b.dataset.qchange))});
 $('#clearCartBtn').addEventListener('click',()=>{state.cart={};$('#resultBox').hidden=true;render()});
 $('#checkBtn').addEventListener('click',checkAnswer);$('#hintBtn').addEventListener('click',hint);$('#eventBtn').addEventListener('click',makeEvent);$('#revealBtn').addEventListener('click',reveal);$('#skipBtn').addEventListener('click',skipTask);$('#nextBtn').addEventListener('click',nextRound);
 $('#resetBtn').addEventListener('click',()=>resetSession());
 $$('.score-step button').forEach(b=>b.addEventListener('click',()=>scoreManual(b.dataset.score,Number(b.dataset.delta))));
 $('#projectorBtn').addEventListener('click',()=>{const active=document.body.classList.toggle('projector');$('#projectorBtn').textContent=active?'⛶ 退出投影':'⛶ 投影模式';if(active&&document.documentElement.requestFullscreen){document.documentElement.requestFullscreen().catch(()=>{});}else if(!active&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});});
 $('#mobileMenu').addEventListener('click',()=>{$('#sidebar').classList.add('open');$('#overlay').hidden=false;});
 $('#overlay').addEventListener('click',()=>{$('#sidebar').classList.remove('open');closeDialogs()});
 $$('.close-dialog').forEach(b=>b.addEventListener('click',closeDialogs));
 $('#editProductsBtn').addEventListener('click',()=>{ $('#sidebar').classList.remove('open');openDialog('#productDialog')});
 $('#historyBtn').addEventListener('click',()=>{$('#sidebar').classList.remove('open');openDialog('#historyDialog')});
 $('#exportBtn').addEventListener('click',()=>{makeCSV();showToast('已匯出活動紀錄 CSV。')});
 $('#addProductBtn').addEventListener('click',()=>{collectEdit();stagedProducts.push({id:'local'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:'新商品',category:'食品',price:50,unit:'1件',page:'自訂'});updateRows();$('#productEditRows').lastElementChild?.scrollIntoView({block:'nearest'});});
 $('#productEditRows').addEventListener('click',e=>{const b=e.target.closest('[data-remove]');if(!b)return;collectEdit();stagedProducts.splice(Number(b.dataset.remove),1);updateRows()});
 $('#saveProductsBtn').addEventListener('click',saveEdits);
 $('#restoreProductsBtn').addEventListener('click',()=>{if(confirm('確定將編輯中的題庫恢復為內建 DM 商品嗎？尚未儲存的修改會消失。')){stagedProducts=copyProducts(INITIAL_PRODUCTS);updateRows()}});
 $('#downloadProductsBtn').addEventListener('click',()=>{collectEdit();downloadFile('living_decision_catalogue.json',JSON.stringify(stagedProducts,null,2),'application/json;charset=utf-8')});
 $('#uploadProductsBtn').addEventListener('click',()=>$('#uploadProductsInput').click());
 $('#uploadProductsInput').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{const incoming=JSON.parse(await file.text());if(!Array.isArray(incoming)||incoming.length<6||incoming.length>300||!incoming.every(validateProduct)||new Set(incoming.map(p=>p.id)).size!==incoming.length)throw Error('檔案格式不正確或商品少於6項。');stagedProducts=incoming.map(cleanProduct);updateRows();showToast('題庫已匯入，請按「儲存題庫變更」套用。');}catch(err){showToast('匯入失敗：'+err.message)}e.target.value='';});
 window.addEventListener('keydown',e=>{if(e.key==='Escape'){$('#sidebar').classList.remove('open');closeDialogs();}});
 render();}
init();
