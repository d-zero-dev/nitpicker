# Nitpickerのアーキテクチャ

この文書は、コードを読み始める前に、どのファイルをどの順に読むかを調べるための索引である。実装の詳細は書かない（各ソースファイルのJSDocに書いてある）。この文書と実装が一致しないときは、どちらが誤っているかを調べてから直すこと。一致しているかはPRごとに`/product-manager`で確かめる。

## 用語

コードに出てくる名前のうち、名前だけでは意味が分かりにくいものをまとめる。

| 用語                   | 意味                                                                                                                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| アーカイブ             | クロール結果を保存した`.nitpicker`ファイル                                                                                                                                                     |
| stub                   | クロール中のデータを保存する作業ディレクトリ。クロールが完了すると`.nitpicker`にまとめる。中断したときと、`.nitpicker`を書き込めなかったときは、削除されずに残り、`crawl --resume`で再開できる |
| stub mode              | stubをviewerなどで直接開いて参照する状態                                                                                                                                                       |
| write model            | クロール結果を保存するテーブル。entityテーブルとrefテーブルが中心になる                                                                                                                        |
| entityテーブル         | ページ・リソース・リンク・画像を保存するテーブル（`content_items`、`anchor_edges`など）                                                                                                        |
| refテーブル            | URLや文字列のように繰り返し現れる値を、1つの値につき1行で保存するテーブル（`url_refs`、`text_refs`など）                                                                                       |
| adjunctテーブル        | ページに付随するデータ（エラー、技術スタック、JSON-LDなど）と、実行履歴を保存するテーブル（`create-adjunct-tables.ts`）                                                                        |
| legacyテーブル         | 0.13より前の形式のテーブル（`pages`、`anchors`など）                                                                                                                                           |
| read model             | viewerの表示用に、write modelから事前に集計したテーブル（`viewer_*`）                                                                                                                          |
| fast path              | read modelを参照して結果を返す処理                                                                                                                                                             |
| live path              | read modelを使用せず、write modelをその場で集計して結果を返す処理                                                                                                                              |
| `fromList`のアーカイブ | `crawl --list`/`--list-file`で作成したアーカイブ（`config.fromList`が`true`）                                                                                                                  |
| ExURL                  | `@d-zero/shared/parse-url`がURLを解析して返すオブジェクト                                                                                                                                      |
| body hash              | 本文（`<body>`の中）が同じページを検出するためのハッシュ（`page_meta.body_hash`）                                                                                                              |
| URL alias              | 表記は違うが、同じページとみなすURL（`content_items.alias_of_id`）。判定の条件には、Tier AとTier Bの2種類がある                                                                                |
| URL形状                | URLのうち、数字を含むパスの階層を`{n}`に、クエリの値を`{v}`に置き換えたもの（`computeShapeKey`）。形が同じURLをまとめて扱うために使用する                                                      |
| 孤立集合               | 通常のクロールでは見つからず、`--inventory`で見つかったページのうち、互いにリンクでつながっている2ページ以上のまとまり。viewerの画面名と同じ                                                   |
| クロール抑制           | 同じ内容のページを際限なく生成するURL形状を検出し、それ以上クロールしない機能（`--dedupe-cap`）。viewerの画面名と同じ                                                                          |
| golden                 | 以前の出力を記録したファイル。変更後の出力がこれと一致するかをテストで検証する                                                                                                                 |
| oracle                 | 出力が正しいかを検証するためだけに残した別の実装。ビルドの対象に含めない                                                                                                                       |
| parityテスト           | 2つの実装の出力が一致するかを検証するテスト（`*.parity.spec.ts`）                                                                                                                              |

## 全体構成

```
                       @nitpicker/cli ──→ @d-zero/roar（外部）
            ┌──────────────┼────────────────┬─────────────────┐
            ↓              ↓                ↓                 ↓
         crawler    report-google-sheets  report-html ──→ viewer
            │              │                │                 │
            │              └────────┬───────┴─────────────────┘
            │                       ↓
            │                     query ←── mcp-server ──→ @modelcontextprotocol/sdk（外部）
            │                       │
            └───────────┬───────────┘
                        ↓
                     archive ──→ knex + libsql / tar（外部）
                        │
                        ↓
                      core（Rust・Node-API。prebuilt: core-darwin-arm64 / core-linux-x64-gnu）

（mcp-serverは、ネイティブアドオンの設定を検査するときだけ、archiveのサブパス1つを直接importする。「依存関係のルール」を参照）

crawler ──→ @d-zero/beholder + puppeteer / @d-zero/dealerのdeal()（外部）
cli / report-* ──→ @d-zero/dealerのLanes / TaskList（外部）
report-google-sheets ──→ @d-zero/google-sheets（外部）
viewer ──→ @hono/node-server + react + @tanstack/*（外部）
```

矢印は依存の向きを表す。viewer・report-\*・cliは、queryを経由するほかに、archiveも直接importする。viewerとreport-\*が使用するのは型だけである。cliは、キャッシュの管理、concat/split、テンプレート分類などの関数も使用する。

