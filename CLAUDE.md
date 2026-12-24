# Nitpicker - AI Agent Guide

## 概要

Nitpicker は Web サイト全体をヘッドレスブラウザでクロールし、メタデータ・リンク構造・リソース・HTML スナップショットを`.nitpicker`アーカイブ（tar + SQLite）に保存するクローラー＋監査ツール。保存したアーカイブを Google Sheets レポートやローカルビューアで確認できる。Lerna + Yarn Workspaces のモノレポ（`@nitpicker/*` + test-server）。

## プロジェクト構成

作業前に以下のファイルを確認し、プロジェクトの状態を把握すること。コードの構成は「実装把握の入口」の ARCHITECTURE.md が索引:

- `package.json` — scripts、依存関係、パッケージマネージャ（volta/packageManager）
- `lerna.json` — モノレポ構成、バージョン管理モード
- `tsconfig.json` — TypeScript 設定
- `vitest.config.ts`/`vitest.api.config.ts`/`vitest.e2e.config.ts` — テスト設定
- `rust-toolchain.toml` — Rust ツールチェーンのバージョン

## コマンド

CLI の使い方は「CLI コマンド」、テスト・ビルド・lint のコマンドと注意は「テスト・ビルド・lint」、実行の制約は「コマンド制約」の節にある。

## 実装把握の入口

コードを読み始める前に **[ARCHITECTURE.md](./ARCHITECTURE.md)** を読むこと。全体地図・境界と所有権・依存方向・不変条件・負の知識・変更種別ごとの Reading paths（読むファイル順）を索引化してある。実装詳細の正は各ソースの JSDoc。

## viewer UI 開発

`@nitpicker/viewer`の`web/components/*`はデータ取得（react-query hooks・API 呼び出し）に直接関係しない UI のみの改善であれば、Storybook（`yarn workspace @nitpicker/viewer storybook`）で対象コンポーネントを単独表示しながら確認・改善すること。データ取得を伴う変更（画面・API の追加等）は ARCHITECTURE.md の Reading paths を参照。

## CLI コマンド

```sh
npx @nitpicker/cli crawl <URL> [<URL>...]              # クロールして .nitpicker 生成（複数 URL で multi-root、TTY実行中は parallels/exclude 等を対話入力可。完了時にテンプレート分類を自動実行、--skip-templates で省略）
npx @nitpicker/cli crawl <URL> --authorization "Bearer $TOKEN"  # 任意リクエストヘッダ付きクロール（--header "X-Api-Key: ..." / --header-file。スコープ内のみ送信・値は保存しない。再クロール系モードでは再指定が必要）
npx @nitpicker/cli crawl <archive> --append <URL>      # 既存アーカイブに起点を追加クロール
npx @nitpicker/cli crawl <archive> --retry-failed      # 失敗ページのみ再取得（永続失敗は自動除外）
npx @nitpicker/cli crawl <archive> --inventory <urls.txt>  # URL リストとの突合で未発見ページを取り込み
npx @nitpicker/cli crawl <archive> --recrawl <urls.txt>    # URL リストの既存ページを再取得＋未発見ページを取り込み
npx @nitpicker/cli report <file>                       # Google Sheets レポート生成
npx @nitpicker/cli report <file> -H                    # viewer サマリ + inner ページ一覧の静的HTML生成
npx @nitpicker/cli report <file> -H --urls <urls.txt>  # URL リストに一致するページのみレポート（--html-dirs と AND 併用可）
npx @nitpicker/cli pipeline <URL>                      # crawl → report を直列実行
npx @nitpicker/cli query <file> <sub-command>          # アーカイブへのクエリ（JSON 出力）
npx @nitpicker/cli query <file> match-urls --urls <urls.txt>  # URL リストとアーカイブの突合結果を診断（未収録/redirect/対象外/取得対象外（`isTarget`）を判別）
npx @nitpicker/cli query <file> search-html --pattern <str|/re/flags>  # 保存済み HTML の文字列/正規表現検索（書き込みなし。まず --limit 0 で total 確認）
npx @nitpicker/cli query <file> match-selector --selector '<css>'  # 保存済み HTML に CSS セレクタ一致要素を持つページを列挙（DOM を作らない。+ ~ :last-child :has() は非対応でエラー。まず --limit 0 で total 確認）
npx @nitpicker/cli query <file> pages-by-resource --contentTypeCategory font  # 条件に一致するリソース（フォント等）を読み込むページを逆引き（本文は未保存なので判定は取得済みファイルの URL/MIME）
npx @nitpicker/cli query <file> resource-hosts --isExternal  # リソースのホスト別集計（サードパーティ依存の棚卸し）
npx @nitpicker/cli viewer <file-or-stub-dir>           # ローカルビューア起動（常駐、Ctrl-C で停止）
npx @nitpicker/cli viewer-build <archive> [--force]    # viewer read model を明示的に(再)ビルド + ページのテンプレート分類（--skip-templates で分類を省略）
npx @nitpicker/cli cache list [--json]                 # on-disk キャッシュ一覧（tar展開キャッシュ、サイズ・最終更新日時）
npx @nitpicker/cli cache clear [archive]               # on-disk キャッシュ全削除、または指定アーカイブのみ削除
npx @nitpicker/cli concat <a> <b> [...] -o <out>       # 複数アーカイブを結合（roots 和集合、同一 URL は最も情報量の多い観測を採用。再クロール・再昇格はしない。テンプレート分類は出力で再実行）
npx @nitpicker/cli split <archive> <URL> [...] -o <out> # 指定スコープ配下だけを新アーカイブに抽出（範囲外の被参照ページは external stub 化。テンプレート分類は出力で再実行）
```

