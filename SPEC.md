# Snake-114 — 規格書 (SPEC)

目的
-----
此文件為學習用規格書，說明專案目前的實作細節（資料結構、繪製、輸入處理、遊戲流程等），並列出已知問題與建議改進方向，協助快速理解 `main.js` 的行為並做後續修改。

檔案總覽
---------
- `index.html`：頁面骨架，提供 `#gameBoard`、`#startBtn`、`#pauseBtn`、`#score`。
- `style.css`：樣式（CSS Grid 作為遊戲格子）；定義 `.cell`, `.snake`, `.food`。
- `main.js`：所有遊戲邏輯（常數、狀態變數、工具函式、遊戲更新/繪製、事件綁定、主迴圈）。

主要 DOM 元素
----------------
- `#gameBoard`：遊戲格子容器（以 CSS Grid 呈現 30×30）。
- `#startBtn`：開始 / 重新開始按鈕，綁定 `startGame()`。
- `#pauseBtn`：暫停/繼續按鈕，綁定 `togglePause()`。
- `#score`：分數顯示文字節點。

主要常數與狀態變數（在 `main.js`）
--------------------------------
- `GRID_SIZE`（數字）: 格子數量（目前 `30`）。
- `board`（DOM element）: `document.getElementById('gameBoard')`。
- `snake`（陣列）: 儲存身體段陣列，每個元素為 `{x, y}`，頭在 `snake[0]`。
- `direction`（物件）: 當前移動方向 `{x, y}`。
- `nextDirection`（物件）: 下一個欲變更方向（由鍵盤事件寫入），在每個更新 tick 時同步到 `direction`。
- `food`（物件）: 食物座標 `{x, y}`。
- `score`（數字）: 分數。
- `speed`（數字，ms）: 主迴圈間隔毫秒數（越小越快）。
- `gameInterval`（interval id 或 null）: `setInterval` 的回傳值。
- `isRunning`（布林）: 遊戲是否為運行狀態。

工具函式（概念與作法）
-------------------------
- `randomFood()`：回傳一個隨機座標 `{x: rand, y: rand}`，範圍 `0..GRID_SIZE-1`。實作未檢查該位置是否被蛇身佔據。
- `wrapPosition({x,y})`：負責邊界包裹（wrap-around），若越界則從另一邊出現。
- `isCollision({x,y})`：檢查給定座標是否與 `snake` 任一段重疊（使用 `Array.prototype.some`）。
- `moveSnake()`：把 `nextDirection` 複製給 `direction`，計算新頭座標 (head + direction)，呼叫 `wrapPosition` 並回傳新頭。

地圖繪製（Map drawing）
------------------------
實作方式：不使用 Canvas，而是以 DOM `div` 網格來繪製。
- 在 `initBoard()` 中清空 `board.innerHTML`，然後以兩層迴圈（y, x）建立 `GRID_SIZE * GRID_SIZE` 個 `div.cell`，每個 cell 設定 `data-x` 與 `data-y`。
- `style.css` 透過 `#gameBoard { display: grid; grid-template-columns: repeat(30,1fr); grid-template-rows: repeat(30,1fr); }` 將 `div.cell` 排成 30×30 的視覺格子。
- 每次繪製時，使用 `clearBoard()`（遍歷 `.cell`，移除 `snake` 與 `food` 兩個 class），接著 `drawFood()` 與 `drawSnake()`：分別找到對應 `data-x`/`data-y` 的 cell 並加入 `.food` 或 `.snake` class。

讓貪食蛇可以用方向鍵移動（Movement via arrow keys）
----------------------------------------------------------------
流程：
- 全域鍵盤監聽 `window.addEventListener('keydown', handleKey)`。
- `handleKey(e)` 根據 `e.code`（例如 `ArrowUp`）映射到方向向量，例如 `{x:0,y:-1}`。若新方向不是與當前 `direction` 相反（用了 `newDir.x + direction.x !== 0 || newDir.y + direction.y !== 0` 判斷），則把 `nextDirection = newDir`。
- 每個 tick（由 `setInterval(gameLoop, speed)` 呼叫）會執行 `moveSnake()`：把 `nextDirection` 同步到 `direction` 並計算新頭。
- 計算新頭完畢後（在 `update()` 中），呼叫 `isCollision(newHead)` 決定是否死亡，否則把 `newHead` `unshift` 到 `snake`。若沒有吃到食物，則把 `snake.pop()` 移除尾部，完成移動；否則保留尾部造成成長。

