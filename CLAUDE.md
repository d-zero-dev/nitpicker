# Nitpickerの開発ガイド（AIエージェント向け）

## 概要

Nitpickerは、Webサイト全体をヘッドレスブラウザでクロールし、メタデータ・リンク構造・リソース・HTMLスナップショットを`.nitpicker`アーカイブ（tarとSQLite）に保存するクローラー兼監査ツールである。保存したアーカイブの内容は、Google Sheetsのレポートやローカルのビューアで確認できる。リポジトリはLernaとYarn Workspacesのモノレポで、`@nitpicker/*`とtest-serverを含む。

## プロジェクト構成

作業を始める前に次のファイルを確認し、プロジェクトの状態を把握する。コードの構成は`ARCHITECTURE.md`にまとめてある（「コードを読む前に」を参照）。

- `package.json`：scripts、依存関係、パッケージマネージャー（`volta`/`packageManager`）
- `lerna.json`：モノレポの構成、バージョン管理のモード
- `tsconfig.json`：TypeScriptの設定
- `vitest.config.ts`/`vitest.api.config.ts`/`vitest.e2e.config.ts`：テストの設定
- `rust-toolchain.toml`：Rustツールチェーンのバージョン

## コマンド

CLIの使い方は「CLIコマンド」、テスト・ビルド・lintのコマンドと注意点は「テスト・ビルド・lint」、コマンドを実行するときのルールは「コマンドの実行ルール」を参照。

## コードを読む前に

最初に[ARCHITECTURE.md](./ARCHITECTURE.md)を確認する。全体構成、責務の分担、依存関係のルール、不変条件と禁止事項、変更の種類ごとに読むファイルをまとめてある。実装の詳細は各ソースのJSDocに書いてある。

## viewerのUIの改善

データの取得（react-queryのhooks、APIの呼び出し）に関係しないUIだけの改善では、Storybook（`yarn workspace @nitpicker/viewer storybook`）を使用し、`@nitpicker/viewer`の`web/components/*`にある対象のコンポーネントを単独で表示して確認する。画面やAPIの追加のように、データの取得も変更するときは、`ARCHITECTURE.md`の「viewerの画面とAPIの追加」を参照。

## CLIコマンド

