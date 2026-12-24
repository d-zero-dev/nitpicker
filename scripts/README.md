# scripts

手動で実行する開発用のスクリプト。ビルドした`packages/*/lib/`を直接importするので、実行する前に`yarn build`が必要である。

この文書では、ベンチマークと、実装を変える前に保存した出力（golden）と比較して、出力が変わっていないことを確かめるスクリプトを説明する。ほかのスクリプトの使い方は、それぞれのコードを参照（多くは冒頭のコメントに書いてある）。

## ベンチマーク

処理にかかる時間と、ピークRSS（プロセスが使用した物理メモリの最大値）を計測する。JavaScriptの実装をRustに置き換えたときのように、実装を変える前後の値を同じスクリプトで比べるために使う。

| スクリプト                          | 計測対象                                                                                                     | ケース                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `bench-template-classification.mjs` | `classifyArchivePageTemplates`                                                                               | `full`                                                   |
| `bench-url-natural-sort.mjs`        | `buildPageNaturalUrlRankMap`と`sortArchiveUrls`                                                              | `rank-map`、`all-urls`                                   |
| `bench-isolated-clusters.mjs`       | `computeIsolatedClusters`                                                                                    | `default`                                                |
| `bench-alias-backfill.mjs`          | `backfillAliasOfId`                                                                                          | `default`                                                |
| `bench-get-link-graph.mjs`          | `getLinkGraph`（すべてのページとリンク、`limit: 500`）                                                       | `all`、`limit-500`                                       |
| `bench-match-selector.mjs`          | `matchSelector`（開始タグだけで判定できるセレクタ、子孫結合子、`:nth-child()`）                              | `simple`、`compound`、`nth`                              |
| `bench-search-html.mjs`             | `searchHtml`（文字列と正規表現のそれぞれで、一致するページが多いパターンと、ないパターン）                   | `literal-many`、`literal-few`、`regex-many`、`regex-few` |
| `bench-body-hash.mjs`               | `computeBodyHash`（すべてのHTMLスナップショット。Rustの実装と、JavaScriptの実装）                            | `rust`、`js`                                             |
| `bench-tech-signals.mjs`            | `matchStructuralTechnologySignals`（すべてのHTMLスナップショット。Rustの実装と、JavaScriptの正規表現の実装） | `rust`、`js`                                             |
| `bench-read-model-build.mjs`        | `buildViewerReadModel`（SQLとJavaScriptの時間を分けて、段階ごとに計測する）                                  | `full`、`floor`                                          |

`timeMs`に含める処理と含めない処理、それぞれの指標の意味は、各スクリプトの冒頭のコメントに書いてある。ケースの一覧は`bench-lib/bench-cases.mjs`で定義する。`--case`の値の検証にも、`bench-suite.mjs`が実行するケースの決定にも、この一覧を使用する。ケースを加えたら、上の表も直す。

`body-hash`と`tech-signals`の`js`は、テストで結果を比較するために残してあるJavaScriptの実装（oracle）を計測する。その実装を削除するときは、このケースも削除する。

### 実行方法

```sh
yarn build
node scripts/bench-suite.mjs <archive.nitpicker>                   # すべてのケース
node scripts/bench-suite.mjs <archive.nitpicker> --only body-hash  # 一部のベンチマークだけ（--onlyは複数指定できる）
node scripts/bench-run.mjs body-hash <archive.nitpicker> --case js # 1つのケースだけ
```

- `bench-suite.mjs`と`bench-run.mjs`はケースごとに別のプロセスを起動する。ピークRSSは計測の後に`process.resourceUsage().maxRSS`で取得する。この値はプロセスの中で減ることがないので、1つのプロセスで複数のケースを計測すると、前のケースの値が残ってしまう。
- ピークRSSはプロセス全体の値で、Node.js本体、モジュールの読み込み、アーカイブを開く処理の分も含む（2ページのfixtureでも100MiB強）。どの実装でも同じ分が加わるので、同じアーカイブで計測した値をそのまま比べる。
- 結果は`bench-output/`（`.gitignore`に登録済み）にJSONで保存する。`bench-suite.mjs`は、すべてのケースの結果を`suite-<日時>.json`にまとめて保存し、Markdownの表を標準出力に出力する。
- 上の表のスクリプトは、直接実行することもできる。`--json`を付けると、結果を1行のJSONで標準出力に出力する。`bench-output/`には保存しない。
- 上の表のスクリプトは、渡したアーカイブを変更しない。書き込みが発生する計測（`template-classification`、`alias-backfill`、`read-model-build`）は、OSの一時ディレクトリに展開したコピー（`nitpicker-bench-*`）で行い、終了時に削除する。Ctrl+Cなどで途中で終了したときは、コピーが残るので、手で消す。
- `body-hash`と`tech-signals`は、ページから参照されているHTMLスナップショットだけを対象にする。再クロールで置き換わった古いスナップショットは含めない。
- `bench-body-hash.mjs --case js`と`bench-tech-signals.mjs --case js`にはNode.js 24以上が必要である。ビルドの対象に含めていないJavaScriptの実装を、Node.jsの型の除去機能（type stripping）で`src/`から直接読み込むためである。
- 計測は1回だけ実行する。初回の呼び出しの準備にかかる時間などの影響を小さくするために、数千ページ以上のアーカイブの値で比べる。