フラグの相互排他・挙動の詳細は`--help`と各コマンド実装（`packages/@nitpicker/cli/src/commands/`）の JSDoc を参照。

## テスト・ビルド・lint

```sh
yarn test                                          # ユニットテスト（Vitest）
yarn clean:rust                                    # Rust のビルド成果物（target/）の削除（cargo clean）
yarn test:rust                                     # Rust のユニットテスト（@nitpicker/core の crate、cargo test）
yarn bench:smoke                                   # Rust 化の基準値ベンチを 2 ページ fixture で全ケース実行（値は検証しない。yarn build が必要、詳細は scripts/README.md）
yarn vitest run --config vitest.e2e.config.ts      # E2E（maxWorkers: 1、test-server はOS割り当ての動的ポート）
yarn workspace @nitpicker/viewer test:e2e          # viewer の Playwright E2E
yarn build                                         # 全パッケージビルド（@nitpicker/core のネイティブアドオンを cargo でビルドする）
yarn lint                                          # oxlint（型情報あり。各パッケージの lib/*.d.ts を読むため yarn build 済みであること）+ viewer の web/ の型検査（lint:tsc-web。build の tsc は src/ だけ）+ oxfmt + stylelint + markuplint + textlint + rustfmt + clippy。スペルチェックは無い
```

- **Rust ツールチェーン必須**: `@nitpicker/core`は Rust（napi-rs）のネイティブアドオンで、`yarn build`が`cargo build`を呼ぶ。バージョンはルートの`rust-toolchain.toml`で固定（rustup が自動取得）。セットアップは CONTRIBUTING.md。ローカルでは cargo も`yarn test:rust`/`yarn lint`/`yarn clean:rust`経由で実行し、直接叩かない（CI の`rust-test`ジョブだけは`yarn install`を省くため`test:rust`と同じコマンドを直接実行しており、`test:rust`を変えたら`.github/workflows/checks.yml`も合わせる）
- **ネイティブアドオンは prebuilt 配布のみ・フォールバックなし**: 対応は darwin-arm64 と linux-x64（glibc 2.28 以上）。ローカルビルドは`packages/@nitpicker/core/core.<platform>.node`（gitignore 済み）に置かれ、ローダーが優先的に読む

- **1関数1ファイルにはユニットテスト必須**。バグ修正や仕様が明確な変更はテストファースト
- E2E で外部リンクは`127.0.0.1`でシミュレートする（`localhost`と別ホスト名扱い）
- **git worktree からのビルドは`NX_WORKSPACE_ROOT_PATH`必須**: リポジトリ内部にネストした worktree（`.claude/worktrees/*`等）から素の`yarn build`を実行すると、Nx がルートをメインチェックアウトに誤解決し、成功表示のまま成果物がメイン側に書かれる（worktree の`lib/`は生成されない）。`NX_WORKSPACE_ROOT_PATH=<worktree絶対パス> yarn build`でルートを明示すること

## コマンド制約

- **yarn のみ使用**: npm/npx 直実行は禁止。`yarn <script>`経由で実行する
- **全体実行の強制**: 時間がかかっても`yarn build`/`yarn lint`/`yarn test`のリポジトリ全体実行を使う。`tsc`/`oxlint`/`oxfmt`の単発実行・ファイルスコープ実行（`oxlint <file>`、`oxfmt <file>`、`tsc -p <pkg>`等）は禁止
- **パッケージディレクトリに cd しない**: 常にリポジトリルートから実行する
- **main / dev ブランチでの作業・コミット禁止**: 作業開始前に`git branch --show-current`で現ブランチを確認し、`main`/`dev`にいる場合は`git switch -c <topic>`でトピックブランチを作ってから作業する
- **コマンドの連続実行禁止**: `&&`/`;`/改行連結をしない。1 回の実行で 1 コマンドのみ（permissions のパターンマッチを守るため）