```sh
npx @nitpicker/cli crawl <URL> [<URL>...]              # クロールして.nitpickerを生成（URLを複数指定すると、それぞれを起点にする。ターミナルで実行中は、parallelsやexcludeなどを変更できる。完了時にテンプレート分類も実行し、--skip-templatesで省略できる）
npx @nitpicker/cli crawl <URL> --authorization "Bearer $TOKEN"  # 任意のリクエストヘッダーを付けてクロール（--header "X-Api-Key: ..."、--header-fileも指定できる。スコープ内のURLにだけ送信し、値は保存しない。--appendや--retry-failedなどで再び実行するときは、もう一度指定する）
npx @nitpicker/cli crawl <archive> --append <URL>      # 既存のアーカイブに起点を追加してクロール
npx @nitpicker/cli crawl <archive> --retry-failed      # 失敗したページだけを再取得（再試行しても成功しない種類の失敗は対象外）
npx @nitpicker/cli crawl <archive> --inventory <urls.txt>  # URLリストと照合し、アーカイブにないページを取り込む
npx @nitpicker/cli crawl <archive> --recrawl <urls.txt>    # URLリストのページを再取得し、アーカイブにないページも取り込む
npx @nitpicker/cli report <file>                       # Google Sheetsのレポートを生成
npx @nitpicker/cli report <file> -H                    # サマリーと内部ページの一覧を静的HTMLで生成
npx @nitpicker/cli report <file> -H --urls <urls.txt>  # URLリストに一致するページだけを出力（--html-dirsと併用すると、両方に一致するページだけになる）
npx @nitpicker/cli pipeline <URL>                      # crawlとreportを続けて実行
npx @nitpicker/cli query <file> <sub-command>          # アーカイブを検索・集計（JSONで出力）
npx @nitpicker/cli query <file> match-urls --urls <urls.txt>  # URLリストの各URLが、アーカイブにどう記録されているかを表示（未収録、リダイレクト、外部ページ（isExternal）、スキップしたページ（isSkipped）、取得の対象にしなかったページ（isTarget）を区別する）
npx @nitpicker/cli query <file> search-html --pattern <str|/re/flags>  # 保存したHTMLを文字列か正規表現で検索（アーカイブは変更しない。先に--limit 0でtotalを確認する）
npx @nitpicker/cli query <file> match-selector --selector '<css>'  # 保存したHTMLに、CSSセレクタに一致する要素があるページの一覧（DOMは構築しない。+、~、:last-child、:has()などはエラーになる。先に--limit 0でtotalを確認する）
npx @nitpicker/cli query <file> pages-by-resource --contentTypeCategory font  # 条件に一致するリソース（フォントなど）を読み込んでいるページの一覧（リソースの本文は保存していないので、URLとMIMEタイプで判定する）
npx @nitpicker/cli query <file> resource-hosts --isExternal  # リソースをホストごとに集計（外部サービスの利用状況の調査に使用する）
npx @nitpicker/cli viewer <file-or-stub-dir>           # ローカルのビューアを起動（Ctrl+Cで停止するまで動作し続ける）
npx @nitpicker/cli viewer-build <archive> [--force]    # viewerのread modelを作成し、ページのテンプレートも分類（--forceですべて再作成、--skip-templatesで分類を省略）
npx @nitpicker/cli cache list [--json]                 # ディスク上のキャッシュ（tarを展開したもの）の一覧。サイズと最終更新日時を表示
npx @nitpicker/cli cache clear [archive]               # ディスク上のキャッシュをすべて削除（アーカイブを指定すると、その分だけを削除）
npx @nitpicker/cli concat <a> <b> [...] -o <out>       # 複数のアーカイブを結合（起点は和集合。同じURLは、情報が最も多い記録を使用する。再クロールはせず、外部ページを内部ページに変更することもない。テンプレートは結合後に再分類する）
npx @nitpicker/cli split <archive> <URL> [...] -o <out> # 指定したスコープのページだけを新しいアーカイブに抽出（抽出したページから参照されているスコープ外のページは、外部ページとして残す。テンプレートは抽出後に再分類する）
```

- `npx @nitpicker/cli`は、公開したパッケージを利用者が実行するときの書き方である。このリポジトリの中では、代わりに`yarn cli`を使用する。
- 併用できないフラグや動作の詳細は、`--help`と、各コマンドの実装（`packages/@nitpicker/cli/src/commands/`）のJSDocを参照。

## テスト・ビルド・lint

```sh
yarn test                                          # ユニットテスト（Vitest）
yarn test:rust                                     # @nitpicker/coreのRustのユニットテスト（cargo test）
yarn bench:smoke                                   # ベンチマークの動作確認（2ページのfixtureで全ケースを実行する。測定値は検証しない。詳細はscripts/README.md）
yarn vitest run --config vitest.e2e.config.ts      # E2Eテスト（maxWorkersは1。test-serverのポートはOSが割り当てる）
yarn workspace @nitpicker/viewer test:e2e          # viewerのE2Eテスト（Playwright）
yarn build                                         # 全パッケージのビルド（@nitpicker/coreのネイティブアドオンもcargoでビルドする）
yarn lint                                          # oxlint、viewerのweb/の型検査（lint:tsc-web）、stylelint、markuplint、oxfmt、textlint、rustfmt、clippyを順に実行
```

