'use strict';
/* 生活決策室 2.0；DM 價格以人工建立並可修改，非即時市場價格。 */
const SEED=window.LIFE_DECISION_SEED||{sources:{},products:[]};
const LEVELS=[
 {key:'newbie',name:'新手',min:1,max:2,cap:100,reward:10,shelf:5,kind:'exact'},
 {key:'basic',name:'初級',min:3,max:4,cap:300,reward:15,shelf:8,kind:'exact'},
 {key:'middle',name:'中級',min:4,max:5,cap:500,reward:20,shelf:10,kind:'exact'},
 {key:'upper',name:'中高級',min:5,max:6,cap:800,reward:25,shelf:12,kind:'category'},
 {key:'master',name:'高手等級',min:6,max:8,cap:1000,reward:30,shelf:16,kind:'category'}
];
const CATS=['食品','蔬果','飲料','乳品','清潔','紙品','日用品'];
const ICONS={食品:'🍞',蔬果:'🥦',飲料:'🥤',乳品:'🥛',清潔:'🧴',紙品:'🧻',日用品:'🛍️'};
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const cur=v=>`NT$ ${Number(v||0).toLocaleString('zh-TW',{maximumFractionDigits:1})}`;
const moneySame=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<0.011;
const shuffle=arr=>{let a=[...arr];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const sample=(arr,n)=>shuffle(arr).slice(0,n), pick=arr=>arr[Math.floor(Math.random()*arr.length)];
const genId=()=>globalThis.crypto?.randomUUID?.()||'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
let db=null, PRODUCTS=[],SOURCES=[],selectedSources=new Set();
let state={level:'newbie',mode:'teams',limit:10,round:1,scores:{left:0,right:0},turn:0,task:null,cart:[],answered:false,revealed:false,history:[],ended:false};
let editId=null,productsPage=0,selectedPdfSource=null,pdfDoc=null,pdfPage=1,pdfImage=null,drawSelection=null,pdfLoading=false;
let toastTimer=0,loadTimer=0;
function notify(msg){const t=$('#toast');t.textContent=msg;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),3700)}
function openDB(){return new Promise((res,rej)=>{const r=indexedDB.open('life_decision_dm_v2',1);r.onupgradeneeded=()=>{let d=r.result;if(!d.objectStoreNames.contains('products'))d.createObjectStore('products',{keyPath:'id'});if(!d.objectStoreNames.contains('documents'))d.createObjectStore('documents',{keyPath:'id'});if(!d.objectStoreNames.contains('settings'))d.createObjectStore('settings',{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function store(mode,name,action){return new Promise((res,rej)=>{const tx=db.transaction(name,mode),st=tx.objectStore(name),req=action(st);req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)})}
function readAll(name){return store('readonly',name,st=>st.getAll())}function getOne(name,key){return store('readonly',name,st=>st.get(key))}function putOne(name,obj){return store('readwrite',name,st=>st.put(obj))}function delOne(name,key){return store('readwrite',name,st=>st.delete(key))}
function safeLS(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}
function saveSettings(){localStorage.setItem('ld_sources_v2',JSON.stringify([...selectedSources]));}
function saveSession(){try{localStorage.setItem('ld_session_v2',JSON.stringify(state))}catch{}}
async function initialize(){try{
 db=await openDB();const seedFlag=await getOne('settings','seeded');
 if(!seedFlag){for(const s of Object.keys(SEED.sources))await putOne('documents',{id:s,...SEED.sources[s],kind:'builtin',addedAt:'2026-11-04',blob:null});for(const p of SEED.products)await putOne('products',p);await putOne('settings',{id:'seeded',version:2})}
 await reloadData();
 let savedSources=safeLS('ld_sources_v2'); selectedSources=new Set(Array.isArray(savedSources)?savedSources.filter(id=>SOURCES.some(s=>s.id===id)):SOURCES.map(s=>s.id));
 if(!selectedSources.size)selectedSources=new Set(SOURCES.map(s=>s.id));
 const saved=safeLS('ld_session_v2');if(saved&&saved.task&&LEVELS.some(x=>x.key===saved.level)&&['teams','coop'].includes(saved.mode)&&Array.isArray(saved.history)){
  state={...state,...saved};state.cart=Array.isArray(saved.cart)?saved.cart:[];if(!state.task.shelf.every(id=>PRODUCTS.some(p=>p.id===id))){state.task=null}
 }
 buildLevels();buildCategoryOptions();renderSourceChips();wire();
 $('#roundLimit').value=state.limit;if(!state.task)createRound();render();
 }catch(err){console.error(err);$('#missionTitle').textContent='初始化失敗';$('#missionDesc').textContent=`瀏覽器資料庫無法使用：${err.message}。請檢查是否使用無痕模式或停用儲存空間。`}}
async function reloadData(){PRODUCTS=(await readAll('products')).filter(p=>p.enabled!==false).sort((a,b)=>a.name.localeCompare(b.name,'zh-Hant'));SOURCES=await readAll('documents');}
function level(){return LEVELS.find(x=>x.key===state.level)||LEVELS[0]}
function productsForRound(){return PRODUCTS.filter(p=>selectedSources.has(p.sourceId)&&p.enabled!==false&&Number.isFinite(+p.price)&&+p.price>0)}
function createTask(){const lev=level(),candidates=productsForRound().filter(p=>p.price<=lev.cap).sort((a,b)=>a.price-b.price);const minPossible=candidates.slice(0,lev.min).reduce((s,p)=>s+p.price,0);
 if(candidates.length<lev.min||minPossible>lev.cap){return null}
 const feasibleSizes=[];for(let n=lev.min;n<=lev.max;n++){if(candidates.slice(0,n).reduce((s,p)=>s+p.price,0)<=lev.cap)feasibleSizes.push(n)}
 if(!feasibleSizes.length)return null;
 const n=pick(feasibleSizes);let targets=[];
 for(let attempt=0;attempt<350;attempt++){
  // Mix low priced items, occasional premium item while keeping budget feasible
  let set=sample(candidates.slice(0,Math.min(candidates.length,Math.max(12,n*6))),n);if(set.length===n && set.reduce((s,p)=>s+p.price,0)<=lev.cap){targets=set;break}
 }
 if(!targets.length){targets=candidates.slice(0,n)}
 const ids=new Set(targets.map(p=>p.id));const decoyCount=Math.max(3,lev.shelf-n);
 let extras=sample(candidates.filter(p=>!ids.has(p.id)),decoyCount);
 if(lev.kind==='category'){
  // Increase alternate choices in categories already required
  const selectedCats=new Set(targets.map(p=>p.category));const flex=candidates.filter(p=>!ids.has(p.id)&&selectedCats.has(p.category));extras=sample(flex,Math.min(decoyCount,flex.length));const used=new Set([...ids,...extras.map(p=>p.id)]);extras.push(...sample(candidates.filter(p=>!used.has(p.id)),decoyCount-extras.length));
 }
 const shelf=shuffle([...targets,...extras]);const quota={};targets.forEach(p=>quota[p.category]=(quota[p.category]||0)+1);
 return {id:genId(),kind:lev.kind,goal:n,cap:lev.cap,target:targets.map(p=>p.id),quota,shelf:shelf.map(p=>p.id),event:null,eventDone:false,created:new Date().toLocaleString('zh-TW')};
}
function createRound(){state.task=createTask();state.cart=[];state.answered=false;state.revealed=false;state.ended=false;$('#totalAnswer').value='';$('#changeAnswer').value='';saveSession();}
function beginNew(){state.level=$('.level-item.current')?.dataset.level||state.level;state.mode=$('.choice.selected')?.dataset.mode||state.mode;state.limit=Number($('#roundLimit').value)||10;state.round=1;state.turn=0;state.scores={left:0,right:0};state.history=[];createRound();render();notify('已開始新的採購活動')}
function item(id){return PRODUCTS.find(p=>p.id===id)}
function cartTotal(){return +(state.cart.reduce((s,id)=>s+(item(id)?.price||0),0).toFixed(2))}
function categoryCounts(){const c={};state.cart.forEach(id=>{let p=item(id);if(p)c[p.category]=(c[p.category]||0)+1});return c}
function validateCart(){const t=state.task;if(!t)return {valid:false,message:'尚無可用題目'};if(state.cart.length!==t.goal)return{valid:false,message:`本題需要 ${t.goal} 項不同商品，目前選擇 ${state.cart.length} 項。`};
 if(cartTotal()>t.cap)return{valid:false,message:`超過 ${cur(t.cap)} 的預算上限，請重新調整清單。`};
 if(t.event?.kind==='stock'&&state.cart.includes(t.event.blocked))return{valid:false,message:'購物車仍有缺貨商品，請更換。'};
 if(t.kind==='exact'){
  const miss=t.target.filter(x=>!state.cart.includes(x));if(miss.length)return{valid:false,message:'購買清單尚未買齊指定商品，請核對任務卡。'};
 }else{let counts=categoryCounts();for(let [c,n] of Object.entries(t.quota)){if((counts[c]||0)!==n)return{valid:false,message:`請確認「${c}」需要 ${n} 項，重新檢查購物車。`}}}
 return{valid:true,message:'採購條件符合。'}
}
function render(){const lev=level();$$('.choice').forEach(b=>b.classList.toggle('selected',b.dataset.mode===state.mode));$$('.level-item').forEach(b=>b.classList.toggle('current',b.dataset.level===state.level));$('#roundLimit').value=state.limit;
 $('#roundText').textContent=`${String(state.round).padStart(2,'0')} / ${state.limit}`;$('#levelText').textContent=lev.name;$('#bankStat').textContent=`${PRODUCTS.length} 件 · ${SOURCES.length} 份`;
 const coop=state.mode==='coop';$('#leftLabel').textContent=coop?'團體 TEAM':'藍隊 BLUE';$('#rightLabel').textContent=coop?'電腦老師 TEACHER':'橘隊 ORANGE';$('#versus').textContent=coop?'挑戰':'VS';$('#leftPoints').textContent=state.scores.left;$('#rightPoints').textContent=state.scores.right;
 $('#turnText').textContent=state.ended?'活動結束':coop?'全體合作':state.turn%2?'橘隊':'藍隊';$('#reward').textContent=`答對 +${lev.reward} 分`;
 $('#budget').textContent=cur(lev.cap);$('#itemGoal').textContent=`${lev.min}～${lev.max} 項`;
 $('#sourceLabel').textContent=selectedSources.size===1?(SOURCES.find(s=>selectedSources.has(s.id))?.name||'單一來源').split('｜')[0]:`${selectedSources.size} 份 DM`;
 const t=state.task;
 if(!t){$('#missionTitle').textContent='目前題庫不足以產生題目';$('#missionDesc').textContent=`${lev.name}要求 ${lev.min}～${lev.max} 項不同商品，且總額不可超過 ${cur(lev.cap)}。請在題庫管理啟用更多低價商品或改用其他 DM。`;
  $('#requirements').innerHTML='';$('#eventBanner').hidden=true;$('#shelf').innerHTML='<div class="no-items">尚無可行題目。請到「DM 題庫」選擇其他來源或新增商品。</div>';$('#shelfCount').textContent='0 件可選';$('#cart').innerHTML='';$('#cartCount').textContent='0 項';$('#answerResult').hidden=true;return}
 if(state.ended){$('#missionTitle').textContent='本次活動完成';$('#missionDesc').textContent='已完成所有題目，可匯出團體成績，或開始新的活動。'}
 else{$('#missionTitle').textContent=t.kind==='exact'?'依照清單完成採購':'依照指定類別自由採購';$('#missionDesc').textContent=t.kind==='exact'?'請找到任務清單中的指定商品，每種各買1件。完成後計算總金額與預算餘額。':'每個類別要買指定的項數，每種商品最多選1件；比較價錢並控制在預算內。'}
 $('#requirements').innerHTML=t.kind==='exact'?t.target.map(id=>`<span class="requirement">${esc(item(id)?.name||'已移除')} × 1</span>`).join(''):Object.entries(t.quota).map(([k,n])=>`<span class="requirement">${esc(k)} × ${n} 項</span>`).join('');
 if(t.event?.kind==='stock'){const p=item(t.event.blocked);$('#eventBanner').hidden=false;$('#eventBanner').textContent=`模擬突發事件｜「${p?.name||'商品'}」暫時缺貨！請改用修正後的購物清單完成任務。`}
 else if(t.event?.kind==='swap'){$('#eventBanner').hidden=false;$('#eventBanner').textContent=`模擬突發事件｜購物清單更新！請依目前的任務卡重新檢查商品及預算。`}
 else $('#eventBanner').hidden=true;
 $('#shelfCount').textContent=`${t.shelf.length} 項可選`;
 $('#shelf').innerHTML=t.shelf.map(id=>{let p=item(id);if(!p)return '';const chosen=state.cart.includes(id);const blocked=t.event?.kind==='stock'&&t.event.blocked===id;return `<article class="product ${chosen?'chosen':''} ${blocked?'blocked':''}"><div class="product-image">${p.image?`<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" onerror="this.style.display='none'">`:`<span>${ICONS[p.category]||'🛒'}</span>`}</div><div class="product-body"><span class="cat">${esc(p.category)}</span><b title="${esc(p.name)}">${esc(p.name)}</b><small class="unit">${esc(p.unit||'1件')}</small><small class="source">${esc((SOURCES.find(s=>s.id===p.sourceId)?.name||'自訂').split('｜')[0])} · p.${esc(p.page||'?')}</small>${/換購|均價|會員|需符合|前版題庫/.test(p.note||'')?`<small class="promo-note" title="${esc(p.note)}">※ 特別價格／請核對條件</small>`:''}<div class="product-bottom"><strong>${cur(p.price)}</strong><button data-toggle="${esc(id)}" ${state.answered||state.ended||blocked?'disabled':''}>${blocked?'缺貨':chosen?'✓ 已加入':'＋ 加入'}</button></div></div></article>`}).join('');
 $('#cart').innerHTML=state.cart.length?state.cart.map(id=>{let p=item(id);return `<div class="cart-row"><span>${esc(p?.name||id)}</span><div><b>${cur(p?.price||0)}</b><button data-remove="${esc(id)}" ${state.answered?'disabled':''} aria-label="移除商品">✕</button></div></div>`}).join(''):'<p class="cart-empty">尚未加入商品。請先討論要買哪些物品。</p>';
 $('#cartCount').textContent=`${state.cart.length} 項`;
 $('#checkButton').disabled=state.answered||state.ended;$('#changeBtn').disabled=state.answered||state.ended||t.eventDone;$('#revealBtn').disabled=state.ended;$('#nextBtn').disabled=state.ended;$('#nextBtn').textContent=state.round>=state.limit?'完成本次活動 ✓':'下一題 →';
 $('#answerResult').hidden=!state.answered&&!state.revealed;
 if(state.answered||state.revealed){const valid=validateCart();$('#answerResult').innerHTML=`<b>${state.answered?'本題已完成核對':'教師參考答案'}</b><p>目前購物車：${cur(cartTotal())}；剩餘：${cur(t.cap-cartTotal())}</p>${state.revealed?`<p>參考組合：${t.target.map(id=>esc(item(id)?.name||'')).join('、')}</p>`:''}`}
 renderSourceChips();saveSession();}
function buildLevels(){$('#levels').innerHTML=LEVELS.map(l=>`<button type="button" class="level-item ${l.key===state.level?'current':''}" data-level="${l.key}"><span>${esc(l.name)}</span><b>${l.min}～${l.max} 項</b><small>預算 ≤ ${cur(l.cap)}</small></button>`).join('')}
function buildCategoryOptions(){for(let id of ['#cropCategory','#editCategory'])$(id).innerHTML=CATS.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('')}
function renderSourceChips(){$('#sourceChips').innerHTML=SOURCES.map(s=>`<label class="source-chip"><input type="checkbox" data-source="${esc(s.id)}" ${selectedSources.has(s.id)?'checked':''}><span>${esc(s.name.split('｜')[0])}</span></label>`).join('')}
function toggleCart(id){if(state.answered||!state.task||state.ended)return; if(state.cart.includes(id))state.cart=state.cart.filter(x=>x!==id);else if(state.cart.length<state.task.goal)state.cart.push(id);else{notify(`最多可選 ${state.task.goal} 項，請先移除一項。`);return}$('#answerResult').hidden=true;state.revealed=false;render()}
function setScore(side,delta){state.scores[side]=Math.max(0,state.scores[side]+delta);render()}
function checkAnswer(){if(state.ended||state.answered||!state.task)return;const c=validateCart();const total=cartTotal(),change=state.task.cap-total;const ti=$('#totalAnswer').value,ci=$('#changeAnswer').value;
 if(!c.valid){notify(c.message);$('#answerResult').hidden=false;$('#answerResult').innerHTML=`<b>尚未符合採購條件</b><p>${esc(c.message)}</p>`;return}
 if(ti===''||ci===''){notify('請先輸入總金額及預算剩餘金額。');return}
 if(!moneySame(Number(ti),total)||!moneySame(Number(ci),change)){let a=[];if(!moneySame(Number(ti),total))a.push('總金額');if(!moneySame(Number(ci),change))a.push('剩餘金額');$('#answerResult').hidden=false;$('#answerResult').innerHTML=`<b>再核對一次</b><p>${a.join('、')}尚未算對。可以使用提示並重新作答。</p>`;return}
 state.answered=true;const reward=level().reward;state.scores[state.mode==='coop'?'left':state.turn%2?'right':'left']+=reward;record('完成',reward);render();notify(`採購與計算正確！本隊 +${reward} 分`)
}
function record(result,reward){if(state.task.recorded)return;state.task.recorded=true;state.history.push({time:new Date().toLocaleString('zh-TW'),round:state.round,level:level().name,mode:state.mode,side:state.mode==='coop'?'團體':state.turn%2?'橘隊':'藍隊',result,reward,budget:state.task.cap,selected:state.cart.map(id=>item(id)?.name||id).join(' / '),total:cartTotal()})}
function nextRound(skip=false){if(!state.task)return;if(!state.task.recorded){record(skip?'略過':'未完成',0);if(state.mode==='coop')state.scores.right+=5}
 if(state.round>=state.limit){state.ended=true;state.answered=true;render();notify(`本次活動已完成！團體紀錄 ${state.history.length} 題。`);return}
 state.round++;if(state.mode==='teams')state.turn++;createRound();render()}
function showHint(){if(!state.task)return;const t=state.task;let suggestion=t.kind==='exact'?`先確認購物清單是否有 ${t.goal} 項，每種買1件。`:`先按類別分組，例如：${Object.entries(t.quota).map(([k,n])=>`${k}${n}項`).join('、')}。`;
 notify(`${suggestion} 計算可先從便宜的商品加起，再用預算減去總金額。`)}
function reveal(){const t=state.task;if(!t)return;state.revealed=true;const target=t.target.map(id=>item(id)).filter(Boolean),sum=target.reduce((s,p)=>s+p.price,0);$('#answerResult').hidden=false;$('#answerResult').innerHTML=`<b>教師參考解法</b><p>${target.map(p=>esc(p.name)+`（${cur(p.price)}）`).join(' ＋ ')}</p><p><strong>合計 ${cur(sum)}</strong>；找零 ${cur(t.cap-sum)}。</p><p>使用「公布答案」不會自動加分。若個案有參與，可由治療師手動加分。</p>`;notify('已顯示其中一組可行的參考答案')}
function eventChange(){const t=state.task;if(!t||state.answered||t.eventDone)return;const all=productsForRound().filter(p=>p.price<=t.cap);let event=null;
 if(t.kind==='exact'){
  const replaceAt=Math.floor(Math.random()*t.target.length),oldId=t.target[replaceAt],old=item(oldId);const otherTotal=t.target.reduce((sum,id)=>sum+(id===oldId?0:item(id)?.price||0),0);
  const choices=all.filter(p=>p.category===old.category&&!t.target.includes(p.id)&&!t.shelf.includes(p.id)&&p.price+otherTotal<=t.cap);
  if(choices.length){let fresh=pick(choices);t.target[replaceAt]=fresh.id;t.shelf.push(fresh.id);t.shelf=shuffle(t.shelf);event={kind:'swap',old:oldId,newId:fresh.id}}
 }else{
  // Choose an occupied category with at least 2 alternatives remaining
  let blockable=t.target.filter(id=>{const p=item(id);return t.shelf.some(other=>other!==id&&item(other)?.category===p.category)});
  if(blockable.length){const blocked=pick(blockable);let alternatives=t.shelf.filter(x=>x!==blocked&&!t.target.includes(x)&&item(x)?.category===item(blocked).category).map(item).filter(Boolean);
   // Substitute the target with the lowest-cost available alternative, ensuring continued solvability.
   const rest=t.target.filter(x=>x!==blocked).reduce((s,id)=>s+(item(id)?.price||0),0);
   const feasible=alternatives.filter(p=>p.price+rest<=t.cap).sort((a,b)=>a.price-b.price);
   if(feasible.length){t.target=t.target.map(x=>x===blocked?feasible[0].id:x);event={kind:'stock',blocked}}
  }
 }
 if(!event){notify('這題沒有安全且可行的替換商品，請換下一題。');return}
 t.event=event;t.eventDone=true;state.answered=false;$('#totalAnswer').value='';$('#changeAnswer').value='';render();notify('突發情境已發生，請重新調整購物車')}
function download(name,text,mime){const blob=text instanceof Blob?text:new Blob([text],{type:mime||'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function escapeCSV(x){return '"'+String(x??'').replace(/"/g,'""')+'"'}
function exportScores(){const rows=[['時間','回合','等級','遊戲方式','回答方','結果','得分','預算','商品','總金額'],...state.history.map(r=>[r.time,r.round,r.level,r.mode,r.side,r.result,r.reward,r.budget,r.selected,r.total])];download('living_decision_session.csv','\uFEFF'+rows.map(r=>r.map(escapeCSV).join(',')).join('\r\n'),'text/csv;charset=utf-8');notify('已匯出團體任務紀錄')}
function openBank(tab='sources'){$('#scrim').hidden=false;$('#bank').hidden=false;document.body.classList.add('modal-open');switchTab(tab);renderBank()}
function closeBank(){$('#bank').hidden=true;$('#scrim').hidden=true;document.body.classList.remove('modal-open');$('#itemDialog').hidden=true;render();}
function switchTab(tab){$$('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));$$('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==tab)}
function renderBank(){renderSourceList();renderProductManage();$('#productSourceFilter').innerHTML='<option value="all">全部來源</option>'+SOURCES.map(s=>`<option value="${esc(s.id)}">${esc(s.name.split('｜')[0])}</option>`).join('')}
function renderSourceList(){let c=$('#sourceList');c.innerHTML=SOURCES.map(s=>{let n=PRODUCTS.filter(p=>p.sourceId===s.id).length;return `<article class="source-record"><div class="source-record-icon">${s.kind==='builtin'?'▦':'▤'}</div><div class="source-main"><b>${esc(s.name)}</b><span>${esc(s.fileName||'')} · ${s.pages||'?'} 頁 · <strong>${n} 筆商品</strong></span><small>${s.kind==='builtin'?'已內建核對商品；原始 PDF 不包含在 ZIP。':'PDF 已儲存於此裝置（未雲端同步）。'}</small></div><div class="source-record-actions"><label class="toggle-source"><input type="checkbox" data-source-bank="${esc(s.id)}" ${selectedSources.has(s.id)?'checked':''}><span>用於出題</span></label>${s.kind!=='builtin'?`<button class="btn light small" data-openpdf="${esc(s.id)}">開啟 PDF</button>`:''}</div></article>`}).join('')}
function filteredProducts(){let q=$('#productSearch').value.trim().toLowerCase(),f=$('#productSourceFilter').value;return PRODUCTS.filter(p=>(f==='all'||p.sourceId===f)&&(!q||[p.name,p.category,(SOURCES.find(s=>s.id===p.sourceId)?.name||''),p.unit].join(' ').toLowerCase().includes(q))).sort((a,b)=>a.sourceId.localeCompare(b.sourceId)||a.price-b.price)}
function renderProductManage(){let list=filteredProducts(),total=Math.max(1,Math.ceil(list.length/15));productsPage=Math.max(0,Math.min(total-1,productsPage));let subset=list.slice(productsPage*15,productsPage*15+15);$('#manageProducts').innerHTML=subset.map(p=>`<div class="manage-row"><div class="manage-icon">${p.image?`<img src="${esc(p.image)}" alt="">`:ICONS[p.category]}</div><div><b>${esc(p.name)}</b><small>${esc(SOURCES.find(s=>s.id===p.sourceId)?.name.split('｜')[0]||'自訂')} · PDF p.${esc(p.page)} · ${esc(p.category)}</small></div><strong>${cur(p.price)}</strong><button class="btn light small" data-edit="${esc(p.id)}">編輯</button><button class="btn danger small" data-delete="${esc(p.id)}">刪除</button></div>`).join('')||'<p class="muted">沒有符合條件的商品。</p>';$('#productPageInfo').textContent=`${productsPage+1} / ${total} 頁（共 ${list.length} 件）`}
function openItemEditor(id=null){editId=id;let p=id?item(id):{name:'',price:'',category:'食品',unit:'1件',note:'',page:1,sourceId:SOURCES[0]?.id||'px'};
 $('#itemDialogTitle').textContent=id?'編輯商品':'手動新增商品';$('#editName').value=p.name;$('#editPrice').value=p.price;$('#editCategory').value=p.category;$('#editUnit').value=p.unit||'1件';$('#editPage').value=p.page||1;$('#editNote').value=p.note||'';$('#itemDialog').hidden=false;}
async function saveItem(){const name=$('#editName').value.trim(),price=Number($('#editPrice').value),category=$('#editCategory').value,page=Math.max(1,Number($('#editPage').value)||1);if(!name||!Number.isFinite(price)||price<=0){notify('請輸入商品名稱及正確的單價。');return}
 const old=editId?item(editId):null;const p=old?{...old}:{id:'custom-'+genId(),sourceId:selectedPdfSource?.id||[...selectedSources][0]||'px',image:'',enabled:true};Object.assign(p,{name,price,category,page,unit:$('#editUnit').value.trim()||'1件',note:$('#editNote').value.trim(),verified:true});await putOne('products',p);await reloadData();$('#itemDialog').hidden=true;productsPage=0;renderBank();render();notify('商品已儲存至本機題庫')}
async function deleteItem(id){const p=item(id);if(!p||!confirm(`確認刪除「${p.name}」？刪除後不會再被出題。`))return;await delOne('products',id);await reloadData();renderBank();if(state.task?.shelf.includes(id))createRound();render();notify('已刪除商品')}
function switchSources(id,enabled){if(enabled)selectedSources.add(id);else selectedSources.delete(id);saveSettings();renderSourceList();renderSourceChips();createRound();render();notify('已更新 DM 出題來源，重新產生目前題目')}
async function uploadFile(file){if(!file)return;const type=file.type,ext=file.name.split('.').at(-1).toLowerCase();if(!(type==='application/pdf'||['pdf','png','jpg','jpeg','webp'].includes(ext))){notify('請選擇 PDF、JPG、PNG 或 WEBP 檔案。');return}
 const existing=SOURCES.find(s=>s.fileName===file.name);const id=existing?.id||'dm-'+genId();const doc={...(existing||{}),id,name:existing?.name||file.name.replace(/\.[^.]+$/,''),fileName:file.name,pages:existing?.pages||1,kind:ext==='pdf'?'pdf':'image',addedAt:new Date().toLocaleDateString('zh-TW'),blob:file};
 try{await putOne('documents',doc);await reloadData();selectedSources.add(id);saveSettings();selectedPdfSource=doc;$('#uploadStatus').textContent=`已儲存：${file.name}（${(file.size/1024/1024).toFixed(1)} MB）`;await loadDocument(doc);renderSourceList();renderSourceChips();notify('DM 已儲存在此瀏覽器，請逐項框選並建檔。');}catch(err){console.error(err);notify('DM 儲存或開啟失敗。檔案過大時請檢查瀏覽器可用儲存空間。')}
}
let pdfLibPromise=null;
function loadPdfLib(){if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);if(pdfLibPromise)return pdfLibPromise;pdfLibPromise=new Promise((resolve,reject)=>{let s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';s.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';resolve(window.pdfjsLib)};s.onerror=()=>reject(Error('無法連線載入 PDF 閱讀元件。可改上傳圖片或使用商品 CSV 建檔。'));document.head.appendChild(s)});return pdfLibPromise}
async function loadDocument(doc){selectedPdfSource=doc;pdfDoc=null;pdfImage=null;drawSelection=null;pdfPage=1;$('#pdfWorkspace').hidden=false;$('#pdfDocName').textContent=doc.fileName;$('#selectionHint').textContent='請在圖片中框選商品及價錢。';$('#pageNumber').value=1;
 if(doc.kind==='image') {const url=URL.createObjectURL(doc.blob);pdfImage=new Image();pdfImage.onload=async()=>{URL.revokeObjectURL(url);$('#pageTotal').textContent='1';await renderPdfPage()};pdfImage.src=url;return}
 try{const lib=await loadPdfLib();const arr=new Uint8Array(await doc.blob.arrayBuffer());pdfDoc=await lib.getDocument({data:arr}).promise;doc.pages=pdfDoc.numPages;await putOne('documents',doc);$('#pageTotal').textContent=String(doc.pages);await renderPdfPage();}
 catch(err){console.error(err);$('#pdfWorkspace').hidden=true;notify(`無法預覽 PDF：${err.message}`)}
}
async function openUploadedPdf(id){const doc=await getOne('documents',id);if(!doc?.blob){notify('這份 DM 只有內建商品，原始 PDF 未封裝，請重新上傳原 PDF。');return}switchTab('import');await loadDocument(doc)}
async function renderPdfPage(){const canvas=$('#pdfCanvas'),ctx=canvas.getContext('2d');$('#selectionCanvas').width=1;$('#selectionCanvas').height=1;drawSelection=null;
 if(pdfImage){let w=850,h=Math.round(w*pdfImage.height/pdfImage.width);canvas.width=w;canvas.height=h;ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(pdfImage,0,0,w,h)}
 else if(pdfDoc){const page=await pdfDoc.getPage(pdfPage);const v=page.getViewport({scale:1});const scale=Math.min(1.6,900/v.width);const vp=page.getViewport({scale});canvas.width=vp.width;canvas.height=vp.height;await page.render({canvasContext:ctx,viewport:vp}).promise;}
 $('#selectionCanvas').width=canvas.width;$('#selectionCanvas').height=canvas.height;$('#pageNumber').value=pdfPage;$('#selectionHint').textContent='拖曳框選商品（也可以包含原 DM 標價），再輸入商品資料。'}
async function goPage(delta){if(!pdfDoc)return;const next=Math.max(1,Math.min(pdfDoc.numPages,delta===0?Number($('#pageNumber').value)||1:pdfPage+delta));if(next===pdfPage)return;pdfPage=next;await renderPdfPage()}
function pointerPos(e){const c=$('#selectionCanvas'),r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height}}
function paintSelection(rect){const canvas=$('#selectionCanvas'),ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);if(!rect)return;let {x,y,w,h}=rect;ctx.fillStyle='rgba(29,128,165,0.13)';ctx.strokeStyle='#28a4c0';ctx.lineWidth=4;ctx.setLineDash([10,7]);ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);ctx.setLineDash([])}
function onSelectionStart(e){if(!pdfDoc&&!pdfImage)return;const p=pointerPos(e);drawSelection={x:p.x,y:p.y,w:0,h:0,from:p};e.currentTarget.setPointerCapture(e.pointerId);paintSelection(drawSelection)}
function onSelectionMove(e){if(!drawSelection?.from)return;const p=pointerPos(e),s=drawSelection.from;let x=Math.min(s.x,p.x),y=Math.min(s.y,p.y),w=Math.abs(s.x-p.x),h=Math.abs(s.y-p.y);Object.assign(drawSelection,{x,y,w,h});paintSelection(drawSelection)}
function onSelectionEnd(e){if(!drawSelection?.from)return;let {x,y,w,h}=drawSelection;delete drawSelection.from;if(w<25||h<25){drawSelection=null;paintSelection(null);$('#selectionHint').textContent='框選範圍太小，請重新拖曳選取。'}else $('#selectionHint').textContent=`已選取 ${Math.round(w)} × ${Math.round(h)} 畫素，可加入題庫。`}
function cropImage(){if(!drawSelection)return '';const {x,y,w,h}=drawSelection;let dest=document.createElement('canvas'),source=$('#pdfCanvas');dest.width=260;dest.height=190;const ctx=dest.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,260,190);const scale=Math.min(260/w,190/h),dw=Math.round(w*scale),dh=Math.round(h*scale);ctx.drawImage(source,x,y,w,h,(260-dw)/2,(190-dh)/2,dw,dh);return dest.toDataURL('image/webp',0.7)}
async function saveCroppedProduct(){if(!selectedPdfSource){notify('請先選擇並開啟一份 DM。');return}const name=$('#cropName').value.trim(),price=Number($('#cropPrice').value),category=$('#cropCategory').value,unit=$('#cropUnit').value.trim()||'1件';if(!name||price<=0||!Number.isFinite(price)){notify('請填入商品名稱及正確價格。');return}
 const p={id:'custom-'+genId(),name,price,category,unit,page:pdfPage,sourceId:selectedPdfSource.id,image:cropImage(),note:$('#cropNote').value.trim()||'已人工核對上傳DM',verified:true,enabled:true};try{await putOne('products',p);await reloadData();$('#cropName').value='';$('#cropPrice').value='';$('#cropNote').value='';drawSelection=null;paintSelection(null);render();renderSourceList();notify(`已新增「${name}」至題庫！`)}catch(err){notify('資料儲存失敗，可能是瀏覽器儲存空間不足。')}}
async function exportBackup(){const data={format:'living_decision_dm_v2',exportedAt:new Date().toISOString(),sources:SOURCES.map(({blob,...s})=>s),products:await readAll('products')};download('living_decision_dm_bank.json',JSON.stringify(data,null,2),'application/json;charset=utf-8');notify('題庫 JSON 已備份；請另行保存原 PDF。')}
async function importBackup(file){if(!file)return;try{const data=JSON.parse(await file.text());if(!Array.isArray(data.products))throw Error('缺少 products 商品陣列');if(data.products.length>5000)throw Error('一次最多匯入5000項商品');let n=0;for(const src of data.sources||[]){if(!src.id||!src.name)continue;const existing=await getOne('documents',src.id);if(!existing)await putOne('documents',{...src,blob:null,kind:'imported'})}
 for(const p of data.products){if(!p.name||!Number.isFinite(Number(p.price))||Number(p.price)<=0||!CATS.includes(p.category))continue;let id=p.id||'custom-'+genId();await putOne('products',{...p,id,price:Number(p.price),sourceId:p.sourceId||'px'});n++}
 await reloadData();for(let s of SOURCES)selectedSources.add(s.id);saveSettings();renderBank();createRound();render();notify(`已匯入 ${n} 件商品（同ID會覆寫）。`)}catch(err){notify(`JSON 匯入失敗：${err.message}`)}}
function parseCSV(text){text=text.replace(/^\uFEFF/,'');let rows=[],row=[],cell='',quote=false;for(let i=0;i<text.length;i++){let c=text[i];if(c==='"'){if(quote&&text[i+1]==='"'){cell+='"';i++}else quote=!quote}else if(c===','&&!quote){row.push(cell);cell=''}else if((c==='\n'||c==='\r')&&!quote){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell=''}else cell+=c}row.push(cell);if(row.some(x=>x.trim()))rows.push(row);return rows}
async function importCSV(file){if(!file)return;let rows=parseCSV(await file.text());if(!rows.length){notify('CSV沒有資料');return};const head=rows.shift().map(v=>v.trim().toLowerCase());let n=0;for(let values of rows){let r=Object.fromEntries(head.map((k,i)=>[k,(values[i]||'').trim()]));let name=r.name||r['商品名稱'],price=Number(r.price||r['價格']),category=r.category||r['分類']||'食品';if(!name||!Number.isFinite(price)||price<=0||!CATS.includes(category))continue;let src=r.sourceid||r['來源id']||'px';if(!SOURCES.some(s=>s.id===src))src='px';await putOne('products',{id:'csv-'+genId(),name,price,category,unit:r.unit||r['規格']||'1件',page:Number(r.page||r['頁碼'])||1,sourceId:src,image:'',note:r.note||r['備註']||'CSV匯入，請自行核對',verified:false,enabled:true});n++}
 await reloadData();renderBank();render();notify(`已從 CSV 匯入 ${n} 件商品。`)}
function wire(){document.addEventListener('click',async e=>{
  let trg=e.target.closest('[data-toggle]');if(trg){toggleCart(trg.dataset.toggle);return}
  trg=e.target.closest('[data-remove]');if(trg){state.cart=state.cart.filter(id=>id!==trg.dataset.remove);render();return}
  trg=e.target.closest('[data-score]');if(trg){setScore(trg.dataset.score,Number(trg.dataset.delta));return}
  trg=e.target.closest('[data-level]');if(trg){state.level=trg.dataset.level;$$('.level-item').forEach(x=>x.classList.toggle('current',x===trg));state.round=1;state.scores={left:0,right:0};state.history=[];state.turn=0;createRound();render();return}
  trg=e.target.closest('[data-mode]');if(trg){state.mode=trg.dataset.mode;$$('.choice').forEach(x=>x.classList.toggle('selected',x===trg));state.round=1;state.scores={left:0,right:0};state.history=[];state.turn=0;createRound();render();return}
  trg=e.target.closest('[data-tab]');if(trg){switchTab(trg.dataset.tab);return}
  trg=e.target.closest('[data-openpdf]');if(trg){await openUploadedPdf(trg.dataset.openpdf);return}
  trg=e.target.closest('[data-edit]');if(trg){openItemEditor(trg.dataset.edit);return}
  trg=e.target.closest('[data-delete]');if(trg){await deleteItem(trg.dataset.delete);return}
 });
 document.addEventListener('change',e=>{if(e.target.matches('[data-source]'))switchSources(e.target.dataset.source,e.target.checked);if(e.target.matches('[data-source-bank]'))switchSources(e.target.dataset.sourceBank,e.target.checked)});
 $('#roundLimit').addEventListener('change',e=>{state.limit=Number(e.target.value);beginNew()});
 $('#restartBtn').onclick=()=>{if(state.history.length&&!confirm('開始新活動會清除目前的比分與本場紀錄（可以先匯出 CSV），確定繼續？'))return;beginNew()};
 $('#clearCart').onclick=()=>{if(state.answered)return;state.cart=[];render()};$('#checkButton').onclick=checkAnswer;$('#nextBtn').onclick=()=>nextRound(true);$('#skipBtn').onclick=()=>nextRound(true);$('#hintBtn').onclick=showHint;$('#changeBtn').onclick=eventChange;$('#revealBtn').onclick=reveal;
 $('#fullscreenBtn').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.()};
 $('#exportScores').onclick=exportScores;
 const goBank=()=>openBank('sources');$('#bankButton').onclick=goBank;$('#bankButtonTop').onclick=goBank;$('#closeBank').onclick=closeBank;$('#scrim').onclick=closeBank;$('#hamburger').onclick=()=>$('#sidebar').classList.toggle('mobile-open');
 $('#productSearch').oninput=()=>{productsPage=0;renderProductManage()};$('#productSourceFilter').onchange=()=>{productsPage=0;renderProductManage()};$('#prevProducts').onclick=()=>{productsPage=Math.max(0,productsPage-1);renderProductManage()};$('#nextProducts').onclick=()=>{productsPage++;renderProductManage()};$('#newProduct').onclick=()=>openItemEditor();$('#cancelItem').onclick=()=>$('#itemDialog').hidden=true;$('#saveItem').onclick=saveItem;
 $('#dmFile').onchange=async e=>{await uploadFile(e.target.files?.[0]);e.target.value=''};$('#openImported').onclick=()=>openBank('sources');$('#pagePrev').onclick=()=>goPage(-1);$('#pageNext').onclick=()=>goPage(1);$('#pageNumber').onchange=()=>goPage(0);
 const c=$('#selectionCanvas');c.addEventListener('pointerdown',onSelectionStart);c.addEventListener('pointermove',onSelectionMove);c.addEventListener('pointerup',onSelectionEnd);c.addEventListener('pointercancel',()=>{drawSelection=null;paintSelection(null)});
 $('#clearSelection').onclick=()=>{drawSelection=null;paintSelection(null);$('#selectionHint').textContent='已清除框選區域。'};$('#saveCrop').onclick=saveCroppedProduct;
 $('#backupExport').onclick=exportBackup;$('#backupImport').onchange=async e=>{await importBackup(e.target.files?.[0]);e.target.value=''};$('#csvImport').onchange=async e=>{await importCSV(e.target.files?.[0]);e.target.value=''};
 $('#downloadTemplate').onclick=()=>download('dm_product_template.csv','\uFEFFname,price,category,unit,sourceId,page,note\r\n礦泉水,29,飲料,600ml,px,31,請自行核對來源價格','text/csv;charset=utf-8');
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#itemDialog').hidden)$('#itemDialog').hidden=true;else if(!$('#bank').hidden)closeBank()}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize);else initialize();