## 依存関係の追加

- バージョンは固定で追加する（`yarn add foo@1.2.3`）。`^`/`~`を付けない（`.yarnrc.yml`の`defaultSemverRangePrefix: ''`で既定化されている）
- **追加したら`.github/renovate.json`の`packageRules`を確認する**。そのパッケージが既存の`groupName`グループに入るべきか、新しいグループを作るべきかを判断する
  - `config:recommended`は`group:monorepos`を含むため、**同一 monorepo から公開されるパッケージ群（`@puppeteer/*`、`@tanstack/*`、`@testing-library/*`など）は設定なしで自動的に束ねられる**。手で書く必要はない
  - 手当てが必要なのは Renovate が推測できない**ベンダー横断の結合**:
    - 本体と型定義のペア（`debug` + `@types/debug`）。DefinitelyTyped は別リポジトリで公開されるため自動グループ化されない
    - peer dependency で結ばれた別ベンダーのパッケージ
    - `resolutions`で固定しているパッケージとその利用側（現在は`google-auth-library`）
    - 自前の`@d-zero/*`パッケージ群（configs と runtime で分ける）
    - 併用が前提のツール群（`knex` + `libsql`など）
  - グループ化の基準は「**片方だけバージョンが上がった状態でビルドと型チェックが通るか**」。通らないなら同じ`groupName`にまとめる
- グループ化を怠ると、Renovate が個別に PR を作り、片方だけマージされた中間状態で CI が赤になる。結果として**両方の PR がマージできなくなる**
- グルーピングの現状は`git branch -r --list 'origin/renovate/*'`で確認できる。`*-monorepo`サフィックスのブランチは`group:monorepos`による自動グループ

## ドキュメント原則

情報は置き場で役割が決まる。**コードには How、テストコードには What、コミットログには Why、コードコメントには Why not**（Why が必要なときは Why も書く）。

- **JSDoc = 公開 API（export）の API ユーザー向け文書**: IDE ホバーで実装を読まない読者に届くため、WHAT/HOW/WHY を適切に書き、`@example`を必須とする。メインの公開 API は README にも載せる
- **非公開 API の JSDoc は必須にしない**: ただし複雑な内部モジュールの設計 WHY/Why not はファイルレベル JSDoc が推奨置き場
- **計画相対概念の禁止**: 実装計画に由来する相対概念（Phase/Step 番号、「本 PR」「今回」「旧実装」「導入予定」）を JSDoc・テスト名・ドキュメントに書かない。現在の挙動と意図的な不在（Why not）として自己完結に書く。コードコメント・JSDoc・テスト名に issue/PR 番号も書かず、理由そのものを書く（例外は PR 本文とコミットメッセージ）。リトマス試験:「その語彙はコードに実在するか、計画会話にしか存在しないか」
- **ドキュメントと実装の矛盾**: 実装詳細の矛盾は実装が正としてドキュメントを直す。ARCHITECTURE.md の不変条件・境界との矛盾は実装が設計違反の可能性を先に調査する（検出ゲートは PR ごとの`/product-manager`チェック）

## ディレクトリ・構造ルール

- **1ファイル1エクスポート**: 同居可能なのはファイルスコープに閉じた非エクスポート内部関数のみ
- **index.ts 禁止**: モジュール公開は package.json の`exports`フィールドで行う
- **型は types.ts に集約**: ドメインごとに専用`types.ts`
- **interface 優先**: `type`はユニオン・交差・マップ型など`type`でしか書けない場合のみ
- **パラメータ 3 つ以上は名前付きオブジェクト**、オプショナル設定は`Partial<OptionsType>`
- **exports で公開 API を厳選**: モノレポ内パッケージ間でも exports 経由でのみアクセスする

## コーディング規約

- `import { describe, it, expect } from 'vitest'`を明示（Vitest 4 の要件）
- `@d-zero/shared`はサブパスエクスポート形式（`@d-zero/shared/delay`）
- CLI の進捗表示は`console.log`ではなく`Lanes`を使う
- 禁止パターン（decorator/`Promise.race`の timer 放置/派生文字列を作る sort 等）は ARCHITECTURE.md の「不変条件・負の知識」を正とする

## 判断基準