- `yarn lint`と`yarn bench:smoke`の前に、`yarn build`を実行する。oxlintは型情報として各パッケージの`lib/*.d.ts`を、ベンチマークは`lib/`を読み込むためである。
- viewerの`web/`の型は、`yarn lint`の`lint:tsc-web`だけが検査する。`yarn build`の`tsc`は`src/`しか検査しない。スペルチェックはない。
- `@nitpicker/core`は、Rust（napi-rs）で書いたネイティブアドオンである。`yarn build`が`cargo build`を実行するので、Rustのツールチェーンが必要になる。バージョンはルートの`rust-toolchain.toml`で固定してあり、rustupが自動で取得する。セットアップの手順は`CONTRIBUTING.md`を参照。
- ローカルでは、cargoを直接実行せず、`yarn test:rust`か`yarn lint`を使用する。CIの`rust-test`ジョブだけは、`yarn install`を省略するために、`test:rust`と同じコマンドを直接実行している。`test:rust`を変更したら、`.github/workflows/checks.yml`も変更する。
- ネイティブアドオンは、ビルド済みのバイナリだけを配布する。JavaScriptの代替実装はない。対応する環境は、darwin-arm64とlinux-x64（glibc 2.28以上）である。ローカルでビルドしたファイルは`packages/@nitpicker/core/core.<platform>.node`（`.gitignore`に登録済み）に作成され、ローダーはこれを優先して読み込む。
- 関数は1つのファイルに1つずつ書き、必ずユニットテストを追加する。バグの修正や、仕様が明確な変更では、先にテストを作成する。
- E2Eテストで外部リンクを再現するときは、`127.0.0.1`を使用する（`localhost`とは別のホストとして扱われる）。
- **git worktreeでは、`NX_WORKSPACE_ROOT_PATH=<worktreeの絶対パス> yarn build`のように、ルートを指定してビルドする**。リポジトリの中のworktree（`.claude/worktrees/*`など）で、この環境変数を付けずに`yarn build`を実行すると、Nxがメインのチェックアウトをルートと判定する。その場合、成功したと表示されるが、成果物はメインのチェックアウトに書き込まれ、worktreeの`lib/`は生成されない。

## コマンドの実行ルール

- 使用するのは`yarn`だけにする。`npm`と`npx`は直接使用せず、`yarn <script>`で実行する。
- `yarn build`/`yarn lint`/`yarn test`は、時間がかかっても、リポジトリ全体に対して実行する。`tsc`/`oxlint`/`oxfmt`を単独で実行することや、対象のファイルやパッケージを限定すること（`oxlint <file>`、`oxfmt <file>`、`tsc -p <pkg>`など）は禁止する。
- パッケージのディレクトリに`cd`しない。常にリポジトリのルートで実行する。
- `main`と`dev`のブランチでは、作業もコミットもしない。作業を始める前に`git branch --show-current`で現在のブランチを確認し、`main`か`dev`なら、`git switch -c <topic>`でトピックブランチを作成する。
- 1回に実行するコマンドは1つだけにする。`&&`、`;`、改行でつなげない。つなげると、Claude Codeの`permissions`の設定と照合できなくなるためである。

## 依存関係の追加

バージョンを固定して追加する（`yarn add foo@1.2.3`）。`^`/`~`は付けない（`.yarnrc.yml`の`defaultSemverRangePrefix: ''`により、既定でも付かない）。

**追加したら、`.github/renovate.json`の`packageRules`を確認する**。追加したパッケージを、既存の`groupName`のグループに入れるか、新しいグループを作成するかを判断する。判断の基準は「**片方だけバージョンを上げた状態で、ビルドと型チェックが成功するか**」である。成功しないなら、同じ`groupName`にまとめる。まとめておかないと、Renovateが別々のPRを作成し、片方だけを更新した状態でCIが失敗するので、**どちらのPRもマージできなくなる**。

同じモノレポから公開されるパッケージは、`config:recommended`に含まれる`group:monorepos`が自動で1つのグループにするので、設定しなくてよい。設定が必要なのは、公開元が違っていて、Renovateが関係を判定できないパッケージである。

- 本体と型定義（`debug`と`@types/debug`）。DefinitelyTypedは別のリポジトリから公開されるので、自動ではグループにならない。
- peer dependencyの関係にある、公開元の異なるパッケージ。
- `resolutions`（ルートの`package.json`）で固定しているパッケージと、それを使用するパッケージ。
- 自社の`@d-zero/*`のパッケージ（configsとruntimeで分ける）。
- 組み合わせて使用することが前提のツール（`knex`と`libsql`など）。

現在のグループは`git branch -r --list 'origin/renovate/*'`で確認できる。名前が`-monorepo`で終わるブランチは、`group:monorepos`が自動で作成したグループである。

