# 貢獻指南

感謝你想為 Honeycat Arcade 貢獻！修正錯誤、改善遊戲體驗、加入遊戲或更新文件都很受歡迎。提交變更前，請先閱讀本指南並盡量維持專案簡單、離線、容易理解的特性。

- GitHub Repository：<https://github.com/HoneycatRay/honeycat-arcade>
- 線上遊玩：<https://honeycatray.github.io/honeycat-arcade/>
- 作者個人網站：<https://sites.google.com/view/honeycatray>

## 開發環境

專案使用原生 HTML、CSS 和 JavaScript，沒有建置流程，也不需要安裝 npm 套件。

- Git
- Python 3（用來啟動本機 HTTP Server）
- 現代瀏覽器，例如 Chrome、Edge 或 Safari

在專案根目錄（`honeycat-arcade/`）啟動伺服器：

```bash
python -m http.server 8000
```

接著開啟 <http://localhost:8000>。完成後，在執行伺服器的終端機按 `Ctrl+C` 停止。

## 建議的 Git 流程

若你不是此 Repository 的協作者，請先 Fork Repository，再將自己的 Fork 複製到本機。建立分支進行修改，不要直接在 `main` 上工作：

```bash
git switch -c feat/short-description
```

分支名稱可依變更類型使用 `feat/`、`fix/`、`docs/` 或 `refactor/` 等前綴。請讓每個 Pull Request 聚焦於一項目的，避免混入無關修改。

提交訊息請簡短描述變更，例如：

```text
feat: add a new arcade game
fix: stop the game timer on close
docs: clarify local development steps
```

上述格式是建議，重點是讓提交內容清楚易懂。

## 程式碼與架構規範

- 維持原生 HTML、CSS、JavaScript 與傳統 `<script src="..."></script>` 載入方式；未經討論不要加入框架、打包工具或新的外部依賴。
- 平台共用功能放在 `js/app.js`、`js/storage.js` 與 `css/main.css`；不要將特定遊戲的規則塞進平台核心。
- 每款遊戲應有獨立的 `js/games/<game-id>.js` 與 `css/games/<game-id>.css`，並註冊到 `window.MiniArcadeGames`。平台會從註冊表載入遊戲。
- **對外品牌名與底層相容介面解耦**：對外顯示品牌、頁面標題、PWA Manifest 與文件統一使用 `Honeycat Arcade`；底層既有全域介面（`window.MiniArcadeGames`、`window.MiniArcadeStorage`、`window.MiniArcadeAudio`、`window.MiniArcadeVirtualJoystick`、`window.MiniArcadeUtils`）以及舊版遷移儲存鍵（`miniArcade_*`）維持既有相容命名，請勿任意更名破壞既有模組或使用者資料。
- 遊戲以 `launch(container, api)` 啟動，並回傳至少包含 `togglePause` 和 `destroy` 的物件。需要時才加入其他生命週期方法。
- 分數及遊戲結果透過平台提供的 `api.updateScore()` 和 `api.recordScore()` 處理；遊戲資料統一透過 `js/storage.js` 存取，不要另外建立儲存系統。
- **版本化儲存鍵與相容遷移規範**：新增或演進 `localStorage` 儲存鍵應遵循 `hc-arcade:v1:<scope>:<name>` 格式（例如 `hc-arcade:v1:game:<gameId>:stats`、`hc-arcade:v1:game:<gameId>:lastPlayed`、`hc-arcade:v1:setting:<name>`），並於儲存層維持對舊版 `miniArcade_*` 儲存鍵的向下相容讀取與自動遷移，避免遺失既有玩家紀錄與設定。
- 遊戲關閉或重新啟動時，請清除計時器、動畫與事件監聽器，避免重複啟動或背景執行。
- 鍵盤操作只攔截遊戲實際使用的按鍵；使用方向鍵時適當呼叫 `event.preventDefault()`，避免頁面意外捲動。
- 行動裝置體驗是必要考量，不要只把桌面版縮小。設計版面時須考慮直向與橫向、小螢幕空間、觸控操作與可讀性；觸控目標應易於點擊，互動不可只依賴 hover 或鍵盤。
- 遊戲若以鍵盤為主要操作方式，請評估並提供適合行動裝置的觸控操作；若遊戲玩法不適合觸控，請在說明中明確指出限制。
- 保持介面簡潔、回應式，並確認遊戲畫面不會在窄螢幕溢出。所有必要資源應放在 Repository 中，確保離線可用。
- 若新增遊戲或樣式，請在 `index.html` 加入對應的 CSS 與 JavaScript `<script>`，並遵循既有的載入順序。
- 請優先做範圍明確、必要的修改；若提議調整平台架構，請在 Pull Request 中說明原因與影響。

## 測試與自我檢查

目前 Repository 沒有設定建置指令，僅提供輕量煙霧測試腳本（`.github/scripts/smoke_test.py`）。請使用上方的本機伺服器，在瀏覽器實際檢查變更；不要為了執行測試而額外引入前端套件或建置工具。

依變更內容檢查以下項目：

- 首頁載入正常，瀏覽器主控台沒有新增錯誤。
- 遊戲可以啟動、操作、暫停、繼續、重新開始及關閉；關閉後再啟動時沒有重複的計時器或事件。
- 分數、最高分與遊戲紀錄正常；若變更涉及資料儲存，請確認重新載入頁面後資料仍符合預期。
- 鍵盤操作不會意外捲動頁面；遊戲畫面在桌面與窄螢幕尺寸下都沒有溢出。
- 在行動裝置或瀏覽器的裝置模擬中，以窄螢幕直向及橫向檢查版面；確認文字易讀、觸控目標易於操作、遊戲控制不被遮擋，且操作不會造成非預期頁面捲動。若無法實機測試，請註明使用的模擬方式。
- 樣式或互動變更已在適用的瀏覽器確認。若無法測試某個平台或瀏覽器，請在 Pull Request 中註明。

若修改只涉及文件，請檢查連結、命令與檔案路徑是否正確。

## Pull Request

提交 Pull Request 前，請同步目標分支的最新變更，確認差異中沒有無關檔案，並提供清楚的標題與說明。說明內容請包含：

- 變更內容與原因
- 如何驗證，以及驗證結果
- 尚未驗證的項目或已知限制（若有）
- UI 變更的截圖或短片（若有助於理解）；行動版介面變更請盡量附上手機尺寸畫面

若變更涉及遊戲規則、操作方式或平台共用行為，請在說明中交代預期行為與使用者可見的影響。維護者可能會要求補充說明或調整，感謝你一同讓 Honeycat Arcade 更好維護。