| パッケージ                        | 責務                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@nitpicker/archive`              | `.nitpicker`アーカイブの読み書き。スキーマ、db-ops、マイグレーション、`Archive`/`ArchiveAccessor`、tarの展開キャッシュ（`cache/`）、concat/split（`transfer/`）、body hash、URL alias、スコープ判定の純粋関数（`scope/`）、エラー分類（`error-kind/`）、ネットワーク断の期間の判定を含む。次の3つもここにある。<br>・保存済みHTMLの検索（セレクタと、文字列・正規表現）をcoreに渡すラッパー（`html-snapshot/`。型はcoreの型と同じ構造で別に定義する）<br>・技術スタックの確信度の計算（`meta/technologies/`）<br>・テンプレート分類（`template-classification/`。DOM構造のクラスタリングは`page-cluster/`がcoreを呼び出して行い、クロールの完了時に標準で実行する）<br>beholder・puppeteer・dealerには依存しない。公開APIは機能ごとのサブパスexportだけで、`.`のexportはない |
| `@nitpicker/core`                 | Rust（napi-rs）で書いた計算処理。1つのネイティブアドオンで、Cargo workspaceは`packages/@nitpicker/core/crates/`に置く。クレートの内訳は「coreのクレート」を参照。TypeScript側は、手書きのローダー（`load-native-binding.ts`）と、1関数1ファイルのラッパーからなる。バイナリはビルド済みの`@nitpicker/core-darwin-arm64`/`@nitpicker/core-linux-x64-gnu`で配布する（`optionalDependencies`。JavaScriptの代替実装はない）。ほかの`@nitpicker/*`には依存しない                                                                                                                                                                                                                                                                                                                  |
| `@nitpicker/crawler`              | puppeteer・beholder・dealerを使用したクロールの制御（`crawler-orchestrator.ts`、`crawler/`、`*-setup-phases.ts`、`fetch-destination`、JSのライセンスコメントのスキャン）。アーカイブの読み書きはすべてarchiveを経由する                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `@nitpicker/query`                | アーカイブを読み取り専用で検索するSQL API（listPages、getSummary、listLinksなど）と、viewerのread model                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `@nitpicker/cli`                  | 統合CLI（crawl、report、pipeline、query、viewer、viewer-build、cache、concat、split）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `@nitpicker/viewer`               | Hono APIとReact SPAによるローカルビューア。バックエンド（`src/`）とフロントエンド（`web/`）を1つのパッケージに置く                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `@nitpicker/mcp-server`           | queryの機能を提供するMCPサーバー（stdio、`nitpicker-mcp`）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `@nitpicker/report-google-sheets` | Google Sheetsへのレポート出力。データは`@nitpicker/query`のread modelとストリーミングAPIだけから取得する。1つのスプレッドシートに書き込めるセル数には上限があるので、`createSheets`が、優先順位の高いシートから1シートずつデータを書き込む                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `@nitpicker/report-html`          | viewerの表示コンポーネントを再利用した、単体で開けるHTMLレポート。Googleの認証は不要。内部ページは10,000件まで                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `packages/test-server`            | E2E用のHonoサーバー。ポートはOSが割り当てる。サーバーの実装は、製品のコードに依存しない（製品のパッケージを使用するのは、E2Eテストだけ）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

### coreのクレート

napiに依存するクレートは、公開関数を置く`nitpicker_napi`だけである。非同期の呼び出しを実行するスレッドプール、同時実行数の上限、待ち行列は`nitpicker_napi/src/executor.rs`にある。計算の本体は次のクレートに分かれる。

| クレート                     | 内容                                                                                                                                                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nitpicker_html_scan`        | body hashの計算と、保存済みHTMLの検索（セレクタと、文字列・正規表現。zstdの展開から判定までをrayonで並列に実行する）                                                                                                  |
| `nitpicker_tech_detect`      | HTMLやURLの特徴による技術の検出。検出に使用するパターンの一覧もここで定義する                                                                                                                                         |
| `nitpicker_html_parser`      | htmlparser2と同じ結果を返すHTMLパーサー                                                                                                                                                                               |
| `nitpicker_template_cluster` | テンプレート分類                                                                                                                                                                                                      |
| `nitpicker_url_key`          | URLを、自然順（数字の部分を数値として比較する順序）に並ぶバイト列のキーに変換し、順位を返す処理。URL aliasのTier A/Bのキーの生成、グループ分け、代表の選定も行う。並べ替えの規則はこのクレートのdocコメントで定義する |
| `nitpicker_union_find`       | union-find。リンクの連結成分とURL aliasのグループ分けに使用する                                                                                                                                                       |

## 責務の分担

- **スクレイプは`@d-zero/beholder`（外部）が実行する**
  - `Scraper.scrapeStart()`が`ScrapeResult`を返す。メタデータもbeholderが抽出する。
  - ブラウザ（Puppeteer）の起動と終了は、crawlerが行う。
  - URLを保存する列（canonical、og_urlなど）の値は、nitpickerが絶対URLに変換する（`archive/src/meta/derive-flat-from-meta.ts`）。
  - crawlerは、起動した`Page`をそのままbeholderに渡す。そのため、crawlerとbeholderは、同じ場所にインストールされた`puppeteer`を使用する必要がある。別々にインストールされると、型は似ていても別のクラスの`Page`になり、`TS2345`のエラーになる。
  - 同じ`puppeteer`を使用していることは、`assertPuppeteerSharedWithBeholder`（`crawler/src/crawler/assert-puppeteer-shared-with-beholder.ts`）がテストで検証する。
  - Renovateでも、`puppeteer`と`@d-zero/beholder`を`puppeteer`グループにまとめ、両方に更新があれば1つのPRにする（`.github/renovate.json`）。片方だけに更新があるときは、別々にインストールされるのを防げないので、上のテストで検出する。
- **共通の関数は`@d-zero/shared`のものを使う**
  - `parseUrl`/`delay`/`retryCall`/`raceWithTimeout`などは、サブパスexportからimportする。同じ機能を独自に実装しない。
- **アーカイブの読み書きは`@nitpicker/archive`、ブラウザを使用するクロールは`@nitpicker/crawler`が担当する**
  - archiveはbeholder・puppeteer・dealerに依存しない。beholderの型と同じ構造の型を、archiveで別に定義している（`PageData`/`Resource`/`MainContentsData`/`ConsoleLogEntry`などは`archive/src/utils/types/types.ts`、`Meta`系は`archive/src/meta/types.ts`）。
  - crawlerは、beholderから受け取った値を変換せずにarchiveへ渡す（構造的型付け）。
  - 構造的型付けでは、beholderの型にフィールドが**追加**されてもエラーにならず、そのフィールドは保存されないままになる。これを防ぐため、両方に依存するcrawlerの`crawler/src/beholder-type-mirror-parity.ts`が、2つの型が完全に一致することをビルド時に検証する。beholderを更新してビルドが失敗したら、同じ変更でarchiveの型も直す。
  - 意図して変えているのは`ConsoleLogEntry.type`だけである。puppeteerの`ConsoleMessageType`を`string`にしてあり、代入できることだけを検証する。
- **エラー分類（`classifyErrorKind`と`ErrorKind`）はarchiveで定義する**
  - 定義は`archive/src/error-kind/classify-error-kind.ts`と`archive/src/error-kind/types.ts`にある。crawler（DNS解決に失敗したホストへの接続の打ち切りと、ブラウザによる再取得の判定）とquery（`getErrorKinds`/`getSummary`）は、どちらもarchiveからimportする。queryは`ErrorKind`をre-exportするだけである。
  - `ErrorKind`の種類を増やしたら、そこから一部を選んで作った2つの定数も見直す。`archive/src/error-kind/permanent-error-kinds.ts`（`--retry-failed`で再試行しない種類）と、`crawler/src/crawler/is-puppeteer-fallback-candidate.ts`（ブラウザで再取得する種類）である。
- **テンプレート分類でcoreを呼び出す処理（ドライバー）は、`archive/src/template-classification/page-cluster/`にまとめる**
  - 次の3点を`template-classification/page-cluster-boundary.spec.ts`が検証する。
    - ドライバー（`resolve-page-cluster-keys.ts`）の本番コードがimportするのは、同じディレクトリの中のファイルと`@nitpicker/core`だけにする（テストは加えて`vitest`）。archiveのほかのモジュール（DBや`Archive`）は使用しない。
    - 本番コードでドライバーを使用するのは、`template-classification/`の`classify-page-templates.ts`と`create-page-cluster-factory.ts`だけにする。`template-classification/golden/`のテストとその補助コードも使用するが、これらはビルドの対象に含めない。
    - archiveの`exports`には載せない。
  - 選定理由の型（coreの`TemplateClusterReason`）と進捗の型（ドライバーの`ProgressEvent`）は、同じ構造の型を`db-ops/templates/types.ts`と`template-classification/types.ts`で別に定義している。cli・query・viewerがcoreやドライバーの型に依存しないようにして、型の変更が、気づかないうちに保存形式や進捗表示に影響するのを防ぐためである。
- **テンプレート分類の計算はcoreの`nitpicker_template_cluster`が行う**
  - coreは次の順に実行する。
    - Pass 0：URLのパスと、自サイトのスタイルシートの組み合わせによって、ページを大まかなブロックに分割する。
    - Stage A：ブロックの中で、DOM構造によってページをクラスタに分類する。ランドマーク（ヘッダーやフッターなどの領域）の抽出、メインコンテンツのルート要素からの深さの制限、トークン化、クラスタリングを行う。サンプルを使用するブロック（後述）では、サンプルのページだけでクラスタを作成し、残りのページを最も近いクラスタに割り当てる。
    - Stage B：ブロックをまたいで、同じテンプレートのクラスタを統合する。
    - 最後に、クラスタの選定理由を生成する。
  - archiveが行うのは、データの読み出しと、選定理由の保存（JSONにしてzstdで圧縮する）だけである。読み出すのは、DBに保存したURL・スタイルシート・メインコンテンツの要素の情報と、HTMLである。coreとは`createTemplateClassificationRun`の入出力でやり取りする。
  - HTMLの読み込みは、最大で2回に分かれる（2回目は、サンプルに含めなかったページをクラスタに割り当てるとき）。それぞれの回で使用するページのHTMLだけを展開する。どのページにHTMLがあるかは、`collect-page-ids-with-html.ts`が、HTMLを展開せずに判定する。
  - クラスタは、既定ではブロックの全ページから作成する。次のどちらかに該当するブロックでだけ、一部のページ（サンプル）から作成する。
    - Stage Aの類似度表が、メモリ上限（`--template-memory-budget`/`NITPICKER_TEMPLATE_MEMORY_BUDGET`、既定はcoreの`TEMPLATE_MEMORY_BUDGET`）を超えるブロック
    - 全ページで計算するブロックのページ数の合計が、coreの`TEMPLATE_EXACT_PAGE_LIMIT`（固定）を超えるとき、上限に収まるまでページ数の多い順に選択したブロック
  - 判定に使用するのはブロックのページ数だけである。計算式、数値、ページ数が同じときの順序は、`choose_sampled_blocks.rs`のdocコメントで定義する。サンプルを使用したブロックは、理由とともに進捗イベントと分類結果に記録する。
  - どのブロックでサンプルを使用するかによって、保存する`templateKey`が変わる。そのため既定値を変えると、該当するアーカイブを再分類したときの結果が変わる。
  - 出力は、既存のアーカイブに保存されている`templateKey`と選定理由に、バイト単位で一致させる。
    - HTMLの解釈は、htmlparser2 12.0.0の挙動（暗黙の閉じタグ、`startIndex`の値の決まり方、エンティティのデコード）を`nitpicker_html_parser`に移植したものである。JavaScriptの文字列の規則（`\s`、UTF-16の順序による比較、`decodeURI`）もRustで再現している。
    - スタイルシートのホストだけは、JavaScriptの`new URL(href).host`（IDNAを含むURL標準のホスト解析）で取得して渡す。Rustでは実装しない。
    - 一致していることは、archiveのgolden（`template-classification/golden/`）で検証する。パーサー単体は、htmlparser2から記録したイベント（`nitpicker_html_parser/tests/`）と比較する。
    - coreのRustのテストは、archiveの`page-cluster/__fixtures__/`をソースツリーから直接読む。共有しているのはテストデータだけで、ビルド時の依存関係はない。fixtureを変えたら、イベントを記録し直す。
- **Content-Typeの分類は、`archive/src/populate-ref-tables/content-type-rules.ts`の1つの表で定義する**
  - JavaScriptの判定（`classifyContentType`）とSQLの条件（queryの`applyCategoryFilter`）は、どちらもこの表を使用する。そのため、サマリーの件数と、ページの一覧の絞り込み結果は、必ず一致する。
  - 表をarchiveに置くのは、書き込むときに`content_type_refs.category`の値を決めるためにも使用するからである（テンプレート分類が、スタイルシートの判定に使用する）。queryは、表と`classifyContentType`をre-exportする。crawlerのJSスキャンも、対象のリソースを選択するときに`classifyContentType`を使用する。
  - 表と`classify-content-type.ts`は、`@nitpicker/query/categories`を通して、viewerのブラウザ用のバンドルにも含まれる。この2つのファイルでは、Node.jsでしか動作しないモジュールをimportしない。
- **crawlerは複数のページを並列に処理し、report-google-sheetsはシートを1つずつ処理する**
  - crawlerは、`@d-zero/dealer`の`deal()`でページを並列に処理する。
  - report-google-sheetsは、シートの作成、データの書き込み、書式の設定のどれも、1シートずつ順に実行する。Google Sheets APIのリクエストを同時に送信すると、回数の制限（レート制限）に達しやすくなるためである。
  - データを書き込む順序は、`report.ts`の`SHEET_PRIORITY_ORDER`で決まる。スプレッドシートに書き込めるセル数（`CELL_BUDGET_LIMIT`）も、この順に割り当てる。
  - 進捗表示には、`@d-zero/dealer`の`Lanes`か`TaskList`を使う。使い分けは`cli/CLAUDE.md`に書いてある。
- **Google Sheetsへ送信する行は、`@d-zero/google-sheets`の`Sheet`がバッファに保持する**
  - 2500行ごとに自動で送信する。
  - 値を後から計算するセル（`createCellData(() => ...)`）が1つでも含まれると、自動の送信が停止し、`flush()`を呼び出すまで行がメモリに蓄積され続ける。過去に大規模なアーカイブでメモリ不足（OOM）が起きたので、`report-google-sheets`のどのシートでも使わない（`create-sheets.ts`のJSDocを参照）。
- **技術スタックの確信度は`combine-technology-confidence.ts`だけで計算する**
  - noisy-ORで1つの確信度に統合する（`archive/src/meta/technologies/`）。検出の方法は、構造シグナル（HTMLの属性やURLのパスなどの特徴）、meta-generator、Wappalyzer、JSのライセンスコメントの4種類がある。どの検出処理もシグナルをこの関数に渡すだけで、確信度を独自に計算しない。
- **JSリソースの本文を再取得する処理は、crawlerに置く**
  - クロールの完了後にJSリソースを取得し、ライセンスコメントから技術を検出する処理（JSスキャン）である。queryは読み取り専用のSQL APIなので、ネットワークI/Oを追加しない。
  - クロールの完了後の処理には、read modelの作成のように、queryの関数を使用するものもある。crawlerはqueryに依存できないので、完了後の処理はすべてCLIから呼び出す（JSスキャンでは、`cli/src/crawl/scan-js-resources-quietly.ts`がcrawlerの関数を呼び出す）。

## 依存関係のルール

- archiveを使用してデータを読み書きする処理は、crawler（`archive ← crawler`）とquery（`archive ← query`）に実装する。例外はcliで、`viewer-build`、`concat`、`split`、`crawl --diff`とテンプレート分類では、archiveの関数を直接呼び出す。archiveが依存する`@nitpicker/*`は`core`だけ（`core ← archive`）で、coreはほかの`@nitpicker/*`に依存しない。
- Rustの関数は、coreのサブパスexport（1関数1ファイルのTypeScriptのラッパー）を使用して、archiveから呼び出す。crawlerとqueryはcoreを直接importせず、archiveの関数を使用する（例：`archive/src/body-hash/compute-body-hash.ts`、`archive/src/html-snapshot/match-selector-snapshots.ts`）。保存する値の計算をarchiveに集めるためである。`match-selector-snapshots.ts`の計算結果は保存しないが、BLOBの展開と同じ場所に置く。queryがcoreの型に依存しないよう、型もarchiveで別に定義する。
- `crawler → query`の依存は**禁止**する。crawlerとqueryの両方が使用するもの（エラー分類、Content-Typeの分類、body hash、URL形状の計算、ネットワーク断の期間の判定など）は、archiveに置く。
  - `error.log`（クロールのエラーを記録したテキストファイル）を解析する処理は、queryにだけある。`--retry-failed`の対象を選択する処理（`archive/src/get-failed-page-messages.ts`）からは使用できないので、`crawl_errors`テーブルがなかった頃のアーカイブでは、失敗の原因を判定できない。依存の向きを優先して、そのままにしている。
- **読み取り専用のパッケージ（query・viewer・mcp-server・report-\*）は、`@nitpicker/crawler`に依存しない**。puppeteerとbeholderが間接的にインストールされるのを防ぐためである（`yarn why puppeteer`と`yarn why @d-zero/beholder`で確かめられる）。例外はreport-google-sheetsのdevDependencyで、必要なときだけ実行するGoogle Sheets APIのテスト（`src/__tests__/api/`、`vitest.api.config.ts`）が、test-serverを実際にクロールするためにだけ使用する。
- **archiveの関数や型をcrawlerからre-exportしない**。crawlerの`.`のexportはクロール専用のAPIだけを公開し、利用する側は`@nitpicker/archive/<subpath>`を直接importする。archiveの`exports`はファイル単位のサブパス（1ファイル1エクスポート）で、モノレポの中で実際にimportしているものだけを載せる。
- viewerとmcp-serverは、queryを通してだけアーカイブのデータを参照する（読み取り専用）。archiveから直接importするのは、型と、次の項目に書いた設定の検査だけにする（テストでは`Archive`も使用してよい）。
- cliとmcp-serverは、`archive/native-executor/check-native-executor-config`も直接importしてよい。`NITPICKER_NATIVE_THREADS`/`NITPICKER_NATIVE_CONCURRENCY`の誤りを、処理を開始する前に検出するためである（検査しないと、アドオンを最初に呼び出すまで分からない）。coreに直接依存しないように、archiveのラッパーを使用する。cliは、`command-uses-native-pool.ts`の許可リストにあるコマンドでだけ呼び出す。ネイティブアドオンを使用するコマンドを増やしたら、このリストにも加える。
- `@d-zero/dealer`は、crawler（`deal()`）のほかに、cli・report-google-sheets・report-html（`Lanes`/`TaskList`）も使用する。
  - 下の表の機能に依存しているので、1.14.0より前のバージョンには戻せない。
  - `DealOptions.lanes`と`DealOptions.onStart`は、クロール中の対話コマンド（`cli/src/crawl/create-crawl-console.ts`）に使用する。「`@d-zero/dealer`の`Lanes`/`Display`を、同じターミナルに2つ同時に表示しない」の項も参照。
  - バージョンは、`@d-zero/dealer`に依存するすべてのパッケージ（crawler/cli/report-html/report-google-sheets）でそろえる。`Lanes`などのクラスはprivate fieldを持つ。1つのパッケージだけを先に更新すると、2つのバージョンがインストールされて別の型とみなされ、ビルドが失敗する。Renovateでは`@d-zero runtime`グループ（`.github/renovate.json`）にまとめている。

依存している`@d-zero/dealer`の機能は、次のとおりである。

| 機能                                                                                     | 追加されたバージョン | 使用箇所                                                        |
| ---------------------------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------- |
| `deal()`のsetupの第6引数`unshift`                                                        | 1.9.0                | crawler                                                         |
| `TaskList`                                                                               | 1.12.0               | cli（起動時の表示、クロール後の処理、`viewer-build`の進捗表示） |
| `TaskListRunOptions.keepElapsed`（`done`/`error`になった後も、行に経過時間の表示を残す） | 1.13.0               | cli                                                             |
| `DealOptions.lanes`（呼び出し元の`Lanes`を使用し、`deal()`は生成も破棄もしない）         | 1.14.0               | crawler                                                         |
| `DealOptions.onStart`（実行中に`DealController`の`setLimit()`を呼び出せる）              | 1.14.0               | crawler                                                         |

## アーカイブ（DBスキーマの概要）

`.nitpicker`はtarファイルで、`db.sqlite`が入る。クロールのエラーを記録した`error.log`や、`--inventory`に渡したURLリスト（`Archive.saveInventorySourceList`、後述）があれば、それらのファイルも入る。`write()`が、stub（コードでは`tmpDir`）の中身をまとめてtarにするためである。

テーブルは、`archive/src/init-schema.ts`（`info`テーブルの作成と、DDL関数の呼び出し）と、`create-ref-tables.ts`/`create-entity-tables.ts`/`create-adjunct-tables.ts`（各テーブルのDDL）で定義する。`initSchema`と`scripts/migrate-to-0.13.mjs`が同じDDL関数を呼び出すので、新規に作成したアーカイブと移行したアーカイブで、テーブルの定義が違うことはない。

- **entityテーブル（content_items、page_meta、resource_items、anchor_edges、resource_ref_edges、image_items）**
  - クロール中に、crawlerがarchiveを通してクロール結果を書き込む。0.13で、legacyテーブルの代わりに導入した。
  - URL、テキスト、Content-Type、JSON、BLOB、ヘッダーは、refテーブル（`url_refs`/`text_refs`/`content_type_refs`/`json_refs`/`blob_refs`/`header_sets`系）に保存し、外部キーで参照する。
  - 書き込みに使用する共通の関数は`db-ops/_shared/`にある（`resolveContentItemId`、`upsert-*.ts`）。
- **legacyテーブル（pages、anchors、images、resources、resources-referrers）**
  - 0.13より前のアーカイブにだけある。新規に作成するアーカイブに含まれないことは、E2Eの`crawl-write-entity-tables.e2e.ts`で検証する。
  - `scripts/migrate-to-0.13.mjs`は、この5つのテーブルのデータをentityテーブルに移行し、adjunctテーブルの外部キーの参照先を`content_items(id)`に変更してから（`retarget-legacy-fk-tables.ts`）、5つとも削除する（`drop-legacy-tables.ts`）。`pages.redirectDestId`が`pages`自身を参照しているので、外部キーの検査を無効にして削除する（詳しくは`drop-legacy-tables.ts`のJSDocを参照）。
  - テストで使用するlegacyテーブルのDDLは、`archive/src/test-utils/setup-legacy-fk-db.ts`だけに書く。
- **technology_signals、page_technologies（技術スタックの検出結果）**
  - `technology_signals`は、検出したシグナルを1件1行でそのまま保存する。`signalType`は`wappalyzer`/`meta-generator`/`html-marker`/`url-pattern`/`scoped-attr`/`weak-marker`/`js-license-comment`のどれかである。
  - `page_technologies`は、シグナルの確信度を`combineTechnologyConfidence`（noisy-OR、`archive/src/meta/technologies/combine-technology-confidence.ts`）で1つに統合した結果を保存する。1ページの1つの技術につき1行である（UNIQUE(pageId, technology)）。
  - **2つのテーブルは、必ず同じトランザクションで更新する。片方だけを更新する処理は書かない**。`insertTechnologies`が、そのページの行を両方のテーブルで置き換える（Scoped-Replace。「不変条件と禁止事項」の「テーブルは、再クロールしたときの更新方法によって4種類に分かれる」を参照）。
  - `category`と`version`は`page_technologies`だけにある。そのため、保存済みのシグナルから確信度を再計算するとき（後述のJSスキャン）は、前回の`page_technologies.category`/`.version`の値を使用する。
  - 既存のアーカイブに残っている`page_tags`は、書き込み用に開いたときのマイグレーション（`migrate-page-tags-to-page-technologies.ts`。0.10から0.13への移行では`retarget-legacy-fk-tables.ts`の中の専用の処理）で変換してから削除する。
- **technology_js_scan_cache（JSスキャンの記録）**
  - クロールの完了後に、JSリソースの先頭部分を取得してライセンスコメントを検出する処理（JSスキャン、後述）の記録である。同じリソースを再度スキャンしないために使用する（`resourceId`が主キー、`WITHOUT ROWID`）。
  - 一致するライセンスコメントがなかったときも、必ず1行を記録する。記録しないと、そのリソースを実行のたびに再スキャンすることになる。
- **page_jsonld（JSON-LDとSpeculationRules）**
  - 検出した1件を1行で保存する。外部キーは`content_items(id)`を参照する。
- **page_metaのメインコンテンツの列（20列）**
  - メインコンテンツとして検出した要素の情報（`main_content_node_name`/`id`/`role`/`selector`/`class_list`）と、集計値（`main_content_word_count`/`main_content_body_word_count`、9種類の`*_count`、`scroll_height_desktop`/`mobile`）を保存する。
  - beholderの`MainContentsData`にカスタム要素の項目がないので、`main_content_custom_element_count`だけは、nitpickerが独自に`page.evaluate`で取得する。ほかの列には、beholderの`MainContentsData`/`ScrollHeightData`/`ImageScanData`の値を保存する。
  - `image_scan_desktop`/`mobile`は、`<img>`要素のスキャンの結果コードである（`@d-zero/beholder`の`IMAGE_SCAN_CODE`：0=ok/1=degraded/2=nav-unsettled/3=frame-lost/4=scroll-height-exceeded/255=unknown、`null`=未実施）。`scroll_height_*`と同じく、メインコンテンツに限らず、ページ全体についての値である。
  - `tag_count`/`jsonld_count`と同じように、読み取り時に明細のテーブルを集計しなくて済むよう、保存時に計算した値を保持する（`archive/src/meta/compute-main-contents-denormalized.ts`）。レンダリングしていないページでは、すべての列が`null`になる。
  - 結果コードが`nav-unsettled`/`frame-lost`/`unknown`のページは、`--retry-failed`の対象になる（`db-ops/pages/reset/reset-failed-pages.ts`、`RETRYABLE_IMAGE_SCAN_CODES`）。
  - 画像のスキャンに失敗したこと（`retryExhausted`イベント）は、`page_errors`にもメッセージのまま記録する（beholderが付加する`📷 `で始まる文字列）。ただし、ページ自体は正常に応答しており、接続の失敗ではない。そのため、`getErrorKinds`（`query/src/get-error-kinds.ts`）は`isImageScanPhaseError`でこのメッセージを除外し、「接続障害」の画面の集計に含めない。
- **page_main_content\_\*（メインコンテンツの中の要素。headings、images、tables、buttons、iframes、videos、audios、canvases、custom_elementsの9つ）**
  - メインコンテンツの中にある要素を、1つにつき1行、DOMの順に保存する。`technology_signals`/`page_jsonld`と同じく、`pageId`（camelCase）が`content_items(id)`を参照する。
  - `custom_elements`はWeb Componentsの要素を保存する。対象はタグ名にハイフンを含む要素である。ただし、Custom Elementsの仕様が予約しているSVG/MathMLの8つの要素名は除外する。ほかの8種類と同じく、メインコンテンツの中だけを対象にする。
  - `custom_elements`は、crawlerの`captureImageDomPaths`と同じように、nitpicker独自の`page.evaluate`で取得する（`crawler/src/crawler/collect-custom-elements.ts` + `capture-custom-elements.ts`）。
  - 集計値だけで足りる一覧のクエリは、`page_meta`の列だけを参照する。明細が必要なときだけ、`getPageMainContents`でこれらのテーブルを参照する。
- **page_templates、page_template_clusters、page_template_labels（DOM構造によるテンプレート分類）**
  - クロールの完了時に標準で実行する分類の結果を保存する。DDLは`create-template-tables.ts`、書き込みは`db-ops/templates/`にある。read modelには依存しない。
  - `page_templates`は1ページにつき1行である（`page_id`が主キーで、`content_items(id)`を参照する。`WITHOUT ROWID`）。
  - `page_template_clusters`は、クラスタの選定理由を、zstdで圧縮したJSONのBLOBで保存する（`template_key`が主キー。外部キーはない）。
  - `page_template_labels`は、人が読むためのテンプレートの名前を保存する（外部キーはない）。再分類しても、同じテンプレートには同じ名前を割り当てる。なくなったクラスタの名前も、別のテンプレートに割り当てないように保持する。
  - 分類の結果を書き込むのは`replacePageTemplates`だけで、3つのテーブルを1つのトランザクションで更新する（`concat`/`split`で元のアーカイブからコピーする処理は、`archive/src/transfer/`に別にある）。名前だけは前回の内容を引き継ぐ必要があるので、破棄して再作成するread modelには保存しない。
  - 詳しくは「テンプレート分類機能の変更」を参照。
- **page_html_blobs、page_html_ref（HTMLスナップショット）**
  - HTMLは、内容のSHA-256ハッシュを主キーとするBLOBで保存する（理由は`create-adjunct-tables.ts`のJSDocを参照）。
  - queryで読み取る処理は次の4つである。全ページを検索する2つは、`query/src/html-snapshot-scan/scan-html-snapshots.ts`で走査する。
    - 1ページのHTMLの取得：`query/src/get-page-html.ts`
    - 全ページの文字列・正規表現の検索：`query/src/search-html.ts`（`query search-html`/MCP `search_html`）
    - 全ページのCSSセレクタの検索：`query/src/match-selector/match-selector.ts`（`query match-selector`/MCP `match_selector`）
    - `body_hash`が未計算のページの計算（read modelを作成するとき）：`query/src/viewer-read-model/backfill-body-hash-from-html-blobs.ts`
- **page_meta.body_hash（本文のハッシュ）**
  - 内容が同じページを検出するための値である。`<body>`の中だけを対象にする。URLとパスの表記ゆれ（`/index.{ext}`→`/`）を正規化し、動的なID（`/[a-z0-9]{8,}/i`に一致する文字列。数字だけ・英字だけのものは除外する）をマスクしてから、SHA-256を計算する。`page_html_blobs.hash`は、同じHTMLを重複して保存しないために使用する、HTML全文のハッシュである。
  - `archive/src/body-hash/compute-body-hash.ts`から、Rustの`core/crates/nitpicker_html_scan`を呼び出して計算する。既存のアーカイブに保存されている値と、バイト単位で一致させる。一致は次の2つで検証する。
    - golden（`core/crates/nitpicker_html_scan/tests/fixtures/body-hash-golden.json`）。JavaScriptの実装（`archive/src/body-hash/`の`extract-body.ts`/`normalize-url-like-strings.ts`/`mask-dynamic-ids.ts`）で生成した。
    - parityテスト（`compute-body-hash.parity.spec.ts`）。上のJavaScriptの実装をoracleとして、結果を比較する。
  - Rustの実装は、`<body>`を正規表現で抽出する（入力のスライスを返す）。正規化とマスクは、中間バッファを作成せずに1回の走査で実行し、結果をSHA-256へ順に渡す（`hash_normalized_masked.rs`）。正規化で一致する部分の両端は、必ず英数字以外の文字に接している。そのため、1回の走査にまとめても、マスクする文字列の区切りは変わらない。このことは、段階ごとに処理するRustの関数と結果を比較するプロパティテスト（`tests/fused_body_hash_properties.rs`）で検証する。
  - Rustの正規表現には`(?-u)`を付け、JavaScriptの`u`フラグなしの正規表現と同じく、ASCIIだけに一致させる。Unicodeモードにすると、U+017F/U+212Aが`[a-z]`/`\w`に一致して文字列の区切りが変わり、既存のアーカイブの値と一致しなくなる。
  - マスクした文字列は保存せず、ハッシュだけを保存する。元のHTMLは`page_html_blobs`から復元できる。
  - 書き込みは、`update-page.ts`が`page_html_ref`と同じ条件（`writeHtml && html.length > 0`）で行う。Content-TypeがHTMLではないと確定したときは、`page_html_ref`の行を削除し、同時にこの値を`null`に戻す。
  - 既存のアーカイブには、`migrate-page-meta-body-hash.ts`が列を追加し（`initSchema`から自動で実行される）、`viewer-build`が値を計算して保存する（`backfillBodyHashFromHtmlBlobs`）。
  - 読み取りは`query/src/find-duplicate-bodies.ts`と`list-duplicate-body-clusters.ts`が行う。どちらもread modelを使用せず、アーカイブ全体をその場で集計する。titleとdescriptionの重複を検出する`find-duplicates.ts`とは、判定の基準が異なる。
- **info（クロールの設定。1行だけのテーブル）**
  - 起点とスコープは`roots`だけで表す（`baseUrl` = `roots[0]`）。
  - `createdCwd`（Issue #350）は、完成した`.nitpicker`を書き込むディレクトリを記録する列である。新しいアーカイブでは`CrawlerOrchestrator.crawling`が、既存のアーカイブを更新するときは`Archive.open({ openPluginData: true })`が記録する。`Archive.write()`は、書き込みに失敗すると記録し直す。`Archive.resume`は、参照するだけで記録しない。
  - `Archive.resume`は、`createdCwd`とstubの名前から、完成した`.nitpicker`の出力先を決定する（`createdCwd`の値がなければ、`resume`を実行したときの`process.cwd()`を使用する）。`info.name`は、stubの名前が`._nitpicker-`で始まらないときにだけ使用する。コピーして名前を変えたアーカイブでも元の名前のままなので、コピー元を上書きしてしまう。
  - `.nitpicker`はほかの人と共有されるので、ローカルの絶対パスを残さない。`Archive.write()`が、tarにまとめる直前（checkpointの直前）に、この列を必ず`null`に戻す。
- **page_errors、crawl_errors（失敗の記録）**
  - `page_errors`にはスクレイプの失敗、`crawl_errors`にはクローラーで起きた失敗を記録する。エラーの種類は保存せず、読み取るときに`classifyErrorKind`で判定する。
- **list_reconcile_runs（`--inventory`と`--recrawl`の実行履歴）**
  - 1回の実行につき1行を追加する。ただし、対象のURL（スコープの中でアーカイブにないURLと、`--recrawl`では一致するページ）が1件もなければ、行を追加しない。UNIQUE制約はないので、同じURLリスト（sha256が同じ）の行が複数できることがある。重複を判定できるように、`source_file_sha256`の列だけを用意してある。
  - `list_label`は`inventory-<timestamp>`か`recrawl-<timestamp>`で、どちらの実行かを表す。表示専用の値で、この文字列を解析する処理はない。
  - 既存のアーカイブでは、テーブル名が`inventory_runs`のことがある（Issue #354）。書き込み用に開いたときのマイグレーションで、`list_reconcile_runs`に変更する。
  - プライバシーのため、`source_file_path`は保存しない。URLリストの内容は、`saveInventorySourceList`がtarの中の`inventory/<sha256>.txt`に、元のバイト列のまま保存する。ファイル名が内容のハッシュなので、同じリストを再度保存しても内容は変わらない。元のファイル名に案件の名前が含まれていても、アーカイブには残らない。
  - `total_lines`は、CLIが不正なURLの行を警告とともに除外した**後**の、有効なURLの数である。元のファイルの行数ではない。除外した行の数は`invalid_skipped`に記録する（`scope_skipped`/`exclude_skipped`と同じ系統の列）。行番号は保存しないが、`inventory/<sha256>.txt`を読み直せば分かる。
  - `exclude_skipped`は、アーカイブにないURLのうち、`excludes`/`excludeUrls`に一致したものの数である（Issue #260）。一致したURLは取り込まずに、`is_skipped=1, skip_reason='excluded', source='inventory-seed'`のページの行として記録する。
    - 判定には、アーカイブに保存した設定を、その実行で指定した値で上書きしたものを使用する。通常のクロールで取得の直前に実行する`shouldSkipUrl`と同じ設定になるので、除外したURLは、リンクから検出したときと同じ状態になる。
    - この判定は既知のURLを除外した後に実行する。そのため、クロール済みの行は、後から除外の設定に一致しても上書きされない。
    - `excludeKeywords`はレンダリングした内容に対する判定なので、取り込むときの分類には使用しない。HTMLのURLにはレンダリングしたときに適用する。
    - この列がなかった時期の行はNULLである。当時は、除外の設定に一致するURLも、実際のページやリソースとして取り込んでいて、数を記録していなかった。
- **network_outages（クロールを実行した環境のネットワーク断の履歴）**
  - ネットワークが切れた、またはその疑いがある期間を1件につき1行で追加する。
  - `started_at`は判定に使用した期間の中で最も古いエラーの時刻、`detected_at`は検出した時刻、`ended_at`は復旧した時刻である（復旧するまではNULL）。ほかに`probe_host`/`trigger_error_count`/`trigger_host_count`を記録する。
  - `ended_at`は、復旧を確認したとき、または次に書き込み用に開いて期間を打ち切ったときに、一度だけ更新する（`archive/src/db-ops/outages/`）。
  - インデックスは作成しない。1回のクロールで数件しかなく、このテーブルを参照する処理は、すべての行をメモリに読み込んでから`isWithinOutageWindow`（`archive/src/is-within-outage-window.ts`）で判定するためである。
- **dedupe_cap_events（クロール抑制の履歴。Issue #208）**
  - クロール抑制（`--dedupe-cap`）が、あるURL形状（`computeShapeKey`）のページを、際限なく自動生成されるページと判定したときに、1行を追加する。判定は`DedupeCapTracker`（Misra-Griesの多数決カウンタ、`crawler/src/crawler/dedupe/`）が行う。
  - 列は`shape_key`/`sample_url`/`body_hash`/`detected_at`と、次の3つである。
    - `effective_threshold`：判定に使用したしきい値。`body_hash`が一致する場合と、`og:url`がそのページ自身を指していない場合は、それぞれ`--dedupe-cap`の値を半分にする（両方に該当すれば約4分の1になる）。
    - `observed_count`：多数決カウンタの値。実際に観測した回数の下限を表す。
    - `rejected_count`：抑制を開始した後に除外したリンクの数。`crawlEnd`のときに書き込む。後で`--append`などで再びクロールしたときは、その`crawlEnd`で加算する。
  - インデックスは作成しない（`network_outages`と同じ理由）。
  - `rejected_count`のNULLは、クロールが`crawlEnd`まで進まず、数が確定していないことを表す。`network_outages.ended_at`のNULLと違って、終わりのない期間と読み違えるおそれがない。そのため、次に開いたときに値を補正する処理は設けない。
- **content_items.dedupe_cap_event_id（クロール抑制の対象になったページ）**
  - `dedupe_cap_events`を参照する外部キーで、NULLを許す（`redirect_dest_id`/`alias_of_id`と同じ`DEFERRABLE INITIALLY DEFERRED`）。
  - 抑制を開始するかどうかは、取得したページのメタデータのハッシュ（コードでは`metaSig`。title・description・og:title・og:urlから計算する）で判定する。そのため、判定に必要な数がそろうまでの間に、同じURL形状のページがいくつか取り込まれる。この遅れは避けられない。
  - そこで、クロールの後に`computeShapeKey(url)`と`dedupe_cap_events.shape_key`を照合し、判定の前に取り込んだページも含めて、同じURL形状の内部ページすべてに値を設定する。`is_external=1`の行は対象に含めない。`scraped=0`の未取得のページは対象に含める。
  - 列は`migrate-content-items-dedupe-cap-event-id.ts`が自動で追加し、値は`viewer-build`を実行するたびに全件を再計算する（`backfillDedupeCapEventId`）。ここまでは`alias_of_id`と同じである。
  - 列がないときの動作は`alias_of_id`と異なる。`alias_of_id`の列がなければ、`requireAliasOfIdColumn`が例外を投げる。`dedupe_cap_event_id`がないのは、対象のページが1件もないのと同じ意味なので、`hasDedupeCapEventIdColumn`（`has-dedupe-cap-event-id-column.ts`）がエラーを出さずに機能を無効にする（`isDedupeCapped: true`なら0件、`false`なら絞り込まない）。
  - インデックスは、`content_items`にも`viewer_pages.is_dedupe_capped`にも作成しない。対象の行は通常少なく、実測で必要だと確かめていないインデックスは追加しないためである（「不変条件と禁止事項」を参照）。
  - `isSkipped`/`skipReason`は`PageDetail`だけにある。viewerの「ページ」の一覧では、絞り込みに使用する項目が表の列として必要なので、`isDedupeCapped`は一覧の`PageListItem`にもある。
  - この値は次の箇所で使用する。
    - 型とクエリ：`ListPagesOptions.isDedupeCapped`/`PageListItem.isDedupeCapped`（`list-pages.ts`、`is-dedupe-capped-select-column.ts`）、`PageDetail.isDedupeCapped`+`dedupeCapShapeKey`（`get-page-detail.ts`）
    - read model：`viewer_pages.is_dedupe_capped`（スキーマのバージョン25で追加。`apply-viewer-pages-filters.ts`で絞り込む）
    - query CLIの`--isDedupeCapped`、MCPの`list_pages`/`get_page_detail`
- **console_log_items、page_console_logs（コンソールログ。Issue #228）**
  - beholderの`ScrapeResult.consoleLogs`を保存する。
  - `console_log_items`は、`text_refs`/`json_refs`/`url_refs`と同じく、内容のハッシュで重複を除外して保存する。`hash`は、`type` + `text` + `args` JSON + `location` + `stack`を決まった形に並べた値のSHA-256で、アーカイブ全体で同じ内容は1行になる。同じフレームワークの警告が全ページで出るサイトでも、行がページ数に比例して増えることはない。
  - `page_console_logs`は、出現1回につき1行で、`pageId`、`consoleLogId`、`ts`（時刻）を保存する。同じページで同じメッセージが3回出れば3行になる。
  - 書き込みは`replaceConsoleLogs`（`archive/src/db-ops/console-logs/`）が行う。1つのトランザクションで、そのページの`page_console_logs`の行のDELETE、`console_log_items`へのupsert、`page_console_logs`へのINSERTを順に実行する（Scoped-Replace。`anchor_edges`と同じ分類で、後述の4分類を参照）。`entries`が空のときは呼び出さない。この判定はcrawlerの`Crawler#handleConsoleLogs`が行う。
  - `page_meta.console_error_count`は、`pageerror`+`error`の出現回数である。`tag_count`と同じく計算済みの値を列に持つが、書き込むトランザクションが異なる。
    - `tag_count`は、`insertPage`が`page_meta`の行を作成するときに、同じINSERTで書き込む。
    - `console_error_count`は、`replaceConsoleLogs`が`entries`から計算し、**別のトランザクション**で更新する。crawlerの`'page'`イベントと`'consoleLogs'`イベントは、WriteQueueの別々のタスクになる。
    - この2つの間でプロセスが異常終了すると、そのページの`console_error_count`は既定値のまま残り、後から自動で直ることはない。`page_meta`の行がない`'skipped'`/`'error'`のスクレイプでは、更新する行が0件になるだけで問題はない。
  - 読み取りは、read modelを使用せずにその場で集計する（`query/src/list-console-logs.ts`/`get-page-console-logs.ts`/`count-console-logs-by-type.ts`）。`viewer_header_checks`のような専用のread modelとfast pathは設けていない。解決する問題がないのに、スキーマのバージョンだけが増えるためである。大規模なアーカイブで遅いと分かったら、あらためて検討する。read modelには、並べ替えとダッシュボードに使用する`viewer_pages.console_error_count`と`viewer_summary.console_json`だけをコピーする。
- **リダイレクト**
  - 専用のテーブルはない。書き込むとき（`linkRedirectSources`）に、`content_items.redirect_dest_id`へ必ず最終的な宛先を保存する。そのため、読み取るときは`COALESCE(target.redirect_dest_id, target.id)`を1回参照すればよく、リダイレクトを順にたどる必要はない。
- **content_items.alias_of_id（同じページとみなすURL）**
  - URLを正規化すると同じページとみなせる行を、代表の行に集約するための外部キーである。`content_items`自身を参照する（`redirect_dest_id`と同じ`DEFERRABLE INITIALLY DEFERRED`）。実際に3xxの応答があったことを条件にしない点が、リダイレクトと異なる。
  - 同じページかどうかは次の2段階で判定する。どちらも、`page_meta.title_text_id`が一致することを条件に含む。
    - Tier A（`computeTierAAliasKey`）：スキーム、ホストの大文字と小文字、`/index.{ext}`の表記の違いを無視して、URLが一致する。キーは、URLの文字列だけから生成する。
    - Tier B（`computeTierBAliasKey`）：加えて、末尾のスラッシュの違いも無視する。ただし、`page_meta.body_hash`も一致する必要がある。
  - Tier AとTier Bは、それぞれキーの完全な一致で判定するので、単独なら推移的になる（XとY、YとZが同じなら、XとZも同じ）。しかし、2つを組み合わせると推移的になるとは限らない。そこで、union-findで連結成分を計算してグループを決定する。
  - `viewer-read-model/backfill-alias-of-id.ts`が候補を列ごとに渡し、キーの生成、グループ分け、連結成分の計算、代表の選定は、ネイティブの`groupAliasCandidates`（`nitpicker_url_key`）が実行する。`computeTierA/BAliasKey`も、ネイティブの`computeAliasKeys`を呼び出すラッパーである。JavaScriptの実装（`url-alias/parse-alias-key-parts.ts`/`format-alias-key.ts`）は、parityテストのoracleとして残し、ビルドの対象に含めない。
  - 代表は、「グループのURLのcanonicalで指定されている数が最も多い（自分自身を指すcanonicalも数える）」「URLが最も短い」「文字列の昇順で先に来る」の順に比較して選定する。
  - 列は、`body_hash`と同じく自動のマイグレーション（`migrate-content-items-alias-of-id.ts`）で追加する。インデックスは、DDLではなくこのマイグレーションで作成する。DDLは、アーカイブを書き込み用に開くたびに実行される。DDLで作成すると、この列がまだない既存のアーカイブで`no such column`のエラーになる。
  - 値は、`viewer-build`を実行するたびに全件を再計算する（`backfillAliasOfId`）。Tier Bが`body_hash`を使用するので、`body_hash`を計算した直後に実行する。
  - 読み取り専用で開いたときは、列が追加されない。そのため、読み取り専用でも実行するクエリ（`get-summary.ts`/`list-pages.ts`/`get-link-graph.ts`/`get-page-detail.ts`/`list-inbound-links.ts`/`find-duplicates.ts`/`find-mismatches.ts`/`check-headers.ts`/`list-links.ts`/`list-duplicate-body-clusters.ts`/`compute-isolated-clusters.ts`）は、最初に`requireAliasOfIdColumn`を呼び出し、列がなければ`viewer-build`の実行を促すエラーを投げる。`build-viewer-read-model.ts`/`compute-anchor-fact-rows.ts`は、書き込みができる接続（`ensureViewerReadModel`/`buildViewerReadModelInWorker`）でだけ実行する。そのときには`migrateContentItemsAliasOfId`が必ず適用されているので、`requireAliasOfIdColumn`は呼び出さない。
  - 使い方は`redirect_dest_id`と同じ方針にする。
    - `get-link-graph.ts`/`compute-isolated-clusters.ts`では、代表以外の行を候補から除外する。
    - `list-links.ts`/`compute-anchor-fact-rows.ts`では、宛先を`COALESCE`で代表の行に置き換える。
    - `list-pages.ts`の`urlPattern`による絞り込みと`get-page-detail.ts`のURL検索では、リダイレクト元のURLでも、aliasのURLでも見つかるように、`redirect_dest_id`と`alias_of_id`の両方を解決する。`list-pages.ts`は、列ごとの`IN`サブクエリを`UNION ALL`でつなぐ。1つの`OR`にまとめると、テーブル全体を走査することになる（「不変条件と禁止事項」を参照）。
    - リダイレクトは実際に観測した3xx、aliasは本文とURLの形からの推定で、別の関係である。それでも、「このURLの実体は別の行である」という点は同じなので、同じように扱う。
  - リダイレクトとaliasは、続けて解決する必要がある。`backfillAliasOfId`が候補から除外するのはリダイレクト**元**の行（`redirect_dest_id IS NOT NULL`）だけで、リダイレクト**先**の行は除外しない。そのため、「AがBにリダイレクトし、B自身がCのaliasである」という2段の関係ができることがある。`redirect_dest_id`には最終的な宛先が入っているので、追加でたどるのは`alias_of_id`の1回だけである。
    - 1ページだけを取得する`get-page-detail.ts`は、`resolveAliasAndRedirectChain`（`query/src/resolve-alias-and-redirect-chain.ts`）で、`redirect_dest_id`（なければ`alias_of_id`）を、どちらもない行に着くまで1段ずつたどる。循環も検出する。DBへの問い合わせは増えるが、1ページ分なので問題ない。
    - `anchor_edges`をまとめて処理する`list-links.ts`/`compute-anchor-fact-rows.ts`は、問い合わせの回数を増やせない。そこで、`canonical`（リダイレクト先）の`alias_of_id`を解決するJOIN（`canonical_alias`）を追加し、`COALESCE(canonical_alias.*, canonical.*, alias_canonical.*, dest.*)`で優先順位を表す。
    - `compute-isolated-clusters.ts`は、リダイレクトとaliasの列をネイティブの`resolve_canonical`（`nitpicker_union_find`）で終点までたどってから連結するので、この影響を受けない。
- **読み取りと書き込みで使用するテーブル**
  - 読み取りも書き込みも、同じentityテーブルとrefテーブルを使用する（Issue #196）。読み取るときは、JOINで`DB_Page`/`DB_Resource`の形に変換する（`db-ops/pages/read/build-page-query.ts` + `reconstruct-page-rows.ts`、`db-ops/resources/`の対応するファイル）。
  - 外部キーは、新規に作成したアーカイブでも移行したアーカイブでも`content_items(id)`を参照する。移行したアーカイブでは、`migrate-to-0.13.mjs`がテーブルを再作成して参照先を変更し、最後に`verify-migration/check-foreign-key-integrity.ts`が、`PRAGMA foreign_key_check`の結果が0件であることを検証する。
- **viewerのread model（`viewer_*`）**
  - `buildViewerReadModel`（`query/src/viewer-read-model/build-viewer-read-model.ts`）が作成する、読み取り専用の集計済みテーブルである。pages/summary/error-kinds/resources/images/header-checks/duplicates/mismatches/anchor-facts/directory-treeを対象にする。機能ごとの`get-*-fast-path.ts`が、read modelを使用するfast pathと、その場でSQLを実行するlive pathを切り替える。
- **アーカイブの互換性**
  - 対応していない古い形式のアーカイブは、読み込まずにエラーにする。`assert-compatible-version.ts`が`info.version >= REQUIRED_FORMAT_VERSION`（現在は0.13.0）を要求し、満たさなければ`IncompatibleArchiveError`を投げる。
  - 0.13より前のアーカイブは、`scripts/migrate-to-0.10.mjs`→`scripts/migrate-to-0.13.mjs`の順に実行して移行する（エラーメッセージで順序を案内する）。v0.xの間は互換性のない変更を認める。
- **読み取り専用で開く方法**
  - viewer・MCP・query CLIは、`Archive.openCached`（OSの一時ディレクトリに展開したtarのキャッシュ）か、stubに直接接続する`Archive.connect`で開く。マイグレーションは、書き込み用に開いたときにだけ実行する。

## 不変条件と禁止事項

守る必要がある条件と、してはいけないことのうち、コードを読むだけでは理由が分からないものをまとめる。詳しい説明は各項目に書いたファイルのJSDocにある。

### SQLとDBスキーマ

- **`.nitpicker`アーカイブに対して、`ANALYZE`と`PRAGMA optimize`を実行しない**
  - クエリはすべて、統計情報がないときのクエリプランナーの選択を前提に、実測して最適化してある。統計情報ができると、プランナーが、あるクエリのために作成したインデックスを別のクエリのJOINにも使用するようになり、そのクエリが大幅に遅くなる。legacyテーブルを使用していた時期の実測では、`idx_pages_listfilter`が使用されたために、`listLinks`/`getLinkGraph`が15秒から500秒（約33倍）になった。
- **性能改善のためのインデックスをまとめて追加しない**
  - 計画なしに追加したために、プランナーの選択が変わり、別のクエリが30〜50倍遅くなったことが何度もある。追加するときは、目的のクエリと、それ以外のクエリの両方を必ず実測する。
- **`content_items`の、NULLを許す2つの列を1つの`OR`にまとめない**
  - `redirect_dest_id IS NOT NULL OR alias_of_id IS NOT NULL`と書くと、それぞれの列に専用のインデックス（`idx_content_items_redirect_dest_id`/`idx_content_items_alias_of_id`）があっても、SQLiteはテーブル全体を走査する（`SCAN content_items`）。17.9万ページ・48.6万行のアーカイブで実測した（`compute-isolated-clusters.ts`）。
  - 列ごとに別のクエリにして`UNION ALL`でつなぐと、どちらも専用のインデックスだけを走査する。SQLiteは括弧で囲んだサブクエリのUNIONに対応していないので、knexの`wrap`引数は使わない。1つの行で両方の列に値が入ることはないので、重複を除く`UNION`ではなく`UNION ALL`でよい。
- **既存のアーカイブへの列の追加は、原則としてマイグレーションスクリプトで行う**
  - バージョンを確認してから実行するマイグレーションスクリプトで追加する。ただし、書き込む処理が1か所だけで、NULLを許す列に限り、アーカイブを開いたときに自動で追加してよい。
- **自動で追加する列が古いアーカイブにないときの動作は、その列が既定の動作に影響するかどうかで決める**
  - 影響する列なら、例外を投げる。`alias_of_id`（`requireAliasOfIdColumn`）は、listPagesなどが**既定で行う重複の除外**に使用するので、ないまま処理を続行すると、同じページを別のページとして二重に集計してしまう。そのため、例外を投げて`viewer-build`の実行を促す。
  - 影響しない列なら、エラーを出さずに「該当なし」として扱う。`dedupe_cap_event_id`（`hasDedupeCapEventIdColumn`）がないのは、クロール抑制（`--dedupe-cap`）が一度も始まっていないのと同じ意味なので、集計を誤ることはない。
- **`REQUIRED_FORMAT_VERSION`は、パッケージのバージョンとは別の値である**
  - crawlerが`info.version`に書き込むのは、アーカイブの形式を最後に変えたときのバージョンで、npmのリリース番号ではない。互換性のない形式の変更をするときは、リリースの前でも先に上げる。形式を変えないリリースではそのままにする（`archive/src/meta/assert-compatible-version.ts`）。
- **`anchor_edges`は、同じページから同じ宛先へのリンクを1行に集約する**
  - `UNIQUE(page_id, href_page_id)`で重複を排除する。同じ宛先への複数のリンク（ヘッダーとフッターにある同じリンクなど）は1行になる。`count`には件数、`first_hash`/`first_text_id`には最初の1件の情報を保存する。2件目以降のtextContentは保存しない（意図した設計である。`create-entity-tables.ts`を参照）。
  - リンクを1件ずつ必要とする処理（SheetsのLinksなど）も、最初の1件しか受け取れない（`query/src/report-export/types.ts`の`InboundReferrerDetail`のJSDocを参照）。
  - `image_items`には逆にUNIQUE制約がない。出現1回につき1行を保存し、再スクレイプしたときは、そのページの行を置き換える。
- **テーブルは、再クロールしたときの更新方法によって4種類に分かれる**
  - 再クロール（`--append`/`--retry-failed`/`--inventory`/`--recrawl`）の後に、データがどこまで最新になるかは、この種類で決まる。

    | 種類                                                   | 保存する内容                               | 更新の方法                                                         |
    | ------------------------------------------------------ | ------------------------------------------ | ------------------------------------------------------------------ |
    | 観測した値のテーブル（Raw Data Table）                 | クロールで観測した値（1つの対象につき1行） | 対象の1行だけを、今回の値で上書きする                              |
    | ページ単位で置き換えるテーブル（Scoped-Replace Table） | ページの内容から集計した値                 | 今回書き込んだページの行をすべて削除してから、あらためてINSERTする |
    | 計算結果のテーブル（Computed Readonly Table）          | ほかのテーブルから計算した値               | テーブル全体を破棄して再作成する                                   |
    | 履歴のテーブル（Append-Only Journal Table）            | 起きた出来事の記録                         | 新しい行を追加するだけで、書き換えない                             |

  - 観測した値のテーブル
    - 例：`content_items`/`page_meta`（`db-ops/pages/write/update-page.ts`）。ほかのテーブルから計算して復元できる値ではないので、UPDATEで最新にする。
    - `resource_items`もこの種類だが、すでに応答を記録した行は上書きしない。`insert-resource.ts`は、既存の行の`status`がNULL（応答が得られなかった）で、今回は`status`があるときだけ、status、Content-Type、ヘッダーなどを更新する。
  - ページ単位で置き換えるテーブル
    - 例：`anchor_edges`/`image_items`（`replaceAnchorEdges`/`replaceImageItems`、`update-page.ts`）、`technology_signals` + `page_technologies`（`insertTechnologies`）、`page_main_content_custom_elements`などのメインコンテンツの要素のテーブル、`page_console_logs`（Issue #228）、`resource_ref_edges`。
    - 元になる値（1ページ分のリンクや画像の一覧）は保存していない。同じ宛先へのリンクを1行に集約するなどの集計もしているので、一部の行だけをUPDATEしても正しい値にならない。そのため、ページ単位で置き換える。
    - 今回書き込んでいないページの行は変更しない。`--append`/`--retry-failed`/`--inventory`/`--recrawl`の対象外のページの行は、そのまま残る。新しいページでは、削除する行がないのでINSERTだけになる。
    - 変更のあったページだけが最新になればよいので、テーブル全体を元の値から再作成する必要はない。置き換えの処理に不具合があったときは、該当するページを再クロールして直す。
    - 再スクレイプで何も取得できなかったときに、前回のデータが失われるのを防ぐため、値が空のときは置き換えない。次の3つは扱いが異なる。
      - `page_console_logs`：`replaceConsoleLogs`は無条件にDELETEとINSERTを実行する。そのため、呼び出し側の`Crawler#handleConsoleLogs`が、`entries`が空なら呼び出さない。
      - `page_main_content_custom_elements`：取得に失敗したとき（値が`undefined`）だけ、置き換えない。空の配列は「1つもなかった」という結果なので、前回の行を削除する。取得に失敗したときに空の配列を渡すと、前回のデータが失われる。
      - `resource_ref_edges`：空かどうかに関係なく、必ず置き換える（次の項を参照）。
    - `resource_ref_edges`では、`update-page.ts`がそのページの行をすべて削除し、直後に`Crawler#handleResources`（`insertResourceReferrers`。同じWriteQueueで順に実行する）が今回の行を追加する。削除と追加は別のトランザクションなので、その間にviewerやMCPが読み取ると、そのページのリソースが一時的に「未使用」に見えることがある。追加が終われば、正しい表示に戻る。再スクレイプでリソースを1件も取得できなかったページは、次に取得できるまで、参照元として記録されない。
  - 計算結果のテーブル
    - 例：viewerのread model（`viewer_*`テーブル、`buildViewerReadModel`）。読み取りを高速化するために事前に計算したもので、元のデータはほかのテーブルにある。いつ再作成しても正しい結果になるので、行単位の更新はしない。
    - クロールの完了時（`--append`/`--retry-failed`/`--inventory`/`--recrawl`の後を含む）は、必ず再作成する。`is-viewer-read-model-current.ts`が比較するのは`schema_version`だけなので、データが変わったかどうかは分からない。
  - 履歴のテーブル
    - 例：`list_reconcile_runs`（`--inventory`/`--recrawl`の実行履歴。UNIQUE制約なし）、`network_outages`、`dedupe_cap_events`（Issue #208）。1行が1回の出来事の記録なので、再クロールしても古い行は変わらない。
    - **例外として、`network_outages`の`ended_at`は、復旧を確認したとき（または、次に書き込み用に開いて期間を打ち切ったとき）に一度だけ更新する**。いつ終わるかは、始まった時点では分からないためである。ほかの列はINSERTしたときの値から変わらない。
    - `dedupe_cap_events`の`rejected_count`も、`crawlEnd`のときに更新する（再びクロールしたときは加算する）。NULLのまま残っていても、`network_outages`（`close-stale-open-network-outages.ts`）と違って、次に開いたときの補正はしない（理由は「アーカイブ（DBスキーマの概要）」の`dedupe_cap_events`の説明を参照）。
- **libsql 0.5.xの`readonly: true`は、SQLの実行を制限しない**
  - 読み取り専用であることは、マイグレーションを実行しないことと、コードレビューの2つで保証する（`database.ts`）。
- **`LibsqlDialect`は、自動でロールバックされた後の`ROLLBACK`を実行しない。この処理を外すと、`SQLITE_FULL`が呼び出し側に伝わらない**
  - SQLiteは、`SQLITE_FULL`/`SQLITE_IOERR`/`SQLITE_INTERRUPT`/`SQLITE_NOMEM`が起きると、トランザクションを自動でロールバックする。続く`ROLLBACK`は失敗するが、SQLiteの仕様では無害とされている。しかし、knexの`Transaction#query`は、元の例外をこの失敗で上書きしてしまう。
  - そこで、`libsql-dialect.ts`の`_query`は、次の2つの条件を両方とも満たすときだけ、`ROLLBACK`（`ROLLBACK TO SAVEPOINT`を含む）を実行せずに成功として返す。knexのトランザクション用クライアント（`transacting`）から呼び出されたことと、接続が`inTransaction === false`であることである。詳しい条件は`_query`のJSDocを参照。
  - 呼び出し側ごとに対処しないのは、同じdialectを使用するすべてのトランザクションで、同じように原因が分からなくなるためである。
- **`LibsqlDialect`は、自動でロールバックされたトランザクションの続きの文を実行せず、原因を`cause`に持つ例外を投げる**
  - SQLiteが自動でロールバックした時点で、接続はトランザクションの外（自動コミット）に出ている。呼び出し側がコールバックの中でエラーを捕捉し、そのまま続きの文を実行すると、次の問題が起きる。
    - 書き込みは、トランザクションがrejectしても残る。
    - 入れ子の`SAVEPOINT`は新しいトランザクションを開始するので、外側の`COMMIT`が成功してしまう。
    - `COMMIT`（入れ子では`RELEASE SAVEPOINT`）を成功として扱うと、書き込まれていないデータが保存されたように見える。
  - そのため、`_query`はロールバックの原因を接続ごとに記録する。記録がある間は、トランザクション用クライアントが`inTransaction === false`の接続に送る文のうち、`BEGIN`と`ROLLBACK`（`ROLLBACK TO SAVEPOINT`を含む）以外を、元のエラーの`code`を持つ例外で失敗させる（実行しなかった文でも、knexの`query-error`イベントは発生する）。原因を記録しておく範囲は`_query`のJSDocを参照。
- **SQLを続けて実行するループでは、1周ごとに`releaseFinishedStatements`をawaitする**（`archive/src/release-finished-statements.ts`）
  - libsqlは、実行が完了した文のネイティブメモリを、JavaScriptのラッパーがfinalizeされるまで解放しない。finalizerは`setImmediate`からしか実行されない。このドライバーでは、knexのどの呼び出しも、SQLを同期的に実行し、結果をmicrotaskだけで返す。そのため、ループの間はイベントループが一度も進まず、トランザクションの中で実行したすべての文のメモリを`COMMIT`まで保持することになる。GCを強制しても解放されない。
  - viewerのread modelを作成する処理では、次の箇所が1周ごとにawaitする。1周で複数の文を実行してもよい。ループの外で1回だけ実行する文は、次のループでawaitしたときに解放される。
    - `insertChunked`、チャンクごとに読み出すループ、`compute-*-rows.ts`のジェネレーター、`upsert-external-link-rows.ts`、`create-viewer-read-model-indexes.ts`、3つのbackfill。
    - この処理が呼び出す`compute-isolated-clusters.ts`、`get-resource-referrer-page-edges.ts`、`compute-from-list-allowed-page-ids.ts`。
  - 読み取りの処理では、`scan-anchor-edges.ts`（`getLinkGraph`のリンクの走査）が同じ方法を使用する。
  - 仕組み、実測の結果、`libsql-dialect.ts`ですべてのクエリに適用しない理由、prepared statementを再利用しない理由は、この関数のJSDocを参照。

### アーカイブの読み書き

- **`.nitpicker`ファイルがあれば、`getCrawlingState().pending`は空である**（Issue #350）
  - `.nitpicker`は、クロールが完了したときにだけ作成する。そのため、`report`/`query`などの読み取り専用のコマンドは、クロールが完了していることを前提にしてよい。
  - `crawling`/`append`/`inventory`/`recrawl`/`retryFailed`/`resume`の6つのモードは、どれも`CrawlerOrchestrator#crawlUntilPendingClears`を使用する。クロールが終了した時点で未処理のURL（pending）が残っていれば、自動で再試行する。回数の上限は`--max-auto-retry`（既定は3、`0`なら再試行しない）で指定する。待ち時間は、初回が30秒で、毎回2倍に延長する（最長5分）。
  - 上限まで再試行しても残っているとき、または1回の再試行でpendingが1件も減らなかったときは、`archive.write()`を呼び出さずに`PendingUrlsRemainError`を投げ、stub（tmpDir）をそのまま保持する。
  - DBやストレージの障害（`Archive`の`'error'`イベント。`Database`の`'error'`を転送したもの）が起きたときは、再試行しても解消しないので、すぐに元のエラーを投げる。このとき`crawling()`は`crawlEnd`を経て正常にresolveするので、rejectではなく`CrawlerOrchestrator#archiveFailure`の値で判別する。
  - `inventory`/`recrawl`でスクレイプの例外が発生したときも同じ仕組みで扱い、`archive.releaseHandle()`でロックを解放するだけにする。pendingが残ったまま`archive.write()`を呼び出すことはない。
  - `Crawler`（`TypedAwaitEventEmitter`）には、`removeAllListeners()`のようなリスナーを削除するAPIがない。再試行では同じインスタンスで`crawling()`を何度も呼び出すので、世代カウンタ（`#crawlGeneration`）を使用して、前の回のリスナーを無効にする。
  - **`concat`/`split`は自分ではクロールしないので、この自動の再試行の対象に含めない**。元のアーカイブがそれぞれこの条件を満たしていれば、出力のpendingも空になるはずだが、CLIは`getCrawlingState().pending`を必ず確認する。空でなければ警告を表示する（終了コード2）が、書き込みは行う。コピーはすでに完了しているので、破棄するよりも、`--append`で続きをクロールするよう案内するほうが役に立つ。
- **`content_items.is_metadata_only`は、中断したクロールを再開するためだけの列である**（Issue #369）
  - ページ全体をスクレイプせず、メタデータだけを取得するURLかどうかを表す。読み取るのは`get-crawling-state.ts`の`pendingMetadataOnly`（`scraped=0`の行だけが対象）だけである。`LinkList#resume()`が、DBに保存されないメモリ上の状態（`#metadataOnlyFlag`のSet）を復元するために使用する。
  - 値は`metadataOnly = !options.recursive || anchor.isExternal`で決まる。非再帰モード（`--list`/`--list-file`）で検出したリンクと、スコープ外へのリンクが該当する。この式は次の2か所にあり、常に同じ結果にする必要がある。
    - `handle-scrape-end.ts`の`processAnchors`：クロール中の動作を決定する。
    - `update-page.ts`の`replaceAnchorEdges`：同じ式で再計算し、`resolveContentItemId()`に`ResolveContentItemIdOptions.isMetadataOnly`として渡す。この列に値を書き込むのはここだけである。`recursive`は、`archive.setPage()`/`setExternalPage()`から`updatePage()`を通して受け取る。
  - `resolveContentItemId()`は、値（0か1）を渡されたときだけ列を更新する。値を渡さない7か所（`insert-page.ts`/`record-redirect.ts`/`link-redirect-sources.ts`/`insert-resource-referrers.ts`/`insert-page-error.ts`/`set-skipped-page.ts`/`replace-console-logs.ts`）から呼び出したときは、列は変わらない。
  - 同じURLの値が、後から変わることもある。`recursive`は、1回の`CrawlerOrchestrator#crawling()`の中では変わらない。しかし、`#crawlUntilPendingClears`（Issue #350）の自動の再試行は、元の`recursive`の値に関係なく、必ず`recursive: false`で呼び出す。同じURLへのリンクが元のクロールと再試行の両方で見つかったときは、後から書き込んだ値になる。
  - **既知の制限**：起点やリストのURLをスクレイプする前に、別のページからのリンクとして、この列に`1`が書き込まれることがある。起点は`processAnchors`を通らずに直接キューに入るので、本来はこの式の対象ではないが、列の値だけでは区別できない。
    - `crawler-orchestrator.ts`の`#crawlUntilPendingClears`/`CrawlerOrchestrator.resume`/`CrawlerOrchestrator.append`/`CrawlerOrchestrator.retryFailed`は、再開する直前に、`list`/`config.roots`のURLを`pendingMetadataOnly`から除外する。`fromList`のアーカイブの`retryFailed`は常に非再帰だが、失敗した起点はページ全体を再取得する。`append`では、それまで外部ページだったURLが新しい起点になることがあるので、既存と新規の起点をすべて除外する。
    - `inventory`/`recrawl`は、`fromList`のアーカイブを受け付けず、必ず再帰的にクロールするので、除外しなくても問題ない。
- **作業用のファイルは、nitpicker専用の場所だけに置く**
  - 専用の場所は、stub（`._nitpicker-<名前>`）、そのロックのディレクトリ（`._nitpicker-<名前>.lock`）、展開キャッシュ（`<os.tmpdir>/nitpicker/cache/`）の3つである。ほかには、更新する前のバックアップを、`<名前>.nitpicker.bak`として保存するだけである。
  - `<名前>.nitpicker`と同じ場所にある`<名前>`ディレクトリは、利用者のものである。`crawl -o archives/`なら`archives/`が、`-o .`なら現在のディレクトリが該当する。作業用に使うと、中のファイルごと削除してしまう。
  - tarの最上位のディレクトリ名は、`filesystem/tar.ts`の`topDirName`で指定する。そのために、stubの名前を変更しない。
  - tarは、専用の場所の中（`Archive.open()`では`._nitpicker-<名前>.lock/staging`）に展開し、最後まで展開できてからstubやキャッシュに移動する（`filesystem/with-extracted-archive.ts`）。
- **stubがすでにあれば、`create()`と`open()`は例外を投げる**（`archive/src/assert-no-unfinished-session.ts`）
  - 中断したクロールのデータと、書き込みに失敗したアーカイブのデータは、stubにしかない。`create()`が同じstubを使うと、前のページが新しいアーカイブに混ざる。`open()`がそこに展開すると、前のデータを確認せずに削除することになる。
  - 例外のメッセージでは、`crawl --resume`で再開するか、データが不要なことを確かめてからstubを削除するように案内する。
  - 準備に失敗したとき（展開の失敗、対応していないバージョンなど）は、作りかけのstubを削除する。残すと、次に開くときに、前のセッションのデータとして扱ってしまう。
- **`write()`が失敗したら、stubを残す**
  - 書き始めた後に失敗すると、`.nitpicker`は空になる。既存のアーカイブを更新していたときも、すべてのデータがそろっているのは、stubだけである。`.bak`は、書き込む前に削除している（`viewer-build`を除く）。
  - `filesystem/tar.ts`は、失敗すると、途中まで書いた内容を消す。ディスクがいっぱいになったときに、空きを元に戻すためである。空きがないと、`resume`が使用する`createdCwd`をstubに記録できない。
  - `close()`は、`Archive#isWriteIncomplete`が`true`なら、stubを削除しない（`.nitpicker`がまだなければ、もう一度書き込む）。再開したセッションでは、書き込みが完了するまで`true`になる。`crawl`は、stubの場所と、書き込みをやり直すためのコマンド（`crawl --resume <stub>`）を表示する（`cli/src/crawl/format-incomplete-write-notice.ts`）。
  - 同じデータがほかにもあるときは、stubを削除する。`viewer-build`は、`.bak`があるので`close({ discard: true })`を使用する。`concat`/`split`は、元のアーカイブがあるので`cleanupFailedTransfer`が削除する。
- **`write()`を呼び出す処理では、必ず`Archive.open({ openPluginData: true })`で開く**
  - `openPluginData`は、名前と違って、tarに入っている`db.sqlite`以外のすべてのファイルを対象にする。
  - `open()`は、既定では`db.sqlite`だけをtmpDirに展開する。一方、`write()`は、tmpDirの中身だけを使用してtarを再作成する。`openPluginData`を指定せずに再クロール（`append`/`inventory`/`recrawl`/`retryFailed`）すると、`db.sqlite`以外のファイル（保存済みのURLリストなど）は展開されず、書き込んだときにエラーも出ないまま失われる（`crawler-orchestrator.ts`の各staticメソッド、`cli/src/commands/viewer-build.ts`）。
- **`concat`/`split`はネットワークI/Oを行わず、外部ページを内部ページに変更しない**
  - 結合によってスコープに入ることになった外部ページも、`is_external=1`のまま保持する（`crawl --append`なら、`repromoteExternalPages`が内部ページに変更する）。CLIは、件数と、`crawl <out> --append <root>`を実行すればよいことを案内するだけである。`content_items`は実際に取得したページの記録なので、取得していないページを`scraped=1`にはしない。
  - 元のアーカイブは、必ず`Archive.openCached`（読み取り専用、ロックなし）で開く。
  - 失敗したときは、`releaseHandle()`で出力先を閉じる。`close()`は、出力ファイルがなければその場でtarを作成して保存してしまう。途中の状態のアーカイブができるのを防ぐため、`close()`は絶対に呼び出さない（`archive/src/transfer/`、`cli/src/transfer/cleanup-failed-transfer.ts`）。
- **inventoryの`source`は、`crawled > inventory-seed > inventory-discovered`の順に優先する**
  - クロールで到達できるページは、inventoryで見つかったページとして扱わない。
  - 取り込みの処理（事前のINSERT、実行履歴の行の追加、`.bak`の削除）は、全体で1つの単位である。失敗したら`.bak`を復元し、すべてを元に戻す（`database.ts`、`crawler-orchestrator.ts`の`ingestionComplete`）。
- **アーカイブへの書き込みは、`WriteQueue`で1つずつ順に実行する**
  - 複数のイベントハンドラーが同時に書き込み、SQLiteのロックが競合するのを防ぐためである。`crawlEnd`では必ず`drain()`する（`archive/src/write-queue.ts`）。
- **tarの展開キャッシュは、nitpickerからは自動で削除しない**
  - 読み取り専用で開いたときの展開先（`<os.tmpdir>/nitpicker/cache/`）は、OSによる一時ファイルの削除に任せる。手動で`rm -rf`しても問題ない（`archive.ts`の`openCached`）。
  - `nitpicker cache list`/`cache clear`は、このキャッシュを一覧表示・削除するコマンドである。確認なしで、すぐに削除する（`cli/src/commands/cache.ts`）。
- **ディレクトリの中のファイルを集計するときに、`fs.readdir(dir, { recursive: true })`を使わない**
  - ディレクトリを指すシンボリックリンクの中まで走査し、リンク先のファイルを`dir`の中のファイルとして返すことがある（Node.jsのバージョンによって異なる。26.13.1と24.22.3は走査し、24.21.0は走査しない）。サイズや更新日時の集計に、対象外のファイルが含まれてしまう。
  - 代わりに`archive/src/filesystem/list-regular-files-no-follow.ts`を使う。1階層ずつたどり、シンボリックリンクの中は走査しない（`cache/list-archive-cache-entries.ts`の集計と、`filesystem/tar.ts`の進捗の見積もりが使用する）。
- **HTMLをBLOBで保存していなかった時期のstub（`._nitpicker-*`）は、使用せずに破棄する**
  - 読み取り専用で開くと`page_html_*`テーブルのマイグレーションが実行されないので、HTMLの読み出しに失敗する。

### クロール

- **`redirectPaths`の`slice(1)`を外さない**
  - follow-redirectsの`res.redirects[0]`は、クエリが失われた元のURLである。外すと、クエリだけが異なるページが同じページとみなされ、記録から失われる（`crawler/src/crawler/fetch-destination.ts`。E2E：`/query-distinct/`）。
- **crawlerから外部へ送るHTTPリクエスト（`follow-redirects`）には、必ず`maxHeaderSize: MAX_RESPONSE_HEADER_SIZE`（256KB）を指定する**
  - Node.jsの既定の上限（16KB）を超えるヘッダー（YouTubeの動画ページなど）を受け取ると、`HPE_HEADER_OVERFLOW`のエラーになる。その結果、リンク切れとして誤って記録する、JSスキャンの対象から漏れる、robots.txtの取得に失敗する（次の項目の「unreachable」になる）といった問題が起きる。ただし、上限は必ず設ける。上限がないと、異常なサーバーが返すヘッダーを、際限なくメモリに読み込んでしまう。
  - `crawler/src/crawler/max-response-header-size.ts`の値を、`fetch-destination.ts`・`scan-js-resource-for-license-comment.ts`・`fetch-robots-txt.ts`が使用する。E2Eで検証するのはHEADの`/large-header/`だけである。GET・リダイレクト・上限を超えた場合は`fetch-destination-header-size.spec.ts`で、ほかの2つのファイルはそれぞれのユニットテストで検証する。
- **robots.txtを取得できないときは、robots.txtがない場合と区別し、そのoriginのURLをすべてスキップする**（RFC 9309 §2.3.1）
  - 取得の失敗を「robots.txtがない」とみなすと、サイトが禁止している範囲まで記録してしまう。
  - `fetch-robots-txt.ts`は応答によって次の値を返す。

    | 応答                                                                                                                                                | 返す値                                                                                     |
    | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
    | 200                                                                                                                                                 | 解析した規則                                                                               |
    | 200以外で、5xxでもない応答（4xxなど）                                                                                                               | `null`（すべて許可）                                                                       |
    | サーバーがない（`dns`/`connection-refused`）、またはリダイレクトが多すぎる（`redirect-loop`。§2.3.1.2）。`classify-robots-fetch-error.ts`で判定する | `null`（すべて許可）                                                                       |
    | 5xx、タイムアウト、応答のエラー、ヘッダーのサイズの超過、TLSを含むその他のエラー                                                                    | `createUnreachableRobots()`（すべて禁止の`RobotsResult`。`unreachable: true`と原因を含む） |

  - サーバーがない場合を「すべて許可」にするのは、存在しない外部ドメインへのリンクを、スキップではなくリンク切れとして記録するためである。TLSのエラーは「すべて許可」にしない。ページの取得では証明書のエラーを無視する場合があり、Disallowの指定に反して取得してしまうおそれがある。
  - `RobotsChecker#check`は`allowed`/`disallowed`/`unreachable`のどれかを返す。**`unreachable`の結果だけは60秒で期限切れになり、再取得する**。取得したときに一時的な障害やネットワーク断が起きていても、復旧した後に残りのページがスキップされ続けないようにするためである。実行中の取得はoriginごとに共有する。
  - `evaluate-robots-gate.ts`は、**`fetchExternal`が無効のときは、外部URLをrobots.txtで判定しない**。取得しないURLに、robots.txtは関係ない。
  - スキップしたURLは`skip_reason = 'robots.txt unreachable'`で記録する。`#finalizeCrawlSession`が、`robots-unreachable-origins.ts`の集計をもとに、原因を含む`[robots]`の通知を出力する（終了コードは変更しない）。
  - **この理由によるスキップは一時的な障害が原因なので、再取得できる**。`--retry-failed`は内部と外部の両方を対象にする。`--recrawl`はもともと外部の行を対象にしないので、スコープ内だけを対象にする。`excluded`/`blocked by robots.txt`のスキップは、設定や規則による決定なので、再取得しない。
    - 再取得するときは、`is_skipped`を解除し、`skip_reason`は保持する。`getCrawlingState`はこの値がある行をpendingに含める。外部の行と、どこからもリンクされていない起点には、ほかにキューに戻す手がかりがないためである。この値がない外部の`scraped=0`の行は、データの異常とみなしてpendingに含めない。
    - `skip_reason`は、次にそのページを書き込むとき（`insertPage`/`linkRedirectSources`）に消去する。
  - この動作はE2Eの`robots-unreachable.e2e.ts`で検証する。
- **`--retry-failed`を繰り返すたびに対象が減るように、`PERMANENT_ERROR_KINDS`を対象から除外する**
  - 再試行しても成功しない失敗（NXDOMAIN、証明書の期限切れなど）を除外しないと、再試行の対象が減らない（`archive/src/error-kind/permanent-error-kinds.ts`、`database.ts`の`resetFailedPages`）。
  - robots.txtを取得できないことによるスキップ（前の項目）は、エラーメッセージを持たないので、この除外の対象にならない。originに接続できない状態が続く間は、再試行とスキップを繰り返し、対象は減らない（TLSのエラーのような恒久的な原因でも同じ）。
- **DNS解決に失敗したホストへの接続を打ち切るのは、そのセッションで一度も応答がなかったホストだけにする**（コードでは、打ち切ることをburnと呼ぶ）
  - クロールを実行している環境のDNSが一時的に利用できなくなったときに、応答していたホストまで打ち切り、クロールが途中で終了してしまうのを防ぐためである（`crawler/src/crawler/should-burn-host.ts`）。
  - ネットワークが切れている間に打ち切ったホストは、ネットワークの復旧を確認したときなどに、自動で元に戻す（`evict-outage-tainted-dns-burns.ts`）。前のセッションの記録をもとに打ち切ったホストは、元に戻さない。この2つを区別するため、`dns-burned-host-burn-timestamps.ts`が、このセッションで打ち切った時刻を記録する。
  - 次のセッションに引き継ぐホストを選択するときも、最新のDNSエラーの`createdAt`がネットワーク断の期間に含まれていれば除外する（`list-dns-burned-host-candidates.ts`）。
- **ページネーションのURLを予測するときは、元の数字の書式を維持し、同じページの中のリンクだけを比較する**（Issue #208、実測あり）
  - この2つを守らないと、指数表記の数値を含むURLを際限なく生成し続ける。`generatePredictedUrls`（`crawler/src/crawler/generate-predicted-urls.ts`）が数値を`String()`でそのまま文字列にすると、`Number.MAX_SAFE_INTEGER`を超えたときに指数表記（`"1e+21"`など）になる。実際のクロールでは、ページネーションの検出状態（`#handleResult`の`paginationState`）をクロール全体で共有していたために、関係のない2つのページのリンクを比較してしまい、`step`が毎回2倍になって`1.7715854126052197e+120`まで増えた。
  - 書式を維持するため、生成した数字が`Number.isSafeInteger`を満たし、`/^\d+$/`に一致し、桁数が元の桁数+1以内であることを確認する。
  - 同じページの中だけで比較するために、`paginationState`は`#handleResult`の1回の呼び出し（1ページのリンクの一覧）の中だけで使用する（`crawler.ts`）。
  - 間隔の大きさにしきい値は設けない。途中を省略したページャー（`1 ... 5000 ... 10000`）の正しい間隔まで除外するおそれがあり、実測では上の2つで十分だった。
- **クロール抑制（`--dedupe-cap`、Issue #208）の判定には、URL形状ごとに1つの多数決カウンタ（Misra-Gries）だけを使用する**
  - `DedupeCapTracker`（`crawler/src/crawler/dedupe/dedupe-cap-tracker.ts`）は、URL形状ごとに、メタデータのハッシュ（`metaSig`）と、一致した回数（`count`）の組を1つだけ持つ。`count`は、一致した回数の下限であり、実際より大きくなることはない。そのため、メタデータの違うページが大量にあっても、誤って抑制することはない。
  - 1つのURL形状につき1つしか持たないので、古いものを期限で削除する、親のパスごとに完了を検知する、といったメモリを解放する仕組みも必要ない。
  - **既知の制限**：検出できるのは、過半数を占める`metaSig`だけである（Boyer-Mooreの多数決の性質）。同じURL形状で2種類の`metaSig`がほぼ交互に現れると、`count`が0の近くを行き来し、抑制が始まらない。一致したかどうかに関係なく合計の回数で制限すると、正当な大規模セクション（`/product/{id}`が数千件ある場合など）まで抑制してしまうので、その方法は採用していない。並列にクロールすると到着の順序が一定しないので、この場合に抑制が始まるかどうかも一定しない。
- **beholderを更新したときは、`--retry-failed`を手動で実行して動作を確かめる**
  - JavaScriptによるリダイレクトを補う処理（`build-js-redirect-edge.ts`）が実行される条件は、puppeteerのバージョンによって変わる。E2Eのテストではこの処理は実行されない。

### 認証とリクエストヘッダー

- **ExURLの`username`と`password`は、WHATWGのパーセントエンコードのまま受け渡し、URLの外に渡すときにだけデコードする**
  - 解析するときや`injectScopeAuth`でデコードすると、`withoutHash`のように、URLを再構成した文字列に`[`や`]`などがそのまま入り、不正なURLになる。さらに、使用するときの`decodeAuthCredential`と合わせて、二重にデコードすることになる。
  - デコードしてよいのは、URLの文字列とは別に認証情報を渡す2か所だけである。`page.authenticate()`（`crawler/src/crawler/crawler.ts`）と、事前に送るHEADリクエストの`request.auth`（`fetch-destination.ts`）である（`decode-auth-credential.ts`。E2E：`/special-char-auth/`）。
- **追加のリクエストヘッダー（`--header`、`--authorization`、`--header-file`）は、スコープの中にだけ送信し、値は保存もログ出力もしない**
  - スコープの判定は、`Crawler`の`#isInScope`（`findScopeEntry`を使用する1つの関数）だけで行う。
  - HEAD/GETでは、`isExternal`の値によって、付与するかどうかを決定する。リダイレクトでスコープの外に出たら、`createStripHeadersOnRedirect`（follow-redirectsの`beforeRedirect`）がヘッダーを削除する。follow-redirectsが標準で取り除くのは、別のホストに移ったときの`Authorization`だけで、ほかのヘッダーは残るためである。
  - ブラウザでは`page.setExtraHTTPHeaders`を使用せず、`setRequestInterception` + `createScopedHeaderRequestHandler`でURLごとに判定する。`setExtraHTTPHeaders`は、外部のCDNやリダイレクト先を含む、ページのすべてのリクエストにヘッダーを付与するので、トークンが漏洩してしまう。
  - 値は`CrawlConfig.requestHeaders`（実行中だけ使用する設定）だけが持つ。`info`には、ヘッダーの名前だけを`requestHeaderNames`として保存する（`INFO_COLUMN_ALLOWLIST`に`requestHeaders`を追加しない）。
  - ログと起動時の表示では、`redactRequestHeaders`（`utils/object/redact-request-headers.ts`）と`maskHeaderFlags`で値をマスクする。`Archive#setConfig`/`#updateConfig`の`dbLog`も`redactRequestHeaders`を使用する。
  - 値を保存しないので、`--resume`/`--append`/`--retry-failed`/`--recrawl`/`--inventory`では、ヘッダーを指定し直す必要がある。`requestHeaderNames`にある名前が指定されていなければ、CLIが警告を表示する。
  - 名前を保存するのは、新規のクロール（置き換える）、`--append`（追加する）、`concat`（元のアーカイブの名前をすべて合わせる）だけである。`--resume`/`--retry-failed`/`--recrawl`/`--inventory`は、CLIで指定したほかの値（`userAgent`など）と同じく`info`を更新しない。そのため、これらで初めて指定した名前は記録されない。
  - robots.txtの取得とクロール後のJSスキャンでは、追加のヘッダーを送信しない（Basic認証と同じ）。
  - `Authorization`ヘッダーの指定は、URLに含めたBasic認証より優先する（E2E：`/request-headers/`）。
- **空のパスワードのBasic認証（`user:@host`）は、起点のURLに直接指定したときだけ使える**（既知の制限）
  - `@d-zero/shared/parse-url`は、`withoutHash`を再構成するとき、usernameとpasswordの両方があるときだけ認証情報を含める。そのため、usernameだけの認証情報は、スコープの一覧（rootsの`withoutHash`から生成する）と、保存する`info.roots`から失われる。リンクから検出したページや、`--append`/`--retry-failed`での再クロールには引き継がれない。
  - 起点のURLでは、解析済みのExURLのフィールドを直接使用するので、`page.authenticate`とHEADの`request.auth`に渡る（どちらもusernameだけの認証情報を送信する）。
  - すべての場合に対応するには、先にparse-urlを変更する必要がある。`handle-scrape-end.ts`で`withoutHash`を再構成する処理も、同じ`&&`の条件にそろえてある。片方だけを変えると、URLの形式が一致しなくなる（E2E：`/empty-password-auth/`）。

### ページの分類と数え方

- **ページかどうかは、`isTarget`ではなくContent-Typeで判定する**
  - `isTarget`は、スコープの中のクロール対象かどうかを表す。スコープの中にあるPDFも`isTarget=1`になる（`archive/src/content-type/normalize-content-type.ts`、`query/src/list-pages.ts`）。
  - 判定は、`Page.isInternalPage()`、`getPages('internal-page')`、テンプレート分類の`load-page-cluster-candidates.ts`（SQL）の3か所にある。3つ目が同じページを返すことは、`load-page-cluster-candidates.spec.ts`で検証する。
- **`status = 404`の行は、ページやコンテンツの件数に含めない**
  - 404のURLにはページが存在しない。どのように見つかったURLかに関係なく、サマリーの合計、`contentTypeDistribution`、ディレクトリツリー（ノード、件数、ディレクトリに属するページ）から除外する。
  - 表示するのは`statusDistribution`だけである。このうち`source = 'inventory-seed'`の404は、`--inventory`に渡したURLリストの誤りなので、別の行に分けて表示する。
  - メタデータの充足率（`metadataFulfillment`）だけは扱いが異なり、分母から除外するのは`inventory-seed`の404だけである。それ以外の404は直す必要があるページなので、メタデータがないページとして集計する。
  - 件数を表示する機能を追加するときも、この規則に従う（`query/src/get-summary.ts`、`viewer-read-model/build-directory-tree-rows.ts`のJSDocを参照）。
- **`is_external`/`is_target`は、クロールの対象にしたかどうかを表す。URLのパスがスコープの外かどうかではない**
  - スコープの中のURLから、同じホスト名のURLにリダイレクトした先は、パスがスコープの外でも、意図して内部ページとして記録する（ソフト404のページが典型例である）。パスによる判定に変えてはならない。
  - 注意が必要なのは、リクエストしたURLの値を、別のURLの行にそのまま書き込む処理だけである。リダイレクト先の行と、リダイレクトの途中のURLの行に書き込む処理が当てはまる。その行自身を観測した値を書き込む処理（`setSkippedPage`など）は当てはまらない。
  - 当てはまるのは、`insertPage`（`is_external`と`is_target`）と`linkRedirectSources`（`is_external`）である。どちらもSQLの`CASE`を使用し、`scraped=1`で確定した値が、後の呼び出しで外部やクロール対象外に戻らないようにしている。同じような書き込み処理を追加するときは、この`CASE`も加える。仕組みと、逆向きの変更を防がない理由は、両方の関数のJSDocを参照。
- **ディレクトリツリーには`is_external = 1`の行を含めない**
  - リンク先として見つかっただけのURLで、ディレクトリのノードを作成しないためである。パスで判定しているわけではないので、スコープの外にあるパスのディレクトリが現れることもある（前の項目のリダイレクト先）。不具合ではない。
  - `external_descendant_page_count`は常に0になる（APIの形を変えないために、列を残している）。
  - ルートの`descendantPageCount`は`getSummary().totalPages`と一致しないので、同じ数値として並べて表示しない（`viewer-read-model/build-directory-tree-rows.ts`のJSDocを参照）。
- **被リンクではリダイレクトを解決し、発リンクでは解決しない**
  - 発リンクの宛先を書かれたとおりに残すのは、「古いURLにリンクしている」ことを監査で見つけるためである。両方を同じ扱いにしない（`database.ts`）。
- **被リンクは、リンク元のページごとに1件として集計する**
  - `listInboundLinks`（`viewer_anchor_facts`は`(source_page_id, dest_page_id)`で一意）と、`listExternalLinks.referrerCount`（`COUNT(DISTINCT source.id)`）は、同じ単位で集計する。片方だけをリンクの数に変えると、外部リンクの一覧に表示するリンク元の数と、被リンクの件数が一致しなくなる（`query/src/list-external-links.ts`、`list-inbound-links.ts`）。
  - `getPageDetail`は被リンクを返さない。被リンクは`listInboundLinks`だけが返す（Issue #235）。
- **`listPages`などの一覧は、`scraped = 1`のページだけを返す**（既知の制限）
  - 除外されて一度も取得していないURLを、一覧にする機能は設けていない。URLが分かっていれば、`getPageDetail`か`query match-urls`で調べられる（`isSkipped`/`skipReason`を返す）。まとめて調べるときは、`content_items`テーブルを直接検索する。
- **ディレクトリごとの集計では、`dirname`だけではなく`(hostname, port, dirname)`をキーにする**
  - 複数の起点を指定したクロール（`crawl <URL> <URL>...`）では、異なるサイトに同じパスのindexページ（`/blog/`など）があることがある。`dirname`だけをキーにすると、別のサイトの被リンク数まで合計し、タイトルも誤って対応付けてしまう。
  - キーは`query/src/viewer-read-model/origin-dirname-key.ts`の`originDirnameKey`で生成する（`compute-dir-index-inbound-link-count-by-page-id.ts`と`compute-display-title-by-page-id.ts`が使用する）。

### viewerのread model

- **`viewer_pages`にはリダイレクト元の行も含める。`fromList`のアーカイブでは、内部ページをリストのURLに絞る**（スキーマのバージョン33から）
  - リダイレクト元（`content_items.redirect_dest_id IS NOT NULL`）は除外せず、`is_redirect_source`/`redirect_dest_page_id`/`redirect_dest_url_ref_id`を持つ1行として保存する。
  - この行のtitle・description・`main_content_*`などの列は、`build-viewer-read-model.ts`の`sanitizeRedirectSourceRow`がNULLか0にする。`linkRedirectSources`は`page_meta`を消去しないので、そのままでは古い値が残る。`joinViewerPageIdsToListItems`を使用する表示では、`content_items`/`page_meta`を直接読むので、`map-page-row-to-list-item.ts`でも同じ列をNULLにする。
  - `config.fromList === true`のアーカイブでは、内部ページ（`is_external ≠ 1`）を、`config.roots`と、そのリダイレクト先・aliasの統合先に絞る（`query/src/compute-from-list-allowed-page-ids.ts`）。
  - `sourceRows`を使用して作成するテーブル（ディレクトリツリー、ページのグラフ、件数の集計など）には、この2つが自動で反映される。
  - `content_items`を別に読み込む`viewer_header_checks`/`viewer_duplicate_groups`/`viewer_duplicate_group_pages`/`viewer_mismatches`/`compute-isolated-clusters.ts`には、意図して適用しない。ページの一覧以外では、収集したすべてのデータを使用する方針である。
  - **例外として、サマリー（`viewer_summary`、`getSummary`）は、ページの一覧と同じ行を集計する**（スキーマのバージョン35から）。`sourceRows`の走査と`getSummary`のすべての集計が、`query/src/apply-page-list-universe.ts`の同じ条件を使用する。そのため、サマリーの件数は、404の行を除いたページの一覧の件数と必ず一致する。
    - `fromList`のアーカイブでは、内部ページを上と同じように絞る。
    - リダイレクト元は1件として集計する。statusは3xxとして集計し、Content-Typeは`null`（`unknown`）として扱い、`metadataFulfillment`の分母からは除外する。
    - ほかのページを処理するために取得しただけの内部ページ（`is_target = 0`）は集計に含めない。
    - `technologyDistribution`/`consoleLogCounts`も同じ行に絞る。`viewer_technology_*`など、`content_items`を別に読み込むほかのテーブルは絞らないので、技術の件数がサマリーと一致しないことがある。
  - **既知の違い**：live pathの一覧（`list-pages.ts`、stub modeのページの一覧、CLIの`query`、MCPの`list_pages`）は、リダイレクト元を行に含めず、`fromList`でも絞らない。サマリーは、live pathの`getSummary`も同じ行を集計するので、この違いはない。
- **読み取り専用で開いたときに、viewerのread modelを作成しない**（Issue #177）
  - 開いたときに作成すると、読み取りのクエリが長時間待たされ、tarの展開キャッシュが壊れることもある。
  - 作成するのは、クロールの完了時（`CrawlerOrchestrator.write()`の直前。`cli/src/crawl/run-post-crawl-task-list.ts`と、`--silent`のときに使用する`ensure-viewer-read-model-quietly.ts`）、`viewer-build`コマンド、`concat`/`split`コマンドの3つだけである。
  - read modelがないか、スキーマが古いアーカイブでは、`viewer-build`を実行するまで、CLIの`query`とMCPはlive pathを使用する（`query/src/viewer-read-model/is-viewer-read-model-current.ts`）。viewerの一覧は、`viewer-build`の実行を促す表示になる（「read modelが古いとき、viewerの一覧はlive pathを使用せず…」の項を参照）。
  - `concat`/`split`は、`ensureViewerReadModel`（バージョンが同じなら何もしない）ではなく、`buildViewerReadModelInWorker`を必ず呼び出す。出力は常に新しいアーカイブで、`viewer_*`テーブルもコピーしないので、作成済みかを確認する必要がない。
- **クロールのデータを変更する処理は、始める前に以前のread modelを無効にする**
  - `isViewerReadModelCurrent`は、スキーマのバージョンだけを比較し、クロールのデータが変わったかどうかは判定しない。以前のread modelが残っていると、`--append`や`--retry-failed`のstubをviewer、CLIの`query`、MCPで開いたときに、再クロールする前の古い集計を返してしまう。
  - `append`/`inventory`/`recrawl`/`retryFailed`は、`Archive.open`に`invalidateViewerReadModel: true`を渡す。`Archive.resume`は、指定しなくても必ず無効にする。どちらも、`viewer_read_model_meta`の行だけを削除する（理由は`archive/src/db-ops/viewer-read-model/invalidate-viewer-read-model.ts`のJSDocを参照）。read modelは、クロールの完了時に作り直す。
  - クロールの完了前はread modelがないので、stubの一覧はlive pathを使用する。サマリーとerror-kindsは、結果をキャッシュしないように、`context.mode`を確認して、live pathの関数を直接呼び出す（`viewer/src/summary-cache.ts`、`error-kinds-cache.ts`）。
- **live pathがない機能では、`hasViewerReadModel`ではなく`isViewerReadModelCurrent`で判定する**
  - 古いスキーマのread modelを参照すると、`no such table`のエラーで500を返してしまう（ディレクトリツリーの3つの関数。`query/src/get-directory-tree.ts`）。
  - `listInboundLinks`（`query/src/list-inbound-links.ts`）にも、live pathはない。その場で集計すると、`anchor_edges`を全件走査することになるためである。ただし、read modelが使用できないときの動作は、ディレクトリツリーと異なる。ディレクトリツリーは`[]`を返す（空のツリーが表示されても問題がないため）。被リンクは、0件であること自体に意味があるので、`requireViewerReadModel`で例外を投げる。stub modeでは、viewerのルートが`context.mode`を確認し、この関数を呼び出さない（`viewer/src/routes/register-inbound-links-route.ts`）。
- **stub modeでは被リンクを表示しない**
  - `buildViewerReadModel`は読み取り専用の接続を拒否し、`viewer-build`はstubのディレクトリを拒否する。そのため、`viewer_anchor_facts`はstubのディレクトリには作成できない。
  - `getPageDetail`の結果には`inboundLinks`がないので、stub modeでも動作する。viewerは、被リンクの件数と一覧を別のAPI（`/api/pages/inbound-links`）から取得する。stub modeではこのAPIが`{ available: false }`を返す。
- **read modelの二次インデックスは、データをすべて投入した後に作成する**
  - 先に作成すると、テーブルが大きくなるほどB-treeの更新に時間がかかり、大規模なアーカイブではビルドが完了しない。主キー、UNIQUE、`WITHOUT ROWID`は、`.onConflict()`が必要とするので、テーブルの定義に残す（`query/src/viewer-read-model/create-viewer-read-model-indexes.ts`/`create-viewer-read-model-tables.ts`）。
- **read modelのインデックスは、実測で必要と確かめてから追加する**（コードのコメントでは「evidence-before-indexing」と書く）
  - 推測で追加せず、`EXPLAIN QUERY PLAN`と実測で決める。
  - 範囲の条件（`missing_count > 0`）に使用する列を先頭にしたインデックスでは、`ORDER BY url_sort_key`の並べ替えを省略できない。先頭には真偽値の列を置く。
  - 既定の表示に使用する`content_category IN ('html','unknown')`で発生するTEMP B-TREEは、インデックスを追加してもなくせない（`list-viewer-header-checks.ts`、`apply-viewer-pages-filters.ts`）。
- **read modelを作成するときに`anchor_edges`を全件走査するのは、`compute-anchor-fact-rows.ts`だけにする**
  - IDの範囲で分割し、`AsyncGenerator`で順に読み込む。分割した範囲をまたぐ`referrer_count`の合計は、JavaScriptの`Map`には保持せず、SQLiteの`ON CONFLICT ... DO UPDATE`で加算する。どちらも、大規模なアーカイブでメモリが不足するのを防ぐためである（`derive-external-link-summary-rows.ts`、`upsert-external-link-rows.ts`）。
- **`viewer_anchor_facts.first_text_id`には、アンカーテキストを複製せず、`text_refs(id)`を保存する**（Issue #235）
  - `text_refs`は同じデータベースにあるので、文字列を複製しても読み取りは速くならない。`listInboundLinks`は、この列だけでリンク元のアンカーテキストを取得し、`anchor_edges`を再度読み込まない。
- **`page_url_rank`には、URLの文字列ではなく順位を保存する**
  - `viewer_images`は数百万行になることがあるので、並べ替えに使用する列にURLの文字列を複製しない。`viewer_anchor_facts`/`viewer_external_links`も複製せず、URLのBINARY順に割り当てた`viewer_url_refs`のIDで並べ替える。
  - 順位は、SQLiteのBINARY照合順序に合わせた`compareUrlBinary`で比較して決定する。JavaScriptの文字列の比較では、補助面の文字（U+10000以降）を含むURLの順序が変わってしまう（`query/src/viewer-read-model/build-page-url-rank-map.ts`）。
- **viewerの一覧で、read modelが使用できるのにlive pathを使用するのは、次の2つの場合だけである**
  - リンク切れの一覧で、`includeRedirectSources`か`sortBy: 'textContent'`を指定した場合。`viewer_anchor_facts`は、リダイレクトを解決した宛先ごとに1行に集約する。解決する前の宛先は1つしか保存しないので（`raw_dest_url_ref_id`）、リダイレクト元ごとの行は復元できない。アンカーテキストの文字列も保存していない。
  - 画像の一覧で、`urlPattern`か`sortBy: 'src' | 'alt'`を指定した場合。`image_items`は数百万行になることがあるので、文字列の列をread modelに複製していない（`get-images-fast-path.ts`を参照）。
  - ほかの一覧（pages、resources、unused-resources、headers、mismatches、duplicates、error-kinds、外部リンク）には、フィルターや`sortBy`が原因でlive pathになる場合はない。`urlPattern`は`LIKE`で検索し（pagesだけは、リダイレクトとaliasの対応もたどる）、`sortBy: 'url'`は`natural_url_rank`列で並べ替え、hasCSPなどは`header_flags`からコピーした列で絞り込む。
  - 詳しくはそれぞれの`get-*-fast-path.ts`のJSDocを参照。
  - CLIの`query`の`pages`/`links`/`resources`/`unused-resources`と、MCPの`list_pages`/`list_links`/`list_resources`/`list_unused_resources`は、read modelがあっても常にlive pathを使用する。
  - 重複の一覧のlive pathは、実際の`group_id`と重ならないように、`-(index+1)`という負の番号を割り当てる。ルートは`groupId <= 0`なら404を返す。
- **新しいフィルターや`sortBy`を、live pathだけで処理する実装は、最後の手段にする**
  - live pathだけにしてよいのは、次のどちらかの場合に限る。JSDocに、どちらに当たるかを書く。
    1. read modelに集計した時点で、必要な情報が失われている。列を追加しても復元できない（例：`includeRedirectSources`）。
    2. read modelが存在しない（stub mode）。
  - 「その列や参照するテーブルを、まだread modelにコピーしていない」だけなら、fast pathの実装が足りないだけなので、理由にならない。過去には、`viewer_pages.url`（URLの文字列）、`header_flags`（ヘッダーの真偽値）、`content_type_refs.raw`（MIMEタイプの文字列）、自然順の順位（`build-page-natural-url-rank-map.ts`と同じ方法）を必要とする複数のAPIが、この理由だけでlive pathになっていた。実際のアーカイブで、URLの検索に300秒以上かかったこともある。
  - まず、必要なデータがwrite modelのどこかに、少ない負荷で読める形（refテーブルや既存の列）で存在するかを確かめる。存在すれば、read modelを作成するときにその列をコピーする方法を選ぶ。
- **read modelが古いとき、viewerの一覧はlive pathを使用せず、`ReadModelUnavailable`を返す**
  - 一覧のルート（pages/resources/unused-resources/links/images/isolated-\*/duplicates/mismatches/headers）は、read modelがないかスキーマが古く、stub modeでもないときに、`{ available: false, reason: 'read-model-required' }`を返す（`viewer/src/should-refuse-stale-read-model.ts`）。
  - 画面には、`viewer-build`の実行を促すメッセージを表示する（`api-client.ts`が`reason`を確認して例外を投げ、エラー表示に渡す）。viewerを起動したときも、同じ条件で警告を表示する（`start-viewer.ts`）。
  - スキーマのバージョンを上げた直後に、すべてのアーカイブが、何の通知もなく10〜50倍遅いlive pathになるのを防ぐためである（バージョンを21から22に上げたときに、実際に起きた）。
  - stub mode、CLIの`query`、MCPは対象に含めない。1回だけの実行ならlive pathでもよいので、エラーを出さずにlive pathを使用する。