## ドキュメントの書き方

コードにはHow、テストコードにはWhat、コミットログにはWhy、コードコメントにはWhy notを書く（コードコメントには、必要ならWhyも書く）。

- 公開API（exportするもの）のJSDocは、そのAPIを使う人に向けて書く。実装を読まない人も、IDEのホバー表示で読む。そのため、動作・使い方・その仕様にした理由を記載し、`@example`を必ず付ける。主な公開APIはREADMEにも記載する。
- 非公開のAPIにはJSDocは必須ではない。ただし、複雑な内部モジュールの設計の理由と、別の方法を採用しなかった理由は、ファイルの先頭のJSDocに書くことを推奨する。
- 作業の計画を知らないと意味が分からない言葉（PhaseやStepの番号、「本PR」「今回」「旧実装」「導入予定」）を、JSDoc・テスト名・ドキュメントに書かない。現在の動作を書き、意図して用意していないものがあれば、その理由も書く。迷ったら、その言葉がコードに実在するか、計画の会話にしか出てこないかで判断する。
- コードコメント・JSDoc・テスト名には、IssueやPRの番号を書かず、理由そのものを書く。PRの本文とコミットメッセージには、番号を書いてよい。
- ドキュメントと実装の細部が一致しないときは、ドキュメントを実装に合わせて修正する。`ARCHITECTURE.md`の不変条件や責務の分担と一致しないときは、実装が設計に違反している可能性があるので、先に調査する。一致しているかはPRごとに`/product-manager`で確認する。

## ファイルとモジュールの構成

- 1つのファイルからexportするのは、1つだけにする。同じファイルにほかの関数を置けるのは、そのファイルの中だけで使用し、exportしない場合に限る。
- `index.ts`は作成しない。モジュールは`package.json`の`exports`で公開する。
- 型は、機能ごとに専用の`types.ts`を作成してまとめる。
- 型の定義には`interface`を使用する。`type`を使用するのは、ユニオン型・交差型・Mapped Typesなど、`type`でしか書けない場合だけにする。
- 引数が3つ以上になる関数では、引数を1つのオブジェクトにまとめる。省略できる設定の型は`Partial<OptionsType>`にする。
- `exports`には必要な公開APIだけを記載する。モノレポの中のパッケージどうしでも、`exports`にあるものだけを使用する。

## コーディング規約

- テストでは`import { describe, it, expect } from 'vitest'`を必ず書く（`vitest.config.ts`で`globals`を有効にしていないため）。
- `@d-zero/shared`は、`@d-zero/shared/delay`のように、サブパスを指定してimportする。
- CLIの進捗は、`console.log`ではなく、`@d-zero/dealer`の`Lanes`か`TaskList`で表示する（使い分けは`packages/@nitpicker/cli/CLAUDE.md`を参照）。
- 禁止している書き方（デコレーター、`Promise.race`のタイマーを解除しないこと、並べ替えのために文字列を生成することなど）は、`ARCHITECTURE.md`の「不変条件と禁止事項」を参照。

## 判断基準

変更や修正をするかどうか、レビューの指摘を採用するかどうかは、次の基準で判断する。

- パッケージの振る舞いの変更：クローラー兼監査ツールとして、対象サイトの実際の状態（ページ、リンク、リソース、HTML、メタデータ）を、漏れも重複もなく正確にアーカイブに記録すること。クエリ、レポート、ビューアの結果が、その記録と一致すること（サマリーの件数とページの絞り込み結果の一致、CLIの終了コードの仕様など、`ARCHITECTURE.md`の不変条件）
- パッケージの振る舞いに関わらない変更（ツール、ドキュメント、CI、スキル）：変更の目的を正しく満たし、既存のコードと一貫していること

実装コスト、diffの大きさ、影響する件数、軽微かどうかは、基準に含めない。スキップ、後回し、質問の理由にもしない。