### `read-model-build`のケースとオプション

`full`は、read modelを作成して、次の値を記録する。

- **SQLの時間（`sqlMs`）とJavaScriptの時間（`jsMs`）**。knexの`query`イベントから`query-response`イベントまでをSQLの時間、残りをJavaScriptの時間とする。libsqlは、SQLの実行と、行をオブジェクトに変換する処理を1回の同期呼び出しで行う。変換の時間もSQLの時間に含まれるので、`jsRatio`は、JavaScriptの割合の下限になる。
- **段階ごとの、RSS・V8のヒープ・外部メモリの最大値（`rssByPhase`など）**。各段階の開始時と、進捗コールバックが呼び出された時点の値のうち、最も大きいものを記録する。進捗コールバックがない段階では途中の最大値は分からない。
- **各段階の開始時の、WALファイルのサイズ（`walBytesAtPhaseStart`）**。すべてのテーブルを1つのトランザクションで書き込むので、コミットする前の書き込み量の増え方が分かる。`final`は、最後の`wal_checkpoint(TRUNCATE)`の後の値なので、常に`0`になる。

`floor`は、アーカイブのコピーを開くだけで、read modelを作成しない。このときのピークRSS（Node.js本体、モジュールの読み込み、アーカイブを開く処理の分）は、read modelの作成の処理を変えても減らせない。実装を比べるときは、`full`と`floor`の差を使い、それぞれの値も一緒に書く。

次のオプションは`bench-read-model-build.mjs`を直接実行するときだけ使える。`bench-run.mjs`と`bench-suite.mjs`は`--case`しか渡さない。

```sh
node --expose-gc scripts/bench-read-model-build.mjs <archive.nitpicker> --regions --gc --json
```

- **`--regions`**：各段階の開始時に、使用中の物理メモリの内訳をOSから取得して、`memoryRegionsAtPhaseStart`に記録する。`malloc`で確保した領域（SQLiteのページキャッシュや行のバッファ）、`PRAGMA mmap_size`でマップしたDBファイル、WALの共有メモリを分けて調べるために使う。
  - 記録する形式はOSによって違う。macOSでは、`vmmap --summary`のリージョンの種類（`MALLOC_LARGE`、`mapped file`、`shared memory`など）ごとに、virtual、resident、dirtyのバイト数を記録する。Linuxでは、`/proc/self/status`の`RssAnon`、`RssFile`、`RssShmem`（residentだけ）を記録する。
  - 取得できない環境（Windowsや、`vmmap`がない環境）では`null`を記録し、標準エラー出力に1回だけ警告を出力する。
  - macOSでは、取得するたびにプロセスが1秒ほど停止し、その時間が`timeMs`に含まれる。時間を比べるときは、`--regions`を付けるかどうかをそろえる。
  - `--case floor`と一緒に指定すると、エラーになる。記録する段階がないためである。
- **`--pragma name=value`**（複数指定できる）：read modelを作成する前に、作成に使用する接続のPRAGMAを設定する（`temp_store=FILE`、`cache_spill=false`、`wal_autocheckpoint=0`など）。設定した値は`floor`でも`pragmas`に記録する。`mmap_size`と`cache_size`は、作成の処理が自身で設定する（`withBulkWritePragmas`）ので、指定するとエラーになる。
- **`--gc`**（`node --expose-gc`が必要）：進捗コールバックのたびに、ガベージコレクションを実行する。実行したことは`gcEachProgress`に記録する。
  - 速度を計測するためではなく、メモリが減らない原因を調べるために使う。prepared statementのプログラムとバインドした値のコピーは、JavaScriptのラッパーが回収されるまで、ネイティブのメモリに残る。このメモリと、ほかの理由で残っているメモリを区別できるようになる。
  - `--case floor`と一緒に指定すると、エラーになる。