- **read modelのテーブルの定義や作り方（`viewer-read-model/`）を変えたら、対応する`scripts/bench-viewer-*-read-model.mjs`が動くことを確かめる**
  - write modelのスキーマの変更などで、テストデータの作り方が古くなったときは、ベンチマークのスクリプトもその場で直す（データは、実際の書き込み処理である`archive.setPage()`で作る）。動かないスクリプトを放置しない。entityテーブルに移行したとき（Issue #196）は、すべてのベンチマークが動かなくなったまま放置され、性能を確かめる方法がない期間が生じた。
  - Rustに置き換える前後を比べるベンチマーク（`scripts/bench-*.mjs`。一覧は`scripts/README.md`）は、CIの`yarn bench:smoke`がすべて実行する。計測する関数（`lib/`から直接importしている非公開の関数も含む）の引数や戻り値を変えて失敗したら、同じPRでベンチマークも直す。
  - `yarn bench:smoke`の入力は2ページだけなので、検出できるのは、importの誤りと、小規模なデータで実行される処理の誤りだけである。inventoryページの集計、aliasの書き込み、テンプレート分類のサンプリングなどは実行されない。これらの関数を変えたら、実際のアーカイブで対応するベンチマークを1回実行して確かめる。
- **フィルターの複数選択（チェックリスト）は、fast pathだけがORで絞り込む。live pathでは先頭の値だけを使用する**
  - `c.req.queries()`で受け取った配列は、fast pathの`apply-equality-or-in-filter.ts`がORで絞り込む（`whereIn`。500件を超えたら分割する）。
  - live pathのクエリの関数は、1つの値との比較にしか対応していない。そのため、stub modeなどでlive pathを使用するときは、`resolve-live-filter-value.ts`が配列の先頭の値だけを渡す。エラーにはしない。
  - 空の配列は、絞り込みを解除してすべてを表示するという意味である（`has-filter-value.ts`、`matches-any-filter-value.ts`）。
  - 不一致の一覧だけは規則が異なり、値が1つでなければ、既定値の`'canonical'`を使用する（`get-mismatches-fast-path.ts`の`resolveLiveMismatchType`）。
  - 真偽値の列（`isExternal`/`missingTitle`/`missingAlt`/`missingDimensions`/`hasCSP`など）も、同じようにORで絞り込む。`applyEqualityOrInFilter`は`string | number`しか受け取らないので、`to-flag-values.ts`の`toFlagValues`で`boolean | boolean[]`を`0`/`1`に変換してから渡す。`missingTitle`のように、フィルターと列の意味が逆のときは、引数の`trueValue`/`falseValue`で反転する。