產生貪食蛇的食物（Food generation）
----------------------------------
- `randomFood()` 回傳隨機 `{x,y}`。
- 當 `handleFood(head)` 發現 `head` 與 `food` 相同時：
  - `score++` 並更新 `#score` 文本。
  - 生成新的 `food = randomFood()`。
  - 提高速度（`speed = Math.max(10, speed - 2)`）並 `clearInterval` 與 `setInterval` 以新的 `speed` 重新啟動主迴圈。
- 注意：目前 `randomFood()` 不會檢查新座標是否落在蛇身上（可能會產生在蛇身）。

貪食蛇吃到食物會變長（Growth）
-----------------------------------
- 在 `update()` 中，執行 `snake.unshift(newHead)` 將新頭加入陣列。如果 `handleFood(newHead)` 回傳 `true`（代表吃到食物），則不呼叫 `snake.pop()`，因此蛇身長度增加 1；若未吃到，則呼叫 `snake.pop()` 以維持長度不變。

貪食蛇吃到自己會死（Self-collision / Death）
------------------------------------------------
- 在 `update()` 中，新頭計算後立即呼叫 `isCollision(newHead)`；若回傳 `true`，則 `clearInterval(gameInterval)`、`isRunning = false`、並 `alert('Game Over')`。此為當前的死亡處理流程。

重新開始按鈕（Restart）
-------------------------
- `#startBtn` 綁定 `startGame()`。`startGame()` 的行為：
  - `clearInterval(gameInterval)` 清除任何現存 interval。
  - `initBoard()` 重建格子 DOM。
  - 初始化 `snake = [{x:2,y:0},{x:1,y:0},{x:0,y:0}]`（初始長度 3，往右移動）。
  - 設定 `direction = {x:1,y:0}` 與 `nextDirection = {...direction}`。
  - `food = randomFood()`、`score = 0`、`speed = 200`、`isRunning = true`。
  - 更新 `#score` 文本並 `gameInterval = setInterval(gameLoop, speed)` 啟動主迴圈。
- 因此目前 `Start` 同時也可當作重新開始（restart）使用。

暫停遊戲（Pause / Resume）
---------------------------
- `#pauseBtn` 綁定 `togglePause()`。
- `togglePause()` 的邏輯：
  - 如果 `!isRunning`（遊戲沒在跑）就 `return`；也就是當遊戲尚未開始或已經結束時，按 Pause 不會有反應。
  - 若 `gameInterval` 存在（代表正在運行），則 `clearInterval(gameInterval)` 並把 `gameInterval = null`（暫停）。
  - 若 `gameInterval` 為 `null`（代表被暫停），則 `gameInterval = setInterval(gameLoop, speed)`（繼續）。
- 注意：UI 上按鈕文字沒有隨狀態切換（仍顯示 `Pause`），且 `isRunning` 在暫停時仍保持 `true`。

初始化流程與主迴圈（Init & Main loop）
------------------------------------
- 檔案載入 (`main.js` 執行) 時會先宣告狀態變數然後呼叫 `initBoard()` 以建立空格子。然後綁定事件：
  - `startBtn` -> `startGame()`。
  - `pauseBtn` -> `togglePause()`。
  - `window` -> `keydown` -> `handleKey()`。
- 使用 `setInterval(gameLoop, speed)` 作為主迴圈，`gameLoop()` 每次執行做：
  1. 若 `!isRunning` 則直接 return（不執行）。
  2. 呼叫 `update()`（計算新頭、檢查碰撞、處理吃食物、更新 snake 陣列）。
  3. 呼叫 `draw()`（清板、畫食物、畫蛇）。

