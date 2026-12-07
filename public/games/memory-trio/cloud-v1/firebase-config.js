/*
  Firebase 專案設定（不是管理員私鑰）
  1. Firebase Console → 專案設定 → 一般 → 您的應用程式 → SDK 設定和配置 →「Config」。
  2. 複製 firebaseConfig 物件的 { ... }，用它取代下方的 null。
  範例：window.OT_FIREBASE_CONFIG = { apiKey: "...", authDomain: "...", projectId: "...", appId: "..." };
  3. 絕對不要貼上服務帳戶 JSON、service_role、私人金鑰或資料庫密碼。
*/
window.OT_FIREBASE_CONFIG = null;