- **孤立集合の計算ではリンクをメモリに蓄積しない。番号は候補のページの順序だけで決まる**
  - `computeIsolatedClusters`は、候補のページを`SQLITE_IN_CHUNK`件ずつに区切り、そのページのリンクを`anchor_edges`から**1回分ずつ順に**読み込む。読み込んだリンクは、ネイティブのunion-find（`createIsolatedClusterRun`）に渡して、すぐに破棄する。使用するメモリは最大でも1回分の行だけで、リンクの総数には比例しない。`eachSplitted`は、`Promise.all`ですべてを同時に実行するので、ここでは使わない。
  - どのページが同じ集合になるかは、リンクを渡す順序や区切り方に影響されない。しかし、**番号（`component_id`）は、候補を渡した順に割り当てられる**。そのため、候補は`ORDER BY ci.id`で渡す（集合は、含まれるページのうち最小のIDの順に並ぶ）。
  - リダイレクトとaliasは、`[source, destination, ...]`の配列で渡す。同じsourceが複数あれば、最後のものを使用する（1つの行が両方を持つことはないので、通常は起きない）。終わりのない連鎖（ループと、ループにつながる経路）のリンクは無視する。
  - IDは`Uint32Array`に格納するので、`0..=4294967294`の整数でなければ、`toU32Ids`が`RangeError`を投げる。そのまま格納すると値が変わり、別のページを連結してしまう。
- **`getLinkGraph`は、JOINで絞り込まず、リンクを全件走査して、両端がグラフのページかどうかを判定する**
  - `anchor_edges`の両端に`content_items`をJOINして内部ページに絞ると、リンクが1,000万件のアーカイブで1時間以上かかる（`url_refs`のJOINをやめて、IDだけを取得しても変わらない）。
  - `scanAnchorEdges`が、`UNIQUE(page_id, href_page_id)`の自動インデックスを使用して、`anchor_edges`をキーの順に1回だけ走査する。両端がどちらもグラフのページかどうかは、JavaScriptの`Map`で判定する。ページの条件は、JOINで両端に適用する条件と同じなので、残るリンクも同じになる。1,000万件のアーカイブで、約10秒で完了する。
  - 残ったリンクは、ページの番号の組（Uint32を2つ）として、メモリに保持する（`createEdgeBuffer`。1件8バイト）。領域は2倍ずつ拡張するので、拡張中は、一時的に最大で約3倍のメモリを使用する。
  - ページとリンクは別の文で読み込み、1つのトランザクションにまとめない。読み取りのトランザクションが長くなると、書き込み中のクロールを待機させてしまう。
- **viewerのread modelは、ワーカースレッドで作成する**（`query/src/viewer-read-model/worker/`、Issue #294）
  - knex/libsqlのSQLは、すべて呼び出したスレッドで同期的に実行される（`libsql-dialect.ts`が、libsqlの同期APIをbetter-sqlite3のdialectから使用するため）。40万ページのアーカイブでは、`CREATE INDEX`や`GROUP BY`が数分間イベントループを停止させ、CLIの`Lanes`の描画とSIGINTのハンドラーも動かなくなる。
  - `viewer-read-model-worker-entry.ts`が、すべての処理をワーカーで実行する。メインスレッドは、`postMessage`で送信される`phase`/`progress`/`done`/`error`を受け取るだけである（`run-viewer-read-model-worker-task.ts`）。
- **viewerのread modelの作成中だけ、接続の`mmap_size`/`cache_size`を変更し、完了したら元の値に戻す**（`archive/src/with-bulk-write-pragmas.ts`）
  - `buildViewerReadModel`と、backfillだけを実行するワーカーの処理の両方に適用する。同じ接続を使用する読み取りも、その間は変更後の値で動く。
  - 普段の値（`archive/src/apply-connection-pragmas.ts`）は、viewerのクエリで実測して決めたものなので、変えない。
  - `temp_store = FILE`は使わない。一時ファイルがOSの一時ディレクトリに作成され、`/tmp`の空き容量やtmpfsの影響を受けるためである。値の理由はこの関数のJSDocを参照。

### URLとHTMLの並べ替え・検索

- **URLの自然順は、2件ずつ比較する関数ではなく、バイト列のキーで決定する**
  - 文字列から数値を抽出して2件ずつ比較する方法では、順序が矛盾する（`a9`は`a10`より前、`a10`は`a1x`より前、`a1x`は`a9`より前になる）。
  - 並べ替えの規則は、coreの`nitpicker_url_key`で定義する（クレートのdocコメントを参照）。順序が矛盾しないこと、入力の順序に影響されないこと、キーが同じURLは元の文字列の順に並ぶことをプロパティテストで検証する。
  - `archive/src/url-sort/compute-url-sort-ranks.ts`を1回呼び出して、すべてのURLの順位を一括で計算する（URLの解析も、Rustで1回だけ行う）。使用するのは次の3か所である。
    - read modelの`natural_url_rank`（`build-page-natural-url-rank-map.ts`）。
    - リソースのグループの並べ替え（`compute-resource-group-rows.ts`）。
    - live pathの一時テーブル`viewer_url_sort_keys`：`query/src/sort-archive-urls.ts`が、ページ（`content_items`）とリソース（`resource_items`）のURLを、重複を除外して収集し、順位を割り当てる。`url-sort-temp-table.ts`がINSERTする（`onConflict('url').ignore()`は、重複が残っていた場合の備え）。
  - メモリの使用量は、重複を除外したURLの長さの合計に比例する（ピークRSSは合計の約5倍。159万URL、合計479MiBで2.5GB）。ディスクには書き出さない。
  - 順位は保存されるので、並べ替えの規則を変えるときは、`VIEWER_READ_MODEL_SCHEMA_VERSION`を上げる。
- **リソースのグループを並べ替えるとき、JavaScriptで比較用の文字列を生成しない**
  - 次の方法は、どれも実測した結果、採用しないことにした。
    - 比較のたびに`Intl.Collator`を使う：処理が数分間停止し、Google Sheetsとの接続が切断される。
    - ゼロ埋めした比較用の文字列を事前に生成する：ヒープを数百MB使用する。
    - 比較関数の中で`toLowerCase()`を呼び出す：GCの負荷が大きくなる。
  - JavaScriptには比較関数を置かず、正規化したURLをまとめてネイティブアドオンに渡し、1回の呼び出しで順位を計算する（`compute-resource-group-rows.ts`が`computeUrlSortRanks`を呼び出す）。キーはネイティブのメモリに確保するので、JavaScriptのヒープを使用しない。
- **`url_refs.url`を`directory`で絞り込む処理は、`query/src/apply-url-directory-filter.ts`だけに実装する**
  - `listPages`と、保存したHTMLの検索（`search-html`/`match-selector`）の候補を取得するクエリの両方が、この関数を使用する。ディレクトリの意味は`query/src/parse-page-directory-prefix.ts`で定義し、`report --html-dirs`（`report-export/apply-page-list-row-filters.ts`。`viewer_pages`を対象にする）と共有する。
  - 一致するのは、ディレクトリ自身のページと、その配下のページである。区切りは`/`で、パスだけを指定するとすべてのホスト、URLを指定するとそのホストだけを対象にする。パスの大文字と小文字は区別する。
  - `LIKE '%/blog/%'`のような条件には戻さない。パスの先頭に固定できないので`/en/blog/`にも一致し、`%`と`_`がワイルドカードになり、大文字と小文字も区別しない。`instr`/`substr`で、URLからホスト（`/`・`?`・`#`のうち最初に現れる文字の前まで）とパスを抽出し、`=`だけで比較する。
  - SQLの中の`?`は`char(63)`と書く。knexは`?`をプレースホルダーとみなし、`\?`と書いても、そのままドライバーに渡してしまうためである。
  - viewerの`listViewerPages`（fast path）は、`path_sort_key`の範囲で検索するので、結果が異なる。末尾に`/`のないディレクトリ自身のページ（`/blog`）を含まず、ホストも考慮しない。条件を加えると、1つのインデックスの範囲で検索できなくなるので、そろえない。read modelがないstubの`/api/pages`は`listPages`を使用するので、上の規則（ディレクトリ自身のページを含み、ホストも考慮する）で絞り込む。
- **リソース（CSS、JavaScript、フォント）の本文はアーカイブに保存しない**
  - `resource_items`に保存するのは、URL・Content-Type・status・サイズ・CDNなどのメタデータだけである。
  - そのため、フォントを使用しているかどうかは、`@font-face`/`font-family`の検索ではなく、ブラウザが実際に取得したフォントのファイルがあるかどうかで判定する（`list-resources.ts`/`list-pages-by-resource.ts`の`contentTypeCategory: 'font'` + `urlPattern`）。
  - CSSの本文を検索できるようにするには、クロールのときに本文を保存する（アーカイブが大きくなる）か、JSスキャンのようにネットワークから再取得する必要がある。queryパッケージにはネットワークI/Oを追加しない。
