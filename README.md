# インフラ切り分けシミュレーター

構成図を見ながら、障害の切り分け手順と判断根拠を練習する静的Webアプリ（React + TypeScript + Vite、GitHub Pages 配置）。

## コマンド

| コマンド | 内容 |
| --- | --- |
| `npm install` | 依存関係のインストール |
| `npm run dev` | 開発サーバー（http://localhost:5173/） |
| `npm test` | 単体テスト（集計ロジック・シナリオ検証） |
| `npm run index` | シナリオファイルから一覧（`public/scenarios/index.json`）を作り直す |
| `npm run validate` | シナリオJSONの検証だけを実行 |
| `npm run glossary` | 用語ごとに「その用語が出てくるシナリオ」を集め、`public/glossary-links.json` を作り直す |
| `npm run build` | 一覧の作成 → 検証 → 用語集のリンク作成 → 型チェック → ビルド（`dist/`）。検証エラーが1件でもあれば失敗 |
| `npm run preview` | ビルド結果の確認（http://localhost:4173/infra-sim/） |

## シナリオの追加

### 画面から作る（プログラムの知識は不要）

公開サイトの「問題をつくる」（`#/editor`、ホームとシナリオ一覧の下にリンクあり）で、入力欄をうめるだけで作れる。

- 白紙から・今ある問題をコピーして・今ある問題を直す・保存したファイルから続ける、の4通りで始められる
- 入力中はこのブラウザに自動で下書き保存される。図は入力に合わせてその場で描かれる
- 「確認・提出」で入力の抜けや決まりごとのチェック、実際の画面での試しプレイ（学習記録には残らない）ができる
- 提出は、GitHub の提出画面に中身を貼り付けてプルリクエストを作るか、ファイルを保存して管理者に送る
- プルリクエストでは `.github/workflows/check.yml` がテストとビルド（シナリオ検証を含む）を自動で実行する

### ファイルを直接書く

1. `public/scenarios/<id>.json` を作る（ファイル名と `id` を一致させる）
2. `npm run validate` で確認する

一覧（`index.json`）は `npm run index` でファイルから作り直される（`npm run build` でも自動で実行）。並び順は主な領域 → Entry/Standard → それまでの順で、新しいものはそのグループの最後に入る。

型は `src/types/scenario.ts`、作成ルールは仕様書「7. シナリオ作成ルール」を参照。

### 文章の書き方（インフラ初学者向け）

- です・ます調で、やわらかく書く（「〜してはいけない」より「〜してしまいます」「〜しましょう」）
- 専門用語は初めて出たときに、短い言いかえを括弧で添える（例：デフォルトゲートウェイ（別のネットワークへの出口））
- `explanation` は2〜4文で、画面に出ている情報を根拠に書く
  - 正解：「何が分かったか（根拠）→ だからこう考えられる → この操作のよい点」
  - 不正解：「そう考えたくなる理由に寄りそう → 画面のどの情報と合わないか → 代わりにどう考えるか」
- 各ステップの `detail`（くわしい解説）には、そのステップで使う用語やしくみを2〜3文で書く（正解したあとに表示される）
- `impactWarning` は「その操作で誰の仕事がどう止まるか」を具体的に書く
- `keyTakeaway` は現場でそのまま思い出せる1文にする

## 用語集

- 用語は `src/data/glossary.ts` に書く（`id` は英小文字とハイフン、`short` はポップアップ用の1文、`body` は用語集のページ用の2〜3文）
- 本文で別の書き方をしている場合は `aliases` に足す（同じ書き方を2つの用語に登録するとテストが失敗する）
- シナリオの本文に出てくる用語には、自動で点線の下線が付き、押すと短い説明が出る（同じ文章の中では最初の1回だけ）
- 用語やシナリオを変えたら `npm run glossary` で `public/glossary-links.json` を作り直す（`npm run build` でも自動で作り直される）

## デプロイ

`main` への push で `.github/workflows/deploy.yml` が動き、GitHub Pages に公開される。
初回のみ、リポジトリの Settings → Pages → Source を「GitHub Actions」にする。
公開パスはリポジトリ名から自動で決まる（ローカルビルドの既定は `/infra-sim/`、変えるときは `VITE_BASE` を指定）。

## 構成

- `src/lib/validateScenario.ts` — シナリオ検証（ビルド前スクリプトと実行時の型ガードで共用）
- `src/lib/progressStore.ts` — 進捗の記録・集計（純粋関数）と LocalStorage 読み書き（キー `infra-sim:progress:v1`）
- `src/lib/weakDomains.ts` — 苦手領域（5ステップ以上・初回正答率70%未満、最大3件）と推奨シナリオ
- `src/lib/layout.ts` — 構成図の自動レイアウト（segment ごとに段組み）
- `src/components/TopologyDiagram.tsx` — SVG構成図（強調表示・クリックで詳細）
- `src/lib/glossaryMatch.ts` — 本文から用語を見つける処理（長い書き方を優先し、単語の途中には反応しない）
- `src/lib/scenarioDraft.ts` — 「問題をつくる」画面の下書きの操作・入力チェック・提出用の JSON 作成
- `src/pages/EditorPage.tsx`, `src/components/editor/` — 「問題をつくる」画面
- `src/components/GlossaryText.tsx` — 本文の用語に下線を付け、押すと説明のポップアップを出す
