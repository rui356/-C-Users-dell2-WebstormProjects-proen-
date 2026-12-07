# AGENTS.md

このリポジトリで作業する AI エージェント／開発者向けの一般的な情報です。

## プロジェクト概要

「わくわく元素たんけん」— 奥州宇宙遊学館をモデルにした科学館をめぐり、QRコードから元素カードを集め、惑星を調査し、電気分解の反応式を組み立てる学習型 Web ゲーム。
館内エリアのQRコードを読み取る（またはコードを手入力する）→ 展示クイズ → 元素カード獲得、という流れで進み、進捗は SQLite に保存されます。

- フロントエンド: HTML / CSS / Vanilla JS（ES Modules）+ Bootstrap 5 + jsQR
- バックエンド: Node.js 20+ / Express 5 / better-sqlite3（CommonJS）
- デザイン: 「元素観測所 / ELEMENT OBSERVATORY」のフィールドノート風（墨・紙・朱、Shippori Mincho + IBM Plex Mono）

## コマンド

```bash
npm install     # 依存関係のインストール
npm start       # 本番起動（http://localhost:3000）
npm run dev     # node --watch で自動再起動
npm run qr      # client/assets/qr/*.svg を seed.js から再生成
npm run check   # クライアント ES Modules の構文チェック
```

- Windows PowerShell で `npm` が実行ポリシーにブロックされる場合は `cmd /c "npm start"` を使う。
- ポート変更: `set PORT=4000 && npm start`（Windows） / `PORT=4000 npm start`（macOS・Linux）。
- テストランナーは未導入。UI 確認はブラウザ、API 確認は `curl` または `Invoke-RestMethod` で行う。
- カメラ（QR読み取り）は `localhost` または HTTPS でのみ動作する。LAN の HTTP では手動コード入力を使う。

## ディレクトリ構成

```
client/                 フロントエンド（静的配信）
  index.html            アプリシェル
  qr-sheet.html         掲示用QRコード一覧（印刷用）
  assets/favicon.svg
  assets/elements/      元素イラストSVG（自作・10種）
  assets/qr/            展示QRコードSVG（e1〜e6）
  css/
    observatory.css         デザイントークン・基本レイアウト・館内/ギャラリー
    observatory-views.css   惑星・電気分解・ロードマップ・図鑑
    observatory-dossier.css モーダル・クイズ・QRパネル・電解ビルダー
  js/
    app.js              起動・ルーティング・共通 UI
    store.js            クライアント状態
    api.js              API クライアント
    views.js            各ビューの描画
    flows.js            QR・クイズ・惑星・電解ビルダーのフロー
    roadmap.js          SVG ロードマップ描画
    compounds.js        化合物マップ描画・フォーカス
    text.js             ふつう／ひらがな表示の切り替え
    tutorial.js         初回チュートリアル
    dnd.js              ドラッグ＆ドロップ（Pointer Events）
    ui.js               トースト・モーダル等の小物
server/                 バックエンド（CommonJS）
  app.js                Express エントリポイント
  config.js             パス設定
  db.js                 SQLite 接続・スキーマ・シード投入
  data/seed.js          図鑑データ（元素・展示・惑星・電気分解・化合物）
  lib/api-error.js
  routes/api.js         REST API
  services/museum-service.js  図鑑取得・スキャン・回答処理・リセット
scripts/
  generate-qr.js        展示QRコードSVGの生成
  check-modules.js      クライアントES Modulesの構文チェック
data/                   SQLite（実行時生成、Git 管理外）
```

Bootstrap / jsQR は `node_modules` から `/vendor/bootstrap`・`/vendor/jsqr` として配信（CDN 非依存）。

## コーディング規約

- インデントは 2 スペース、シングルクォート、セミコロンあり。
- フロントエンドは ES Modules（`import` / `export`）、バックエンドは CommonJS（`require` / `module.exports`）。
- CSS は既存ファイルの役割に合わせて追記する。デザイントークンは `observatory.css` の `:root` を基準にする。
- UI 文言は日本語、英字ラベルはモノスペースのアクセントとして使う。
- 新しい元素・展示・惑星・電気分解は `server/data/seed.js` に追加する（起動時に upsert される）。
- 展示を追加したら `npm run qr` でQRコードSVGを再生成する。
- クイズの正解と生成物の `correct` フラグはサーバー側のみで保持し、クライアントへ返さない。
- API エラーは `ApiError` を使い、日本語メッセージを返す。

## API 概要

ベース URL: `/api`

| メソッド | パス | 説明 |
| --- | --- | --- |
| GET | `/health` | ヘルスチェック |
| GET | `/bootstrap` | 図鑑 + 進捗 |
| GET | `/state` | 進捗のみ |
| POST | `/scan` | `{ code }` を照合し、スキャン記録と展示情報を返す |
| POST | `/exhibits/:id/answer` | `{ answer, scanId? }` |
| POST | `/planets/:id/answer` | `{ answer }` |
| POST | `/reactions/:id/check` | `{ products }` 右辺の生成物だけを検証 |
| POST | `/reactions/:id/answer` | `{ answer, products }` 電極クイズ |
| POST | `/reset` | 進捗初期化 |

## データと環境

- DB: `data/museum.db`（`-wal` / `-shm` が併存する場合あり）
- 上記は `.gitignore` 対象。**コミットしないこと。** `.idea/` も管理外。
- DB を作り直す場合はサーバー停止後に `data/museum.db*` を削除して再起動（図鑑マスタは自動再投入、進捗は消える）。
- 進捗だけ初期化する場合は画面の「リセット」または `POST /api/reset`。
- 旧フォト機能の `photos` / `chemicals` テーブルが残っている場合があるが、現在は未使用。

## 変更時のチェックリスト

1. `npm start` で起動し、`/api/health` が 200 を返すことを確認。
2. 各ビュー（ホーム・館内・ロードマップ・惑星・電解・カード帳・化合物）とヘッダーメニューをデスクトップ幅で確認。
3. 390px 幅で横スクロールが発生しないこと、モーダルが画面内に収まることを確認。
4. QRコードの手動入力 → 展示クイズ、電気分解ビルダーのドラッグ＆ドロップと電極クイズを確認。
5. ブラウザのコンソールエラーがないこと（`npm run qr` 後にQR画像が表示されることも確認）。
6. `git status` で `data/`・`server.log`・`.idea/` が含まれていないことを確認。
