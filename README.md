# Honeycat Arcade

Honeycat Arcade 是一個純前端瀏覽器小遊戲平台，遊戲可離線遊玩，適合在 Windows 與 macOS 上直接本機執行。它由 HTML、CSS、JavaScript 組成，沒有自有後端服務，也不依賴外部 CDN 或套件管理工具。回報問題與功能建議的表單使用 Formspree，因此需要網路連線，且必須先設定表單 endpoint。

## 相關連結

- **線上遊玩**：[https://honeycatray.github.io/honeycat-arcade/](https://honeycatray.github.io/honeycat-arcade/)
- **作者個人網站**：[https://sites.google.com/view/honeycatray](https://sites.google.com/view/honeycatray)
- **GitHub Repository**：[https://github.com/HoneycatRay/honeycat-arcade](https://github.com/HoneycatRay/honeycat-arcade)

這個專案的設計目標是：

- 提供一個簡潔的遊戲平台入口
- 讓每款遊戲都能獨立維護與擴充
- 使用本地儲存空間保存最高分與歷史紀錄
- 支援主題切換、全螢幕、暫停、操作說明等通用功能
- 保持讓新手也能快速理解與維護的程式架構

## 專案概覽

Honeycat Arcade 目前是一個以「遊戲平台 + 獨立遊戲模組」為核心架構的前端專案。平台負責首頁、遊戲列表、Modal、遊戲生命週期、分數顯示、儲存機制、主題切換與全螢幕處理；每個遊戲則實作自己的規則、輸入、更新與渲染。

本專案不使用 ES Modules，也不需要打包工具；只要開啟本機 HTTP Server 即可直接瀏覽器執行。

## 目前已實作的遊戲

目前專案已包含以下遊戲：

- 貪吃蛇（Snake）
- 2048
- 踩地雷（Minesweeper）
- 俄羅斯方塊（Tetris）
- Flappy Sky
- Drive Ahead
- 蜂蜜貓打排球（Honeycat Volleyball）

未來計畫延伸的遊戲包括：

- 小型賽車（Mini Racing）
- 平台跳躍（Sky Jumper / Platformer）
- 猜數字（Guess Number）
- 其他可以快速實作的 arcade 類遊戲

## 主要功能

- 遊戲可離線運作（回報表單需連網）
- 支援本機 HTTP Server 啟動
- Apple-like / 極簡風格 UI
- 深色 / 淺色主題切換
- 全螢幕模式
- 暫停與重新開始
- 每個遊戲都有單獨的說明內容
- 每個遊戲支援最高分與最近遊玩紀錄
- 透過 localStorage 保存資料
- 每款遊戲使用獨立 JS 模組與 CSS 檔案

## 專案架構

```text
honeycat-arcade/
├── index.html
├── suggestion.html
├── manifest.json
├── sw.js
├── README.md
├── CONTRIBUTING.md
├── .gitignore
├── .github/
│   ├── scripts/
│   │   └── smoke_test.py
│   └── workflows/
│       └── smoke-test.yml
├── assets/
│   └── icons/
│       └── favicon.svg
├── css/
│   ├── main.css
│   ├── controls.css
│   ├── suggestion.css
│   ├── virtual-joystick.css
│   └── games/
│       ├── 2048.css
│       ├── drive-ahead.css
│       ├── flappy-sky.css
│       ├── honey-cat-volleyball.css
│       ├── minesweeper.css
│       ├── snake.css
│       └── tetris.css
└── js/
    ├── app.js
    ├── audio.js
    ├── footer.js
    ├── storage.js
    ├── suggestion.js
    ├── virtual-joystick.js
    ├── utils/
    │   └── canvas-input.js
    └── games/
        ├── 2048.js
        ├── drive-ahead.js
        ├── flappy-sky.js
        ├── honey-cat-volleyball.js
        ├── minesweeper.js
        ├── snake.js
        └── tetris.js
```

## 架構設計原則

這個專案遵循清楚的模組化方式：

### 1. 平台核心

`js/app.js` 負責：

- 遊戲列表渲染
- 遊戲卡片建立
- Modal 開關
- 遊戲啟動 / 清理
- 分數更新
- 最高分儲存與讀取
- 暫停 / 重新開始
- 主題切換
- 全螢幕控制
- 遊戲說明顯示

注意：`app.js` 不應塞入特定遊戲邏輯。

### 2. 遊戲模組

每個遊戲都以獨立物件方式註冊至 `window.MiniArcadeGames`：

```javascript
window.MiniArcadeGames = window.MiniArcadeGames || {};
```

類似這種結構：

```javascript
window.MiniArcadeGames.snake = {
    id: "snake",
    name: "貪吃蛇",
    icon: "🐍",
    description: "吃掉食物、變得更長，並避免撞到自己。",
    category: "Arcade",
    instructions: "...",

    launch(container, api) {
        return {
            togglePause,
            destroy
        };
    }
};
```

每個遊戲提供一致的生命週期：

```javascript
launch(container, api)
```

並至少回傳：

```javascript
return {
    togglePause,
    destroy
};
```

如果需要，也可加入：

- `restart`
- `refresh`
- `resize`

但要依實際需求加入，避免過度擴充接口。

### 3. 儲存系統

所有資料統一由 `js/storage.js` 管理，使用 `localStorage`：

- 最高分
- 遊戲歷史紀錄
- 最後遊玩時間
- 設定項目（主題、排序設定、音效與各遊戲偏好設定等）

這樣做的目的是讓所有遊戲共用一套資料存取機制，避免每個遊戲各自寫一套 storage 邏輯。

#### 版本化儲存鍵規範與相容遷移

為確保未來資料結構演進清楚可維護，平台採用版本化儲存鍵命名規範 `hc-arcade:v1:<scope>:<name>`：

- `hc-arcade:v1:game:<gameId>:stats`：遊戲最高分與歷史紀錄等統計資料
- `hc-arcade:v1:game:<gameId>:lastPlayed`：遊戲最後遊玩時間戳記
- `hc-arcade:v1:setting:<name>`：平台與各遊戲的偏好設定（例如主題、音效、排序或遊戲難度）

同時遵守「向下相容舊版 `miniArcade_*` 自動遷移」原則：儲存層保留對既有 `miniArcade_*` 儲存鍵（如 `miniArcade_data_*`、`miniArcade_best_*`、`miniArcade_history_*`、`miniArcade_lastPlayed_*` 與舊版設定鍵）的相容讀取與自動遷移，確保既有玩家紀錄與設定在版本演進後不會遺失。所有遊戲與平台模組均應統一透過 `window.MiniArcadeStorage` 存取資料，不直接讀寫 `localStorage`。

### 4. CSS 分層

- 共用 UI：`css/main.css`
- 平台可選用共用控制元件：`css/controls.css`、`css/virtual-joystick.css`
- 遊戲專屬樣式：`css/games/*.css`

這有助於將平台與遊戲樣式分開，並讓新遊戲能獨立新增樣式檔案而不干擾既有 UI。

### 5. 共用類比虛擬搖桿元件（可選用）

平台提供 `js/virtual-joystick.js` 與 `css/virtual-joystick.css`，並掛載全域 API `window.MiniArcadeVirtualJoystick`。各遊戲可視操作需求選擇性採用，不強制所有遊戲引入；元件優先針對觸控裝置（`pointerType` 為 `touch` / `pen`，不支援桌面滑鼠拖曳）設計，並自動處理多指 `pointerId` 追蹤、放開／取消／失焦歸零與 `touch-action: none` 防止頁面捲動。

- **建立與掛載**：

```javascript
const joystick = window.MiniArcadeVirtualJoystick.create({
    container: controlsElement, // 可選：自動掛載到指定容器，省略時可手動使用 joystick.element
    label: "駕駛虛擬搖桿",       // 可選：aria-label
    className: "my-joystick",   // 可選：客製化 class，可覆寫 --virtual-joystick-size 等變數
    deadzone: 0.18,             // 可選：死區比例（0 ~ 0.95，預設 0.15）
    maxRadius: null,            // 可選：最大拖曳半徑（px），預設依 DOM 尺寸自動計算
    hints: { left: "←", up: "↑", right: "→" }, // 可選：方向提示，傳 false 可關閉
    onStart(state, details) {},
    onChange(state) {},
    onEnd(state) {}
});
```

- **輸出格式（`state`）**：`{ x, y, angle, magnitude, active }`
  - `x` / `y`：`-1` 到 `1` 的歸一化方向分量（死區內為 `0`）
  - `angle`：弧度（`Math.atan2(y, x)`，中立或死區內為 `0`）
  - `magnitude`：`0` 到 `1` 的偏移強度（死區外線性歸一化）
  - `active`：是否正在觸控拖曳中
- **生命週期方法**：
  - `joystick.getState()`：取得目前狀態副本
  - `joystick.setEnabled(enabled)` / `joystick.isEnabled()`：於暫停、回合切換或結束時停用並自動歸零輸入
  - `joystick.reset()`：立即釋放追蹤、將搖桿視覺回正並輸出歸零狀態
  - `joystick.destroy()`：於遊戲關閉或重新啟動時重置、移除所有事件監聽器並卸載 DOM 節點

### 6. 共用柔霧動態浮現搖桿（`createFloatingJoystick`）

`js/utils/canvas-input.js`（`window.MiniArcadeUtils` / `api.utils`）與 `css/controls.css` 另外提供平台級「柔霧動態浮現搖桿（Floating Soft Minimal Joystick）」：於觸控容器內任意點按下即浮現 124px 磨砂底座與 48px 圓鈕（自動 `clampAnchor` 防裁切），並以 `requestAnimationFrame`（`dt <= 0.032`）實作 120Hz 超界漸進阻尼與二階彈簧回中。

```javascript
const joystick = api.utils.createFloatingJoystick(touchArea, {
    feel: "silky",        // "silky"（預設） | "crisp" | "weighted"
    idleMode: "peek",     // "peek"（左下淡顯待機） | "hidden"（未觸碰隱藏）
    dynamicFollow: false, // true 時超界拖曳會牽引底座跟隨
    onStart(vec) {},
    onChange(vec) {},     // { x, y, magnitude, angle, active }
    onEnd(vec) {}
});
```

- **生命週期方法**：
  - `joystick.getVector()`：取得 `{ x, y, magnitude, angle, active }` 副本
  - `joystick.setOptions(partialOptions)`：動態切換 `feel`、`idleMode`、`dynamicFollow` 與回呼
  - `joystick.reset()`：立即釋放追蹤、歸零輸出並復位
  - `joystick.destroy()`：取消動畫迴圈、移除所有事件監聽器並卸載 DOM 節點

### 7. 對外品牌名與底層相容介面解耦

本專案遵循「對外品牌名與底層相容介面解耦」原則：

- **對外品牌與文件**：頁面標題、頁首名稱、PWA Manifest（`manifest.json`）、文件與主控台訊息前綴統一使用 `Honeycat Arcade`。
- **底層相容介面與舊版鍵名**：既有全域物件（`window.MiniArcadeGames`、`window.MiniArcadeStorage`、`window.MiniArcadeAudio`、`window.MiniArcadeVirtualJoystick`、`window.MiniArcadeUtils`）與舊版遷移儲存鍵（`miniArcade_*`）維持既有相容命名，不因品牌更名而任意修改，避免破壞既有遊戲模組或玩家紀錄。

## 啟動方法

### 方法 1：本機 HTTP Server

建議在本地端使用 Python 啟動 HTTP Server：

```bash
cd honeycat-arcade
python -m http.server 8000
```

然後在瀏覽器開啟：

```text
http://localhost:8000
```

這是最穩定且符合專案設計的啟動方式。

### 方法 2：直接檔案開啟

雖然可以直接用瀏覽器打開 `index.html`，但不建議長期使用。

原因是：

- `localStorage` 在不同開啟方式下可能行為不一致
- 本地檔案開啟有時可能受到瀏覽器限制
- 這個專案原設計就是在本機 HTTP Server 上運作

為了保證主題設定、最高分與歷史紀錄都能正確保存，建議使用 `http://localhost:8000`。

## 回報問題與功能建議

`suggestion.html` 提供問題回報與新功能建議表單。表單會留在本站頁面送出，但需要 Formspree endpoint 才能收件：

1. 在 Formspree 建立表單並完成服務端要求的驗證。
2. 複製表單 endpoint（格式為 `https://formspree.io/f/表單代碼`）。
3. 將 endpoint 填入 `js/suggestion.js` 的 `formspreeEndpoint`。

尚未設定有效 endpoint 時，送出按鈕會停用並提示服務尚未設定。提交表單需要網路連線；表單資料會交由 Formspree 處理，請勿填寫密碼或其他敏感資訊。

## 執行環境要求

Honeycat Arcade 是純前端專案，幾乎不需要額外依賴：

- 瀏覽器：Chrome / Edge / Safari / Firefox 皆可
- 作業系統：Windows、macOS、Linux（本機開發）
- 不需要 Node.js
- 不需要 npm install
- 不需要自有後端服務（回報表單使用 Formspree）

## 技術實作說明

### HTML

入口檔案為 `index.html`，包含：

- 頂部品牌區
- 主題切換按鈕
- 全螢幕按鈕
- 遊戲庫列表容器
- 遊戲 Modal
- 遊戲說明 Modal
- 遊戲容器區域

### JavaScript

專案採用傳統的 script 載入方式，不使用 ES modules：

```html
<script src="js/storage.js"></script>
<script src="js/audio.js"></script>
<script src="js/virtual-joystick.js"></script>
<script src="js/utils/canvas-input.js"></script>
<script src="js/games/snake.js"></script>
<script src="js/games/2048.js"></script>
<script src="js/games/minesweeper.js"></script>
<script src="js/games/tetris.js"></script>
<script src="js/games/flappy-sky.js"></script>
<script src="js/games/drive-ahead.js"></script>
<script src="js/games/honey-cat-volleyball.js"></script>
<script src="js/app.js"></script>
<script src="js/footer.js"></script>
```

這樣做的目的是：

- 簡化本機開發流程
- 降低瀏覽器兼容性問題
- 適合純靜態前端專案

### localStorage 儲存內容

`js/storage.js`（掛載為 `window.MiniArcadeStorage`）提供統一 API：

- `getBestScore(gameId)`
- `saveScore(gameId, score)`
- `getHistory(gameId)`
- `getLastPlayed(gameId)`
- `recordGamePlayed(gameId)`
- `getSetting(key)`
- `setSetting(key, value)`
- `clearGameData(gameId)`
- `clearAllData()`

儲存鍵規範採 `hc-arcade:v1:<scope>:<name>` 版本化格式（如 `hc-arcade:v1:game:<gameId>:stats`、`hc-arcade:v1:game:<gameId>:lastPlayed`、`hc-arcade:v1:setting:<name>`），並相容既有 `miniArcade_*` 儲存鍵自動遷移，讓各遊戲能透過同一套儲存邏輯管理歷史紀錄與分數，不需要自行撰寫不同資料格式。

## 目前遊戲簡介

### 1. 貪吃蛇

- 玩家控制蛇在格子地圖上移動
- 吃到食物後變長
- 避免撞牆與撞到自己
- 以分數與長度作為遊戲成功指標

### 2. 2048

- 在格子上合併相同數字
- 目標是合成 2048 或更大數字
- 需要策略性地選擇移動方向

### 3. 踩地雷

- 點擊格子翻開區域
- 避開地雷，若踩到則遊戲結束
- 透過數字提示周圍地雷數量

### 4. 俄羅斯方塊

- 方塊持續落下，玩家操作旋轉與移動
- 清除一整排可得分
- 需要規劃方塊堆疊避免上頂

### 5. Flappy Sky

- 角色持續往下掉落
- 透過點擊或按空白鍵控制上升
- 以穿越障礙物為目標

### 6. Drive Ahead

- 在側視角競技場中駕駛特技車與對手對戰
- 只有撞中對手駕駛頭部才得 1 分，一般車身碰撞不會得分，每次得分後重置回合
- 先得 3 分者獲勝；若因同幀互中成為 3 : 3 則進入加賽（突然死亡），先命中者勝（加賽再次互中則重打）

### 7. 蜂蜜貓打排球（Honeycat Volleyball）

- 操控三花貓在沙灘球場上跳躍、撲球救球與空中殺球，讓蜂蜜排球落地於對手場地得分
- 支援單人對戰電腦（輕鬆 / 標準 / 挑戰三種難度）與本機雙人同鍵盤對戰，並可選擇目標分數（5 / 10 / 15 分）
- 單人模式支援行動裝置觸控按鍵，並完整支援深淺色主題切換

## 開發規範與原則

這個專案的設計有幾個核心原則：

### 不把所有遊戲程式碼塞進單一檔案

平台核心與遊戲邏輯必須分離。

平台負責：

- 首頁
- 遊戲列表
- 遊戲卡片
- Modal
- 遊戲生命週期
- 主題
- 全螢幕
- 暫停控制
- 分數顯示
- 遊戲紀錄
- 共用設定
- 遊戲註冊與啟動

每個遊戲負責：

- 規則邏輯
- 狀態管理
- 輸入處理
- 更新循環
- 繪製
- 結束判定
- 遊戲專屬 UI

### 讓遊戲為獨立模組

每個遊戲都應：

- 有自己獨立的 JS 檔
- 有自己獨立的 CSS 檔
- 在全域 `window.MiniArcadeGames` 註冊
- 提供統一的 `launch(container, api)` 入口

### 不直接在遊戲模組中操作平台 Modal / 遊戲列表

遊戲應透過 API 來更新分數與儲存成果：

```javascript
api.updateScore(score);
api.recordScore(score);
```

這保持了遊戲邏輯與平台邏輯的分離，也讓平台更容易擴充與維護。

## 新增遊戲的建議流程

若要新增一款遊戲，建議依照以下流程：

1. 在 `js/games/` 建立新的遊戲檔案（例如 `sample.js`）
2. 在 `css/games/` 建立相對應的 CSS 檔
3. 在 `index.html` 中加入 `<script src="js/games/...">` 依序載入
4. 在遊戲模組中使用：

```javascript
window.MiniArcadeGames = window.MiniArcadeGames || {};
```

5. 建立 `launch(container, api)` 入口
6. 實作 `togglePause` 與 `destroy`
7. 若必要，實作 `restart`、`refresh` 或 `resize`
8. 讓遊戲透過 `api.updateScore()` 和 `api.recordScore()` 與平台整合
9. 使用 `MiniArcadeStorage` 進行資料存取

## 目前已知的開發風格

專案目前保持極簡與直觀的開發態度：

- 沒有複雜框架
- 沒有前端建置流程
- 沒有 TypeScript 編譯
- 沒有自架後端依賴（回報表單需連線至 Formspree）
- 沒有大規模狀態管理庫

這對一個小型離線遊戲平台來說非常適合，因為它能讓專案更容易：

- 初學者理解
- 快速迭代
- 低成本維護
- 跨平台執行

## 開發建議

### 對維護者的建議

- 遊戲互相獨立，不要把邏輯寫在 `app.js`
- 儲存邏輯集中在 `storage.js`
- 新增遊戲時一定要維持一致 API
- 盡量遵守 `window.MiniArcadeGames` 註冊模式
- 保持遊戲 CSS 與平台 CSS 分離

### 對貢獻者的建議

- 先閱讀 `index.html` 和 `js/app.js` 以理解平台核心
- 再看一個既有遊戲模組，例如 `snake.js` 或 `2048.js`
- 維持風格一致，避免隨意重構整個主架構
- 遊戲新增時，務必保持離線使用特性

## 未來規劃

根據目前專案願景，未來可能擴充：

- 更多 arcade 類遊戲
- 更完整的排行榜與紀錄
- 成就系統
- 設定選項（音效、難度、操作設定）
- 純本地化遊戲統計
- 更好的遊戲選單排序系統
- 遊戲互動動畫與視覺回饋

## 常見問題

### Q: 為什麼不用 Node 或 npm？

因為這個專案設計上是純前端靜態網站，不需要建立中介層或打包流程，這樣能保持本機開發與使用的簡單程度，並降低相容性問題。

### Q: 為什麼不直接打開 `index.html` 就好？

雖然可以用檔案方式打開，但本專案依賴 `localStorage` 和本機 HTTP 環境的穩定性，透過 `python -m http.server` 啟動更穩定。

### Q: 如何新增一個遊戲？

建立新遊戲 JS + CSS，註冊到 `window.MiniArcadeGames`，然後讓 `app.js` 自動從註冊表載入與顯示即可。

### Q: 這個專案有後端嗎？

沒有自有後端。遊戲本身可離線運作；回報問題與建議功能使用 Formspree，需設定 endpoint 並連網送出。

## 授權

目前專案未明確附加授權條款，若要對外發佈或再利用，建議在使用前確認作者是否有特定授權要求。

## 貢獻方式

你可以透過以下方式參與：

- 改善現有遊戲玩法
- 修正功能錯誤
- 優化 UI 與使用者體驗
- 新增遊戲模組
- 補充說明文件
- 提升可維護性與架構品質

開始前請參閱 [CONTRIBUTING.md](CONTRIBUTING.md)，了解本機執行、開發規範、測試與 Pull Request 流程。

## 結語

Honeycat Arcade 是一個用來實驗「純前端離線遊戲平台」設計的輕量專案。它結合了簡潔的 UI、模組化架構與可維護的遊戲邏輯，讓遊戲開發與擴充���加容易。

如果你想要快速建立一個可本機運作的小型遊戲集合，這個專案是一個很好的起點。

如果你想要深入開發、擴充更多遊戲，建議先從 `js/app.js`、`js/storage.js` 以及其中一個遊戲模組，例如 `snake.js` 開始閱讀，這樣能最快掌握專案的整體設計。

---

Honeycat Arcade
Offline browser game collection

Built with HTML, CSS, and JavaScript.
Designed for local, private, and self-contained entertainment.
