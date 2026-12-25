// 認知治療活動工具箱：遊戲資料
// 每款遊戲的檔案放在 public/games/<id>/<版本資料夾>/
// 新增遊戲：把資料夾放進 public/games，再在 GAMES 裡多加一筆
// 版本列表的「最後一個」就是卡片上「開始活動」預設開啟的版本（除非有設定 recommended）

export type DomainId = "reaction" | "visual" | "memory" | "planning" | "numbers";

export const DOMAINS: { id: DomainId; name: string; short: string; color: string; soft: string; description: string }[] = [
  {
    id: "reaction",
    name: "反應與抑制控制",
    short: "反應",
    color: "#c2410c",
    soft: "#ffedd5",
    description: "Go／No-Go、選擇性注意力、反應時機與手眼協調",
  },
  {
    id: "visual",
    name: "視知覺與視覺搜尋",
    short: "視知覺",
    color: "#0f766e",
    soft: "#ccfbf1",
    description: "視覺掃描、圖形背景區辨、找相同與空間注意",
  },
  {
    id: "memory",
    name: "記憶",
    short: "記憶",
    color: "#7c3aed",
    soft: "#ede9fe",
    description: "視空間記憶、工作記憶、觀察與找變化",
  },
  {
    id: "planning",
    name: "問題解決與規劃",
    short: "規劃",
    color: "#1d4ed8",
    soft: "#dbeafe",
    description: "路徑規劃、步驟順序、彈性思考與解謎",
  },
  {
    id: "numbers",
    name: "數字與生活應用",
    short: "生活",
    color: "#a16207",
    soft: "#fef9c3",
    description: "數字辨識、心算、預算決策與生活採購",
  },
];

export type GameVersion = {
  label: string;
  /** public/games/<id>/ 底下的資料夾名稱 */
  dir: string;
  note?: string;
};

export type Game = {
  id: string;
  name: string;
  emoji: string;
  domain: DomainId;
  summary: string;
  skills: string[];
  versions: GameVersion[];
  /** 預設開啟的版本 dir；未設定則用最後一個 */
  recommended?: string;
};

