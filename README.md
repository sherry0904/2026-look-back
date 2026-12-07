# 《2026 我們的環海公路旅行》（OUR 2026 ROAD TRIP）

一款專為情侶打造的 **手機橫向優先（Mobile Landscape-First）3D 互動網頁紀念禮物**。  
玩家駕駛一台珊瑚紅雙人復古敞篷小車，沿著高架跨海公路駛過 2026 年的各個微縮記憶小島——從晴空日光、黃昏日落一路開到跨年星空，最後在 `2027.01` 金色傳送門拆開 **《2027 雙人秘密約會企劃書》**，並銜接到現實世界的驚喜領獎時刻。

---

## 快速啟動

```bash
# 安裝套件
npm install

# 啟動本地開發伺服器（預設 http://localhost:5173/）
npm run dev

# 正式打包（輸出至 dist/）
npm run build

# 預覽打包結果
npm run preview
```

> **開發測試技巧**：畫面右上角內建 `DEV 跳關` 選單，可一鍵將敞篷車空降到各段公路前（`第1段・往南港`、`第2段・往PMP`、`第3段・往八月`、`終點段・往2027`），完整重溫沿路對話與該站互動。**正式送出上線前請務必移除此按鈕。**

---

## 技術棧

| 項目 | 技術 | 說明 |
| :--- | :--- | :--- |
| 建置工具 | **Vite 6** | 快速 HMR 與 ES Module 靜態打包 |
| 3D 場景引擎 | **Three.js (`three` + `RoundedBoxGeometry`)** | 輕量 Low-Poly 3D 微縮群島、動態天色海面、角色演繹與 3D 煙火粒子 |
| 動畫與運鏡 | **GSAP 3** | 物理連續起步運鏡、鏡頭推軌（Fly-in）、家具與角色彈跳動畫 |
| UI 圖示 | **Lucide Icons** | 統一向量線條圖示（全站禁用系統原生 Emoji） |
| 音效與配樂 | **Web Audio API (`src/audio.js`)** | 零外部音檔、四段情境式合成 BGM 與互動音效 |

---

## 專案檔案地圖

```text
2026-look-back/
├── index.html            # 單頁結構、各階段覆蓋層、FOUC 防閃爍 CSS 預載
├── package.json          # 依賴與 scripts
├── DESIGN.md             # 設計定調與體驗規格（Single Source of Truth）
├── HANDOFF.md            # AI / 開發者接手完整指南（架構、避坑紀錄、進度、擴充步驟）
└── src/
    ├── main.js           # 遊戲狀態機、公路氣泡對話、各站互動流程、DEV 跳關與終章儀式
    ├── world3d.js        # Three.js 主世界：跨海公路、敞篷車、天色海面、PMP／八月／2027 場景與煙火
    ├── roomBuilder3d.js  # 第 1 站「南港社宅新家」3D 剖面客廳與 3 輪傢俱／家電模組（含巡邏掃地機）
    ├── audio.js          # Web Audio API 音效庫與 4 段情境配樂（roadtrip / pmp / urgent / night / finale）
    └── styles.css        # 手機橫向優先（812×375 驗證）響應式排版、拍立得明信片與信封 3D 動畫
```

---

## 文件導覽

- 想了解**設計理念、美術風格、故事主線**：請看 [DESIGN.md](./DESIGN.md)
- 如果是 **AI 或新開發者要接手繼續開發**（包含目前進度、避坑鐵律、如何加新小島與換照片）：請直接閱讀 [HANDOFF.md](./HANDOFF.md)
