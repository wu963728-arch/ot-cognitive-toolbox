/* 啟動檢查器：即使主要程式載入失敗，也能在畫面顯示原因。 */
(function () {
  'use strict';
  function report(problem) {
    var msg = document.getElementById('gameMessage');
    var description = document.getElementById('overlayDescription');
    var title = document.getElementById('overlayTitle');
    var status = document.getElementById('statusText');
    var safe = String(problem || '未知錯誤').slice(0, 180);
    if (msg) msg.textContent = '遊戲啟動失敗（v4）：' + safe + '。請確認網址是最新部署，或將錯誤訊息截圖。';
    if (description) description.textContent = '遊戲程式未正常啟動。請確認線上版本標示為 v4，並將下方錯誤訊息提供給開發者。';
    if (title) title.textContent = '無法啟動 · v4';
    if (status) status.textContent = '啟動失敗';
    document.documentElement.setAttribute('data-fruit-error', safe);
  }
  window.__FRUIT_REPORT_ERROR = function (error) {
    report(error && error.message ? error.message : String(error));
  };
  window.addEventListener('error', function (event) {
    if (window.__FRUIT_READY) return;
    if (event && event.target && event.target.tagName === 'SCRIPT') {
      report('無法下載 game-v4.js：請確認網站已更新');
    } else if (event && event.message) {
      report(event.message);
    }
  }, true);
  window.addEventListener('unhandledrejection', function (event) {
    if (!window.__FRUIT_READY) report(event.reason && event.reason.message || '載入時發生非同步錯誤');
  });
  window.addEventListener('load', function () {
    window.setTimeout(function () {
      if (!window.__FRUIT_READY && !document.documentElement.hasAttribute('data-fruit-error')) {
        report('主要 JavaScript 未執行（請檢查是否部署 game-v4.js）');
      }
    }, 180);
  });
})();