### 結果の形式

```json
{
	"bench": "body-hash",
	"case": "rust",
	"input": { "pages": 1000, "archiveBytes": 100000000 },
	"env": { "node": "v24.20.0", "platform": "linux", "arch": "x64" },
	"timeMs": 120.5,
	"peakRssBytes": 200000000,
	"metrics": {
		"snapshots": 900,
		"decodedBytes": 45000000,
		"decodeMs": 210,
		"msPerSnapshot": 0.134
	}
}
```

実装を変える前後の結果を比べられるように、フィールドは加えるだけにして、既存のフィールドの意味は変えない。`input`には、ページの数と、アーカイブのバイト数だけを記録する。アーカイブのパスや名前は記録しない。ページの数は取得済みの内部HTMLページの数である（取得していないURL、リダイレクト元、PDFなどは含めない）。

### 計測に使うアーカイブ

- **小（2ページ）**：リポジトリにある`packages/test-server/src/__tests__/e2e/fixtures/report-query-fixture.nitpicker`。CIの`bench-smoke`ジョブが`yarn bench:smoke`ですべてのケースを実行する。確認するのは、すべてのケースが結果を出力することだけで、値は検証しない。2ページでは実行されない処理も多い。テンプレート分類でページを大まかに分けた単位（ブロック）は、どれも1ページだけになる。`crawl --inventory`で取り込んだページもない。テンプレート分類のサンプリングも、類似度表かページ数が上限を超えるまで実行されない。処理が正しいことは、`bench-lib/`のユニットテストと、それぞれの処理のテストで確かめる。
- **中（数千ページ）と大（10万ページ以上）**：手元のアーカイブで実行し、`bench-suite.mjs`が出力する表を該当するIssueのコメントに貼る。**貼るのは表とJSONだけにする**。進捗のログにはパスが含まれることがある。アーカイブの名前、URL、ホスト名など、クロールしたサイトを特定できる情報は書かない。Node.jsのバージョンとマシンの種類（`darwin-arm64`か`linux-x64`）は、表の上の行に出力される。
- `isolated-clusters`はread modelを作成済みのアーカイブで計測する。ほかのURLのaliasと判定したページを候補から除外するときに、`alias_of_id`の値を使用するためである。

## テンプレート分類のgolden

`template-classification-golden.mjs`は、実際のアーカイブで、テンプレート分類の出力が変わっていないことを確かめるために使う。リポジトリにあるgolden（`packages/@nitpicker/archive/src/template-classification/golden/`）の入力は、プログラムで生成した架空のサイトと、HTMLのfixtureだけである。実際のサイトをクロールしたアーカイブはコミットできないので、このスクリプトで確かめる。

```sh
yarn build
node scripts/template-classification-golden.mjs dump <archive.nitpicker> <out.json>     # 現在の実装の出力を保存する
node scripts/template-classification-golden.mjs check <archive.nitpicker> <golden.json> # 保存した出力と比較する（違いがあれば終了コード1、比較できなければ2）
```

- `dump`は、実装を変える**前に**、信頼できる実装（baseブランチをビルドしたものなど）で実行する。出力には、クロールしたURLが含まれるので、**リポジトリの外に保存する**。`check`が出力する違いの例にもURLが含まれるので、IssueやPRに貼らない。
- 比較するのは、`page_templates`（URLとテンプレートキーの対応）と、`page_template_clusters`に保存した選定理由（展開した後のJSON）である。
- 一時ディレクトリに展開したコピーに対して、CLIと同じ`classifyArchivePageTemplates`を、進捗コールバックを付けて実行する。アーカイブは変更しない。
- コピーに残っている以前の分類は、先に削除する。分類が1件も行われなかったときに、以前の分類を比較してしまうのを防ぐためである。分類したページの中に、保存されなかったものがあれば、失敗とする。
- 環境変数（`NITPICKER_TEMPLATE_MEMORY_BUDGET`）は読み込まず、常に既定のメモリ上限で分類する。既定値を変えると、分類の結果も変わることがある。そのときは、変える前に保存した出力とは比較できない。
- 補助の関数は`golden-lib/`にある（ユニットテスト付き）。