基準で判断できることは、質問せずに実行する。質問するのは、基準では判断できない場合と、リポジトリの外に書き込む場合だけにする（質問の種別は`impl`スキルを参照）。「持ち越す」「スキップする」「そのままにする」は、Claudeの判断で選択せず、ユーザーに質問して決めてもらう。応答、PR本文、コミットに「あとで」「別PRで」「意図的に変更しない」と書く場合は、その根拠となる質問と回答を示せるようにする。

レビューの指摘は修正する。修正が不要だと判断した場合は、根拠とともにユーザーに提示する。「false positive」「元からあった」「意図どおり」を理由に、Claudeの判断だけで指摘を却下しない。

## セキュリティ

- `.env`などの機密ファイルの読み取り、編集、コミットをしない（機密ファイルかどうかは、`.gitignore`を参考に判断する）。
- コミットする前に`git diff --staged`を実行し、機密情報（APIキー、トークン、パスワード、企業名、顧客情報）が含まれていないかを確認する。
- サンプルの値には例示用に予約されたものを使用する。ドメインは`example.com`/`*.example`/`*.test`など（RFC 2606/6761）、IPアドレスはTEST-NETにする。無関係の実在するドメイン、まだ誰も取得していない架空のドメイン、案件を特定できる名前、実際のサイトで試して得たデータを成果物に残さない（詳細は`.claude/skills/git/SKILL.md`）。
- 環境変数の値やシークレットをコードに直接書かない。
- **`yarn dlx`の使用は例外なく禁止する**。`npm`と`npx`も直接使用しない（「コマンドの実行ルール」を参照）。依存パッケージは、信頼できることを確認してから、バージョンを固定して追加する（`yarn add foo@1.2.3`）。`yarn.lock`を手で編集することも禁止する。

## スキル

| スキル          | パス                                      | 用途                                                                                                                                                                                         |
| --------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product Manager | `.claude/skills/product-manager/SKILL.md` | PdMの視点でのレビュー（メンテナンス性、ドキュメントと実装の一致、後方互換性）                                                                                                                |
| QA Engineer     | `.claude/skills/qa-engineer/SKILL.md`     | QAエンジニアの視点でのレビュー（テストの品質）                                                                                                                                               |
| Plan review     | `.claude/skills/plan-review/SKILL.md`     | planモードで作成した計画（implの計画フェーズ）を、別のコンテキストのサブエージェントがレビューする。判定が「書き直す」なら、計画の全体を書き直して再レビューする（`/plan-review`でだけ起動） |
| Impl            | `.claude/skills/impl/SKILL.md`            | 合意した計画の実装と検証、持ち越した問題の起票、PRの作成、マージ後の確認                                                                                                                     |
| Grill me        | `.claude/skills/grill-me/SKILL.md`        | 計画や設計の前提について質問を重ね、合意を形成する                                                                                                                                           |
| Git             | `.claude/skills/git/SKILL.md`             | コミットの規約、コミットする前の内容の確認、破壊的変更の扱い                                                                                                                                 |
| PR              | `.claude/skills/pr/SKILL.md`              | PRの作成手順（baseブランチの変更の取り込み、本文の構成、CIの監視。pushはユーザーが実行する）                                                                                                 |
| Merged          | `.claude/skills/merged/SKILL.md`          | マージ後の手順（外部の作者への完了コメント、Issueへの報告）                                                                                                                                  |
| Create issue    | `.claude/skills/create-issue/SKILL.md`    | 原因を調査してIssueを起票する（`impl`と`pr`で持ち越した問題も、このスキルで起票する）                                                                                                        |
| npm publish     | `.claude/skills/npm-publish/SKILL.md`     | リリースの手順（Release PRの確認とマージ、昇格の指示、公開の監視と確認、失敗したときの復旧）                                                                                                 |
| Major rotation  | `.claude/skills/major-rotation/SKILL.md`  | 系列の移行（次のメジャーバージョンの開始、正式版への移行、公開後の整理、旧系列の終了）                                                                                                       |

## 変更するときの注意

- `package.json`の`exports`は追加だけにする。既存のパスは削除しない。
- 変更したら、「ファイルとモジュールの構成」のルールと、`ARCHITECTURE.md`の不変条件に違反していないかを確認する。