- **HTMLの全ページ検索（`search-html`と`match-selector`）は、FTS（SQLiteの全文検索）を使用せず、保存したHTMLを1件ずつ走査する**
  - 同じ内容のHTMLは`page_html_blobs`に1件だけ保存されている。そのため、ページごとではなく、HTMLのハッシュごとに1回だけ展開して判定し、最後に`page_id`に対応付ける。
  - 候補の選択、BLOBの読み込み、検索、ページへの対応付け、返す分のURLの取得は、`query/src/html-snapshot-scan/`だけに実装する。各コマンドは判定の処理だけを渡す。コマンドごとに検索の処理を書くと、検索の対象になるページが一致しなくなる。
  - `scan-html-snapshots.ts`は、候補のハッシュを順に1回だけ列挙し、`scan-chunk.ts`で500件ずつ読み込む。時間がかかるのは読み込みなので、ネイティブアドオンが判定している間に、次の500件を先に読み込む。返す分のURLは`resolve-page-urls.ts`で取得する。
  - 判定の処理（`judgeBatch`）は、圧縮されたままのBLOBを一括で受け取り、ネイティブアドオンで並列に展開して判定する（`search-html`も`match-selector`も同じ）。それぞれのBLOBには、保存したときのハッシュ（小文字の16進数）が付いている。`search-html`は、これをキーにして`{ matchCount, snippet }`を保持する。
  - 1回に渡す量は、展開後のサイズの見積もりが`scan-batch-bytes.ts`の上限に達するまでとする。1件で上限を超えるHTMLは、その1件だけを渡す。見積もり（`estimate-decoded-bytes.ts`）には、zstdのフレームヘッダーにある展開後のサイズを使用し、なければ圧縮率から推定する。これは渡す量の目安で、メモリの上限ではない。
  - メモリの使用量を制限するのは、1件ごとの展開後のサイズの上限（`MAX_DECODED_SNAPSHOT_BYTES`）である。
    - 値は`nitpicker_html_scan/src/decode_zstd_snapshot.rs`で定義する（展開を途中で中止する処理も、同じファイルにある）。クローラーが保存できる最大のサイズに合わせてあるので、下げると、正常に保存されたHTMLを展開できなくなる。
    - 上限を超えたHTMLは、「一致しない」とはせず、ハッシュを含むエラーにして、検索全体を失敗させる。
    - JavaScriptでの展開（`archive/src/decode-stored-blob-bytes.ts`）も同じ値を使用する。値が違うと、処理によって、展開できるHTMLが変わってしまう。
    - 圧縮せずに保存されたHTMLは、展開しても大きくならないので、この上限を適用しない。
    - `json_refs`の展開（`decode-json-ref.ts`）には、上限がない。
  - 中止の指示は、HTMLを展開している間は確認するが、正規表現やセレクタで判定している間は確認しない。
  - BLOBの行は、返ってきた行のハッシュを使用して対応付ける。`whereIn`は指定したハッシュの順には返さない。
  - libsqlはBLOBの列を`ArrayBuffer`で返す。そのまま`where`/`whereIn`に渡すと「can only bind … buffers」というエラーになるので、ハッシュも本文も、必ず`Buffer`に変換してから使う。
  - FTSの仮想テーブルは追加しない。「read modelのインデックスは、実測で必要と確かめてから追加する」の方針にも、読み取り専用で開いたときにマイグレーションを実行しない仕組みにも反する。
- **`match-selector`はHTMLパーサーを使用しない。保存したHTMLがブラウザの出力（`page.content()`）であることを前提に、トークナイザーで判定する**
  - セレクタを検証し、判定の計画（`SelectorPlan`）を作成する処理は、`query/src/match-selector/`にある（外部のライブラリは`css-what`だけ。DBを使用するのは`match-selector.ts`だけ）。判定の本体はcoreの`nitpicker_html_scan`にある。
  - 判定は次の順に行う。1と2は、後の処理を省略するためのもので、結果には影響しない。
    1. 必要な文字列がHTMLに含まれているかを確認する（プリフィルター）。
    2. 開始タグだけを走査して判定する。
    3. 開いている要素のスタックを使用して判定する。
  - 結合子も位置の条件（`:nth-child`など）もない複合セレクタは、1つの開始タグだけで決まるので、開始タグを走査するだけで正確に判定できる。どちらかがあるときは、開始タグで要素をプッシュし、終了タグでポップするスタックが必要になる。
  - `:has()`、兄弟結合子、`:last-child`のように、後に続くHTMLが必要なセレクタは受け付けない。対応するなら、この処理を広げるのではなく、DOMを構築する処理を追加する。対応するセレクタを増やすときも、`run_selector_state_machine.rs`の状態が「要素自身、祖先の要素、前にある兄弟の数」だけで決まる性質を保つ。
  - 判定の結果は保存しないので、goldenは作らない。正しいかどうかは、仕様（`cli/docs/query.md`の解釈規則）と、oracleのテスト（直列化する前のDOMの`querySelector`）で検証する。
  - **HTML5のパーサー（htmlparser2など）を使わない**
    - 終了タグの省略の規則が再度適用され、スクリプトが生成したDOMとは異なるツリーになる（`<p><div>`が兄弟になり、`p > div`に一致しなくなる）。
    - 同じ理由で、**HTMLを再度解析して構築したDOMを正解として使わない**。正解は、直列化する前のDOMの`querySelector`の結果である（`html-matches-selector.oracle.spec.ts`）。
    - coreの`nitpicker_html_parser`がhtmlparser2と同じ動作をするのは、テンプレート分類のキーを変えないためで、セレクタの判定とは関係がない。
  - **異なるDOMが、同じHTMLに直列化されることがある**
    - `script`のテキストに自身の終了タグが含まれる場合や、コメントに`-->`が含まれる場合である。そのため、元のDOMと一致することは仕様に含めない。仕様は`cli/docs/query.md`の解釈規則1〜5である。
  - **トークナイザーは1つだけで、開始タグを、HTMLの仕様のトークナイザーと同じ規則で解釈する**（`tag_tokenizer.rs`と`start_tag_attributes.rs`）
    - 属性名は、空白・`/`・`>`・`=`の前までとする。値は、`"…"`、`'…'`、引用符なしのどれでもよい。
    - **引用符の組だけを数えて、開始タグの終わりを判定してはならない**。ソースの`content="…`の閉じる引用符が欠けていると、ブラウザは、属性名に`"`を含めて直列化する（`<meta name="description" content="…property=" og:locale"="">`）。引用符の組を数えると、タグの終わりが分からなくなり、この`meta`が判定から漏れる。
    - `>`で閉じていない開始タグは、タグではなくテキストとして扱う。
  - **raw text要素は、開始タグだけを要素として判定し、内容はスキップする**（`tag_tokenizer.rs`）
    - `noscript`も含める。JavaScriptが有効な状態で直列化すると、子要素がテキストとして出力される。名前だけで判定し、名前空間は考慮しない。
    - 開始タグから終了タグまでを、1つのまとまりとしてスキップしてはならない。`script[src]`自身が判定から漏れるうえに、終了タグがない入力では、処理時間が長さの2乗に比例して増える。開始タグを判定した後で、終了タグを順方向に検索する。
  - **開始タグだけの判定は、`<template`の開始タグが現れた時点で終了し、スタックを使用する判定に切り替える**（`run_direct_match.rs`）
    - `template`では、入れ子の深さを管理する必要がある。先頭から順に走査するので、それまでに見つかった一致は、必ず`template`の外にあり、正しい。
    - 引用符で囲まれた値の中の`<`を開始タグと誤認しないのは、トークナイザーが値を1つのまとまりとして解釈するためである。
  - **属性値は文字参照をデコードしてから比較する**
    - デコードするのは、小文字で`;`が付いた`&amp;`・`&lt;`・`&gt;`・`&quot;`・`&nbsp;`の5つだけである。
    - 同じ名前の属性が複数あれば、最初のものを使用する。`=`の前後の空白も許容する（どちらもHTMLのトークナイザーと同じ）。
    - タグ名、属性名、`i`フラグが付いた値、プリフィルターの比較では、**ASCIIの大文字と小文字だけ**を同じとみなす。JavaScriptの`toLowerCase`はU+212Aを`k`に変換するが、HTMLでは同じとみなさない。
    - `type`・`rel`・`lang`のように、HTMLが大文字と小文字を区別しないと定めている属性は、`i`フラグがなくても同じとみなす（`case-insensitive-attribute-names.ts`）。
    - 開始タグだけで判定するのは、結合子も位置の条件（`:nth-child`など）もなく、属性値に`<`や`>`を含まないセレクタである。`<`と`>`は、保存したブラウザによって、直列化した後の形が変わるためである。結果に出力する`tokenizedSnapshots`の値がこの条件で決まるので、条件を広げない（`is-decidable-from-one-start-tag.ts`）。
  - **プリフィルターは、必要な文字列を、最も左の出現位置から順に検索する**（`passes_ordered_prefilter.rs`）
    - `a.*?b.*?c`のような形で検索すると、一致しないときに組み合わせが爆発的に増える。
    - 開始タグの判定の前にも使用し、一致しないHTMLの走査を省略する。`:not()`の中の文字列、エスケープされる可能性がある値、ASCII以外の文字は使用しない。
  - **検索の対象は`search-html`と同じにする**
    - `page_html_ref`に行があり、`is_skipped`でないページである（`html-snapshot-scan/create-html-snapshot-candidate-query.ts`を共有する）。ページの一覧と同じ行（`applyPageListUniverse`）には絞らない。同じHTMLを検索する2つのコマンドで、検索の対象が一致することを優先する。
  - **セレクタは、CLIがアーカイブを開く前に検証する**（`cli/src/commands/query.ts`が、先に`compileSelector`を呼び出す）
    - 展開に数分かかるアーカイブで、展開が完了してから入力の誤りが分かるのを防ぐためである。`matchSelector`も、DBを使用する前に検証する。
    - `--selector`を指定しなかったときだけは、ほかの必須のフラグと同じように、展開した後でエラーになる。

### 技術スタックの検出とテンプレート分類

- **`technology_signals`と`page_technologies`は、必ず同じトランザクションで両方を更新する**
  - 片方だけを更新する処理を書かない（詳しくは「アーカイブ（DBスキーマの概要）」を参照）。保存済みのシグナルに新しいシグナルを追加するJSスキャンでも、対象のページの行を両方のテーブルから削除し、すべての行をあらためてINSERTする。
- **JSスキャンは、クロールの終了後にネットワークを使用する、ただ1つの処理である**（コードのコメントでは「Flow 2」と書く）
  - 検出済みのJSファイルを再取得し、ライセンスコメントから技術を検出する（`crawler/src/crawler/scan-js-resources-for-technology-signals.ts`）。CLIでは、テンプレート分類とviewerのread modelの作成より前に実行する。
  - クロールの後に値を書き込む処理には、`dedupe_cap_event_id`などの列への書き込みや、`alias_of_id`/`body_hash`などのbackfillもある。これらは、アーカイブの中のデータだけから計算し、ネットワークを使用しない。
  - ネットワークを使用するので、`--skip-technology-js-scan`で省略できる。1つのファイルを取得できなくても、残りの処理を続行する（`scan-js-resource-for-license-comment.ts`）。
- **JSスキャンでは、ファイルの先頭の数KBだけを読み取り、本文は保存しない**
  - 上限まで読み取ったら、すぐに`req.destroy()`で接続を閉じる（`scan-js-resource-for-license-comment.ts`。`fetch-destination.ts`の`titleBytesLimit`と同じ方法）。`technology_js_scan_cache`には検出の結果（技術の名前と、根拠になった文字列の一部）だけを保存する。
- **テンプレート分類は、クロールの完了時に標準で実行する**
  - 1ページずつでは分類できず、すべてのページを一括で計算する。JSスキャンと同じように、クロールの後に実行する関数と、例外を投げないCLIのラッパーで構成する（ブラウザは使用しないので、関数はcrawlerではなくarchiveにある）。
  - 次の場合に実行する。
    - クロールの完了時（`cli/src/crawl/run-post-crawl-task-list.ts`）。JSスキャンの後、read modelを作成する前に実行する。
    - `viewer-build`（read modelを再作成するときも、backfillだけのときも）。`--skip-templates`で作成したアーカイブや、分類の機能がなかった時期のアーカイブを、再クロールせずに分類する方法はこれだけである。
    - `concat`と`split`。出力は常に新しいアーカイブで、再分類する。`templateKey`に含まれる`cluster:<n>`は、実行するたびに割り当てる連番なので、コピーしただけでは重複や不一致が起きる。コピーしたラベルは再分類するときに引き継ぐ。
  - どの場合も、`--skip-templates`で省略できる。失敗しても残りの処理を続行する。`classifyTemplatesQuietly`は例外を投げず、進捗の行にエラーを表示する。`viewer-build`/`concat`/`split`は終了コード2を返す。
  - **分類の結果はキャッシュしない**。キャッシュのキーに使用できるのは`archive.filePath`のサイズと更新日時だけだが、クロールの完了時には、書き込む前の古いtarを指している。そのため、`--retry-failed`のように、ページ数は同じでHTMLだけが変わったときに、古い分類を返してしまう。異常終了したときはstubが残るので、再開すれば再計算できる。

### レポート

- **`report`/`pipeline`の`--credentials`には、`-def.ts`で`default`を設定しない。CLIは`.env`を読み込まない**
  - `@d-zero/roar`は、`default`があると必ずその値を使用する。そのため、環境変数やADC（アプリケーションのデフォルト認証情報）を使用する`@d-zero/google-auth`の処理が実行されなくなる。認証情報を検索する順序は、`cli/src/report/resolve-credential-file-path.ts`のJSDocを参照。
  - `dotenv`/`process.loadEnvFile()`も追加しない。作業ディレクトリのファイルから、利用者が気づかないうちに認証情報のパスを読み込むのを防ぐためである（環境変数は、コマンドを実行する環境で設定する）。
- **Google Sheetsのシートは1行ずつ生成して送信する。値を後から計算するセルは使わない**
  - 各シートの`CreateSheetSetting.run()`は、データを順に読み込みながら行を生成し、そのたびに`sheet.appendRow(...)`に渡す（`sheets/types.ts`）。
  - `run()`の中では`sheet.flush()`を呼び出さない。最後に残った行は、`sheets/create-sheets.ts`が`flushing N rows...`と表示してから送信する。`run()`の中で送信すると、完了するまで進捗が100%のまま変わらず、停止しているように見える。
  - 関数を渡して後から値を計算するセル（`createCellData(() => ...)`）が1つでもあると、`@d-zero/google-sheets`が2500行ごとに行う自動の送信が停止する。`flush()`を呼び出すまで、すべての行がメモリに残る。13万ページを超えるアーカイブで、実際にメモリ不足が起きた。
  - 集計が必要な値（リソースの重複を統合して表示するときの、正規化したURLごとのグループ）は、`report-google-sheets`では計算しない。read modelを作成するときに`viewer_resource_groups`に集計しておく（`query/src/viewer-read-model/compute-resource-group-rows.ts`）。`data/create-resources.ts`の`run()`は、集計済みの行を順に送信するだけである。
- **異なる値の数を集計する方法は、値の種類の数に上限があるかどうかで決める**
  - 上限がないもの（クエリパラメータの値。トラッカーは、リクエストごとに異なる値を送ることがある）は、保存する件数を制限し（`MAX_PARAM_VALUE_SAMPLES`）、保存しなかった件数を`overflowedCount`に記録する。これで、制限に達したことが分かる（`query/src/viewer-read-model/compute-resource-group-rows.ts`の`ParamValueTracker`）。
  - 上限があるもの（リソースのグループを参照するページの数。クロールしたページの数を超えない）は、URLの文字列ではなく、小さい整数の`page_id`を使用して正確に集計する。1件あたりのメモリが少ないので、保存する件数を制限しなくてよい。
    - 集合には`query/src/viewer-read-model/page-id-set.ts`の`PageIdSet`を使用する。件数が少ない間はハッシュ集合、多くなると、アーカイブのページ数に比例する固定長のビットマップになる（使用するのは`compute-resource-group-rows.ts`の`referrer_count`）。
    - IDごとの件数には、`dense-page-counts.ts`の`DensePageCounts`（`Uint32Array`）を使用する（`viewer_pages.inbound_link_count`などの被リンク数と、グラフの入次数）。

### CLIとviewerの表示

- **`viewer`コマンドだけは、`cli.ts`の末尾の`process.exit`まで進まない**
  - ほかのコマンドは、処理が完了すると`process.exit`で終了する。viewerは、SIGINT/SIGTERMを受け取るまで動き続けるサーバーである。終了するときは、必ず`ArchiveManager.closeAll()`を呼び出す。
- **`-v`/`--version`は、`argv[0]`にあるときだけバージョンの表示とみなす**（`@d-zero/roar`の仕様）
  - `crawl -v`の`-v`は、サブコマンドのフラグとして扱う。
- **`@d-zero/dealer`の`Lanes`/`Display`を、同じターミナルに2つ同時に表示しない**（Issue #294）
  - `TaskList`も、内部で同じ実装を使用するので対象になる。それぞれがカーソルの位置（`#lastWroteLineNum`）を記録して上書きするので、2つが同時に描画すると、表示が崩れる。
  - **`TaskList`の`.pipe()`に渡す関数の中で、別の`Lanes`や`deal()`を開始しない**。
  - `crawl`は、最初に`Checking browser`の`TaskList`を表示して閉じ（新規のクロールでも表示する）、その後は次の順に表示を切り替える（`cli/src/commands/crawl.ts`）。
    1. 起動時の処理（`CrawlerOrchestrator`のファクトリ関数がインスタンスを生成するまで）は、`TaskList`で表示する（`cli/src/crawl/create-setup-task-list.ts`。新規のクロールでは表示しない）。`initializedCallback`が呼び出されたら、この`TaskList`を必ず終了させてから、クロール中の`Lanes`に切り替える。
    2. クロール中は`Lanes`で表示する。この`Lanes`は、`deal()`ではなく、CLIの`prepareCrawlDisplay`が作成して`Crawler`に渡す（`DealOptions.lanes`）。`deal()`は`Lanes`の作成も破棄もしない。そのため、`crawlEnd`の後も、自動の再試行（Issue #350）の待機中も表示が続く。対話コマンド（`cli/src/crawl/create-crawl-console.ts`）の入力行を`Lanes#footer()`に表示できるのも、このためである。
    3. クロールの直後は、`Flushing pending writes`と`Sorting pages`の2行の`TaskList`で表示する（`cli/src/crawl/attach-crawl-display.ts`）。
    4. その後の処理（JSスキャン、テンプレート分類、viewerのread modelの作成、アーカイブの書き込み）は、別の`TaskList`で表示する（`cli/src/crawl/run-post-crawl-task-list.ts`）。3の表示が`finish()`/`fail()`で終了してから開始する。
  - クロール中の`Lanes`は、`disposeCrawlDisplay`だけが破棄する。呼び出すのは次の3か所である。
    - `attachCrawlDisplay`の`onBeforeStart`：3の`TaskList`が描画を開始する直前（`startIfNeeded()`の中で、`pipeline.run()`を呼び出す前）。
    - `createOrchestratorFailingSetupOnError`の`catch`：`initializedCallback`より前にファクトリ関数が例外を投げ、`attachCrawlDisplay`が一度も呼び出されない場合。
    - `createCrawlInterruptAction`：Ctrl+Cなどで中断した場合。
  - 3の`TaskList`は、`initializedCallback`の中で構築するが、`run()`は、`flushingPendingWrites`/`sortingUrls`/`crawlSessionNotice`のどれかのイベントが発生するまで呼び出さない。`TaskList.run()`は、呼び出すとすぐに最初の表示を描画し、再描画のタイマーを開始する。`deal()`の前に呼び出すと、クロール中ずっと`Lanes`と同時に描画することになる（実際に、`Crawling: ...`の行と`Flushing pending writes`の行が交互に表示され、画面が崩れた）。
  - `--silent`では、`prepareCrawlDisplay`は`Lanes`を作成せず、`attachCrawlDisplay`も何も表示しない。`Crawler`は`lanes: undefined`のまま`deal()`を呼び出し、`deal()`が自分で`Lanes`を作成する。この`Lanes`は`crawlEnd`で閉じる。
  - `viewer-build`は`deal()`を使用しないが、`TaskList`は3つに分けている（`viewer-build.ts`）。2つ目の`TaskList`の行は、read modelをすべて再作成するか、backfillだけを実行するかで変わる。どちらになるかは、1つ目の`TaskList`でアーカイブを展開し、スキーマのバージョンを読み取るまで分からない（「変更の種類ごとに読むファイル」の「CLIの進捗表示の変更」を参照）。
  - `viewer`と`report`は、アーカイブを展開している間だけ`Lanes`を表示する。`onExtractProgress`が最初に呼び出されたときに作成し、`readBytes`が`totalBytes`に達したら`close()`する。展開が完了すると、`report-google-sheets`は確認の入力（enquirer）と`TaskList`を、`startViewer`は警告や起動のメッセージを表示するので、これらと重ならないようにするためである。
    - 展開の途中で例外が発生すると、100%にならない。そのため、`runReport`/`startViewer`が返すPromiseの`.finally()`でも閉じる。`try`/`finally`にすると、`catch`の`formatCliError`より後に閉じることになり、`console.error`の出力と`Lanes`の表示が重なる。viewerは動き続けるので、正常なときに`.finally()`が実行されるのは終了するときである（`close()`は、何度呼び出してもよい）。
    - `verbose`かどうかは、viewerでは`process.stderr.isTTY`、`report`では`process.stdout.isTTY`で判定する。viewerは`Lanes`の出力先に合わせている。
    - tarの展開キャッシュがあれば、`onExtractProgress`は一度も呼び出されず、`Lanes`も作成しない。
- **`Lanes`/`TaskList`を表示している間は、`console.error`/`console.log`を直接呼び出さない**（Issue #294）
  - ターミナルに直接書き込むと、`Lanes`/`TaskList`が記録しているカーソルの位置とずれ、同じ行が何度も表示されたり、レイアウトが崩れたりする。
  - 次のように、表示中の行に渡す。同じようなログを追加するときも、この方法にする。
    - `Archive.open`/`Archive.resume`の中で実行する自動のマイグレーション（`archive/src/migrate-*.ts`。`db-ops/lifecycle/init.ts`から呼び出す）：`onLog?: (message: string) => void`を受け取る（省略すると`console.error`を使用する）。呼び出し元には、`ArchiveOpenOptions.onLog`/`SetupProgressCallbacks.onLog`として公開する。マイグレーションの通知は、`viewer-build`の`Extract archive`の行や、クロールの起動時の処理を表示している間に出力されることがある。
    - JSスキャンの結果（`cli/src/crawl/scan-js-resources-quietly.ts`）：`onProgress`に渡す。`onProgress`がない`--silent`のときだけ、`console.error`を使用する。
    - `inventory()`/`recrawl()`で、前回のクロールの残りがあるときの警告（`crawler-orchestrator.ts`）：`setupProgress.onLog`に渡す。`TaskList`は、行が`done`になったときに、最後のメッセージをそのまま保持するので、警告は画面に残る。`setupProgress`がない`--silent`のときだけ、`console.warn`を使用する。
    - クロールの終了時の通知（`#finalizeCrawlSession()`。DNS解決に失敗したホストへの接続を打ち切った件数、ネットワーク断の件数、robots.txtを取得できなかったorigin）：`crawlSessionNotice`イベントを発行し、`attach-crawl-display.ts`が表示中の行に書き込む。表示中の行がなければ、`startIfNeeded()`で3の`TaskList`を開始する。書き込みや並べ替えの件数の表示を上書きすることがあるが、表示が崩れるよりはよいと判断した。
    - 自動の再試行の待機中であることの通知（`#crawlUntilPendingClears`）：渡された`Lanes`があり、verboseでなければ、`Lanes#header()`に表示する。それ以外のときは`console.error`を使用する。このときは、`deal()`の`Lanes`が閉じた後で、次の`crawling()`が始まる前なので、表示は崩れない。`autoRetryWaiting`イベントも発行するが、CLIは表示に使用しない。
  - **例外**：`networkOutageConfirmed`/`networkOutageRecovered`/`dedupeCap`の`console.error`（`crawler-orchestrator.ts`）は、クロール中の`Lanes`を表示している間に出力される。重要な異常なので、表示が崩れても通知を優先している。
- **`@nitpicker/mcp-server`と`@nitpicker/cli`は互いに依存しない**
  - どちらも`@nitpicker/query`に依存する。mcp-serverがほかに直接importするのは、ネイティブアドオンの設定を検査する`@nitpicker/archive/native-executor/check-native-executor-config`だけである。cliは、crawlerと、archiveのほかのサブパスも直接importする（「全体構成」を参照）。
  - そのため、進捗の表示を整形する処理（バイト数をMBに丸める、`total===0`のときの扱いなど）を共有できない。`cli/src/create-byte-progress-logger.ts`と`mcp-server/src/format-extract-progress-line.ts`に、同じ処理を別々に実装している。片方を直したら、もう片方も直す必要があるかを確かめる（Issue #294で、実際に動作が一致しなくなった）。
- **viewerの`<button>`は`onClick`を使わず、Invoker Commands（`command`/`commandfor`）で動かす**
  - Markuplintの`security/no-event-handler-attr`と`d-zero/button-require-command`が、`onClick`を禁止している（使ってよいイベントは、`.markuplintrc.json`の`ignore`に書く）。
  - 状態の更新では、`commandfor`で指定した要素の`command`イベントを`web/hooks/use-command-target.ts`が受け取り、`event.command`で処理を分岐する。値は、`event.source`（押したボタン）の`value`から取得する。URLを変えるだけの移動には`AppLink`、開閉には`popover`/`<details>`を使う。
  - 対象の要素には、`ref`と`id`の両方を付ける。どちらかがないと、エラーも出ないまま、ボタンを押しても何も起きない。要素が後から表示されたり、別の要素に置き換わったりしても、リスナーは`ref.current`の要素に再登録される。
  - ポリフィル、対応の検出、代わりの表示は、意図して用意していない。対応するブラウザはChrome/Edge 135・Firefox 147・Safari 26.2以降である（`viewer/README.md`にも書いてある）。Invoker Commandsに対応していないブラウザでは、ボタンを押しても何も起きない。FirefoxがInvoker Commandsに対応したのは144だが、列のフィルターに使用するCSS Anchor Positioningに対応したのが147なので、147を下限にしている。
  - `command`/`commandfor`の型は`web/react-invoker-commands.d.ts`で定義し、oxlintの`react/no-unknown-property`の例外は`oxlint.config.mts`に書く。
  - 静的HTMLのレポートはReactを実行しないので、同じ`command`イベントを、`render-html-report.tsx`が埋め込むスクリプトで受け取る（「静的HTMLレポートの変更」を参照）。

### 開発環境

- **`Promise.race`でタイムアウトを実装するときは、処理が先に完了したら、タイマーを必ず`clearTimeout`で解除する**
  - タイマーが残っていると、イベントループが終了せず、CLIも終了しない。`delay()`は途中で中止できないので、`Promise.race`には使わない。
  - 自分で書かずに、`@d-zero/shared`の`raceWithTimeout`を使う（例：`fetch-destination.ts`、`close-browser-safely.ts`、`archive-accessor.ts`の`#runClose`）。
- **デコレーターを使わない**（legacyもStage 3も）
  - Vite 8に内蔵されたoxcは、標準のデコレーターを変換せずにそのまま出力する。Node.jsはこの構文を解釈できないので、デコレーターを使ったファイルを読み込むテストは、すべて構文エラーで失敗する。再試行には`retryCall`、エラーの発行には高階関数の`emitError`/`emitErrorAndRetry`を使う。
- **PlaywrightのE2Eテスト（`viewer/e2e/`）を、ルートの`vitest.config.ts`の`exclude`から外さない**
  - Vitestでは実行できないので、外すと`yarn test`が失敗する。

## 変更の種類ごとに読むファイル

よくある変更について、関係するファイルを読む順に並べる。パスは`packages/@nitpicker/`からの相対パスで書く。

### queryサブコマンドとMCPツールの追加

CLIとMCPサーバーは互いに依存しないので、同じ機能を両方に実装する。

1. クエリの関数：`query/src/<fn>.ts`とそのテスト
   - 1つのファイルに1つの関数を書く。オプションと結果の型は`query/src/types.ts`に書き、関数は`query/src/query.ts`からexportする。`types.ts`は`export *`で公開しているので、`package.json`の`exports`は変更しなくてよい。
   - 複数のファイルに分かれる機能は`query/src/<feature>/`に置き、CLIが使用する関数だけをexportする（例：`match-selector/`からexportするのは、`matchSelector`/`compileSelector`/`UnsupportedSelectorError`/`SUPPORTED_SELECTOR_GRAMMAR`）。
   - テスト用のアーカイブは`query/src/test-helpers/create-resource-fixture-archive.ts`で作れる。ページ、HTML、リソース、リソースの参照元を含む。
2. CLI：次の順に変更する。最後のテストは、すべてのサブコマンドについて、`subCommands[*].flags`と実際に読み取るフラグが一致することを検証するので、新しいフラグの値を`probeValues`（必須のフラグは`requiredFlags`にも）に追加しないと失敗する。
   1. `cli/src/query/types.ts`の`QuerySubCommand`と`VALID_SUB_COMMANDS`
   2. `cli/src/commands/query-def.ts`のフラグの定義と`subCommands[*].flags`
   3. `cli/src/query/map-flags-to-query-options.ts`の、必須のフラグとenumの検証
   4. `cli/src/query/dispatch-query.ts`の関数の呼び出し
   5. `map-flags-to-query-options.spec.ts`の`requiredFlags`/`probeValues`/`probeOverrides`
3. 時間のかかる処理の進捗の表示と中止
   - 進捗は、`dispatchQuery`の第4引数`onProgress`に渡す。
   - 保存したHTMLを1件ずつ走査する処理（`search-html`/`match-selector`）は、オプションの`signal`（`AbortSignal`）で中止できる。`signal`は、`scan-html-snapshots.ts`（チャンクごとに確認する）と、ネイティブの`searchHtmlSnapshots`/`matchSelectorSnapshots`の両方に渡す。
   - MCPの`mcp-server.ts`は、SDKから受け取った`signal`を渡す。クライアントがキャンセルするか、接続が切れると中止する。CLIでは、Ctrl+Cを押すと`Lanes`がプロセスを終了するので、渡さない。
   - `search-html`/`match-selector`は数分かかることがあるので、`cli/src/commands/query.ts`が進捗を`Lanes`で標準エラー出力に表示する。結果のJSONを`console.log`で出力する前に、必ず`Lanes`を閉じる（`cli/CLAUDE.md`を参照）。ほかのサブコマンドは、標準エラー出力に1行ずつ書き込む。
4. MCP：次の順に変更する。
   1. `mcp-server/src/tool-definitions.ts`のツールの定義。`description`には、LLMがツールを選択するための説明を書く。大量のデータを取り出すときは、CLIと`| jq`を使用するように案内する。
   2. `mcp-server/src/mcp-server.ts`の`switch (name)`。引数は、`requireString`/`optionalEnum`/`validateEnum`で1つずつ取り出して検証する。`omit(args)`の結果をそのまま渡さない。
   3. `mcp-server.spec.ts`。ツールの数を検証しているので、期待値も更新する。
5. ドキュメント：`cli/docs/query.md`、`mcp-server/README.md`、ルートの`CLAUDE.md`にあるCLIの一覧を直す。

### クローラーの動作の変更