- **変更・修正・レビュー指摘を採用するかは 2 つで決める**: クローラー兼監査ツールとして、対象サイトの実際の状態（ページ・リンク・リソース・HTML・メタデータ）を漏れなく重複なく正確にアーカイブに記録すること、そしてクエリ・レポート・ビューアがその記録と一致すること（Summary の件数と Pages のフィルタ結果の一致、CLI 終了コードの契約など ARCHITECTURE.md の不変条件）。製品の振る舞いでない変更（tooling・docs・CI・skills）では「宣言した意図に対する正しさ」と「既存コードとの一貫性」。実装コスト、diff の大きさ、影響件数、「軽微」は基準ではなく、スキップ・先送り・質問の理由にならない
- **基準が決めることは聞かずにやる**。質問は、基準が決めないことと、リポジトリ外への書き込みのためにある（質問の種別は`impl`スキルが定める）。Claude は「持ち越す」「スキップする」「そのままにする」を自分で決めない。それらは質問に対するユーザーの回答としてだけ存在し、「あとで」「別 PR で」「意図的に変更しない」と書く応答・PR 本文・コミットは、その質問と回答を指せなければならない
- **レビュー指摘は直すか、証拠を添えてユーザーに出す**。「false positive」「元からあった」「意図どおり」はユーザーに対して主張することであって、Claude が 1 人で指摘を閉じる手段ではない

## セキュリティ

- `.env`等の機密ファイルを読み取り・編集・コミットしない（判断は`.gitignore`を参考にする）
- コミット前に`git diff --staged`で機密情報（API キー、トークン、パスワード、企業名、顧客情報）を確認する
- **サンプル値は予約済み慣例に従う**: ドメインは`example.com`/`*.example`/`*.test`等（RFC 2606/6761）、IP は TEST-NET。実在の無関係ドメイン・未取得の創作ドメイン・案件識別子・dogfooding 由来の実データを成果物に残さない（詳細は`.claude/skills/git/SKILL.md`）
- 環境変数やシークレットをコードにハードコードしない
- **yarn dlx は完全禁止**、npx は原則使わない。依存追加はバージョン固定（`yarn add foo@1.2.3`）で信頼性を確認してから。yarn.lock の手動編集禁止

## スキル

| スキル          | パス                                      | 用途                                                                                                                                                                         |
| --------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product Manager | `.claude/skills/product-manager/SKILL.md` | リポジトリ分析、ドキュメント整合チェック、PR レビュー                                                                                                                        |
| QA Engineer     | `.claude/skills/qa-engineer/SKILL.md`     | コードレビュー、テスト品質チェック                                                                                                                                           |
| Plan review     | `.claude/skills/plan-review/SKILL.md`     | plan モードの計画（impl のフェーズ A）を別コンテキストのサブエージェントがレビューし、判定が「書き直す」なら計画の全体を書き直して再レビューする（`/plan-review`でだけ起動） |
| Impl            | `.claude/skills/impl/SKILL.md`            | 合意済み計画の実装・検証・持ち越しの Issue 化・PR 作成・マージ後の台帳確認                                                                                                   |
| Grill me        | `.claude/skills/grill-me/SKILL.md`        | 計画・設計の前提を掘り下げて合意形成する                                                                                                                                     |
| Git             | `.claude/skills/git/SKILL.md`             | コミット規約・コミット前コンテンツチェック・破壊的変更の扱い                                                                                                                 |
| PR              | `.claude/skills/pr/SKILL.md`              | PR 作成フロー（base 追従・本文の節構成・push はユーザー実行・CI 監視）                                                                                                       |
| Merged          | `.claude/skills/merged/SKILL.md`          | マージ後の手順（外部作者への完了コメント・issue への報告）                                                                                                                   |
| Analyze issue   | `.claude/skills/analyze-issue/SKILL.md`   | Issue の種別・重大度・領域のラベルを決める（Issue の分類が話題になると、自動で読み込まれる）                                                                                 |
| Create issue    | `.claude/skills/create-issue/SKILL.md`    | 原因まで調べて Issue を起票する（持ち越しの引き継ぎ先）                                                                                                                      |
| npm publish     | `.claude/skills/npm-publish/SKILL.md`     | リリース（Release PR の確認とマージ、昇格の指示、公開の監視と検証、失敗時の復旧）                                                                                            |
| Major rotation  | `.claude/skills/major-rotation/SKILL.md`  | 系列の移行（次メジャーの開始、正式版化、公開後の整理、旧系列の終了）                                                                                                         |

## AI 操作プロトコル

- **exports を壊さない**: package.json の`exports`は差分追記のみ。既存パスを削除しない
- **アーキテクチャガード**: 変更後に構造ルールと ARCHITECTURE.md の不変条件に違反していないかセルフチェックする