## alias・孤立集合・リンクグラフのgolden

`isolated-alias-golden.mjs`は、実際のアーカイブで、次の出力が変わっていないことを確かめるために使う。

- aliasの判定（`backfillAliasOfId`）と、aliasのキー（Tier A/B）
- 孤立集合（`computeIsolatedClusters`）
- リンクグラフ（`getLinkGraph`）

```sh
yarn build
node scripts/isolated-alias-golden.mjs dump <archive.nitpicker> <out.jsonl>     # 現在の実装の出力を保存する
node scripts/isolated-alias-golden.mjs check <archive.nitpicker> <golden.jsonl> # 保存した出力と比較する（違いがあれば終了コード1、比較できなければ2）
```

- `dump`は、実装を変える**前に**、信頼できる実装（baseブランチをビルドしたものなど）で実行する。出力には、クロールしたURLが含まれるので、**リポジトリの外に保存する**。`check`が出力する違いの例にもURLが含まれるので、IssueやPRに貼らない。
- 一時ディレクトリに展開したコピーに対して、`viewer-build`と同じ順（`backfillBodyHashFromHtmlBlobs`→`backfillAliasOfId`→`computeIsolatedClusters`→`getLinkGraph`）で実行する。アーカイブは変更しない。
- 結果は、1行に1件ずつ、`[カテゴリ, キー, 値]`の形のJSONLで保存する。すべてのURLのキーを含むので、1つのJSONの文字列には収まらないためである。
- 比較する内容は次のとおりである。リンクグラフは、`limit: 500`を指定したときの結果も、同じ方法で比較する。

| 対象         | 比較する内容                                                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| alias        | それぞれのURLと、代表のURLの対応                                                                                                              |
| aliasのキー  | `url_refs.url`のすべてのURLの、Tier AとTier Bのキー                                                                                           |
| 孤立集合     | 孤立集合の順序と、それぞれに含まれるページ（関数が返した順）                                                                                  |
| リンクグラフ | ページごとの`status\|inDegree\|source`と、リンクの件数、並べ替えたリンクのSHA-256（リンクの順序は決まっていないので、並べ替えてから比較する） |

- **`crawl --inventory`で取り込んだページがないアーカイブでは、孤立集合が0件になるので、孤立集合の出力は比較できない**。孤立集合がある実際のアーカイブが手元になければ、`query/src/compute-isolated-clusters.parity.spec.ts`（別の実装と比較するテスト）と`compute-isolated-clusters.spec.ts`で確かめる。

## viewerのread modelのgolden

`viewer-read-model-golden.mjs`は、実際のアーカイブで、`buildViewerReadModel`が作成するすべての`viewer_*`テーブルの内容が変わっていないことを確かめるために使う。

```sh
yarn build
node scripts/viewer-read-model-golden.mjs dump <archive.nitpicker> <out.jsonl>     # 現在の実装の出力を保存する
node scripts/viewer-read-model-golden.mjs check <archive.nitpicker> <golden.jsonl> # 保存した出力と比較する（違いがあれば終了コード1、比較できなければ2）
```

- `dump`は、実装を変える**前に**、信頼できる実装（baseブランチをビルドしたものなど）で実行する。出力に含まれるのはハッシュだけで、クロールしたURLは含まれないが、アーカイブを特定できる情報なので、**リポジトリの外に保存する**。
- 一時ディレクトリに展開したコピーに対して、`buildViewerReadModel`を実行する。アーカイブは変更しない。
- 対象のテーブルは`sqlite_master`から取得する。テーブルを追加しても、このスクリプトを変える必要はない。
- 行はテーブルに保存されている順に読み込む。通常のテーブルではrowidの順（挿入した順序も、出力の一部として比較する）、`WITHOUT ROWID`のテーブルでは主キーの順になる。`viewer_read_model_meta.built_at`は作成するたびに変わるので比較しない。
- 保存するのは、テーブルごとの行数と、10,000行ごとのSHA-256である。1行に1件ずつ、`[テーブル, キー, 値]`の形のJSONLで保存する。大きいテーブルは数百万行になり、行にはクロールしたURLも含まれるので、行そのものは保存しない。
- `check`は、違いがあったテーブルの行数と、最初の数件のキー（`chunk:<先頭の行番号>`）だけを出力する。行の内容は出力しない。