1. `cli/src/commands/crawl.ts`：入口。新規のクロール・resume・append・inventory・retry-failed・recrawlに分かれる。
2. `crawler/src/crawler-orchestrator.ts`：イベントの処理、WriteQueue、中断
3. `crawler/src/crawler/crawler.ts`：`#runDeal`/`#scrapePage`/`#sendHeadRequest`
4. `crawler/src/crawler/link-list.ts`：キューと、URLごとの状態の管理
5. `fetch-destination.ts`：HEADとGETのリクエスト。応答ヘッダーの大きさの上限は`max-response-header-size.ts`で定義する。robots.txtは、`fetch-robots-txt.ts`が取得し、`robots-checker.ts`と`evaluate-robots-gate.ts`が判定する。
6. 変更の内容に応じて読むファイル
   - スコープ：`archive/src/scope/find-scope-entry.ts`
   - キューの優先度：`is-likely-html-url.ts`
   - エラーの分類：`archive/src/error-kind/classify-error-kind.ts`、`should-burn-host.ts`
   - JavaScriptによるリダイレクト：`build-js-redirect-edge.ts`など
   - ブラウザの終了：`close-browser-safely.ts`、`kill-process-tree.ts`
   - 追加のリクエストヘッダー：`create-strip-headers-on-redirect.ts`、`create-scoped-header-request-handler.ts`、`archive/src/utils/object/redact-request-headers.ts`。CLIは`cli/src/crawl/resolve-request-headers.ts`
7. `archive/src/database.ts`：結果の保存（`updatePage`/`recordRedirect`/`insertPage`）

### CLIの進捗表示の変更

時間のかかるコマンド（crawl・`crawl --diff`・viewer-build・report・query・viewer）では、進捗を何も表示しない時間を作らない（`cli/CLAUDE.md`の原則。Issue #294）。表示の規則は、`cli/CLAUDE.md`と、「不変条件と禁止事項」の「CLIとviewerの表示」に書いてある。

1. メッセージの整形：`cli/src/create-byte-progress-logger.ts`/`create-count-progress-logger.ts`/`format-byte-progress.ts`/`format-log-line.ts`
   - `format-byte-progress.ts`は、バイト数をMBに換算した進捗の文字列だけを生成する。`Lanes`に表示する`createByteProgressLogger`（ラベルと`%braille%`を付与する）と、`TaskList`の行に表示する処理（ラベルを付与せずに`ctx.progress()`に渡す）の両方が使用する。
   - `%braille%`/`%dots%`は、`Lanes`/`Display`の`riffle()`がアニメーションに置き換える。`TaskList`の行は、行頭の`[%taskSpin%]`がアニメーションになるので、`ctx.progress()`のメッセージには`%braille%`/`%dots%`を入れない。`TaskList`の行で`createByteProgressLogger`を使うとき（`crawl/run-post-crawl-task-list.ts`）は、`animated: false`を指定する。
2. クロールの起動時の処理（`resume`/`append`/`inventory`/`recrawl`/`retryFailed`のファクトリ関数の中で、インスタンスを生成するまで）
   - `cli/src/crawl/create-setup-task-list.ts`が、`SetupProgressCallbacks`を`TaskList`に表示する。`TaskList`の行は、crawlerがexportするモードごとの定数（`RESUME_SETUP_PHASES`など。`crawler/src/*-setup-phases.ts`）から事前に作成し、`onPhase`が呼び出された順に更新する。予定にないラベル（`SETUP_RECOVERY_PHASE_LABELS`）を受け取ったら、`ctx.insertNext`で行を追加する。
   - `crawler-orchestrator.ts`のファクトリ関数は、オプションの`setupProgress`で進捗を通知する。
   - `initializedCallback`が呼び出される前にファクトリ関数が例外を投げても、`crawl.ts`の`createOrchestratorFailingSetupOnError`が、起動時の処理の`TaskList`を必ず`fail()`で終了させる。
3. クロールの本体（`crawler-orchestrator.ts`が発行する`CrawlEvent`）
   - `cli/src/crawl/attach-crawl-display.ts`が、次の5つのイベントを受け取る。`error`は`errStack`に追加するだけで、表示はしない。`recoveringArchiveWrite`は、`TaskList`の終了後に発行されるので、`console.error`で表示する。残りの3つは、`Flushing pending writes`と`Sorting pages`の2行の`TaskList`に表示する。
     - `flushingPendingWrites`は、`WriteQueue.pending > 0`のときだけ発行される。最初の`sortingUrls`が発行されるまでにメッセージがなければ、1行目は`skipped`になる。
     - `sortingUrls`は2行目に件数を表示する。
     - `crawlSessionNotice`は、`#finalizeCrawlSession`からの通知（DNS解決に失敗したホスト、ネットワーク断、robots.txt）である。ほかの2つのイベントより先に発行されることがあるので、`TaskList`をまだ開始していなければ、開始してから書き込む。
   - この`TaskList`は、最初のイベントが発行されるまで開始しない。理由は「不変条件と禁止事項」の「`@d-zero/dealer`の`Lanes`/`Display`を、同じターミナルに2つ同時に表示しない」を参照。
   - 書き込みのイベント（`writeFileStart`/`writeStep`/`writeTarProgress`/`writeFileEnd`）は、ここでは受け取らない。
4. クロール中の対話コマンド（TTYで、verboseでもsilentでもないときだけ）。次の順に処理する。
   1. `cli/src/crawl/create-crawl-console.ts`：標準入力をraw modeにし、入力行を`Lanes`の`footer()`に常に表示する。
   2. `cli/src/crawl/parse-crawl-console-command.ts`：入力（`parallels`/`interval`/`exclude`/`exclude-url`/`exclude-keyword`/`help`）を`CrawlRuntimeOptionsPatch`に変換する。値の範囲は検証しない。
   3. `CrawlerOrchestrator#updateRuntimeOptions`（`crawler/src/crawler-orchestrator.ts`）：値の範囲を検証する。`Crawler#updateRuntimeOptions`を呼び出してすぐに反映し、`#writeQueue`を通してアーカイブの`info`にも保存する。
   4. `cli/src/crawl/format-crawl-console-result.ts`：結果を整形し、入力行の上に表示する。
   - raw modeでは、Ctrl+Cを押してもSIGINTが発生しない。そのため、`onInterrupt`から、シグナルを受け取ったときと同じ処理（`commands/crawl.ts`の`createCrawlInterruptAction`）を直接呼び出す。
5. クロールの後の処理（JSスキャン、テンプレート分類、viewerのread modelの作成、アーカイブの書き込み）
   - `cli/src/crawl/run-post-crawl-task-list.ts`が、1つの`TaskList`で表示する。
   - read modelの作成は、フェーズ（`buildViewerReadModel`の`onPhase`。`cli/src/viewer-read-model-full-build-phases.ts`）ごとに1行を使用する。行は`cli/src/append-viewer-read-model-phase-rows.ts`の`appendViewerReadModelPhaseRows`が追加する。
   - 書き込みのイベントは、`Write archive`の行が`orchestrator.write()`を呼び出すときに受け取る。
6. `viewer-build`コマンド：`commands/viewer-build.ts`が、3つの`TaskList`を順に実行する。
   1. `Back up archive`と`Extract archive`を実行する。
   2. `Classify page templates`（`--skip-templates`で省略できる）と、read modelのフェーズを実行する。`--force`を指定したときか、スキーマのバージョンが違うときは、すべて再作成する。バージョンが同じなら、backfillだけを実行する（`cli/src/viewer-read-model-backfill-phases.ts`）。
   3. `Write archive`を実行する。
   - 2つ目に表示する行は、`getViewerReadModelVersion`でバージョンを読み取るまで決まらない。バージョンはアーカイブを展開しないと読み取れないので、1つの`TaskList`にまとめられない。どちらの行を表示するかが決まれば、`.pipe()`で追加するだけなので、`ctx.insertNext`は使用しない。
7. `--verbose`のタイムスタンプ
   - `Lanes`に表示するメッセージには、`format-log-line.ts`が付与する。
   - `TaskList`では、行の状態（`pending`→`running`→`done`/`error`）の文字列をdealerが生成するので、メッセージには付与できない。`run({ stream })`に渡すストリームを`cli/src/crawl/create-verbose-timestamp-stream.ts`でラップし、すべての行の先頭に付与する。
8. アーカイブを参照するだけのコマンド（query・viewer・report・`crawl --diff`）で、tarを展開するときの進捗：`archive/src/cache/extract-archive-to-cache.ts`→`query/src/archive-manager.ts`の`onExtractProgress`→各コマンドの`createByteProgressLogger`の順に渡す。
9. viewerで、URLの自然順の一時テーブルを作成するときの進捗：`query/src/url-sort-temp-table.ts`（`ensureUrlSortTempTable`）の`onSortProgress`を、`list-*.ts`/`find-mismatches.ts`が中継し、viewerのルート（`register-*-route.ts`）が`console.error`に出力する。
10. CLIの起動時間：`cli/src/cli.ts`は、`commands/<name>-def.ts`（フラグとヘルプの定義）だけを静的にimportし、実装は`switch`の中の`await import()`で読み込む。すべてのコマンドが、起動のたびにpuppeteerやreactなどを読み込んで数秒かかるのを避けるためである。コマンドを追加するときは、`-def.ts`と実装の両方を`cli.ts`に追加する。

### テンプレート分類機能の変更

DOM構造が似ているページを、同じテンプレートのページとして分類する機能である。クロールの完了時に標準で実行する（`--skip-templates`で省略できる）。先に、「不変条件と禁止事項」の「テンプレート分類は、クロールの完了時に標準で実行する」を読む。Pass 0・Stage A・Stage B・ブロックの意味は、「責務の分担」の「テンプレート分類の計算はcoreの`nitpicker_template_cluster`が行う」を参照。

- 全ページを一括で計算する処理で、ブラウザは使用しない。そのため、crawlerではなくarchiveに実装してある。呼び出すのはCLIだけで、crawlerは呼び出さない。
- ページが属するクラスタのキーを、coreとドライバー（`page-cluster/`）では`clusterKey`、そのほかでは`templateKey`と呼ぶ。queryの「孤立集合」（isolated cluster。リンクのつながりで分けたグループ）と混同しないように、名前を分けている。
- 結果は、`page_templates`・`page_template_clusters`・`page_template_labels`の3つのテーブルにだけ書き込む。read modelには含めず、参照するたびにSQLで取得する。

変更の内容によって、最初に読むファイルが違う。

| 変更の内容                                 | 最初に読むファイル                                                                                                                                                                                                                |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| クラスタリングのアルゴリズム               | `core/crates/nitpicker_template_cluster/`。入口は`classification.rs`、Pass 0は`pass0.rs`、Stage Aは`run.rs`、Stage Bと選定理由は`stage_b.rs`にある。HTMLのパーサーは`nitpicker_html_parser`                                       |
| 分類するページと、読み込む列               | `archive/src/template-classification/load-page-cluster-candidates.ts`。内部のHTMLページを取得するSQLは、`Page.isInternalPage()`/`getPages('internal-page')`と同じ条件を重複して実装したもので、一致することをテストで検証している |
| HTMLを読み込む回数と、HTMLを展開するページ | `archive/src/template-classification/page-cluster/resolve-page-cluster-keys.ts`。全体の流れは`archive/README.md`の「テンプレート分類（page-cluster）」を参照。設計の理由は、各ファイルのJSDocとdocコメントに書いてある            |

変更したら、次の方法で確かめる。

- アルゴリズムを変えたとき：既存のアーカイブの`templateKey`と、ラベルの引き継ぎにも影響する。実際のアーカイブで、分類結果の差分を確かめる。
- 出力を変えない変更（Rustへの移植など。#426）：`template-classification/golden/`のテストと、`scripts/template-classification-golden.mjs`で、出力が変わっていないことを確かめる。更新の手順は`archive/README.md`の「golden」を参照。
- 速度とメモリの使用量：`scripts/bench-template-classification.mjs`で計測する。計測するケースは`full`だけで、クロールや`viewer-build`と同じ処理（`classifyArchivePageTemplates`）を実行する。

関係するファイルを、処理の順に挙げる。

1. `archive/src/template-classification/collect-page-stylesheet-urls.ts`：ページが参照しているCSSのURLを、`resource_ref_edges`と`content_type_refs.category='css'`から取得する。archiveはほかの`@nitpicker/*`（core以外）に依存しないので、queryを使用せず、`Archive.getKnex()`を直接使用する。
2. `archive/src/template-classification/collect-page-ids-with-html.ts`：空でないHTMLを持つページの`Page.id`を、`page_html_blobs.size_raw`から1回のクエリで取得する。HTMLは展開しない。
3. `archive/src/template-classification/create-page-cluster-factory.ts`：ドライバーに渡す`PageFactory`を生成する。
   - ドライバーはページの一覧を複数回読み込む。毎回、同じページを同じ順に返す必要がある（`page-cluster/resolve-page-cluster-keys.ts`）。
   - HTMLは、`getHtml`（ページのIDを指定する`getHtmlOfPage`）を通して、必要な読み込みのときにだけ展開する。`PageFactory`が保持するのは、ページのIDとシグナル（分類に使用するURLと`main_content_*`の4列）だけで、`Page`は保持しない。
   - 各ページの`contentRoot`は、メインコンテンツのルート要素を表す。`<main>`がないサイトでも、メインコンテンツの要素を起点にして、分類に使用するDOMの深さを制限できるように渡す。`load-page-cluster-candidates.ts`が、`page_meta.main_content_{node_name,id,role,class_list}`から`create-content-root-hint.ts`で生成する。メインコンテンツを検出できていないページでは、キー自体を省略する。`main_content_selector`は、確認のための`tag#id.class`形式の文字列で、要素を1つに特定できないので使用しない。
4. `archive/src/template-classification/classify-page-templates.ts`：`resolvePageClusterKeys`を呼び出し、`clusterKey`を`templateKey`に変換する。
   - `resolvePageClusterKeys`は、ページごとのキーと、クラスタごとの選定理由（`TemplateClusterReason`）を返す。キーの件数がページの件数と一致しなければ、例外を投げる。
   - 結果は**キャッシュしない**（理由は「不変条件と禁止事項」を参照）。
   - cliがドライバーの型`ProgressEvent`に依存しないように、進捗の型`TemplateClassificationProgress`は、`template-classification/types.ts`で別に定義する。
5. `archive/src/template-classification/classify-archive-page-templates.ts`：クロールの完了時の処理と、`viewer-build`・`concat`・`split`が呼び出す入口である。
   - HTMLがある内部ページについて、IDとシグナル（URLと`main_content_*`の4列）だけを、`content_items`/`page_meta`からIDの順に分割して読み込む。全ページの`Page`を生成すると、すべての列をメモリに保持することになるので、生成しない。
   - 読み込みは分割するが、分類は全ページを対象に**1回だけ**実行する。分割して分類すると、`templateKey`を比較できなくなる。
   - 1ページでも分類できたら、`archive.replacePageTemplates()`ですべて置き換える。ラベルは引き継ぐ。
   - 分類できるページが1つもないとき（HTMLが保存されていないなど）は、既存の結果を変更しない。空の結果で上書きすると、`concat`がコピーした分類などが失われるためである。
6. `archive/src/create-template-tables.ts`：3つのテーブルのDDL。`initSchema`が、`createAdjunctTables`の直後に呼び出す。
   - `page_templates`：`page_id`を主キーとし、1ページに1行を保存する（`WITHOUT ROWID`）。
   - `page_template_clusters`：`template_key`を主キーとし、選定理由をJSONにしてzstdで圧縮して保存する（列の構成は`page_html_blobs`と同じ）。`page_templates`の`template_key`は、主キーではなく参照先にできないので、外部キーは設けていない（同じトランザクションで両方のテーブルを置き換えて、整合性を保つ）。
   - `page_template_labels`：`template_key`を主キーとし、`section`（NULLにできる）と`ordinal`を保存する。同じ理由で、外部キーはない。
7. `archive/src/db-ops/templates/replace-page-templates.ts`：`page_templates`と`page_template_clusters`のすべての行を、1つのトランザクションで置き換える。`content_items`で見つからないURLのページは、エラーにせずに無視する。選定理由は省略できるが、省略しても`page_template_clusters`の行はすべて削除する。`archive.ts`/`database.ts`のメソッドから呼び出す。
8. CLI
   - `cli/src/crawl/resolve-template-memory-budget.ts`：フラグと環境変数から、メモリ上限をバイト数で算出する。
   - `assert-template-memory-budget.ts`：コマンドの開始時に、指定した値を検証する。`--skip-templates`のときは呼び出さない。
   - `cli/src/crawl/classify-templates-quietly.ts`：例外を投げずに、失敗のメッセージを返す。進捗は`format-template-classification-progress.ts`が整形する（`TaskList`の行に表示するので、`%braille%`は付与しない）。
   - 呼び出し元は次の3つである。
     - `run-post-crawl-task-list.ts`の`Classify page templates`の行。
     - `commands/viewer-build.ts`の2つ目の`TaskList`の先頭。失敗しても、read modelの作成と書き込みを続行し、終了コード2で終了する。
     - `commands/concat.ts`と`commands/split.ts`。read modelの`TaskList`より前に実行し、エラーは`TransferOutcome.templateClassificationError`に格納する。
9. 読み取り：`query/src/list-pages.ts`など、`PAGE_LIST_SELECT_COLUMNS`を使用するすべてのクエリ（`list-pages-by-technology.ts`/`list-pages-by-jsonld-type.ts`/`join-viewer-page-ids-to-list-items.ts`）と`get-page-detail.ts`が、`page_templates`を`LEFT JOIN`して`templateKey`を返す。並べ替えには対応していない（対応するには、`viewer_pages`に列を追加する必要がある）。
10. クラスタの一覧：`query/src/list-page-template-clusters.ts`
    - `templateKey`は分類の計算に使用するキーである。`css:`の後はSHA-256のハッシュなので、人が読んでも意味が分からない。そのため、クラスタごとのページ数、ページが多いディレクトリ（`compute-directory-distribution.ts`。パスの最初の階層ごとに集計した、ページ数の上位5件）、共通のCSS（`compute-css-intersection.ts`と`collect-page-stylesheet-urls-by-page-id.ts`）を、クラスタのページから再計算する。
    - 共通のCSSは、クラスタの全ページが読み込んでいるCSSで、サイト全体で共通のCSSも含む。`reason.distinctiveStylesheetUrls`は、coreのPass 0が、自サイトのCSSに絞り、90%以上のページにあるCSSを除外したものである。この2つは別の指標なので、両方を返す（`compute-css-intersection.ts`のJSDocを参照）。
    - 分類済みかどうか（`hasClassification`）は、`page_templates`の行数で判定する。新しく作成したアーカイブには、分類していなくてもテーブルがあるので、テーブルの有無だけでは判定できない。`--skip-templates`でクロールしたままのアーカイブ（行がない）や、分類の機能がなかった頃のアーカイブ（テーブルがないこともある）は`false`になる。
    - `TemplateClusterSummary.reason`（`null`のことがある）は、次の3つのファイルで生成する。
      - `has-page-template-clusters-table.ts`：テーブルがあるかを確認する。
      - `load-template-cluster-reasons.ts`：`decodeJsonRef`→`JSON.parse`→型ガード（`is-template-cluster-reason.ts`）の順に検証し、壊れている行は除外する。
      - `summarize-template-cluster-reason.ts`：`structuralCoreTokens`/`shellTokens`を先頭のN件に制限し、`blocking`の`css`の項目から`distinctiveStylesheetUrls`を抽出する。
11. viewerの表示
    - ページの一覧（`viewer/web/routes/pages-view.tsx`）に、テンプレートの列がある。
    - テンプレートクラスタの画面（`viewer/web/routes/template-clusters-view.tsx`）は、`GET /api/template-clusters`（`viewer/src/routes/register-template-clusters-route.ts`）の応答だけから、次の順に表示する。read modelを参照しないので、キャッシュはメモリだけに置く（`viewer/src/template-clusters-cache.ts`。stub modeではキャッシュしない）。
      1. サマリー（`template-cluster-summary-panel.tsx`。計算は`compute-template-cluster-overview.ts`）：クラスタの総数、ページの総数、1ページだけのクラスタの数、ブロックの数、ページが多いクラスタの上位5件、クラスタの大きさの分布、ブロックの種別ごとの内訳を表示する。クラスタ数とページ数は、複数のブロックに属するクラスタでも最初のブロックで1回だけ集計するので、種別ごとの合計は総数と一致する（ブロックの数には、すべてのブロックを含める）。「未分類のページ数」は表示しない。HTMLがある内部ページにはすべてキーが付き、応答にはアーカイブ全体のページ数も含まれないためである。
      2. ブロックごとのクラスタの一覧（`template-cluster-block-groups.tsx`、`group-clusters-by-block.ts`、見出しは`build-block-heading-items.ts`）：Pass 0のブロックごとに、クラスタを表示する。
      3. すべてのクラスタ（`template-cluster-item.tsx`）：見出し、ページ数、主なディレクトリと、選定理由などの詳細（`<details>`）、ページの一覧（`templateKey`で絞り込む）へのリンクを表示する。選定理由が保存されていないクラスタでは、そのことを示すメッセージを表示する。
    - **クラスタが属するブロックは、`reason.blocking`のすべてである**（`list-cluster-blocks.ts`）。Stage Bがブロックをまたいで統合したクラスタは、複数のブロックに属する。そのクラスタは、それぞれのブロックに表示し、「統合元」の列にほかのブロックを表示する。
      - `templateKey`の最初の要素（`css:<hash>`/`path:<segment>`/`orphan-merge:<segment>`。`parse-template-key-block.ts`）が表すのは、統合の起点になったブロックだけである。そのため、選定理由がないクラスタでだけ使用する。実際のデータでこれを使って分けたところ、`/events/`と`/interviews/`の一覧ページを統合したクラスタが`events`にしか表示されず、`interviews`のブロックに7ページ足りないように見えた。
      - 未知の接頭辞は種別を`unknown`とし、キーを解析できないときは、そのクラスタだけのブロックとして扱う。
    - ヘッダーやフッターなどのランドマークごとには分けていない。`presenceRate`/`chromeRate`は、そのクラスタの共通部分から計算した値なので、ほぼ必ず1.0になり、どのクラスタもヘッダーのグループに入って区別できない。
    - クラスタの見出しは、ラベルがあればラベルを表示し（`cluster-name.tsx`）、なければ`build-cluster-heading-parts.ts`で生成する。固有のCSSのファイル名（`reason.distinctiveStylesheetFileNames`）、共通のCSSのファイル名、主なディレクトリの順に、あるものを使用する。同じブロックにほかのクラスタがあると、CSSのファイル名が同じになることがあるので、ディレクトリも追加する。
    - enumの表示名は、`get-blocking-kind-label.ts`/`get-landmark-type-label.ts`で取得する。翻訳のキーは`views.<enum>.<value>`で、翻訳がなければ値をそのまま表示する（`get-error-kind-label.ts`と同じ方法）。
    - MCPツールとCLIのサブコマンドは、意図して作っていない。
12. テンプレートのラベル（`eventsテンプレートA`のように、人が会話で使える名前）
    - **ラベルは、再分類しても、同じテンプレートに同じ名前を割り当てる**（`archive/src/db-ops/templates/assign-template-labels.ts`）。
      - 新しいクラスタと以前のクラスタが、互いに過半数のページを共有していれば、以前のラベルを引き継ぐ。以前のクラスタのページ数は、今回も分類の対象になったページだけで集計する。`--recrawl`で対象から外れたページは、テンプレートが変わった証拠にならないためである。
      - 引き継げなければ、セクションごとに、ページが多い順に新しい番号を割り当てる。セクションは、すべてのページでURLパスの最初の階層が同じなら、その名前にする。違うときと、トップページ（パスが`/`）しかないときは、`null`にする（サイト全体で番号を割り当てる）。番号は、そのセクションでこれまでに使用した最大の番号の次にする。なくなったクラスタの番号を再利用すると、「events B」の意味が変わってしまう。
      - そのために、`page_template_labels`には、**なくなったクラスタの行も保持する**。`replacePageTemplates`は書き込むキーの行だけを置き換える。参照するときは現在の`page_templates`のキーで検索するので、保持している行は表示されない。
      - 名前は`templateKey`からは生成しない。`cluster:<n>`は実行するたびに変わる番号で、`css:<hash>`もCSSを変えると変わる。
    - `concat`/`split`でのコピーを除き、書き込むのは`replace-page-templates.ts`だけである。以前の`page_templates`と`page_template_labels`を、書き込みと同じトランザクションの中で読み込む。ほかの2つのテーブルと違い、前回の内容が次回の結果に影響する。
    - `concat`/`split`では、`transfer/copy-page-template-labels.ts`がコピーする。キーが重複したら、最初のアーカイブの行を採用する。別のアーカイブから同じ「events A」が2つできたら、後のほうに空いている番号を再割り当てする。ラベルを引き継ぐ処理は番号を変更しないので、再分類しても重複はなくならないためである。古いバージョンのNitpickerで展開したキャッシュにはテーブルがないことがあるので、コピー元にテーブルがあるかを確認する。
    - 読み取りは、`query/src/has-page-template-labels-table.ts`（読み取り専用の接続ではマイグレーションを実行しないので、テーブルがあるかを必ず確認する）と、`template-label-select-columns.ts`（テーブルがなければNULLを返す）を使用する。`list-pages.ts`/`list-pages-by-technology.ts`/`list-pages-by-jsonld-type.ts`/`join-viewer-page-ids-to-list-items.ts`/`get-page-detail.ts`/`read-viewer-page-facets.ts`が、`PageListItem.templateLabel`/`PageDetail.templateLabel`/`PageListFacets.templateLabelsByKey`を返す。`templateKey`と同じ理由で、read modelには含めず、並べ替えもできない。
    - `list-page-template-clusters.ts`は、`load-template-cluster-labels.ts`で取得したラベルを`TemplateClusterSummary.label`に格納する。ラベルが1行もないアーカイブ（ラベルを保存していなかった頃に分類したもの）では、`assignTemplateLabels`で、その場で**仮のラベル**を割り当てる（`provisional: true`）。番号の割り当て方を2か所に実装しないように、archiveの関数をexportして使用している。
    - viewerでは、テンプレートクラスタの画面、ページの一覧の列と絞り込み、ページの詳細に表示する。表示する文字列は`web/utils/format-template-label.ts`が生成する（番号を`ordinal-to-letters.ts`でA〜Z、AA…に変換し、`views.templateLabel.*`で翻訳する）。仮のラベルのときは、画面の先頭に注意書きを表示する。

### クロール抑制（`--dedupe-cap`）の変更

サイトが同じ内容のページのURLを際限なく生成し、クロールが終了しなくなるのを防ぐ機能である（Issue #208）。次の3つの処理からなる。最初の2つはクロール中に、最後の1つはクロールの後（read modelを作成するときと、`viewer-build`を実行したとき）に実行する。最後の処理はクロール中のキューには影響しない。

- **URLの予測の制限**：ページ送りのURLを予測する処理が、際限なくURLを生成するのを防ぐ。
- **抑制の判定**：URL形状ごとに、タイトルなどのメタデータが同じページが続いていないかを確認する。続いていれば、そのURL形状のページを、それ以上クロールしない。
- **対象ページの記録**：検出するまでに取り込んだページを、クロールの後で`content_items.dedupe_cap_event_id`に記録する。

**CLIでは`--dedupe-cap`が既定で有効である（`default: 10`）**。一部のページを取り込めないことより、クロールが終了しなくなることのほうが、問題が大きいと判断した。`--no-dedupe-cap`か`--dedupeCap 0`で無効になる。一方、`crawler-orchestrator.ts`/`crawler.ts`のAPIでは、`dedupeCap`に数値を渡さない限り無効である（`dedupeCap: number | null`、`options?.dedupeCap ?? null`）。

関係するファイルは次のとおりである。

1. URLの予測の制限（常に有効）
   - `crawler/src/crawler/generate-predicted-urls.ts`：数字の桁数などの書式を維持して、次のページのURLを生成する。`Number.isSafeInteger`、`/^\d+$/`、元の桁数+1以内であることを確認し、条件を満たさなければ生成しない。
   - `crawler/src/crawler/crawler.ts`の`#handleResult`：比較するURLの状態（`paginationState`）をページごとに保持する。別のページで見つかったURLとは比較しない。
   - `crawler/src/crawler/dedupe/is-predicted-content-duplicate.ts`：予測したページどうしの`body_hash`が一致したら、そのURL形状の予測を停止する。
2. 抑制の判定（`crawler/src/crawler/dedupe/`）
   - `archive/src/url-pattern/compute-shape-key.ts`：URL形状を表すキーを計算する。対象ページの記録と`--retry-failed`でも使用するので、archiveに置いてある。URLの分解には、同じディレクトリの`decompose-url.ts`を使用する（`archive/src/populate-ref-tables/decompose-url.ts`は、名前が同じだけの別のファイルである）。
   - `compute-meta-signature.ts`：title/description/og:title/og:urlのSHA-1を計算する。
   - `resolve-og-url-mismatch.ts`：og:urlを絶対URLに変換し、ページのURLと比較する。
   - `dedupe-cap-tracker.ts`/`is-shape-capped.ts`：Misra-Griesの多数決カウンタ、検出したURL形状のSet（sticky Set）、記憶するURL形状の数の上限（LRU）を管理する。
3. キューに追加する前の確認（`crawler.ts`）：検出済みのURL形状なら、キューに追加しない。予測したURLは、元のリンクとURL形状が同じなので、追加するときには確認しない。代わりに、予測する前に、`#predictedShapeStopped`か`#dedupeCapTracker.isCapped`に該当するかを確認する。キューに追加する前に確認するのは、次の2か所である。
   - ページの中のリンク（`addUrl`のクロージャの先頭）
   - JavaScriptによるリダイレクトの宛先（`result.source === 'js-redirect'`の分岐）
4. 保存：`archive/src/create-adjunct-tables.ts`（`dedupe_cap_events`のDDL）と`db-ops/dedupe-cap/`（追加、件数の確定、URL形状の一覧）。`archive.ts`/`database.ts`のメソッドから呼び出す。検出済みのURL形状（`list-dedupe-cap-shape-keys.ts`）は次の2か所でも使用する。
   - `reset-failed-pages.ts`：検出済みのURL形状のページは、失敗していても再試行しない。URLを明示して指定する`resetPagesByUrls`（`--recrawl`）は、検出済みのURL形状のページも再取得する（理由は`reset-pages-by-urls.ts`のJSDocを参照）。
   - `get-crawling-state.ts`：検出済みのURL形状のページを、未処理のページ（`pending`）から除外する（`source='inventory-seed'`は除外しない。Issue #350）。キューに追加しなかったリンクも、`replaceAnchorEdges`が`scraped=0`の行として書き込む。そのため、ここで除外しないと、自動の再試行がいつまでも終了しない。
