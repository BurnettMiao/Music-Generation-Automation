# Music Generation Automation

透過 ACE-Step 的 Gradio API 批次生成音樂，並將產生的音訊與 JSON 等回傳檔案複製到指定資料夾。

## 首次從 GitHub 下載後啟動

### 1. 準備執行環境

- 安裝 Node.js 與 npm。專案使用的 `@gradio/client` 要求 Node.js 18 以上。
- 另行安裝並啟動 ACE-Step 的 Gradio 服務；本專案只有自動化腳本，不包含 ACE-Step、模型或其執行環境。
- 目前腳本會直接複製 ACE-Step 回傳的本機檔案路徑，因此請在 ACE-Step 所在的同一台電腦執行，且需有權限讀取生成檔案。

在終端機確認 Node.js 與 npm 已可使用：

```bash
node --version
npm --version
```

### 2. 進入專案並安裝套件

如果使用 GitHub 的 **Code → Download ZIP**，先解壓縮，再於終端機進入解壓縮後的專案資料夾。若使用 `git clone`，則進入 clone 下來的資料夾。

例如（請依實際資料夾名稱調整）：

```bash
cd Music-Generation-Automation
npm ci
```

`npm ci` 會依照 `package-lock.json` 安裝套件。`node_modules/` 不會放進 Git，首次下載後必須安裝。

### 3. 確認 ACE-Step 已啟動

先啟動 ACE-Step，並用瀏覽器確認可開啟：

```text
http://127.0.0.1:7860/
```

保持 ACE-Step 服務運行。如果服務使用其他連接埠，請修改 `index.mjs` 的連線網址：

```js
const client = await Client.connect('http://127.0.0.1:7860/');
```

腳本目前呼叫 `/generation_wrapper`，其參數與回傳格式需與你的 ACE-Step 版本相容。

### 4. 設定音樂內容與儲存位置

開啟 `index.mjs`，先將 `musicCaption` 中的「請輸入提示詞」替換成實際的音樂描述，再啟動生成。保留前後的反引號與 `.trim()`，描述可以分成多行。

例如，想生成溫暖、放鬆的 Lo-Fi 器樂，可以填入：

```js
// ***** Music Caption *****
const musicCaption = `
A warm, relaxing lo-fi instrumental with soft electric piano,
mellow saxophone, gentle drums, and subtle vinyl texture.
Instrumental only, no vocals.
`.trim();
```

提示詞可描述音樂風格、樂器、情緒及是否有人聲。目前 `param_1` 設為 `[Instrumental]`，此範例也採用純器樂描述。

其餘設定可依需求調整：

| 設定 | 用途 | 目前值 |
| --- | --- | --- |
| `musicCaption` | 音樂風格描述 | `請輸入提示詞`（執行前需替換） |
| `outputDir` | 檔案儲存路徑 | `./output` |
| `minBpm`、`maxBpm` | 每批隨機 BPM 的範圍 | 72～84 |
| `param_11` | 每首音樂長度（秒） | 210 |
| `param_12` | 每批生成數量 | 2 |
| `totalBatches` | 執行批次數量 | 5 |

目前預設會執行 5 批，每批 2 首，預計生成 10 首，每首 3 分 30 秒。首次試跑可先把 `totalBatches` 改為 `1`。

預設將生成檔案儲存到專案內的 `output/`，此目錄已被 Git 忽略，生成檔案不會加入版控：

```js
const outputDir = './output';
```

儲存資料夾會自動建立，不需要手動建立。相對路徑以執行指令時所在的資料夾為基準，請從本專案根目錄啟動。

### 5. 啟動自動生成

在專案根目錄執行：

```bash
node index.mjs
```

連線成功後，終端機會顯示 `ACE-Step 連線成功`，接著開始批次生成，並顯示進度與儲存結果。看到 `所有音樂生成完畢！` 即表示任務完成。

之後再次執行時，只需先啟動 ACE-Step，再於專案根目錄執行 `node index.mjs`。若下載了更新且 `package-lock.json` 有變更，再執行一次 `npm ci`。

## 常見問題

- **無法連線到 ACE-Step**：確認服務已啟動，且 `index.mjs` 的網址及連接埠正確。
- **找不到套件 `@gradio/client`**：在專案根目錄執行 `npm ci`。
- **API 端點或參數錯誤**：確認 ACE-Step 提供 `/generation_wrapper`，且參數及回傳格式與 `index.mjs` 相符。
- **複製檔案失敗**：確認 ACE-Step 回傳的檔案路徑可從執行腳本的環境讀取，且輸出資料夾可寫入。腳本遇到同名檔案會報錯，請調整儲存位置或移開同名檔案後重試。
- **下載後沒有 `Music-Caption/` 或 `output/`**：這兩個目錄已排除版控。請直接在 `index.mjs` 的 `musicCaption` 填入提示詞，不需要建立 `Music-Caption/`；輸出資料夾會在儲存時自動建立。
