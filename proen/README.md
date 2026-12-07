# わくわく元素たんけん

奥州宇宙遊学館をモデルにした科学館をめぐり、QRコードから元素カードを集め、惑星を調査し、電気分解の反応式を組み立てる学習型 Web ゲームです。
集めた元素は SVG のロードマップで惑星・電気分解とつながり、進捗はサーバー側の SQLite に保存されます。

- **フロントエンド**: HTML / CSS / Vanilla JS（ES Modules）+ Bootstrap 5 + jsQR
- **バックエンド**: Node.js + Express 5 + better-sqlite3
- **デザイン**: 「元素観測所 / ELEMENT OBSERVATORY」のフィールドノート風（墨・紙・朱）

---

## 主な機能

| ビュー | できること |
| --- | --- |
| **ホーム** | 探検の達成度と、つぎにやること（QR読み取り・惑星・反応・化合物）を表示。迷わず再開できる入口 |
| **メニュー** | ヘッダー下に開くメニューから、館内マップ・化合物マップ・惑星図鑑・反応ラボ・元素カード帳・設定を選ぶ |
| **館内** | 1F・2F の展示エリアをめぐり、QRコードを読み取る（またはコードを入力）→ 展示クイズに正解して元素カードを獲得 |
| **ロードマップ** | 惑星 → 元素 → 電気分解 の知識のつながりを SVG の曲線で表示。ノードを選ぶと関係する道が光る |
| **化合物マップ** | 元素と化合物を SVG の線で結んだ地図。構成元素をすべて発見すると、化学式・身近な使用例・豆知識が読める |
| **惑星図鑑** | 関連する元素を1つ以上集めると惑星調査が解禁。8つの惑星のクイズに挑戦 |
| **電気分解ラボ** | 左辺は固定。生成物カードをドラッグ＆ドロップ（またはタップ）で右辺に並べ、電極クイズに回答 |
| **元素カード帳** | 集めた元素カードの一覧・分類・豆知識を確認。未発見カードはロック表示。元素を含む化合物も表示 |

そのほか:

- **表示モード** — ヘッダーの「あ」ボタン、またはメニューから「ふつう／ひらがな」を切り替え。元素記号・化学式はそのまま
- **初回チュートリアル** — 初回起動時に6ステップの使い方ガイドを表示。スキップでき、メニューからいつでも再表示
- **QRコード読み取り** — カメラ（jsQR）と手動コード入力の両対応。ヘッダーのQRボタンからどの画面でも開ける。カメラは `localhost` または HTTPS でのみ動作
- **掲示用QRシート** — `client/qr-sheet.html` を開くと、館内掲示用のQRコードを印刷できる
- **ドラッグ＆ドロップ** — Pointer Events による自前実装。PC のマウスとスマートフォンのタッチの両方で操作可能
- **学習統計** — 出題数・正答率・種別ごとの回答数・最近の回答履歴をサーバーで集計
- **進捗リセット** — 確認モーダル付きで全データを初期化

---

## 必要環境

- Node.js **20 以上**（`better-sqlite3` のプリビルドを利用）
- npm 10 以上

> Windows で PowerShell の実行ポリシーにより `npm` がブロックされる場合は、`cmd /c "npm install"` のように `cmd` 経由で実行してください。

---

## セットアップと起動

```bash
# 1. 依存パッケージをインストール
npm install

# 2. サーバーを起動
npm start
```

起動後に <http://localhost:3000> を開いてください。
初回起動時に `data/museum.db` が自動生成され、元素・展示・惑星・電気分解の図鑑データが投入されます。

開発中にファイル変更を監視したい場合:

```bash
npm run dev
```

ポートを変更したい場合:

```bash
# Windows (cmd)
set PORT=4000 && npm start

# macOS / Linux
PORT=4000 npm start
```

---

## 遊び方

1. **ホーム**で「QRコードを読み取る」を押す（またはヘッダーのQRボタン）
2. 展示のそばにあるQRコードをカメラで読み取る。カメラが使えない環境では、コード入力欄に `OSAM-1F-DAICHI` のような文字列を入力
3. 展示についてのクイズに回答 → 正解すると元素カードを獲得
4. 元素がそろうと**惑星図鑑**の惑星が解禁され、調査クイズに挑戦できる
5. **電気分解ラボ**で生成物カードを右辺に並べ、「右辺をチェック」→ 電極クイズに正解すると達成
6. **化合物マップ**で、元素が結びついてできる物質を調べる
7. **メニュー**から各機能を開き、**元素カード帳**で集めた成果を確認

### QRコードの確認方法

- 掲示用シート: <http://localhost:3000/qr-sheet.html>（印刷ボタンあり）
- 展示ごとのSVG: `client/assets/qr/e1.svg` 〜 `e6.svg`
- QRの文字列を変えた場合は `server/data/seed.js` を編集して `npm run qr` を実行

### カメラについて

ブラウザのカメラ API は**セキュアコンテキスト**でのみ動作します。

- `http://localhost:3000` → カメラ利用可
- `http://192.168.x.x:3000`（LAN の HTTP）→ カメラ利用不可。手動コード入力を使用
- HTTPS で配信している場合 → カメラ利用可

---

## フォルダ構成