5. セッションの引き継ぎ（`crawler-orchestrator.ts`）
   - `dedupeCap`イベントを受け取り、WriteQueueで書き込む。複数のURL形状を同時に検出することがあるので、`Map<shapeKey, eventId>`で管理する（`network_outages`は1つの値だけで足りる）。`crawlEnd`で、`Crawler#getDedupeCapRejections()`から`rejected_count`を確定する。
   - `append`/`inventory`/`recrawl`/`retryFailed`/`resume`では、前回までの状態を次の2つの方法で復元する。新規のクロールでは復元しない。
     - 検出済みのURL形状は、`Crawler`のコンストラクタの`preloadedStickyShapeKeys`に渡す。
     - しきい値に達していなかったURL形状は、保存したページからカウンタを再計算する。`archive.listDedupeCapObservations()`（`db-ops/dedupe-cap/list-dedupe-cap-observations.ts`。クロール中の判定と同じ条件で`content_items`/`page_meta`を参照する）で読み込み、`buildDedupeCapObservation`（`crawler/dedupe/build-dedupe-cap-observation.ts`）で変換して、コンストラクタの`preloadedDedupeObservations`に渡す。コンストラクタは`DedupeCapTracker#observe`を1件ずつ呼び出す。再計算しないと、カウンタが0から始まり、失敗しやすいページが`--retry-failed`で初めて成功したときに、同じURL形状のリンクが一度に増えてしまう。
   - **カウンタの値は保存しない**。`alias_of_id`/`dedupe_cap_event_id`と同じように、アーカイブのデータから再計算する。スキーマを変えずに済み、Ctrl+Cで中断しても問題がない。
   - 再計算してしきい値を超えたときの`dedupeCap`イベントは、`Crawler#start()`の先頭で発行する。コンストラクタの時点では、`CrawlerOrchestrator.crawling()`がまだイベントを受け取れないためである。このイベントは、履歴の行、対象ページの記録、`rejected_count`のために使用する。キューへの追加は、イベントを待たずに、コンストラクタの時点から停止する。
   - **既知の制限**：次の2つの場合は、再計算した値がクロール中の値と異なることがある。どちらも実際より少なく集計するだけで、誤って抑制を開始することはない（詳しくは`build-dedupe-cap-observation.ts`のJSDoc）。
     - `og:url`を相対URLで書いているページ。`page_meta.og_url_id`は、絶対URLに変換した値しか保存していない。
     - URLに`#fragment`があるページ。`url_refs.url`はフラグメントを保存していない。
   - `content_items.is_metadata_only`（Issue #369）は、再計算せずに保存する例外である。クロール中に`processAnchors`がその場で決定する値で、アーカイブのほかのデータからは算出できない。`source='inventory-seed'`の行（URL形状が検出済みでも）と、まだ検出していないURL形状の行は、再開したときにキューに入る。値が失われていると、メタデータだけを取得するはずのURLについて、ページ全体をスクレイプしてしまう（「不変条件と禁止事項」の「`content_items.is_metadata_only`は、中断したクロールを再開するためだけの列である」を参照）。
6. inventoryで指定したURLは抑制の対象にしない。人が明示して指定したURLだからである。`Crawler#resume()`→`LinkList#resume()`でキューに入るので、キューに追加する前の確認を通らない。`get-crawling-state.ts`で`source='inventory-seed'`の行を除外しないのも、同じ理由である。
7. CLIのフラグ：`cli/src/commands/crawl-def.ts`（`--dedupe-cap`/`--dedupe-map-cap`）で定義し、`cli/src/crawl/map-flags-to-crawl-config.ts`で変換する。
   - `flags.dedupeCap || null`で、`0`を`null`に変換する。`--no-dedupe-cap`を指定すると、yargs-parserが`dedupeCap: 0`にするためである（`undefined`にはならない）。変換しないと、`DedupeCapTracker#computeEffectiveThreshold`がしきい値を1以上に補正するので、無効になるどころか、最初の1件で抑制を開始してしまう。
   - **`cli/src/commands/pipeline-def.ts`にも同じフラグの定義がある**ので、`default: 10`を両方でそろえる。`pipeline`は`startCrawl`を使用するので、`0`から`null`への変換は共通である。しかし、`default`はそれぞれの定義にあるので、そろえないと`pipeline`でだけ無効になる。
8. クロールの後に、重複と抑制の結果を調べるクエリ
   - `query/src/list-duplicate-body-clusters.ts`：`body_hash`が同じページをグループ化する。既存のCLIとMCPの出力の形式を変えないように、`findDuplicateBodies`とは別の関数にしてある。
   - `query/src/list-dedupe-cap-events.ts`：履歴を返す（`list-network-outages.ts`と同じ形式）。
9. CLIのサブコマンドは`duplicate-clusters`/`dedupe-cap-events`（`map-flags-to-query-options.ts`/`dispatch-query.ts`）、MCPツールは`find_duplicate_clusters`/`list_dedupe_cap_events`である。
10. viewerの「クロール抑制」の画面（`/crawl-suppression`。Issue #271）
    - `dedupe_cap_events`を人が見るための画面である。データは`register-dedupe-cap-events-route.ts`（キャッシュしない）と`web/api/use-dedupe-cap-events.ts`で取得する。
    - イベントごとに、URL形状、検出した日時、記録済みのページの数（`/pages?dedupeCapEventId=`へのリンク。0件ならリンクにしない）、除外したリンクの数（`rejected_count`が`null`なら「不明」）、サンプルのURL（`sample_url_archived`ならページの詳細へのリンク）を表示する。抑制を開始したときのしきい値、同じ内容のページの数、`body_hash`は、「技術的な詳細」を開いたときにだけ表示する。
    - `body_hash`が同じページの一覧（`listDuplicateBodyClusters`）は、意図してこの画面に表示しない。クロール抑制では検出できない重複を調べるためのもので、クエリのAPI、CLI、MCPだけで使える。
11. **対象ページの記録**（列の説明は「アーカイブ（DBスキーマの概要）」の`content_items.dedupe_cap_event_id`を参照）
    - 列の追加：`archive/src/migrate-content-items-dedupe-cap-event-id.ts`。`db-ops/lifecycle/init.ts`が、`migrateContentItemsAliasOfId`の直後に実行する。
    - 値の計算：`query/src/viewer-read-model/backfill-dedupe-cap-event-id.ts`。毎回、全件を再計算する。`build-viewer-read-model.ts`が`backfillAliasOfId`の直後に実行し、`viewer-build`でも必ず実行する。URL形状はqueryが`@nitpicker/archive/url-pattern/compute-shape-key`をimportして計算する。
    - 列の有無の確認：`query/src/has-dedupe-cap-event-id-column.ts`。列がないアーカイブでは、対象のページがないものとして値を返す（`page-templates-join.ts`と同じ方法）。
    - read model：`viewer_pages.is_dedupe_capped`。`apply-viewer-pages-filters.ts`で絞り込む。
    - 返す値：`ListPagesOptions`/`ListViewerPagesOptions`/`PageListItem`/`PageDetail`の`isDedupeCapped`と、`PageDetail.dedupeCapShapeKey`。`PageListItem`には、`is-dedupe-capped-select-column.ts`を使用して、`listPages`/`listPagesByTechnology`/`listPagesByJsonLdType`/`joinViewerPageIdsToListItems`のすべてで追加する。viewerの表では、絞り込みに使用する項目が列として必要なためである。
    - 使用箇所：query CLIの`pages --isDedupeCapped`、MCPの`list_pages`/`get_page_detail`、viewerのページの一覧（絞り込みと列）、ページの詳細。
12. **`dedupeCapEventId`による絞り込み**（Issue #271）：「クロール抑制」の画面で、記録済みのページへのリンクに使用する。
    - `isDedupeCapped`は、どのURL形状かを区別しない真偽値である。`dedupeCapEventId`は、`dedupe_cap_events.id`を1つ指定して、そのイベントのページだけに絞り込む。1つのイベントへのリンクに使用するので、複数の値は指定できない。
    - 指定できる箇所：`ListPagesOptions.dedupeCapEventId`（列がなければ0件を返す）、`ListViewerPagesOptions.dedupeCapEventId`（`viewer_pages.dedupe_cap_event_id`。`is_dedupe_capped`と同じ理由でインデックスは作成しない）、CLIの`pages --dedupeCapEventId`、MCPの`list_pages`の`dedupeCapEventId`、viewerの`/api/pages?dedupeCapEventId=`（fast pathとlive pathの両方）。
    - viewerのページの一覧は、絞り込んでいることを、URL形状とともに画面の上部に表示する（`useDedupeCapEvents`でIDからURL形状を取得する）。
    - `listDedupeCapEvents`は、イベントごとに`captured_page_count`（`content_items.dedupe_cap_event_id`の件数。列がなければ`0`）と`sample_url_archived`（`sample_url`が取得済みのページとして保存されているか）も返す。
    - ページの詳細からは、`PageDetail.dedupeCapEventId`を使用して、「クロール抑制」の画面（`/crawl-suppression#event-<id>`）に戻れる。値は`dedupe-cap-event-id-select-column.ts`で取得する。

### 技術スタック検出機能の変更

Astro/Next.js/Vue/Nuxt/Svelte/SvelteKit/Remix/Gatsby/Angularなど、ページで使用されている技術を検出し、確信度とともに表示する機能である。クロールのたびに必ず実行する。Wappalyzerの検出結果と、HTMLの特徴（構造シグナル）から検出した結果を1つの確信度に統合する。

1. 構造シグナルの定義：`core/crates/nitpicker_tech_detect/src/definitions.rs`
   - フレームワーク、シグナルの種類（signalType）、正規表現、重み（weight）の組を並べた、固定の配列である。`js-license-comment`の定義は、HTMLだけでなく、JSスキャンで読み込むJSファイルにも使用する。
   - 正規表現は、JavaScriptの`u`フラグなしの動作を、`(?-u)`のバイト正規表現で再現する。JavaScriptの`\s`だけは、ASCII以外の空白（U+00A0・U+FEFFなど）を明示して並べる。
   - 定義ごとに、一致した箇所に必ず含まれる文字列（`required_literal`）を決めてある。まず、大文字と小文字を区別しないAho-CorasickでHTMLを1回走査し、その文字列が見つかった定義だけ、正規表現で最初の一致を検索する。この方法は、正規表現を1つずつ実行するより約2倍速い（実測）。`RegexSet`では、1つずつ実行するのと速さが変わらなかった。文字列が必ず含まれることは、goldenの入力を使用したテストで検証する。
   - 根拠の文字列（evidence）は、UTF-16で200単位までに切り詰める（`truncate_evidence.rs`）。
   - 移植元のJavaScriptの正規表現は、`archive/src/meta/technologies/structural-signal-definitions.ts`に残してある。Rustの出力と比較するためのもので、ビルドには含めない。出力が変わる変更をするときは、このファイルも変える。golden（`core/crates/nitpicker_tech_detect/tests/fixtures/technology-signals-golden.json`）は、`core/scripts/generate-technology-signals-golden.mjs`がこのファイルから生成する。出力が一致することは`match-structural-technology-signals.parity.spec.ts`で検証する。
   - TypeScriptの`technology-signal-definitions.ts`には、generatorの前方一致、Wappalyzerの名前との対応、確信度の定数がある。`types.ts`は、この機能の中だけで使用する型（`TechnologySignalPartial`/`PageTechnologyPartial`など）である。
2. 検出（`archive/src/meta/technologies/`）
   - `match-structural-technology-signals.ts`：HTMLをUTF-8でcoreの`matchStructuralTechnologySignals`に渡し、generatorの前方一致の結果を追加する。
   - `normalize-wappalyzer-entries.ts`：beholderの`TagsMeta.entries`を、`wappalyzer`のシグナルに変換する。
   - `combine-technology-confidence.ts`：複数のシグナルを、noisy-ORで1つの確信度に統合する。確信度の計算はこのファイルだけに実装する。
   - `extract-technologies-for-archive.ts`：上の3つを順に呼び出す。
   - `archive/src/meta/extract-tags-for-archive.ts`は、0.10系に移行するスクリプト（`scripts/migrate-to-0.10.mjs`）が使用するので、削除しない。
3. 保存：`archive/src/create-adjunct-tables.ts`（`technology_signals`/`page_technologies`/`technology_js_scan_cache`のDDL）と`db-ops/pages/write/insert-technologies.ts`（Scoped-Replace）。`update-page.ts`から呼び出す。
   - 変える前に、「アーカイブ（DBスキーマの概要）」の説明と、「不変条件と禁止事項」の「`technology_signals`と`page_technologies`は、必ず同じトランザクションで両方を更新する」を読む。
4. 古いアーカイブの`page_tags`の変換（変換の処理は、どちらも`convertLegacyPageTagsToInserts`を使用する）
   - `migrate-page-tags-to-page-technologies.ts`：0.13以降の形式で`page_tags`が残っているアーカイブを開いたときに変換する。
   - `retarget-legacy-fk-tables.ts`：0.10から0.13に移行する処理の中で変換する。
5. JSスキャン（先に、「不変条件と禁止事項」のJSスキャンの2つの項目を読む）
   - `crawler/src/crawler/scan-js-resource-for-license-comment.ts`：1つのファイルの先頭だけをGETで取得する。照合には、archiveの`match-js-license-comment-signal.ts`を通して、coreの`matchJsLicenseCommentSignal`を使用する。
   - `crawler/src/crawler/scan-js-resources-for-technology-signals.ts`：未スキャンの内部のJSファイルを`resource_items`から検索し、同時に実行する数を制限してスキャンする。一致したら、`resource_ref_edges`でそのファイルを読み込んでいるページを検索し、`technology_signals`/`page_technologies`を更新する。
   - `cli/src/crawl/scan-js-resources-quietly.ts`：例外を投げずに実行する。クロールの完了時の処理（`run-post-crawl-task-list.ts`）で最初に呼び出す。
   - `cli/src/commands/crawl-def.ts`で定義した`--skip-technology-js-scan`フラグで省略できる。
6. 読み取り
   - `query/src/get-technology-inventory.ts`（live path）と`get-viewer-technology-inventory.ts`（`viewer_technology_summary`を参照するfast path）：サイト全体の技術の一覧。`get-technology-inventory-fast-path.ts`が、どちらを使用するかを決定する（`getSummaryFastPath`と同じ方法）。
   - `count-pages-by-technology.ts`/`list-pages-by-technology.ts`：その技術を使用するページの件数と一覧。`minConfidence`/`signalType`で絞り込める。
   - `get-page-technologies.ts`：1ページで検出した技術と、シグナルの明細を返す。
   - `get-page-detail.ts`：`technologies`フィールド（`PageTechnologySummaryDto[]`）で返す。
7. read model
   - `viewer_technology_summary`：サイト全体の集計。`technology-summary-accumulator.ts`で作成し、`get-viewer-technology-inventory.ts`で読み取る。
   - `viewer_technology_directory_stats`：ディレクトリと技術の組ごとの集計（`technology-directory-stats-accumulator.ts`）。**このテーブルを参照する処理はない**。viewerが、技術ごとのディレクトリの内訳を表示しなくなったためである。テーブルを削除するには`VIEWER_READ_MODEL_SCHEMA_VERSION`を上げる必要があり、既存のすべてのアーカイブで`viewer-build`が必要になる。そのため、別の理由でバージョンを上げるときに、一緒に削除する。
   - ページの一覧を技術で絞り込むための列は、`viewer_pages`にはない。`/api/pages?technology=`は、fast path（`apply-viewer-pages-filters.ts`）でもlive path（`list-pages.ts`）でも、`page_technologies`から`page_id IN (subquery)`で絞り込む（`templateKey`と同じ方法で、スキーマのバージョンを上げなくてよい）。
8. viewerの表示
   - `/technologies`の画面（`register-technologies-route.ts`、`technologies-view.tsx`）：技術ごとに、ページ数と確信度の平均を表示する。技術名は、その技術で絞り込んだページの一覧へのリンクである。技術専用のページの一覧やAPIはない。
   - ページの詳細の「技術スタック」の欄（`register-page-technologies-route.ts`、`technology-star-chart.tsx`）：確信度が高い順に表示し、開くとシグナルを表示する。
   - サマリーの画面の「技術スタック」の欄：`get-summary.ts`の`technologyDistribution`を使用する。
9. MCPツールは`get_technology_inventory`/`count_pages_by_technology`/`list_pages_by_technology`/`get_page_technologies`、CLIの`query`のサブコマンドは`technology-inventory`/`count-pages-by-technology`/`pages-by-technology`/`page-technologies`である。

### Web Component（カスタム要素）検出機能の変更

メインコンテンツの中にあるカスタム要素を検出する機能である。タグ名にハイフンを含む要素のうち、Custom Elementsの仕様で予約されているSVG/MathMLの8つの要素（`annotation-xml`など）を除いたものを対象にする。beholderが検出する8種類（見出し、画像、表、ボタンなど）と同じ扱いで、ページごとの件数と明細を保存する。

1. 検出（beholderは変更しない）
   - `crawler/src/crawler/collect-custom-elements.ts`：ブラウザの中で実行し、DOMを走査する。関数の外の変数を参照できないので、メインコンテンツを検出するセレクタの配列は、beholderと同じものをこの関数の中にも書いてある。同じ要素を選択することはテストで検証する。
   - `capture-custom-elements.ts`：`page.evaluate`を呼び出す。失敗したときは、例外を投げずに`undefined`を返す。
2. 呼び出し：`crawler/src/crawler/crawler.ts`が、`captureImageDomPaths`と同時に実行する。
3. 保存：`page_meta.main_content_custom_element_count`（「アーカイブ（DBスキーマの概要）」を参照）と、`page_main_content_custom_elements`テーブル（ほかの8種類と同じく、外部キーの列名は`pageId`）
   - 既存のアーカイブには、`migrate-page-meta-custom-element-count.ts`で列を追加する。`migrate-main-contents-columns.ts`には追加しない。このマイグレーションは`main_content_word_count`列があれば何もせずに終了するので、カスタム要素の件数の列だけがないアーカイブには、列が追加されない。
4. ほかの8種類の項目を変えるときは、次のすべてでカスタム要素も同じように変える。
   - `query/src/types.ts`、`get-page-detail.ts`、`get-page-main-contents.ts`、`list-pages.ts`、`map-page-row-to-list-item.ts`、`list-viewer-pages.ts`、`viewer-pages-cursor/`、viewerのread modelの2つのファイル（`build-viewer-read-model.ts`、`create-viewer-read-model-tables.ts`）
   - `viewer/web/routes/pages-view.tsx`、`page-detail-view.tsx`（明細の一覧）
   - `mcp-server/src/tool-definitions.ts`
   - `report-google-sheets/src/data/create-page-list.ts`（列を加えると、後ろの列の番号もすべて変わる）

### viewerの画面とAPIの追加

1. サーバー：`viewer/src/routes/register-*-route.ts`でルートを1つ作り、`viewer/src/create-app.ts`で登録する。1つのルートが、queryの1つの関数を呼び出す。
2. データの取得：`query/src/*.ts`に関数を追加する。viewerのサーバーには、データを取得する処理を書かない。
3. 画面（`viewer/web/`）
   - `routes/*.tsx`：画面の本体を書く。
   - `i18n/translations.ts`：表示する文字列。`en`と`ja`の両方に追加する。
   - ボタン：Invoker Commandsで動かす（「不変条件と禁止事項」の「viewerの`<button>`は`onClick`を使わず、Invoker Commands（`command`/`commandfor`）で動かす」を参照）。イベントを受け取る要素には`hooks/use-command-target.ts`を使う。型は、`react-invoker-commands.d.ts`と、`types.ts`の`CommandHandlers`にある。
   - 表：`components/data-table.tsx`が、設定に応じて`PagedTable`（ページ送り）か`VirtualTable`（仮想スクロール）を表示する。件数に上限があり、どちらも要らない表では、`table.plain-table`を`.plain-table-scroll`で囲む（`styles.css`の「Plain table」の節を参照）。クラスを付けない`<table>`には、スタイルが当たらない。
4. キャッシュ：必要なら、`viewer/src/*-cache.ts`を作って`promise-lru.ts`を使う。stub modeでは使わない。クロール中はデータが増え続けるのに、最初の結果を返し続けてしまうためである。
5. **関数や型を使用している箇所を探すときは、`src/`だけでなく`web/`も検索する**。
6. URLの表示：新しい列や一覧に、URLを`{url}`だけで表示しない。
   - viewerの中に対応する画面があるURLは、`AppLink`で表示する。
   - 今の画面のクエリだけを変えるリンクは、`web/hooks/apply-filter-updates.ts`の`applyFilterUpdates`で`search`を作る。こうすると、クエリは、ボタンなどで絞り込むとき（`updateMany`）と同じ規則で変わる。表のセルのように、今のクエリを引数で渡さずに読みたいときは、`web/components/filter-link.tsx`の`FilterLink`を使う。
   - viewerの中に対応する画面がないURL（リソース、画像、canonical、リンク元など）は、`viewer/web/components/external-url.tsx`の`ExternalUrl`で表示する。`http(s)`のURLは、新しいウィンドウで開くリンクとアイコンになり、それ以外は文字列のまま表示する。静的HTMLレポート（`html-report-document.tsx`）でも、同じコンポーネントを使用する。

### viewerのUIコンポーネントの改善（データの取得を変えない場合）

データの取得（react-queryのhooks、APIの応答）を変えないUIだけの改善は、Storybook（`.storybook/`、`web/components/*.stories.tsx`）で、対象のコンポーネントだけを表示して確かめる。`yarn workspace @nitpicker/viewer storybook`で起動する。

- `AppLink`/`FilterLink`や`useUrlFilter`を使用するコンポーネントのstoriesは、`MemoryRouter`のdecoratorで囲む。Routerがないと、描画するときにエラーになる。
- データの取得も変えるときは、「viewerの画面とAPIの追加」を参照。

### viewerのread modelの変更

先に、「不変条件と禁止事項」の「viewerのread model」の節を読む。

1. テーブルとインデックスの定義：`query/src/viewer-read-model/create-viewer-read-model-tables.ts`と`create-viewer-read-model-indexes.ts`
2. 作成：`query/src/viewer-read-model/build-viewer-read-model.ts`が、全体の処理を順に実行する。
   - 各テーブルの行は`compute-*-rows.ts`で生成する。大きなテーブルを分割して読み込む方法は、`compute-anchor-fact-rows.ts`を手本にする。
   - 実行にはワーカースレッド（`query/src/viewer-read-model/worker/`）を使用する。ほかのパッケージは、`build-viewer-read-model-in-worker.ts`か`run-viewer-read-model-backfills-in-worker.ts`を呼び出す。どちらも、`postMessage`のやり取りには`run-viewer-read-model-worker-task.ts`を使用する。
   - メモリの使い方は、`build-viewer-read-model.ts`の`buildViewerReadModel`のJSDocに書いてある。全件をメモリに保持するのは`sourceRows`だけにする。SQLを続けて実行するループを追加するときは、1周ごとに`archive/src/release-finished-statements.ts`をawaitする。PRAGMAの変更と復元は`archive/src/with-bulk-write-pragmas.ts`に任せる。
   - 作成の処理を変えたら、次の2つを確かめる（手順は`scripts/README.md`）。
     - 出力が変わっていないこと：`scripts/viewer-read-model-golden.mjs`で、実際のアーカイブの出力を比べる。比べる元のデータは変更する**前**の実装で作っておく。
     - 時間とメモリ：`scripts/bench-read-model-build.mjs`で計測する。ピークRSSの大半は、V8のヒープの外のメモリが占める。ヒープの値だけを見て「メモリが減った」と判断しない。
3. 読み取り：`query/src/list-viewer-*.ts`/`get-viewer-*.ts`と、カーソルのモジュール（共通の部分は`viewer-cursor-kit/`、機能ごとの部分は`viewer-*-cursor/`）
4. fast pathとlive pathの切り替え：`query/src/get-*-fast-path.ts`が、どちらを使用するかを決定する。viewerのルート（`viewer/src/routes/register-*-route.ts`）が、これを呼び出す。必ずlive pathを使用する条件は関数ごとに違う。
5. バージョン：`VIEWER_READ_MODEL_SCHEMA_VERSION`を上げる。
   - テーブルの形を変えたとき**だけでなく、保存する行や集計の方法を変えたときも上げる**。上げないと、`isViewerReadModelCurrent`が既存のread modelを使用できると判定するので、修正が既存のアーカイブに反映されない。
   - 古いread modelの扱いは機能ごとに違う。自動でlive pathに切り替わるとは限らない。「不変条件と禁止事項」の「live pathがない機能では、`hasViewerReadModel`ではなく`isViewerReadModelCurrent`で判定する」と「read modelが古いとき、viewerの一覧はlive pathを使用せず、`ReadModelUnavailable`を返す」を参照。

### Google Sheetsのシートの追加

1. シートの定義：`report-google-sheets/src/sheets/types.ts`の`CreateSheetSetting`に合わせて、`createHeaders`、`estimateRowCount`、`run(ctx)`を実装する。`updateSheet`は書式を設定するときだけ実装する。`requiresReadModel: true`にすると、`create-sheets.ts`が最初に`requireViewerReadModel`を呼び出し、read modelがないか古ければ例外を投げる。
2. データの取得：`@nitpicker/query`の`report-export/`（`streamAllContentItems`など、分割して読み込む関数）か、viewerのread modelを参照する関数（`listViewerPages`など）を使う。archiveの古い読み取りAPI（`ArchiveAccessor#getPages`など）とjsdomは使わない。
   - `data/create-page-list.ts`：read modelの計算済みの列をそのまま読み込む例。
   - `data/create-resources.ts`：重複を統合するとき、`viewer_resource_groups`に集計済みの行を`streamResourceGroups`で読み込むだけの例。集計は、read modelを作成するときに`compute-resource-group-rows.ts`が行う。
3. アーカイブを開く処理：`open-report-archive.ts`が、`@nitpicker/query`の`ArchiveManager`で読み取り専用の`accessor`を取得する。クロール中の作業ディレクトリ（stub）は、エラーにする。
4. 送信：`sheets/create-sheets.ts`が、`TaskList`で次の順に実行する。セル数の配分は`sheets/estimate-cell-budget.ts`が計算する（1つのスプレッドシートの上限は1,000万セル）。
   1. すべてのシートを作成し、見出しの行を書き込む。
   2. 行数を見積もり、上限を超えそうなら警告する。
   3. 優先順位の順に、1シートずつデータを送信する。
   4. 書式を設定する。
5. 優先順位：`report.ts`の`SHEET_PRIORITY_ORDER`に、シートの名前を追加する。順序は固定で、前のシートほど優先してセルを割り当てる。利用者が選んだ順序は影響しない。
6. 送信先のスプレッドシート：`--sheet`がDriveのフォルダのURLなら、`resolve-spreadsheet-url.ts`が、`@d-zero/google-sheets`の`createSpreadsheet`で新規に作成する。名前は、アーカイブのファイル名から`.nitpicker`を除いたものにする。
   - Driveのスコープ（`drive.file`）は、フォルダのURLのときだけ要求する（`report.ts`、`is-drive-folder-url.ts`）。既存のスプレッドシートを使う人に、キャッシュ済みの`token.json`での認可をやり直させないためである。
   - キャンセルやアーカイブのエラーで空のファイルが残らないように、シートを選んだ後、`createSheets`の直前に作成する。
   - `createSpreadsheet`は、再試行も、同じ名前のファイルの検索もしない。実行するたびに、新しいファイルが作成される。

### 静的HTMLレポートの変更

1. `report-html/src/report.ts`：アーカイブを開き、ページを選択して、HTMLファイルに書き込む。内部ページは10,000件までで、超えるときはディレクトリを指定して絞り込む（`resolve-page-selection.ts`、`resolve-directory-prefixes.ts`）。
2. `query/src/report-export/`：内部ページの件数と一覧、ページごとのリソースのファイル数を取得する。
3. `viewer/web/components/html-report-document.tsx`/`static-table.tsx`：表示するコンポーネント。データは取得しない。Storybookで確かめる。
4. `viewer/web/report-ui/render-html-report.tsx`：SSRで描画し、viewerのCSSと、テーマを切り替えるスクリプトを埋め込んで、1つのHTMLにする。
   - テーマを切り替えるボタン（`html-report-document.tsx`の`id`/`command="--toggle-theme"`/`commandfor`）と、スクリプトの`command`イベントのリスナーは、必ず両方を変える。片方だけを変えると、ビルドもlintも通るのに、ボタンが反応しなくなる。両方が対応していることは`render-html-report.spec.ts`で検証する。
5. `cli/src/commands/report-def.ts`/`report.ts`：`--sheet`と`--html`は同時に指定できない。レポートのパッケージは使用するときにだけimportする。

### URLリストで絞り込むレポート（`report --urls`/`query match-urls`）の変更

顧客から受け取ったURLのリスト（1行に1つ）に載っているページだけを、レポートに出力する機能である。静的HTML、Google Sheets、`query match-urls`のJSONの3つの出力で、同じ正規化の処理を使用する。同じ形式のリストを受け取る`crawl --recrawl`とは別の機能で、既存のアーカイブを参照するだけで、クロールはしない。

1. URLの正規化と検証（`query/src/`）
   - `normalize-archive-url.ts`：`ExURL.withoutHashAndAuth`の形に変換する。アーカイブの`disableQueries`の設定によって結果が変わるので、呼び出す側は`accessor.getConfig()`で設定を取得して渡す。
   - `report-export/resolve-page-list-url-filter.ts`：重複を除外し、URLとして解釈できない行を分離する。
   - `report-export/resolve-and-validate-page-list-url-filter.ts`：HTMLとGoogle Sheetsの両方で使用する。有効なURLが1件もなければ、例外を投げる。`applyEqualityOrInFilter`は空の配列を「絞り込まない」と扱うので、そのまま渡すと、すべてのページを出力してしまう。
2. ページの一覧の絞り込み：`report-export/apply-page-list-row-filters.ts`の`PageListRowFilterOptions.urls`。`directories`も指定したときは、両方に一致する行だけを抽出する。`streamPageListRows`と`countPageListRows`が同じ関数を使用するので、件数と一覧は一致する。
3. Google Sheets：絞り込めるシートは、`report-google-sheets/src/report.ts`の`URL_FILTERABLE_SHEETS`にある3つ（Page List、Links、Images）だけである。どれも、それぞれの行が1つのページだけに対応する。
   - 3つの`data/create-*.ts`は、`(options?: { urls? }) => CreateSheet`の形の関数で（`createResources({ dedupe })`と同じ形）、`estimateRowCount`と`run`に同じ`urls`を渡す。
   - LinksとImagesは、`content_items`/`url_refs`を直接JOINして`applyEqualityOrInFilter`で絞り込む関数（`query/src/report-export/stream-all-content-items.ts`などの`StreamAll*Options.urls`）を使用する。Imagesは、画像の`src`ではなく、画像があるページのURL（`page_ur.url`）で絞り込む。
4. 静的HTML：`report-html/src/resolve-page-selection.ts`が、出力するページを決定して、`collect-html-report-pages.ts`の`CollectHtmlReportPagesOptions.urls`に渡す。
   - `--urls`を指定したときは、ディレクトリを対話で選ぶ処理（`resolveDirectoryPrefixes`）を実行しない。`--html-dirs`も指定されていれば、`directories`として追加するだけである。
   - 10,000件の上限はどちらの場合にも適用する。値は`page-report-limit.ts`の`PAGE_REPORT_LIMIT`だけに定義し、別の定数を作らない。
