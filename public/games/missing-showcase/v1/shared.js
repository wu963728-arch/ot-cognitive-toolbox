/* 遊戲共用元件：延續超市閃電分類員 V0 的安全數值、HTML 轉義、同源投影、下載
   與紅綠燈快反應 V3 的暫停、全螢幕操作模式；本版獨立模組化。 */
'use strict';
window.GameShared=(()=>{
 const $=id=>document.getElementById(id);
 const safeNum=(n,min,max)=>Math.max(min,Math.min(max,Number.isFinite(Number(n))?Math.floor(Number(n)):min));
 const escapeHtml=t=>String(t).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const show=(node,visible)=>{node.hidden=!visible};
 const shuffle=items=>{let a=[...items];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const choice=a=>a[Math.floor(Math.random()*a.length)];
 let toastTimer;
 function toast(m){const el=$('toast');el.textContent=m;show(el,true);clearTimeout(toastTimer);toastTimer=setTimeout(()=>show(el,false),3000)}
 function download(filename,content,type){const blob=new Blob([content],{type}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 function csv(rows){return '\uFEFF'+rows.map(row=>row.map(v=>{let x=String(v??'');if(/^[=+\-@\t\r]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"'}).join(',')).join('\r\n')}
 function fullscreen(){if(document.fullscreenElement){document.exitFullscreen?.().catch(()=>toast('已退出全螢幕'))}else if(document.documentElement.requestFullscreen){document.documentElement.requestFullscreen().catch(()=>toast('瀏覽器不支援全螢幕，請使用瀏覽器全螢幕模式'))}else{toast('此裝置不支援網頁全螢幕，可使用瀏覽器的全螢幕模式')}}
 function projectorLink(){const u=new URL(location.href);u.searchParams.set('view','projector');const w=window.open(u.toString(),'missing_showcase_projector');if(!w)toast('新視窗被阻擋，請允許彈出視窗');else w.focus()}
 function bridge(name,receive){let channel=null;const key=name+'-public';try{if('BroadcastChannel'in window)channel=new BroadcastChannel(name)}catch{};let last=null;
 const read=()=>{try{const x=localStorage.getItem(key);if(x)receive(JSON.parse(x))}catch{}};
 channel?.addEventListener('message',e=>{if(e.data?.kind==='snapshot')receive(e.data.data);else if(e.data?.kind==='request'&&last)channel.postMessage({kind:'snapshot',data:last})});
 window.addEventListener('storage',e=>{if(e.key===key&&e.newValue){try{receive(JSON.parse(e.newValue))}catch{}}});
 return {publish(data){last=data;try{localStorage.setItem(key,JSON.stringify(data))}catch{};channel?.postMessage({kind:'snapshot',data})},request(){read();channel?.postMessage({kind:'request'})},clear(){try{localStorage.removeItem(key)}catch{}}};
 }
 return {$,safeNum,escapeHtml,show,shuffle,choice,toast,download,csv,fullscreen,projectorLink,bridge}
})();