已知問題與行為差異（Issues & Edge Cases）
------------------------------------------
1. 食物可能生成在蛇身上：`randomFood()` 不檢查是否與 `snake` 重疊，可能導致生成於蛇身，造成不良體驗或不可吃的狀態。
2. 尾巴重入的誤判 collision（false-positive）：程式在計算新頭後立即以 `isCollision(newHead)` 判斷死亡，且只有在確定非吃食物時才會 `pop()` 尾巴。當蛇前進至剛好要被尾巴移出的那個格子時（正常允許的情況），目前會被視為碰撞而導致死亡。理想行為是：判斷碰撞時排除將被移除的尾巴（即先檢查是否會吃食物，如果不吃則「允許進入目前尾巴的位置」）。
3. 鍵盤事件於遊戲未開始前可能造成例外：`handleKey()` 使用 `direction` 當前值來判斷反向，若玩家在尚未呼叫 `startGame()`（`direction` 尚未初始化）就按方向鍵，可能會讀取到 `undefined`（視情況會拋錯或行為不可預期）。目前程式在載入時就綁定 `keydown`。
4. Pause 行為不直觀：按鈕文字不會變為 `Resume`，`togglePause()` 在 `isRunning === false`（例如遊戲結束）時無作用，這可能讓使用者困惑。
5. 繪製效能：每次 redraw 使用 `document.querySelector` 查找 cell，對大格子或高更新率可能產生效能負擔。可改為緩存 cell 參考或改用 Canvas 來優化。
6. 邊界行為是「穿牆包裹」：`wrapPosition` 將超出邊界的座標轉回另一邊。若希望牆壁即結束遊戲，需修改邊界處理。

建議修正與改進選項
---------------------
- 食物生成安全化：讓 `randomFood()` 重試直到其座標不與 `snake` 重疊，或先產生所有可用空格再隨機挑選。
- 修正尾巴重入誤判：在 `update()` 流程中，先判斷是否會吃食物（compare `newHead` 與 `food`）；若不吃則應忽略（或先暫時移除）目前尾巴座標再檢查 `isCollision`，或改寫 `isCollision` 以忽略尾巴最後一個 segment 在非吃食物情況下的佔用。
- 鍵盤綁定安全化：讓 `handleKey()` 在 `direction` 未初始化時直接 return，或在首次鍵盤輸入時觸發 `startGame()`（視 UX 考量）。
- Pause UX：更新 `#pauseBtn` 文案以反映 `Paused` / `Resume`，並允許在遊戲結束後顯示合適的狀態（或禁用按鈕）。
- 繪製優化：把 cell DOM 節點緩存為二維陣列 `cells[y][x]` 或使用 Canvas 繪製以減少 DOM 操作。
- 增加 Restart 按鈕或把 `#startBtn` 的文案在遊戲中更新為 `Restart`。

如何執行（快速測試）
-----------------------
1. 在本地開啟 `index.html`（例如用瀏覽器直接打開或啟用簡單的 HTTP server）。
2. 按 `Start` 開始遊戲。使用鍵盤方向鍵控制（上下左右）。按 `Pause` 可暫停/繼續（目前按鈕文字不變）。

重要函式索引（`main.js`）
--------------------------------
- `randomFood()` — 生成食物座標。
- `wrapPosition(pos)` — 邊界包裹。
- `isCollision(pos)` — 檢查是否與蛇身重疊。
- `moveSnake()` — 計算新頭（使用 `nextDirection`）。
- `initBoard()` — 建立格子 DOM（30×30）。
- `handleFood(head)` — 判斷吃食物並處理分數、速度、產生新食物。
- `update()` — 遊戲狀態更新（移動、碰撞判斷、成長處理）。
- `draw()` — 清板並重新繪製食物與蛇。
- `gameLoop()` — 主迴圈（由 `setInterval` 呼叫）。
- `startGame()` — 初始化遊戲並啟動主迴圈。
- `togglePause()` — 暫停 / 繼續主迴圈。
- `handleKey(e)` — 鍵盤控制，寫入 `nextDirection`。

後續可協助的項目
------------------
- 若你要：我可以直接替你修改程式來修正上述問題（例如：確保食物不生成在蛇身上、修正尾巴重入 collision、改善 Pause UX、緩存 DOM cell 或改用 Canvas）。
- 或者我可以產生一份更精簡的教學筆記，以便你用來讀程式碼（一行一行解釋）。

問題/決策清單（方便你回覆）
--------------------------------
1. 食物生成：是否要避免生成在蛇身上？（建議：是）
2. 碰撞邏輯：是否允許移動到剛好被尾巴移除的位置？（建議：允許）
3. Pause UX：是否要切換按鈕文字為 `Resume` 並允許在遊戲結束後可看狀態？（建議：是）
4. 繪製方式：是否考慮改為 Canvas（效能）或先緩存 DOM cell（簡單優化）？

---
若你同意，我可以接著提交對應的程式修改 patch，或先把這份 `SPEC.md` 調整成你要的格式（例如繁簡字、行數註記、或更詳細的每行說明）。

作者：由自動化分析與手動整理產出（針對 `main.js`, `index.html`, `style.css`）。