5. 見つからなかったURLの報告：`report-export/warn-unmatched-page-list-urls.ts`を、HTMLとGoogle Sheetsの`report()`が、レポートを作成した後に呼び出す。件数を警告するだけで、レポートに空の行は追加しない。
   - 見つかったかどうかは、ページの一覧の行だけで判定する（`find-unmatched-page-list-urls.ts`）。PDFや外部のURLのように、アーカイブにはあってもページの一覧に載らないURLも、見つからなかったURLとして集計する。
6. `query match-urls`：`query/src/match-url-list.ts`は、`viewer_pages`を使用せず、`content_items`/`url_refs`を直接JOINする。外部のURL、HTML以外のファイル、スキップしたページも含めて、「アーカイブにあるか」を答えるためである。read modelがないアーカイブでも動作する。
   - `redirect_dest_id`には最終的な宛先が保存されているので、`LEFT JOIN`は1回で足りる。`alias_of_id`はたどらない。「このURLの行があるか」を答える機能で、代表のページを取得する機能ではない。
   - `isTarget`は、クロールの対象としてスクレイプした行かどうか（`is_target`）を表す。`found: true`でも`isTarget: false`になる内部の行には、リダイレクト元、スキップしたページ、メタデータだけを取得した行、`--inventory`で登録しただけの行、リンクを検出しただけの行がある。このうち、ページの一覧や`report --urls`に載るのは、リダイレクト元だけである。CLIの`summary.foundNotTarget`は、`query/src/count-found-not-target.ts`（サブパスexport`@nitpicker/query/count-found-not-target`）で集計する。
   - 集計する条件と理由は、`count-found-not-target.ts`のJSDocに書いてある。`query/src/apply-page-list-universe.ts`の`is_target`と`redirect_dest_id`の条件を変えたら、ここも変える。
   - CLI：`cli/src/commands/query-def.ts`（`match-urls`サブコマンドと`urls`フラグ）→`map-flags-to-query-options.ts`→`dispatch-query.ts`。`dispatch-query.ts`は、`readUrlListFile`と`matchUrlList`を呼び出し、`{results, invalidLines, summary}`のJSONを標準出力に出力する。
7. URLのリストの読み込み：`cli/src/read-url-list-file.ts`だけで行う（`crawl --recrawl`/`crawl --inventory`でも使用する）。
   - `@d-zero/readtext`に依存するのはcliだけにする。
   - `report`の`--urls`は、`cli/src/commands/report.ts`が読み込む。解釈できない行を警告し、有効な行がなければエラーで終了する。レポートのパッケージには、正規化していない文字列の配列を渡す。正規化に必要な`disableQueries`の設定は、アーカイブを開かないと取得できないためである。

### HTMLのセレクタ検索（`query match-selector`）の変更

保存したHTMLの中に、CSSセレクタに一致する要素が1つでもあるページを返す。設計の理由は「不変条件と禁止事項」の「`match-selector`はHTMLパーサーを使用しない…」を参照。MCPツールの`match_selector`も同じ`matchSelector`を呼び出すので、結果はCLIと同じになる。

1. セレクタの検証と、判定の計画（`SelectorPlan`）の作成（`query/src/match-selector/`）
   - `compile-selector.ts`：`css-what`でセレクタを解析し、HTMLを先頭から走査しながら判定できるものだけを受け付ける。対応していないセレクタは、`unsupported-selector-error.ts`のエラーにする。エラーには対応するセレクタの一覧（`supported-selector-grammar.ts`）が付く。ペアになっていないサロゲートを含むセレクタも、エラーにする。
   - `plan-selector-match.ts`：カンマで区切ったセレクタごとに、開始タグ1つで判定できるか（`is-decidable-from-one-start-tag.ts`）と、プリフィルターに使用する文字列を決定し、`archive/src/html-snapshot/types.ts`の`SelectorPlan`に変換する。
2. プリフィルター：使用する文字列は、`derive-prefilter-literals.ts`が決定する。HTMLに含まれるかはcoreの`passes_ordered_prefilter.rs`が判定する。
3. 判定（`core/crates/nitpicker_html_scan/src/`）
   - `tag_tokenizer.rs`：開始タグと終了タグを抽出する。コメントとraw textはスキップする。
   - `start_tag_attributes.rs`：開始タグの属性と、タグの終わりを解析する。
   - `run_direct_match.rs`：開始タグだけで決まるセレクタを判定する。
   - `run_selector_state_machine.rs`：結合子や`:nth-*`があるセレクタなど、開始タグだけでは決まらないものを、開いている要素のスタックを使用して判定する（ビットセットによるNFA）。`template`の子孫はスキップする。一致した時点で終了する。
   - `matches_compound.rs`/`matches_attribute_test.rs`/`matches_nth.rs`：1つの要素が条件に一致するかを判定する。
   - `html_matches_selector.rs`：上の処理を順に実行する。
   - `scan_snapshots.rs`：複数のHTMLを並列に展開して判定する。1件の展開は`decode_zstd_snapshot.rs`が行い、読み出しながら、サイズの上限と中止の指示を確認する。
4. ネイティブの呼び出し
   - `core/crates/nitpicker_napi/src/match_selector.rs`：`executor`に渡して非同期で実行し、promiseを返す。
   - `core/src/match-selector-snapshots.ts`/`match-selector-html.ts`：`to-native-selector-plan.ts`が、計画の中の`null`を除去する。`signal`は`core/src/run-with-signal.ts`が`NativeCancelToken`に渡す。
   - `archive/src/html-snapshot/match-selector-snapshots.ts`/`match-selector-html.ts`：queryから呼び出すための、archiveのラッパーである。
5. 全体の処理：`match-selector.ts`が、`html-snapshot-scan/scan-html-snapshots.ts`に`judgeBatch`を渡す。HTMLを読み込む処理と、一致したHTMLをページに対応付ける処理は、`search-html`と共有する。セレクタの検証はDBを使用する前に行う。
   - `signal`は、`scan-html-snapshots.ts`と、`judgeBatch`の中の`matchSelectorSnapshots`の両方に渡す。`scan-html-snapshots.ts`は500件ごとに中止の指示を確認する。中止するときは、先に開始していた読み込みの完了を待機してから、promiseをrejectする。
6. CLI：`cli/src/query/types.ts`→`cli/src/commands/query-def.ts`（`match-selector`サブコマンドと`selector`フラグ。`urlPattern`/`directory`は`search-html`と共通）→`map-flags-to-query-options.ts`→`dispatch-query.ts`（`onProgress`を渡す）→`commands/query.ts`
   - `commands/query.ts`は、アーカイブを開く前に`compileSelector`でセレクタを検証する。検索中は、`search-html`と同じ`Lanes`で進捗を表示する。
   - `UnsupportedSelectorError`は、`formatCliError`で表示し、終了コード1で終了する。
7. MCP：`mcp-server/src/tool-definitions.ts`（`match_selector`）→`mcp-server/src/mcp-server.ts`の`switch`
   - `match_selector`の説明には、`SUPPORTED_SELECTOR_GRAMMAR`を連結して、対応するセレクタの一覧を載せる（別に書き写さない）。`search_html`の説明には、構造で検索するときは`match_selector`を使用するように書いてある。
   - `selector`は`requireString`で検証する。`urlPattern`/`directory`/`limit`/`offset`は、1つずつ取り出して渡す。
   - `UnsupportedSelectorError`は、共通の`errorResult`が`isError`で返す。空の`directory`は、CLIと違ってアーカイブを開いた後に、queryの`TypeError`として`errorResult`が返す。
   - `onProgress`は渡さない（`search_html`も同じ）。

テストは次のファイルにある。

| 検証する内容                                                                                   | ファイル                                                                                                                                                                                                           |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 判定が正しいこと（直列化する前のDOMの`querySelector`と比較する。ランダムに生成した入力を含む） | `html-matches-selector.oracle.spec.ts`                                                                                                                                                                             |
| 誤りやすい入力                                                                                 | `html-matches-selector.spec.ts`、`html-matches-selector.serialized-output.spec.ts`（`match-selector/test-helpers/match-html.ts`と、必ずスタックで判定させる`match-html-with-tokenizer.ts`を使用する）              |
| Rustの各処理                                                                                   | `nitpicker_html_scan`の各ファイルの`#[cfg(test)]`                                                                                                                                                                  |
| DBを使用する処理                                                                               | `match-selector.spec.ts`                                                                                                                                                                                           |
| 複数回に分けて読み込む処理                                                                     | `html-snapshot-scan/scan-html-snapshots.batch.spec.ts`/`resolve-page-urls.spec.ts`（1回に読み込む件数と渡す量を、`vi.mock`で小さくする。データは`test-helpers/create-html-selector-fixture-archive.ts`で作成する） |
| CLI                                                                                            | `test-server/src/__tests__/e2e/query.e2e.ts`                                                                                                                                                                       |
| 速度                                                                                           | `scripts/bench-match-selector.mjs`（アーカイブだけを渡すと、判定の段階ごとに比較する。`--case`か`--json`を付けると、Rustに置き換える前後を比較するケースを実行する）                                               |
| 配布するバイナリで、zstdの展開と判定が動作すること                                             | `core/scripts/verify-prebuilt.mjs`                                                                                                                                                                                 |

### HTMLの文字列検索（`query search-html`）の変更

保存したHTMLのソースを文字列か正規表現で検索し、ページごとに`matchCount`とスニペットを返す。HTMLを読み込む処理は`match-selector`と共有し、判定の処理だけが違う。MCPツールの`search_html`も、同じ`searchHtml`を呼び出す。

1. パターンの解釈（`query/src/compile-search-pattern.ts`）
   - `literal: true`（CLIの`--literal`、MCPの`literal`）なら、全体を文字列として検索する。
   - そうでなければ、`/source/flags`の形（flagsは、`d`・`g`・`i`・`m`・`s`・`u`・`v`・`y`だけの並び）を正規表現とし、それ以外は文字列とする。
   - flagsは、`i`・`m`・`s`だけが動作に影響する。`g`と`u`は常に有効で、`d`・`v`・`y`は`SyntaxError`にする。
   - ネイティブアドオンでコンパイルできるかを確認する。構文の誤り、対応していない構文（後方参照、先読み、後読み）、大きすぎるパターンは`SyntaxError`、空文字列に一致するパターンは`Error`にする。
   - CLIでは、`commands/query.ts`（アーカイブを開く前）と`query/map-flags-to-query-options.ts`が呼び出す。どちらも`query/compile-pattern-flag.ts`を通すので、エラーの文言（`Invalid --pattern value: …`）が同じになる。
   - `@nitpicker/query/compile-search-pattern`から直接importする。既存のテストが`@nitpicker/query`を`vi.mock`で置き換えていて、`@nitpicker/query`からimportすると、そのテストが動作しなくなるためである。
2. 判定（`core/crates/nitpicker_html_scan/src/`）
   - `search_pattern.rs`：パターンを`Regex`にコンパイルする。Unicodeモードを使用する（保存する値を計算するパターンでは、逆に`(?-u)`を使用する）。
   - `search_html.rs`：重ならない一致を`find_iter`で集計し、最初の一致からスニペットを生成する。
   - `build_snippet.rs`：HTML全体で連続する空白を1つにまとめてから、文字数で切り出す。空白には、JavaScriptの`\s`と同じ文字を使用する（Rustの`is_whitespace`とは、U+0085とU+FEFFの扱いが違う）。文字数はUnicodeスカラー値の数とする。
   - 複数のHTMLを並列に展開する処理は、`scan_snapshots.rs`の`judge_snapshots`を`match-selector`と共有する。
3. ネイティブの呼び出し
   - `core/crates/nitpicker_napi/src/search_html.rs`には3つの関数がある。`snapshot_codecs.rs`と`slice_by_offsets.rs`は、`match_selector.rs`と共有する。
     - `validateSearchPattern`：パターンを検証する。
     - `searchHtmlDocument`：1件のHTMLを同期で検索する（テスト用）。
     - `searchHtmlSnapshots`：複数のHTMLを、`executor`に渡して非同期で検索し、promiseを返す。`bodies`は、JavaScriptのバッファをコピーせずに参照するので、呼び出す側は、promiseが完了するまで書き換えない。最後にコンパイルしたパターンを1件だけ保持し、次の呼び出しでも使用する。
   - `core/src/validate-search-pattern.ts`/`search-html-document.ts`/`search-html-snapshots.ts`：渡すデータは、`pack-stored-snapshots.ts`でまとめる（`match-selector-snapshots.ts`と共有）。
   - `archive/src/html-snapshot/`：同じ名前のファイルから、coreの関数を呼び出す。型はcoreと同じものを別に定義している。
4. 全体の処理：`search-html.ts`が、`html-snapshot-scan/scan-html-snapshots.ts`に`judgeBatch`を渡す。
   - パターンの検証はDBを使用する前に行う。`snippetLength`は、`u32`の範囲の0以上の整数とする。
   - `signal`は、`match-selector`と同じように、`scan-html-snapshots.ts`と`searchHtmlSnapshots`の両方に渡す。
   - CLIとMCPの追加のしかたは、`match-selector`と同じである。仕様の要約を、`query-def.ts`の`pattern`の説明と、`mcp-server/src/tool-definitions.ts`の`search_html`に書いてある。
5. 仕様：`cli/docs/query.md`の「パターンの仕様」で定義する。仕様を変えるときは、`cli/docs/query.md`、`--help`、MCPの説明、`core/src/search-html-document.spec.ts`（仕様の表がある）をまとめて直す。要点は次のとおりである。
   - 構文はRustの`regex`と同じである。
   - 一致はUnicodeスカラー値を単位に判定する。`\d`・`\w`・`\s`・`\b`は、Unicodeの定義に従う。
   - `.`は、`\r`と`\n`に一致しない。`m`の行末は、`\n`・`\r`・`\r\n`とする（CRLFモード）。
   - `matchCount`は重ならない一致の数である。
   - スニペットの長さは、文字（Unicodeスカラー値）の数で指定する。

テストは次のファイルにある。

| 検証する内容                                           | ファイル                                                                                       |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| 仕様の表                                               | `core/src/search-html-document.spec.ts`                                                        |
| 複数のHTMLの検索                                       | `search-html-snapshots.spec.ts`                                                                |
| パターンの解釈                                         | `query/src/compile-search-pattern.spec.ts`                                                     |
| DBを使用する処理                                       | `search-html.spec.ts`、`search-html.contract.spec.ts`                                          |
| Rustの各処理                                           | `nitpicker_html_scan`の`search_pattern.rs`/`search_html.rs`/`build_snippet.rs`の`#[cfg(test)]` |
| CLIがアーカイブを開く前に検証すること                  | `cli/src/commands/query.search-pattern.spec.ts`                                                |
| CLI                                                    | `test-server/src/__tests__/e2e/query.e2e.ts`                                                   |
| 速度                                                   | `scripts/bench-search-html.mjs`                                                                |
| 配布するバイナリで、正規表現とzstdの展開が動作すること | `core/scripts/verify-prebuilt.mjs`                                                             |

### DBスキーマの変更

1. テーブルの定義：`archive/src/init-schema.ts`が、`info`を作成し、`create-ref-tables.ts`/`create-entity-tables.ts`/`create-adjunct-tables.ts`/`create-template-tables.ts`を順に呼び出す。列の意味と設計の理由は、それぞれのファイルに書いてある。変更する前に、「不変条件と禁止事項」の「SQLとDBスキーマ」を読む（`ANALYZE`の禁止など）。
2. 書き込み：処理の本体は、`archive/src/db-ops/pages/write/`と`db-ops/resources/`にある。どちらも、`db-ops/_shared/`にある次の関数とキャッシュを使用する。
   - `upsert-url-ref.ts`など：値からrefテーブルのidを取得する。値がなければ追加する。
   - `resolve-content-item-id.ts`：URLから`content_items`のidを取得する。行がなければ追加する。
3. 読み取り：`db-ops/pages/read/build-page-query.ts`と`reconstruct-page-rows.ts`が、複数のテーブルに分けて保存した値を1ページ1行の形に復元する。`db-ops/_shared/load-response-headers-by-set-ids.ts`（レスポンスヘッダー）と`decode-json-ref.ts`（`json_refs`）は、queryパッケージでも使用する。
4. 形式の確認と変換：`archive/src/meta/assert-compatible-version.ts`が、アーカイブの形式のバージョンを確認する。`meta/derive-flat-from-meta.ts`が、beholderの`Meta`を列の値に変換する。
5. 影響を受ける読み取り処理：`query/src/`（`get-summary.ts`/`list-pages.ts`/`content-type-rules.ts`）
6. 既存のアーカイブの移行：リポジトリのルートの`scripts/`にあるスクリプトで行う。
   - `migrate-to-0.13.mjs`は次の処理を一度に実行する。legacyテーブルのデータを現在のテーブルにコピーし、adjunctテーブルの外部キーの参照先を`content_items`に変更し（`retarget-legacy-fk-tables.ts`）、legacyテーブルを削除し（`drop-legacy-tables.ts`）、最後に`foreign_key_check`で確認する（`verify-migration/check-foreign-key-integrity.ts`）。
   - 途中で強制終了しても、もう一度実行すれば、完了した処理を省略して再開する。作業ディレクトリの名前が、出力先のパスだけで決まるためである。詳細はスクリプトの冒頭の「RESUMING AFTER A KILL」に書いてある。
   - `migrate-ref-tables.ts`/`migrate-entity-tables.ts`は、このスクリプト専用である。アーカイブを開いたときには実行されない。
   - テストに使用する0.13より前の形式のアーカイブは、`scripts/generate-pre-0.13-fixture.mjs`だけで作る（中で`archive/src/test-utils/setup-legacy-fk-db.ts`を使用する）。

### archiveの関数や型をほかのパッケージから使う

1. 使いたい関数や型が、`archive/src/`の中で1ファイル1エクスポートになっていることを確かめる（`index.ts`は作らない）。
2. `archive/package.json`の`exports`に、`./<srcからの相対パス（拡張子なし）>`を加える。既存のパスは削除しない。crawlerの`.`のexportからre-exportしない（「依存関係のルール」を参照）。
3. 利用する側のパッケージで、`@nitpicker/archive/<subpath>`を直接importする。そのパッケージの`package.json`に`@nitpicker/archive`を、`tsconfig.json`の`references`に`../archive`を加える。
4. beholderの型が必要なときは、beholderからimportせず、archiveに定義した同じ構造の型（`archive/src/utils/types/types.ts`/`archive/src/meta/types.ts`）を使う。足りない型はここに加え、beholderの型と一致することの検証を`crawler/src/beholder-type-mirror-parity.ts`に加える。

### ネイティブアドオン（`@nitpicker/core`）への関数の追加

1. Rustの実装
   - 計算の本体は、`cargo test`だけでテストできるように、napiに依存しないクレート（`core/crates/nitpicker_*`）に書く。
   - JavaScriptに公開する関数は、`core/crates/nitpicker_napi/src/`に置き、値の変換と呼び出しだけを書く。`lib.rs`のほかに、機能ごとのモジュール（`alias.rs`/`isolated_cluster.rs`/`match_selector.rs`/`search_html.rs`/`tech_detect.rs`/`template_classification.rs`）がある。
   - panicはJavaScriptの例外に変換する。同期の関数には`#[napi(catch_unwind)]`を付ける。非同期の関数では、`executor`に渡す処理の中でpanicを捕捉し、promiseをrejectする。
2. スレッドプール（`nitpicker_napi/src/executor.rs`）
   - 非同期の関数は、`native_executor.rs`の`shared_executor()`で取得した`executor`に、`executor.submit(...)`で渡す。`rayon::spawn`と、rayonのグローバルなプールは使わない。
   - 同期の関数は`executor.install(...)`で実行する。プールは使用するが、下の同時実行数には含めず、待ち行列にも入らない。
   - スレッド数（`NITPICKER_NATIVE_THREADS`）と同時実行数（`NITPICKER_NATIVE_CONCURRENCY`、既定値1）は、`executor.rs`だけで管理する。同時実行数を超えた呼び出しは、拒否せず、受け付けた順に実行する。
   - 環境変数の誤りは、CLIのコマンドとMCPサーバーの起動時に、`checkNativeExecutorConfig`で検出する。
   - 中止できる関数は、省略できる引数として`NativeCancelToken`を受け取る。`nitpicker_html_scan`は、保存したHTMLを1件処理するごとに、中止の指示を確認する。TypeScript側の`signal`は、`core/src/run-with-signal.ts`が`NativeCancelToken`に通知する。
3. TypeScriptの実装
   - `core/src/types.ts`の`NativeBinding`に加える。1関数1ファイルのラッパー（`compute-body-hash.ts`と同じ形）を作り、`core/package.json`の`exports`に加える。
   - archiveには、coreと同じ構造の型を別に定義したファイルがある（`archive/src/html-snapshot/types.ts`など）。coreの型を変えたら、こちらも変える。archiveのラッパーがcoreの関数に値を渡しているので、変え忘れるとコンパイルが失敗する。
4. TypeScriptの実装をRustに置き換えるときは、計算の種類によって、結果を何と比べるかを決める。

   | 計算の種類                                                   | 比べるもの                                                                                                                             | 例                                                               |
   | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
   | 結果をアーカイブに保存する。TypeScriptの実装はテスト用に残す | TypeScriptの実装から生成したgolden（バイト単位で一致すること）と、TypeScriptの実装（ビルドの対象から外し、parityテストのoracleにする） | `archive/src/body-hash/`、`archive/src/url-alias/`               |
   | 結果をアーカイブに保存する。TypeScriptの実装は削除する       | 固定した入力（HTMLのfixtureと、プログラムで生成した架空のサイト）から生成したgolden                                                    | `archive/src/template-classification/golden/`                    |
   | 結果を保存しない                                             | 文書に書いた仕様（`cli/docs/query.md`）                                                                                                | `match-selector`、`search-html`                                  |
   | 結果が変わるように、順序や判定を定義し直す                   | 期待する順序の表と、プロパティテスト                                                                                                   | `nitpicker_url_key`の`tests/order_spec.rs`/`order_properties.rs` |
   - 実際のアーカイブとも比べるときは、`scripts/template-classification-golden.mjs`のようなスクリプトを手元で実行する。記録にはクロールしたURLが含まれるので、リポジトリに入れない。
   - TypeScriptの実装から生成するgolden（表の1行目）は、`core/crates/*/tests/fixtures/`に置く。ペアになっていないサロゲートをserde_jsonが受け付けないので、入力はUTF-8のバイト列を16進数で書く。
   - URL aliasのグループ分けと代表の選定は`group-alias-candidates.parity.spec.ts`で、孤立集合（リンクの連結成分）は`query/src/compute-isolated-clusters.parity.spec.ts`で、テストの中に書いた別の実装と比較する。
   - TypeScriptの実装を削除するときは、先に、両方の実装を比べるparityテスト（ランダムに生成した入力を含む）をコミットし、その後のコミットで削除する。比べた記録を履歴に残すためである。TypeScriptの実装が呼び出しているネイティブの関数も、このテストのコミットまでは残す。
   - `match-selector`は、直列化する前のDOMの`querySelector`とも比べる（`html-matches-selector.oracle.spec.ts`）。入力を固定したテストはRustの`#[cfg(test)]`に書く。`search-html`の仕様のうち、JavaScriptの正規表現と意味が違う点は、`search-html-document.spec.ts`に表がある。

5. ビルドと配布
   - 開発環境では、`yarn build`が`core/scripts/build-native.mjs`を実行し、その環境のアドオン（`core.<platform>.node`）を`release`プロファイルでビルドする。
   - 配布するバイナリは、`.github/workflows/build-core.yml`が`dist`プロファイル（fat LTO）でビルドする。Linuxではglibc 2.28の`manylinux_2_28`コンテナ、macOSでは`macos-26`のランナーを使用する。PRとマージキューのCIではLinux用だけをビルドし、macOS用はFull CIと公開のときにビルドする。
   - `publish.yml`は、`core/scripts/verify-prebuilt.mjs`での確認が済んだバイナリを、プラットフォーム別のパッケージに配置する。このスクリプトは、body hashと技術検出の結果をgoldenと比較し、ほかの関数は、小さな入力で期待どおりの結果になることだけを確認する。
   - プラットフォーム別のパッケージのバージョンは、`lerna.json`の`command.version.forcePublish`で、リリースのたびに上げる。Rustのコードを含まないディレクトリなので、lernaは変更を検出できない。
6. 置き換える前後の速度とピークRSSは、対象ごとのベンチマーク（`scripts/README.md`の一覧）で、同じアーカイブを使って比べる。JavaScriptの実装を削除するときは、その実装を計測するケース（`bench-body-hash.mjs`の`js`など）も削除する。

### Content-Typeの分類の追加

1. `archive/src/populate-ref-tables/types.ts`：型`ContentTypeCategory`に加える。
2. `archive/src/populate-ref-tables/content-type-rules.ts`：MIMEタイプと分類の対応を加える。上に書いたものほど優先される。
3. `viewer/web/i18n/translations.ts`：分類の表示名を加える。
4. `viewer/web/styles.css`：グラフの色（`.bar-segment-<分類>`）を加える。
5. `cli/src/commands/query-def.ts`の`contentTypeCategory`の説明と、`mcp-server/src/tool-definitions.ts`の`list_pages`の`enum`に加える。`list_resources`と`list_pages_by_resource`の`enum`は、`CONTENT_TYPE_CATEGORIES`から生成されるので、変えなくてよい。

表示名と色が足りないと、CIのテストが失敗する。分類の優先順は`query/src/content-type-rules.spec.ts`が検証しているので、期待値も変える。CLIとMCPの説明が足りなくてもテストは失敗しないので、レビューで確かめる。

### アーカイブの結合と分割（concat/split）の変更

`concat`は複数の`.nitpicker`を1つにまとめ、`split`は1つの`.nitpicker`から指定したスコープのページだけを抽出して、新しいアーカイブを作成する。どちらもネットワークは使用しない。`ATTACH`したSQLiteの間で、idを再割り当てしながら行をコピーする。

1. コマンド：`cli/src/commands/concat.ts`/`split.ts`が、引数の検証、`TaskList`での進捗の表示、失敗したときの後始末（`cleanupFailedTransfer`）を行う。ほかの処理は`cli/src/transfer/`に分けてある（`validate-*`/`format-transfer-notices.ts`/`resolve-transfer-exit-code.ts`/`append-bridged-phase-rows.ts`）。
2. 全体の処理：`archive/src/transfer/concat-archives.ts`/`split-archive.ts`。アーカイブを開く処理、作成する処理、書き出す処理は行わず、開いた`Archive`/`ArchiveAccessor`を受け取る。
3. 1つのアーカイブのコピー：`transfer-archive-rows.ts`が、各行の処理方法を決定した後、辞書テーブル（refテーブルと`console_log_items`。`transfer-dictionary-tables.ts`を参照）、`content_items`、ページごとのデータ、リソース、履歴の順にコピーする。それぞれの詳細は、`archive/src/transfer/`の各ファイルのJSDocに書いてある。
4. スコープの判定：`archive/src/scope/build-scope-map.ts`が、`findScopeEntry`に渡すデータを生成する（crawlerの`--append`と共有）。
5. 設定：`concat`は、`merge-archive-configs.ts`で複数の設定を統合する。`disableQueries`か`fromList`が一致しなければ、`ArchiveConfigConflictError`にする。`split`は`build-split-config.ts`で生成する。
6. SQLの生成
   - 列の名前は、`list-transfer-columns.ts`が`pragma_table_info`から取得し、SQLにすべて書く。列の順序はアーカイブによって違うことがあるので、`SELECT *`は使わない。
   - `order`のように、SQLの予約語と同じ名前の列があるので、識別子は`quote-transfer-identifier.ts`を使用して引用符で囲む。
   - 辞書テーブルでの新旧のidの対応は、`temp.xfer_map_<table>`に保存する。`content_items`と`resource_items`の各行の扱いは、`temp.xfer_ci_plan`/`xfer_ri_plan`に、`transfer-action.ts`の`full`/`stub`/`replace`/`skip`で保存する。
7. read modelの作成：出力先で、`query/src/viewer-read-model/worker/build-viewer-read-model-in-worker.ts`を**必ず**呼び出す。出力は常に新しいアーカイブで、`viewer_*`テーブルはコピーしないので、作成済みかを確認する`ensureViewerReadModel`は使用しない。
8. テスト
   - 処理ごとのテストは`archive/src/transfer/*.spec.ts`と`cli/src/transfer/*.spec.ts`にある。`transfer-archive-rows.spec.ts`/`concat-archives.spec.ts`/`split-archive.spec.ts`は、全体を通した動作を検証する。
   - E2Eテストは`test-server/src/__tests__/e2e/concat.e2e.ts`/`split.e2e.ts`にある。test-serverの`/scope/blog/`と`/scope/admin/`のページを使用する。

## テストとCLIの終了コード

### テスト

- **ユニットテスト**：`yarn test`（Vitest）。1関数1ファイルごとに、テストが必須である。Rustのクレートのテストは、`yarn test:rust`（`cargo test`）で実行する。
- **E2Eテスト**：`yarn vitest run --config vitest.e2e.config.ts`
  - テストファイルは、1つずつ順に実行される（`maxWorkers: 1`）。test-serverのポートはOSが割り当てるので、ほかのworktreeやセッションで同時に実行しても、`EADDRINUSE`にならない。
  - **外部リンクの代わりに、`127.0.0.1`を使う**。`localhost`とは別のホスト名として扱われるためである。
  - CIでは、`.github/workflows/checks.yml`の`e2e`ジョブが、すべてのファイルを実行する。新しい`*.e2e.ts`は、`vitest.e2e.config.ts`の`include`に含まれるので、ワークフローを変えなくてよい。
- **viewerのE2Eテスト**：`yarn workspace @nitpicker/viewer test:e2e`（Playwright）。fixtureを作成してCLIでviewerを起動し、ブラウザで検証する。
- **ベンチマークの動作確認**：`yarn bench:smoke`。`scripts/bench-suite.mjs`のすべてのケースを、リポジトリにある2ページのfixtureで実行する。確認するのは、各ケースが結果を出力することだけで、値は検証しない。`yarn build`が必要である。CIでは`bench-smoke`ジョブが実行する。実際のアーカイブで計測する方法は、`scripts/README.md`に書いてある。
- **Storybookのビルドの確認**：`yarn workspace @nitpicker/viewer build-storybook`。`.storybook/`の設定とストーリーをビルドできることだけを確認し、ストーリーは開かない。`yarn build`が必要である。CIでは`storybook`ジョブが実行する。

### CLIの終了コード

定義は`cli/src/exit-code.ts`にある。

| コード | 意味                                                                                                                                                                 |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0`    | 成功                                                                                                                                                                 |
| `1`    | 致命的なエラー。スコープの中のページのエラーも含む                                                                                                                   |
| `2`    | 警告。`crawl`/`pipeline`では、エラーが外部リンクだけのとき（`--strict`を付けると`1`になる）。`viewer-build`/`concat`/`split`では、テンプレート分類に失敗したときなど |
| `3`    | `crawl`/`pipeline`が、未取得のページを残して終了した。`crawl --resume`で再開できる                                                                                   |