```
proen/
├─ client/                  # フロントエンド（静的ファイル）
│  ├─ index.html            # アプリシェル
│  ├─ qr-sheet.html         # 掲示用QRコード一覧（印刷用）
│  ├─ assets/
│  │  ├─ favicon.svg
│  │  ├─ elements/          # 元素イラストSVG（自作・10種）
│  │  └─ qr/                # 展示QRコードSVG（e1〜e6）
│  ├─ css/
│  │  ├─ observatory.css        # デザイントークン・基本レイアウト・館内/ギャラリー
│  │  ├─ observatory-views.css  # 惑星・電気分解・ロードマップ・化合物マップ
│  │  └─ observatory-dossier.css # モーダル・クイズ・QRパネル・チュートリアル
│  └─ js/
│     ├─ app.js             # 起動・ルーティング・共通UI
│     ├─ store.js           # クライアント状態
│     ├─ api.js             # API クライアント
│     ├─ views.js           # 各ビューの描画
│     ├─ flows.js           # QR・クイズ・惑星・電解ビルダーのフロー
│     ├─ roadmap.js         # SVG ロードマップ描画
│     ├─ compounds.js       # 化合物マップの描画・フォーカス
│     ├─ text.js            # ふつう／ひらがな表示の切り替え
│     ├─ tutorial.js        # 初回チュートリアル
│     ├─ dnd.js             # ドラッグ＆ドロップ
│     └─ ui.js              # トースト・モーダルなどの小物
├─ server/                  # バックエンド（CommonJS）
│  ├─ app.js                # Express エントリポイント
│  ├─ config.js             # パス設定
│  ├─ db.js                 # SQLite 接続・スキーマ・シード投入
│  ├─ data/seed.js          # 図鑑データ（元素・展示・惑星・電気分解・化合物）
│  ├─ lib/api-error.js
│  ├─ routes/api.js         # REST API
│  └─ services/museum-service.js  # 図鑑取得・スキャン・回答処理・リセット
├─ scripts/
│  ├─ generate-qr.js        # 展示QRコードSVGの生成
│  └─ check-modules.js      # クライアントES Modulesの構文チェック
├─ data/                    # SQLite データベース（実行時生成・Git 管理外）
├─ package.json
└─ README.md
```

Bootstrap と jsQR は `node_modules` から `/vendor/bootstrap`・`/vendor/jsqr` として配信するため、CDN に依存しません。

---

## API

ベース URL: `http://localhost:3000/api`

| メソッド | パス | 説明 |
| --- | --- | --- |
| `GET` | `/health` | ヘルスチェック |
| `GET` | `/bootstrap` | 図鑑データと現在の進捗をまとめて取得 |
| `GET` | `/state` | 進捗のみ取得 |
| `POST` | `/scan` | QRコード文字列 `{ code }` を照合し、スキャン記録と展示情報を返す |
| `POST` | `/exhibits/:id/answer` | 展示クイズ回答 `{ answer, scanId? }` |
| `POST` | `/planets/:id/answer` | 惑星クイズ回答 `{ answer }` |
| `POST` | `/reactions/:id/check` | 右辺の生成物 `{ products }` を検証（正解は返さない） |
| `POST` | `/reactions/:id/answer` | 電極クイズ回答 `{ answer, products }` |
| `POST` | `/reset` | 進捗を初期化 |

クイズの正解、および電気分解の生成物の `correct` フラグはサーバー側にのみ保持し、`/bootstrap` では必要枠数 `slots` だけを公開します。

### 主なデータベーステーブル

| テーブル | 内容 |
| --- | --- |
| `elements` / `exhibits` / `planets` / `reactions` / `compounds` | 図鑑マスタ（起動時に upsert） |
| `exhibit_elements` / `planet_elements` / `reaction_elements` / `compound_elements` | マスタ同士の関連（化合物は構成元素の個数も保持） |
| `scans` | QRスキャン履歴（展示ID・コード・使用日時） |
| `collected_elements` | 発見済み元素 |
| `visited_exhibits` | 訪問済み展示 |
| `planet_surveys` | 調査済み惑星 |
| `reaction_results` | 電気分解の挑戦回数と完成日時 |
| `quiz_attempts` | 回答履歴（統計用） |

進捗データは図鑑マスタの再投入では消えません。完全に初期化したい場合は画面の「リセット」または `POST /api/reset` を使用してください。

---

## データの保存場所

| パス | 内容 |
| --- | --- |
| `data/museum.db` | SQLite 本体（`-wal` / `-shm` が併存する場合あり） |

`.gitignore` 対象です。バックアップする場合は `data/museum.db*` をコピーしてください。
DB を完全に作り直すには、サーバー停止後に `data/museum.db*` を削除して再起動します（図鑑マスタは自動で再投入されます）。

---

## トラブルシューティング

**`npm` が実行できない（Windows PowerShell）**
実行ポリシーの影響です。`cmd /c "npm install"` / `cmd /c "npm start"` を使うか、PowerShell の実行ポリシーを変更してください。

**`better-sqlite3` のインストールで失敗する**
Node.js のバージョンが 20 未満だとプリビルドが一致しないことがあります。Node 20 以上に更新し、`node_modules` を削除して `npm install` をやり直してください。ビルドツールが必要な環境では Visual Studio Build Tools と Python 3 を用意してください。

**ポート 3000 が使用中**
`PORT=4000 npm start`（Windows は `set PORT=4000 && npm start`）で別ポートを指定してください。

**カメラが起動しない**
`localhost` または HTTPS で開いているか確認してください。LAN の HTTP ではブラウザがカメラを許可しません。その場合はコード入力欄に QR の文字列を入力してください。

**QRコードが読み取れない**
読み取り側のコード文字列と `server/data/seed.js` の `qrCode` が一致しているか確認し、必要なら `npm run qr` で画像を再生成してください。

**進捗を最初からやり直したい**
画面の「リセット」ボタン、または `curl -X POST http://localhost:3000/api/reset` を実行してください。

---

## ライセンス

MIT
