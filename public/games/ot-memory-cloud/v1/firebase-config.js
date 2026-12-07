// 步驟：到 Firebase Console → 專案設定 →「你的應用程式」→ 網頁 App → 複製 firebaseConfig
// 僅需要修改這個物件。這些是 Firebase Web App 的公開識別設定，不是後端私密金鑰。
// 絕對不要在這個檔案放 Service Account JSON、管理員私鑰、密碼或金流密鑰。
export const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  appId: 'YOUR_APP_ID',
  // 如果 Firebase 提供下列屬性，也可以補上；此示範並非必填：
  // storageBucket: 'YOUR_PROJECT_ID.firebasestorage.app',
  // messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
};

export const isFirebaseConfigured =
  Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId && firebaseConfig.authDomain) &&
  !Object.values(firebaseConfig).some(value => typeof value === 'string' && value.includes('YOUR_'));