export const GAMES: Game[] = [
  // ───────── 反應與抑制控制 ─────────
  {
    id: "balloon-pop",
    name: "氣球拍拍樂",
    emoji: "🎈",
    domain: "reaction",
    summary: "氣球由下往上飄，全體依規則決定拍手或不拍，治療師逐題登錄團體表現。",
    skills: ["視覺注意", "反應抑制", "團體投影"],
    versions: [{ label: "V0", dir: "v0" }],
  },
  {
    id: "whack-a-mole",
    name: "打地鼠樂園",
    emoji: "🔨",
    domain: "reaction",
    summary: "4×4 地鼠洞只打地鼠、避開干擾物，五級難度，可開啟安心練習不扣分。",
    skills: ["選擇性注意", "視覺搜尋", "反應速度"],
    versions: [
      { label: "原版", dir: "v1" },
      { label: "V2 方向鍵與滑動友善版", dir: "v2", note: "加入方向鍵、畫面大按鈕與滑動選框，可延長顯示時間" },
    ],
  },
  {
    id: "traffic-light",
    name: "紅綠燈快反應",
    emoji: "🚦",
    domain: "reaction",
    summary: "綠燈做動作、紅燈停止的 Go／No-Go 團體遊戲，可全體動作或輪流按鍵。",
    skills: ["Go／No-Go", "抑制控制", "坐姿動作"],
    recommended: "v3",
    versions: [
      { label: "V0", dir: "v0" },
      { label: "V1 16 種坐姿動作", dir: "v1", note: "擴充 16 種坐姿動作，可固定或隨機切換" },
      { label: "V2 每輪換動作", dir: "v2", note: "黃燈與綠燈分別對應不同動作，每輪重新配對" },
      { label: "V3 只亮燈挑戰", dir: "v3", note: "新增純燈號模式：正式亮燈時不顯示任何動作提示，提升記憶難度" },
    ],
  },
  {
    id: "reaction-playground",
    name: "反應力遊樂園",
    emoji: "🎡",
    domain: "reaction",
    summary: "三合一：氣球拍拍樂、紅綠燈快反應、企鵝跳冰塊，五級難度並可匯出匿名成績。",
    skills: ["視覺追視", "啟動與抑制", "動作時機"],
    versions: [{ label: "V1", dir: "v1" }],
  },
  {
    id: "christmas-hockey",
    name: "聖誕冰球場",
    emoji: "🏒",
    domain: "reaction",
    summary: "看準黑色冰球滑進黃區時，對左、中、右道揮桿，可調整球數、干擾與速度。",
    skills: ["視覺追蹤", "反應時機", "干擾抑制"],
    versions: [{ label: "V1", dir: "v1" }],
  },
  {
    id: "left-right-pat",
    name: "左右拍拍",
    emoji: "👐",
    domain: "reaction",
    summary: "坐著一起玩：看箭頭方向拍左腿、右腿或雙手，也有依色票順序拍腿的玩法。",
    skills: ["左右辨識", "序列處理", "雙側協調"],
    versions: [{ label: "V1", dir: "v1" }],
  },
  {
    id: "life-catch",
    name: "生活接接樂",
    emoji: "🧺",
    domain: "reaction",
    summary: "左右移動角色接住掉落的生活物品，避開炸彈，可加寬接物籃、顯示落點提示。",
    skills: ["物品辨識", "視動協調", "反應時機"],
    versions: [
      { label: "V1", dir: "v1" },
      { label: "V2 一鍵分級版", dir: "v2", note: "一鍵分級、可選主題、練習 30 秒無炸彈" },
    ],
  },
  {
    id: "stroop-gonogo",
    name: "認知反應力訓練室",
    emoji: "🧠",
    domain: "reaction",
    summary: "Stroop 與 Go／No-Go 團體帶領版，非標準化活動，不作為診斷或評估使用。",
    skills: ["Stroop", "Go／No-Go", "認知彈性"],
    versions: [
      { label: "基本版", dir: "v1" },
      { label: "計時版", dir: "v2" },
      { label: "V3 多刺激版（1–5 個）", dir: "v3", note: "每題可顯示 1 至 5 個刺激，支援自動倒數" },
    ],
  },
  {
    id: "tofu-tower",
    name: "豆腐高高塔",
    emoji: "🧊",
    domain: "reaction",
    summary: "抓準時機讓女孩跳上滑來的豆腐、越疊越高，對準得 Perfect。",
    skills: ["時機控制", "手眼協調", "持續注意"],
    versions: [
      { label: "原版", dir: "v1" },
      { label: "平衡倒塌版", dir: "v2" },
      { label: "三級難度＋平衡倒塌", dir: "v3" },
    ],
  },
  {
    id: "supermarket-sort",
    name: "超市閃電分類員",
    emoji: "🛒",
    domain: "reaction",
    summary: "看中央商品依規則舉左手或右手快速分類，可投影出題、五級難度並隨機轉換分類規則。",
    skills: ["分類判斷", "選擇性注意", "規則轉換"],
    versions: [
      { label: "V0 清點人數版", dir: "v0", note: "治療師輸入每題答對人數後記錄並公布答案" },
      { label: "V1 判讀方向版", dir: "v1", note: "治療師觀察全體後直接按左／右（或方向鍵 ← →）公布答案並換題，不需逐一清點人數" },
    ],
  },

  {
    id: "signal-monitor",
    name: "城市訊號監控員",
    emoji: "🚨",
    domain: "reaction",
    summary: "持續監控城市訊號燈，發現變色、停止閃爍或出現異常符號就點選確認；五級難度，分析左右側與前後半段察覺率。",
    skills: ["持續性注意", "分配性注意", "反應速度"],
    versions: [
      { label: "V1", dir: "v1", note: "4–16 盞燈，三種異常、可同時 2 個，提示標示排、色弱友善形狀，可投影與匯出 CSV／JSON" },
    ],
  },
  {
    id: "ticket-inspector",
    name: "車票查驗員",
    emoji: "🎫",
    domain: "reaction",
    summary: "依查驗規則找出符合條件的車票，高階會中途更換規則，五級難度、不限時。",
    skills: ["選擇性注意", "規則轉換", "工作記憶"],
    versions: [{ label: "V1", dir: "v1" }],
  },

  // ───────── 視知覺與視覺搜尋 ─────────
  {
    id: "fruit-vision",
    name: "水果視野掃描",
    emoji: "🍉",
    domain: "visual",
    summary: "切水果式視覺搜尋，可設定刺激偏向左／右側、速度與視覺提示，適合單側忽略訓練。",
    skills: ["視覺掃描", "空間注意", "手眼協調"],
    versions: [
      { label: "原版（多檔）", dir: "v1" },
      { label: "修正版 v2（單檔）", dir: "v2" },
      { label: "v3", dir: "v3" },
      { label: "v4", dir: "v4" },
      { label: "v5 單檔穩定版", dir: "v5" },
      { label: "v6 遮罩修復版", dir: "v6", note: "修正開始後「準備好」遮罩未消失的問題" },
    ],
  },
  {
    id: "winter-treasure",
    name: "冬季尋寶隊",
    emoji: "⛄",
    domain: "visual",
    summary: "在冬季場景中找指定物品，可依數量或種類分級，並調整背景豐富度。",
    skills: ["圖形背景區辨", "視覺搜尋", "分級練習"],
    versions: [
      { label: "原版", dir: "v1" },
      { label: "彩色／黑白切換版", dir: "v2", note: "可隨時切換彩色、灰階與高對比黑白" },
    ],
  },
  {
    id: "winter-ispy",
    name: "冬日尋寶 I SPY",
    emoji: "🧣",
    domain: "visual",
    summary: "冬日主題 I SPY 視覺搜尋，適合團體投影與分級練習，免登入可離線使用。",
    skills: ["視覺搜尋", "圖形背景區辨"],
    versions: [{ label: "V1", dir: "v1" }],
  },
  {
    id: "halloween-ispy",
    name: "萬聖節 I SPY 大搜索",
    emoji: "🎃",
    domain: "visual",
    summary: "混亂背景中找出指定的南瓜、木乃伊、蜘蛛等物品，依數量或種類分級。",
    skills: ["圖形背景區辨", "視覺搜尋"],
    versions: [{ label: "V1", dir: "v1" }],
  },
  {
    id: "halloween-eyes",
    name: "萬聖節眼力大挑戰",
    emoji: "👻",
    domain: "visual",
    summary: "萬聖節視知覺搜尋訓練，依數量或種類分級找出指定物品。",
    skills: ["視覺搜尋", "選擇性注意"],
    versions: [{ label: "V1", dir: "v1" }],
  },
  {
    id: "halloween-find",
    name: "萬聖節找找樂",
    emoji: "🦇",
    domain: "visual",
    summary: "低刺激、無倒數的萬聖節找物遊戲，特別考量急性病房使用情境。",
    skills: ["視覺搜尋", "低刺激"],
    versions: [{ label: "V1", dir: "v1" }],
  },
  {
    id: "treasure-squad",
    name: "尋寶特攻隊",
    emoji: "🔍",
    domain: "visual",
    summary: "雙隊比賽找出兩張圖卡上相同的圖案，無倒數、無淘汰，由帶領者控制節奏。",
    skills: ["視覺比對", "找相同", "雙隊計分"],
    versions: [
      { label: "原版", dir: "v1" },
      { label: "雙圖卡版（找 2–3 個相同）", dir: "v2" },
    ],
  },
  {
    id: "spot-the-diff",
    name: "大家來找碴",
    emoji: "🔍",
    domain: "visual",
    summary: "兩張圖並排，點擊找出不同處；五級難度控制物件數、差異類型與細微程度，可投影與匿名 CSV。",
    skills: ["視覺辨識", "比對注意", "圖形背景區辨"],
    versions: [
      { label: "V1", dir: "v1", note: "五級難度（3–7 處不同），含顏色、形狀、缺少、大小、位置五種差異類型，提示與顯示答案" },
    ],
  },
  {
    id: "grid-challenge",
    name: "格子大挑戰",
    emoji: "🔲",
    domain: "visual",
    summary: "2×2 至 9×9 格子的照圖排列、記憶挑戰與圖片拼圖，新版另含數獨。",
    skills: ["視空間建構", "照樣排列", "數獨"],
    versions: [
      { label: "原版", dir: "v1" },
      { label: "含數獨版", dir: "v2" },
    ],
  },

  // ───────── 記憶 ─────────
  {
    id: "mahjong-bingo",
    name: "夜市麻將記憶賓果",
    emoji: "🀄",
    domain: "memory",
    summary: "看牌找圖、翻牌、遮蔽記憶與記憶開牌賓果四種玩法，無金錢、無下注的認知活動。",
    skills: ["視空間記憶", "工作記憶", "輪流回應"],
    versions: [
      { label: "四玩法版", dir: "v1" },
      { label: "V2 第 4 關記憶連線更新", dir: "v2", note: "第 4 關新增 2×2 到 6×6 盤面與觀察時間設定" },
    ],
  },
  {
    id: "memory-trio",
    name: "一起玩記憶・三合一",
    emoji: "🧩",
    domain: "memory",
    summary: "找共同圖案、記憶翻翻牌與積木堆疊記憶三款遊戲，四組輪流、投影模式。",
    skills: ["視覺記憶", "找共同", "團體輪流"],
    versions: [
      { label: "離線版", dir: "v1" },
      { label: "Firebase 雲端紀錄版", dir: "cloud-v1", note: "需自行設定 Firebase 才能保存紀錄，未設定時僅能本機遊玩" },
      { label: "三款遊戲 Firebase 升級包", dir: "cloud-v2", note: "需自行設定 Firebase 才能保存紀錄，未設定時僅能本機遊玩" },
    ],
    recommended: "v1",
  },
  {
    id: "ot-memory-cloud",
    name: "OT 記憶翻牌・訓練紀錄示範",
    emoji: "🃏",
    domain: "memory",
    summary: "教學示範：記憶翻牌加上登入、雲端紀錄與難度設定，預設為本機試玩模式。",
    skills: ["記憶翻牌", "紀錄示範"],
    versions: [{ label: "Firebase 示範版", dir: "v1", note: "需自行設定 Firebase 才能登入與保存紀錄" }],
  },
  {
    id: "memory-pairs",
    name: "一起找一對・記憶翻翻牌",
    emoji: "🎴",
    domain: "memory",
    summary: "投影式記憶翻翻牌，可調難度、合作或分組，附提示與主持人控制。",
    skills: ["視覺記憶", "配對", "合作／分組"],
    versions: [
      { label: "原版", dir: "v1" },
      { label: "新增 5×5、6×6 版", dir: "v2" },
    ],
  },
  {
    id: "daily-objects",
    name: "生活物品變變變",
    emoji: "🧴",
    domain: "memory",
    summary: "記住畫面上的生活用品、交通工具或食物，找出被移動、增加或替換的物品。",
    skills: ["觀察記憶", "找變化", "雙隊計分"],
    versions: [{ label: "三大主題・雙隊計分", dir: "v1" }],
  },
  {
    id: "missing-showcase",
    name: "消失的展示櫃",
    emoji: "🗄️",
    domain: "memory",
    summary: "先記住展示櫃裡的物品與位置，遮蔽後找出消失、移位或被替換的物品；五級難度，可獨立投影與匯出 CSV／JSON。",
    skills: ["視覺記憶", "空間記憶", "變化辨識"],
    versions: [
      { label: "V1.0", dir: "v1", note: "消失／移位／替換／混合四種題型，三大主題 60 項物品，團體教師評分與個人模式" },
    ],
  },
  {
    id: "block-changes",
    name: "積木變變變",
    emoji: "🟦",
    domain: "memory",
    summary: "觀察積木排列，找出增加、移動或變色的積木，也可手動放積木出題。",
    skills: ["視覺記憶", "找變化", "雙隊計分"],
    versions: [{ label: "雙隊計分版", dir: "v1" }],
  },
  {
    id: "block-detective",
    name: "積木偵探",
    emoji: "🕵️",
    domain: "memory",
    summary: "大家先記住積木排列，閉眼時由一人改動，再一起找出哪裡變了。",
    skills: ["視空間記憶", "找變化", "輪流出題"],
    versions: [
      { label: "原版", dir: "v1" },
      { label: "多尺寸・遮蔽版", dir: "v2" },
      { label: "3.0 立體堆疊版", dir: "v3", note: "積木可上下堆疊並部分遮擋底層" },
    ],
  },
  {
    id: "room-detective",
    name: "房間記憶偵探",
    emoji: "🔍",
    domain: "memory",
    summary: "先觀察櫃子裡的物品，蓋起來回想，再找出不見、換掉或交換位置的東西，五級難度。",
    skills: ["視覺記憶", "空間位置", "口語表達"],
    versions: [{ label: "V1", dir: "v1" }],
  },

  // ───────── 問題解決與規劃 ─────────
  {
    id: "maze-delivery",
    name: "迷宮送貨員",
    emoji: "📦",
    domain: "planning",
    summary: "在迷宮中依序收集生活用品，避開牆壁把貨物送到終點，五級難度。",
    skills: ["路徑規劃", "依序執行", "團體合作"],
    versions: [{ label: "V1", dir: "v1" }],
  },
  {
    id: "color-exit",
    name: "積木逃脫大挑戰",
    emoji: "🧱",
    domain: "planning",
    summary: "把積木推向同色出口消除，灰色障礙固定不動，附提示、上一步與重做。",
    skills: ["空間推理", "步驟規劃"],
    versions: [
      { label: "V1", dir: "v1" },
      { label: "V2 碎裂特效版", dir: "v2", note: "消除時有碎裂特效，可關閉" },
    ],
  },
  {
    id: "pipe-connect",
    name: "水管接接樂",
    emoji: "🚰",
    domain: "planning",
    summary: "旋轉水管把水源接到終點，每題隨機產生，五級難度並有提示。",
    skills: ["空間推理", "問題解決"],
    versions: [
      { label: "V1 經典", dir: "v1" },
      { label: "V2 障礙挑戰", dir: "v2" },
      { label: "V4 整合版", dir: "v4", note: "整合經典、障礙、紅藍水源與 T 型多出口四種玩法" },
    ],
  },
  {
    id: "traffic-puzzle",
    name: "交通解謎・讓紅車出發",
    emoji: "🚗",
    domain: "planning",
    summary: "移動車輛打開通往出口的路，不計時、不扣分，適合入門。",
    skills: ["空間推理", "計畫順序"],
    versions: [{ label: "V1", dir: "v1" }],
  },
  {
    id: "red-car-escape",
    name: "紅車大突圍",
    emoji: "🚙",
    domain: "planning",
    summary: "3×3 到 6×6 滑動車輛解謎，15 個驗證可解關卡，藍橘兩隊計分。",
    skills: ["空間推理", "彈性思考", "雙隊計分"],
    versions: [{ label: "V1", dir: "v1" }],
  },
  {
    id: "tower-of-hanoi",
    name: "河內塔",
    emoji: "🗼",
    domain: "planning",
    summary: "點柱子把整疊圓盤從左搬到右，不能大疊小；3／4／5 片難度、可提示最佳下一步與回上一步。",
    skills: ["規劃", "前瞻思考", "問題解決"],
    versions: [
      { label: "V1", dir: "v1", note: "不計時、可投影討論，提供最佳下一步提示與上一步，附最少步數對照" },
    ],
  },

  {
    id: "laundry-station",
    name: "洗衣工作站",
    emoji: "🧺",
    domain: "planning",
    summary: "依清潔狀態、顏色與洗滌標示分類衣物，安排先洗哪一籃、依前後順序完成洗衣步驟，再收進衣櫃抽屜。",
    skills: ["日常生活功能", "順序組織", "計畫與問題解決"],
    versions: [
      { label: "V1", dir: "v1", note: "分類→洗衣順序與步驟→收納三階段，五級難度（柔洗、不可烘乾、不可漂白、優先順序），規則卡與提示" },
    ],
  },
  {
    id: "day-planner",
    name: "一日活動規劃師",
    emoji: "🗓️",
    domain: "planning",
    summary: "依營業時間、先後順序與移動時間排出一天的行程，高階加入突發狀況，五級難度。",
    skills: ["組織規劃", "時間安排", "彈性調整"],
    versions: [{ label: "V1", dir: "v1" }],
  },
  {
    id: "word-relay",
    name: "詞語接力解謎",
    emoji: "🧩",
    domain: "planning",
    summary: "把詞語卡分成四張一組的同類詞，高階會出現容易混淆的詞，五級難度、不限時。",
    skills: ["語意分類", "語言理解", "彈性思考"],
    versions: [{ label: "V1", dir: "v1" }],
  },
  {
    id: "train-yard",
    name: "調車場",
    emoji: "🚃",
    domain: "planning",
    summary: "利用軌道暫放車廂，把列車排成指定的順序，五級難度，可復原與提示。",
    skills: ["問題解決", "步驟規劃", "工作記憶"],
    versions: [{ label: "V1", dir: "v1" }],
  },

  // ───────── 數字與生活應用 ─────────
  {
    id: "clock-reading",
    name: "時鐘讀讀看",
    emoji: "🕐",
    domain: "numbers",
    summary: "看類比時鐘讀出時間，四選一作答；五級難度從整點到任意分鐘，可投影與匿名 CSV。",
    skills: ["時間概念", "數字辨識", "生活應用"],
    versions: [
      { label: "V1", dir: "v1", note: "五級難度（整點→任意分鐘），四選一選擇題，公布答案並即時計分" },
    ],
  },
  {
    id: "shopping-cashier",
    name: "購物收銀・找零達人",
    emoji: "🧾",
    domain: "numbers",
    summary: "看購物清單算總價或找零，四選一作答並顯示算式；三種題型、三級難度、台幣情境、可投影與匿名 CSV。",
    skills: ["心算", "金錢運算", "生活應用"],
    versions: [
      { label: "V1", dir: "v1", note: "算總價／找零／綜合三種題型，入門至進階三級難度，公布答案時顯示算式" },
    ],
  },
  {
    id: "four-color",
    name: "四色排排隊",
    emoji: "🎲",
    domain: "numbers",
    summary: "四色數字牌桌：找相同數字或同色連號排成一列，可對抗電腦或治療師。",
    skills: ["數字序列", "分類", "輪流出牌"],
    versions: [
      { label: "數字牌桌初版", dir: "rummy" },
      { label: "團體牌桌 V1", dir: "v1" },
      { label: "團體牌桌 V2", dir: "v2" },
      { label: "團體牌桌 V4", dir: "v4", note: "第 3 級起部分牌局需先抽牌，倒數只作提醒" },
    ],
  },
  {
    id: "four-numbers",
    name: "四數大作戰",
    emoji: "🔢",
    domain: "numbers",
    summary: "收集指定數字卡的數字辨識與視覺搜尋遊戲，可分隊或全體對抗老師。",
    skills: ["數字辨識", "視覺搜尋", "分隊對抗"],
    versions: [{ label: "V2", dir: "v1" }],
  },
  {
    id: "number-tiles",
    name: "數字拼牌大冒險",
    emoji: "🀫",
    domain: "numbers",
    summary: "拉密風格數字拼牌，雙隊或合作模式，簡單到困難三級手牌數。",
    skills: ["數字組合", "計畫", "雙隊／合作"],
    versions: [{ label: "V1", dir: "v1" }],
  },
  {
    id: "living-decision",
    name: "生活決策室",
    emoji: "🛒",
    domain: "numbers",
    summary: "用超市 DM 商品練習生活採購、心算與預算決策，可雙隊競賽或全體合作。",
    skills: ["心算", "預算規劃", "生活決策"],
    versions: [
      { label: "超市採購任務", dir: "v1" },
      { label: "超市採購（單檔版）", dir: "v1-single" },
      { label: "2.0 採購挑戰＋DM 題庫", dir: "v2", note: "四大 DM 題庫、五級預算，可上傳 PDF 管理商品" },
      { label: "2.0（單檔版）", dir: "v2-single" },
    ],
    recommended: "v2",
  },
  {
    id: "travel-postcard",
    name: "旅人明信片",
    emoji: "✉️",
    domain: "numbers",
    summary: "讀明信片上的線索，一起推論旅人所在的地點與時間，五級難度，適合團體討論。",
    skills: ["定向感", "語言理解", "線索推理"],
    versions: [{ label: "V1", dir: "v1" }],
  },
];

export function gameUrl(game: Game, dir: string) {
  return `/games/${game.id}/${dir}/index.html`;
}

export function defaultVersion(game: Game): GameVersion {
  return game.versions.find((v) => v.dir === game.recommended) ?? game.versions[game.versions.length - 1];
}

export const VERSION_COUNT = GAMES.reduce((n, g) => n + g.versions.length, 0);
