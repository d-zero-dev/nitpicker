# @nitpicker/core

Nitpickerの処理のうち、計算量の多いものをRust（Node-API、[napi-rs](https://napi.rs/)）で実装したネイティブアドオンです。[@nitpicker/archive](../archive/README.md)などのTypeScriptのパッケージから呼び出します。次の処理を提供しています。

- ページの本文のハッシュ（`page_meta.body_hash`）の計算
- HTMLの特徴による技術の検出
- URLを自然順に並べたときの順位の計算
- 同じページを指す別のURL（alias）の判定
- リンクでつながったページのグループ（連結成分）の計算
- テンプレート分類
- 保存済みHTMLスナップショットの検索（`query match-selector`のCSSセレクタによる検索と、`query search-html`の文字列・正規表現による検索）

## 対応プラットフォーム

ビルド済みのバイナリだけを配布しています。JavaScriptの代替実装はありません。対応しているのは次の2つです。

| プラットフォーム                    | バイナリを含むパッケージ                                         |
| ----------------------------------- | ---------------------------------------------------------------- |
| macOS（Apple silicon）              | [@nitpicker/core-darwin-arm64](../core-darwin-arm64/README.md)   |
| Linux x64・glibc 2.28以上（WSL2可） | [@nitpicker/core-linux-x64-gnu](../core-linux-x64-gnu/README.md) |

glibc 2.28は、Node.js 24のLinux向けバイナリが必要とするバージョンと同じです。上記以外の環境（Intel Mac、linux-arm64、musl、Windowsネイティブ）では、読み込んだ時点でエラーになり、対応する環境の一覧を表示します。

プラットフォーム別のパッケージは、`optionalDependencies`でインストールされます。`--omit=optional`や`--no-optional`を付けてインストールすると、読み込めません。

## 使い方

関数は1つずつ別のサブパスで公開しています。

### 本文のハッシュ

```ts
import { computeBodyHash } from '@nitpicker/core/compute-body-hash';

const a = computeBodyHash(Buffer.from('<body><a href="/p/a1b2c3d4">x</a></body>'));
const b = computeBodyHash(Buffer.from('<body><a href="/p/z9y8x7w6">x</a></body>'));
a.equals(b); // true（アクセスするたびに変わるIDは、マスクしてからハッシュを計算する）
```

### 技術の検出

`matchStructuralTechnologySignals`は、フロントエンドフレームワークに固有の特徴（Next.jsの`__NEXT_DATA__`、Vueの`data-v-*`など）をページのHTMLから検出します。HTMLの走査は1回だけです。

JavaScriptファイルの先頭にあるライセンスコメントは、`matchJsLicenseCommentSignal`で判定します。検出に使用するパターンは、どちらも`crates/nitpicker_tech_detect`で定義しています。

```ts
import { matchStructuralTechnologySignals } from '@nitpicker/core/match-structural-technology-signals';

matchStructuralTechnologySignals(Buffer.from('<div data-v-1a2b3c4d></div>'));
// [{ technology: 'Vue', signalType: 'scoped-attr', evidence: ' data-v-1a2b3c4d', weight: 40, category: 'JavaScript frameworks' }]
```

### URLの自然順

`computeUrlSortRanks`は、URLの一覧を受け取り、自然順に並べたときの順位を返します。順序は次のように決まります。

- 数値は大きさで比較します（`page2`は`page10`より前になります）。
- 大文字と小文字の違いや、パーセントエンコードの有無では、順序は変わりません。
- ホストを先に比較し、次にパスを比較します。

URLをどの順番で渡しても、結果は同じです（同じURLどうしは、渡した順になります）。URLをパースするのは、1件につき1回だけです。順序の詳しい規則は、`crates/nitpicker_url_key`のdocコメントで定義しています。

```ts
import { computeUrlSortRanks } from '@nitpicker/core/compute-url-sort-ranks';

computeUrlSortRanks([
	'https://example.com/page10',
	'https://example.com/page2',
	'https://example.com/',
]); // Uint32Array [2, 1, 0]
```

### URLのalias

同じページに、別のURLでもアクセスできることがあります。どのURLが同じページを指すかは、URLから生成した2種類のキーを使用して判定します（結果は、呼び出し側が`content_items.alias_of_id`に保存します）。

| キー   | 内容                                                                          |
| ------ | ----------------------------------------------------------------------------- |
| Tier A | スキームを除き、ホストを小文字にし、末尾の`/index.{ext}`を`/`に置き換えたもの |
| Tier B | Tier Aのキーから、さらに末尾のスラッシュを取り除いたもの                      |

`computeAliasKeys`は、URLを1回だけパースして、両方のキーを返します。

```ts
import { computeAliasKeys } from '@nitpicker/core/compute-alias-keys';

computeAliasKeys('http://Example.com/about/index.html');
// { tierA: 'example.com/about/', tierB: 'example.com/about' }
```

`groupAliasCandidates`は、同じページのURLを1つのグループにまとめて、代表のURLを選定します。グループにまとめるのは、次のどちらかに該当するページです。

- タイトルと、Tier Aのキーが一致するページ
- タイトルと、Tier Bのキーと、本文のハッシュが一致するページ

直接は該当しないページどうしも、ほかのページを介してつながっていれば、同じグループになります。

代表には、同じグループのページの`canonical`で最も多く指定されているURLを選定します。同数なら最も短いURL、長さも同じならUTF-16の順序で最も前になるURLが代表になります。グループの外のページの`canonical`は数えません。グループの中のURLを指定した`canonical`が1つもなければ、最も短いURLが代表になります。

### リンクでつながったページのグループ

`createIsolatedClusterRun`は、リンクでつながったページのグループ（連結成分）を計算します。

- リンクは、SQLiteから読み込むたびに`unionEdges`に渡します。渡したリンクは保持しないので、メモリの使用量はページの数に比例し、リンクの数には比例しません。
- リダイレクト元やaliasへのリンクは、最終的な宛先へのリンクとして扱います。ループしていて宛先が決まらないリンクは無視します。
- グループの番号は、候補のページを渡した順に割り当てます。リンクを渡す順番や、何回に分けて渡すかによって、結果が変わることはありません。

```ts
import { createIsolatedClusterRun } from '@nitpicker/core/create-isolated-cluster-run';

// 候補は10、20、30。ページ40は30へのリダイレクト元で、候補ではない
const run = createIsolatedClusterRun([10, 20, 30], [40, 30]);
run.unionEdges([10, 20, 20, 40]);
run.labels(); // Uint32Array [0, 0, 0]
```

### HTMLスナップショットのセレクタ検索

`matchSelectorSnapshots`は、保存済みのHTMLスナップショット（`page_html_blobs`の行）をまとめて受け取り、CSSセレクタに一致する要素があるかどうかを、スナップショットごとに返します。zstdの展開から判定までを、スレッドプールで並列に実行します。展開したHTMLを同時に保持する数は、スレッドの数までです。

```ts
import { matchSelectorSnapshots } from '@nitpicker/core/match-selector-snapshots';

const verdicts = await matchSelectorSnapshots({
	plan,
	snapshots: rows.map((row) => ({ body: row.body, codec: row.codec })),
});
verdicts[0]; // { matched: true, prefiltered: false, tokenized: false }
```

`plan`は、`@nitpicker/query`がCSSセレクタから生成する`SelectorPlan`です。判定は時間のかからない方法から順に行います。使えるセレクタ、判定の順番、HTMLの解釈規則は、`@nitpicker/cli`の[docs/query.md](../cli/docs/query.md#match-selector)で定義しています。

1つのHTMLを同期で判定する`matchSelectorHtml`は、テストと、判定の方法ごとの速度を比べるベンチマークのために公開しています。

#### 展開後のサイズの上限

zstdで圧縮したスナップショットを展開できるのは、展開後のサイズが`MAX_DECODED_SNAPSHOT_BYTES`（`@nitpicker/core/max-decoded-snapshot-bytes`。約1.5GiB）以下のときだけです。上限を超えたスナップショットや、データが壊れているスナップショットがあると、「一致しない」とは判定せず、`snapshot <n> could not be decoded`というエラーで呼び出し全体をrejectします。

- 上限は、クローラーが保存できる最大のサイズ（V8の文字列の最大長2^29 − 24コード単位×UTF-8の最大3バイト）です。クローラーが保存したスナップショットが、上限を超えることはありません。
- zstdのフレームヘッダーには展開後のサイズが書かれていますが、省略されていることも、実際と違うこともあります。そのため、展開したバイト数を集計しながら、上限を超えたかを判定します。
- 圧縮せずに保存したスナップショットには、上限を適用しません。

`searchHtmlSnapshots`にも、同じ上限を適用します。

### HTMLスナップショットの文字列検索

`searchHtmlSnapshots`は、保存済みのHTMLスナップショットをまとめて受け取り、文字列か正規表現で検索します。スナップショットごとに、一致した箇所の数（`matchCount`。`0`なら一致なし）とスニペットを返します。セレクタ検索と同じように、展開から検索までをスレッドプールで並列に実行します。

```ts
import { searchHtmlSnapshots } from '@nitpicker/core/search-html-snapshots';

const outcomes = await searchHtmlSnapshots({
	pattern: {
		source: 'fonts.example.org',
		literal: true,
		ignoreCase: false,
		multiLine: false,
		dotAll: false,
	},
	snippetLength: 160,
	snapshots: rows.map((row) => ({ body: row.body, codec: row.codec })),
});
outcomes[0]; // { matchCount: 2, snippet: '…fonts.example.org…' }
```

正規表現は、Rustの`regex`クレートの構文で書きます。後方参照、先読み、後読みは使えません。パターンとスニペットの詳しい仕様は、`@nitpicker/cli`の[docs/query.md](../cli/docs/query.md#パターンの仕様)で定義しています。

パターンは呼び出しごとに1回だけコンパイルします。直前に使用したパターンは保持していて、次の呼び出しでも同じパターンなら再利用します。保持するのは1件だけなので、別のパターンの検索を並行して実行すると、そのたびにコンパイルします。

次の2つの関数もあります。

- `validateSearchPattern`は、アーカイブを開く前にパターンを検証するための関数です。空文字列に一致するパターンなら`true`を返します。構文に誤りがあれば、`InvalidArg`の例外を投げます。
- `searchHtmlDocument`は、1つのHTMLを同期で検索する、テスト用の関数です。

### テンプレート分類

テンプレート分類は`createTemplateClassificationRun`で実行します。呼び出し側（`@nitpicker/archive`の`resolvePageClusterKeys`）がアーカイブからデータを読み込み、先に全ページのシグナル（URLのパス、スタイルシート、ホスト）を渡します。`block()`でページをブロックに分割（Pass 0）した後で、全ページのHTMLを、シグナルと同じ順番で渡します。

計算を実行するメソッドは、アドオンのスレッドプールで動作し、promiseを返します。前の呼び出しが完了するまで`await`してから、次を呼び出してください。

```ts
import { createTemplateClassificationRun } from '@nitpicker/core/create-template-classification-run';

const run = createTemplateClassificationRun();
run.pushSignals([
	{ paths: ['news', '1'], stylesheetHrefs: [] },
	{ paths: ['news', '2'], stylesheetHrefs: [] },
]);
await run.block();
await run.pushPages([
	{ html: '<body><main><p>a</p></main></body>' },
	{ html: '<body><main><p>b</p></main></body>' },
]);
await run.finishPages();
const { keys, keyOfPage, reasons } = await run.takeOutput();
keys[keyOfPage[0]!]; // '["path:news","cluster:0"]'
```

`takeOutput()`は次の値を返します。

| 値              | 内容                                                  |
| --------------- | ----------------------------------------------------- |
| `keys`          | すべてのクラスタのキー                                |
| `keyOfPage`     | ページごとのキー（`keys`の中の位置）                  |
| `reasons`       | クラスタごとの選定理由（キーを指定して取得する`Map`） |
| `sampledBlocks` | サンプルを使用したブロック（なければ空の配列）        |

#### サンプルを使用するブロック

ブロックは、既定では全ページを使用してクラスタに分類します。次のどちらかに該当するブロックだけは、`TEMPLATE_BLOCK_SAMPLE_SIZE`（`@nitpicker/core/template-block-sample-size`。100ページ）のサンプルを使用します。

- Stage Aの類似度表のサイズ（`n * (n - 1) / 2 * 8`バイト。`n`はブロックのページ数）が、`memoryBudget`を超えるブロックです。`memoryBudget`は`createTemplateClassificationRun`のオプションで、既定値は`TEMPLATE_MEMORY_BUDGET`（`@nitpicker/core/template-memory-budget`。512MiB）です。`0`を指定すると、すべてのブロックでサンプルを使用します。
- 全ページで計算するブロックのページ数の合計が、`TEMPLATE_EXACT_PAGE_LIMIT`（`@nitpicker/core/template-exact-page-limit`。20,000ページ）を超えるときの、大きいブロックです。ページ数が多いブロックから順に、合計が上限に収まるまで選択します（同数なら、先に現れたブロックを優先します）。100ページ以下のブロックは、サンプルを使用しても保持するページが減らないので、選択しません。そのため、100ページ以下のブロックだけで上限を超えるときは、超えたまま処理します。この上限は変更できません。

既定の512MiBは、約11,500ページのブロックの類似度表に相当します。HTMLの解析結果は、1ページあたり最大で約60KBです（重複するトークンを共有し、HTMLを圧縮して保持するので、通常はこれより小さくなります）。20,000ページなら最大で約1.2GBを、ブロックの計算が完了するまで保持します。

どのブロックでサンプルを使用するかによって、保存する`templateKey`が変わります。そのため、`memoryBudget`を変えると、分類の結果が変わることがあります。既存のアーカイブの`templateKey`は、`viewer-build`で再分類するまで変わりません。

サンプルに含まれなかったページは、2回目の読み込みで、最も近いクラスタに割り当てます。`needsAssignment()`が`true`を返したら、`pushAssignmentPages`で全ページをもう一度渡してください。1回目も2回目も、全ページを同じ順番で渡します。ただし、`pageMask()`の値が`0`のページは使用しないので、HTMLを読み込まず、空文字列を渡してもかまいません。

サンプルを使用するブロックは、`block()`の実行中に、`block-sampled`の進捗イベントで1つずつ通知します。`takeOutput()`が返す`sampledBlocks`にも、理由（`table-over-budget`か`pages-over-limit`）とともに記録します。100ページ以下のブロックは、上の条件に該当しても全ページを使用することになるので、通知も記録もしません。

### スレッドの数と同時実行数

非同期の処理（`matchSelectorSnapshots`、`searchHtmlSnapshots`、テンプレート分類）は、アドオン専用のスレッドプールで動作します。スレッドの数と、同時に実行する処理の数は、環境変数で変更できます。

| 環境変数                       | 既定値                                              | 内容                               |
| ------------------------------ | --------------------------------------------------- | ---------------------------------- |
| `NITPICKER_NATIVE_THREADS`     | `RAYON_NUM_THREADS`の値。指定がなければ、論理コア数 | スレッドプールのスレッドの数       |
| `NITPICKER_NATIVE_CONCURRENCY` | 1                                                   | 同時に実行する非同期の呼び出しの数 |

- 環境変数は、プロセスで最初にスレッドプールを使用するときに、1回だけ読み込みます。
- 正の整数以外を指定すると、エラーになります。既定値には置き換えません。`checkNativeExecutorConfig`を使うと、処理を開始する前に検証できます。
- 上限を超えた呼び出しは、エラーにせず、受け付けた順に待機させます。待機中はスレッドを使用しません。
- 1つの呼び出しがすべてのスレッドを使用するので、`NITPICKER_NATIVE_CONCURRENCY`を増やしても、全体の処理時間は短くなりません。
- 同期で実行する`computeUrlSortRanks`も、同じスレッドプールを使用します。同時に実行する数には含めず、実行中の呼び出しの完了も待ちません。ただし、スレッドが空くまでは待機します（実行中の処理が、スナップショット1件などの区切りに達すると空きます）。

```ts
import { checkNativeExecutorConfig } from '@nitpicker/core/check-native-executor-config';

checkNativeExecutorConfig(); // NITPICKER_NATIVE_THREADS="lots"なら、InvalidArgの例外を投げる
```

### 中止

`matchSelectorSnapshots`と`searchHtmlSnapshots`は、`signal`（`AbortSignal`）で中止できます。中止すると、`signal.reason`でrejectします。

```ts
const controller = new AbortController();
const pending = matchSelectorSnapshots({ plan, snapshots, signal: controller.signal });
controller.abort(new Error('client went away'));
await pending; // 上のErrorでrejectする
```

- 実行中の呼び出しは、次のスナップショットに進む前か、展開中のスナップショットから次の1MiBを読み込む前に停止します。
- 待機中の呼び出しは、順番が来た時点で終了します。
- 呼び出した時点で中止済みなら、アドオンを呼び出さずにrejectします。
- 中止と展開の失敗が両方起きたときは、`signal.reason`でrejectします。展開のエラーでrejectするのは、どのスナップショットも中止を検出しないうちに、展開に失敗したときだけです。

テンプレート分類は`run.cancel()`で中止します。

## 開発

Rustのツールチェーンが必要です。バージョンは、リポジトリのルートの`rust-toolchain.toml`で固定しています。セットアップの手順は、[CONTRIBUTING.md](../../../CONTRIBUTING.md)を参照してください。

`yarn build`を実行すると、`scripts/build-native.mjs`が、実行した環境向けのアドオンをビルドして、パッケージの直下に`core.<platform>.node`を作成します。アドオンを読み込むときは、このファイルを優先します。なければ、プラットフォーム別のパッケージを読み込みます。

Rustのコードは、`crates/`のCargo workspaceにあります。napiに依存するのは、関数を公開するだけの`nitpicker_napi`クレートだけです。計算の本体はほかのクレートにあるので、`cargo test`だけでテストできます。Rustのテストは`yarn test:rust`で実行します。`yarn lint`はrustfmtとclippyも実行します。

### 結果の検証

アーカイブに保存する結果は、既存のアーカイブに保存されている値と一致させています。「golden」「oracle」「parityテスト」の意味は、[ARCHITECTURE.md](../../../ARCHITECTURE.md#用語)の「用語」を参照してください。

#### 本文のハッシュ（`nitpicker_html_scan`）

既存のアーカイブに保存されている値と、バイト単位で一致させています。例外は、`<body>`より前に、`<bodyguard>`のように、名前が`body`で始まる別の要素があるページです。このページだけは、`<body>`の開始位置の判定が変わったので、値も変わります。

golden（`tests/fixtures/body-hash-golden.json`）は、`@nitpicker/archive`の`src/body-hash/`にあるJavaScriptの実装から生成しました。この実装は、parityテストのoracleとしても使用しています。

Rustの実装は、URLの正規化とIDのマスクを1回の走査で行います。2つを順番に実行する関数と結果が一致することは、`tests/fused_body_hash_properties.rs`で検証しています。

#### 技術の検出（`nitpicker_tech_detect`）

既存のアーカイブの`technology_signals`を生成したJavaScriptの正規表現と同じシグナルを、同じ順番、同じ`evidence`で返します。

- 正規表現は、JavaScriptで`u`フラグを付けないときの動作に合わせています。`\s`には、JavaScriptが空白として扱う、ASCII以外の文字（U+00A0やU+FEFFなど）も含めています。
- パターンごとに、一致する箇所に必ず含まれる文字列を決めてあります。まずAho-CorasickでHTMLを1回走査し、その文字列が見つかったパターンだけを正規表現で判定します。
- golden（`tests/fixtures/technology-signals-golden.json`）は、`scripts/generate-technology-signals-golden.mjs`が、`@nitpicker/archive`の`src/meta/technologies/structural-signal-definitions.ts`（parityテストのoracle）から生成します。

#### テンプレート分類（`nitpicker_template_cluster`）

既存のアーカイブの`templateKey`と、クラスタの選定理由（`reasons`）に一致させています。HTMLは、htmlparser2 12.0.0の挙動を移植した`nitpicker_html_parser`クレートで解析します。スタイルシートのホストは、JavaScriptの`new URL(href).host`で取得した値を使用します。一致していることは、`@nitpicker/archive`のgolden（`src/template-classification/golden/`）で検証しています。

#### URLの自然順（`nitpicker_url_key`）

文字列から数値を取り出して2件ずつ比較する方法は、使用していません。この方法では、`a9`は`a10`より前、`a10`は`a1x`より前、`a1x`は`a9`より前となり、推移律が成り立たないためです。代わりに、URLをバイト列のキーに変換し、キーを比較して順序を決定しています。

順序の規則は次の2つのテストで検証しています。

- `tests/order_spec.rs`は期待する順序の表と比較します。
- `tests/order_properties.rs`はプロパティベーステストです。URLを渡す順番で結果が変わらないこと、キーが同じURLは元の文字列の順になること、数値が大きさの順になることなどを検証します。

順位はviewerのread modelに保存します。順序の規則を変えるときは、read modelのスキーマのバージョンも上げてください。

#### URLのalias（`nitpicker_url_key`の`alias_keys`）

既存のアーカイブの`content_items.alias_of_id`を生成したJavaScriptの実装と同じキーを生成します。URLは、書かれているとおりの形（WHATWG URLの`pathname`と`search`）で解釈するので、自然順のキーとは生成の方法が違います。

golden（`tests/fixtures/alias-keys-golden.json`）は、`scripts/generate-alias-keys-golden.mjs`が、`@nitpicker/archive`の`src/url-alias/`にあるJavaScriptの実装（parityテストのoracle）から生成します。グループ分けと代表の選定は、parityテスト（`@nitpicker/archive`の`group-alias-candidates.parity.spec.ts`）で、テストの中に書いた別の実装と比較しています。

#### リンクでつながったページのグループ（`nitpicker_union_find`）

リンクを渡す順番と、何回に分けて渡すかが結果に影響しないことを、`tests/components_properties.rs`で検証しています。グループの番号は、候補のページを渡した順に割り当て、read modelの`component_id`に保存します。候補のページはページIDの昇順で渡してください。

#### HTMLスナップショットの検索（`nitpicker_html_scan`）

結果を保存しないので、goldenはありません。`@nitpicker/cli`の[docs/query.md](../cli/docs/query.md)で定義している規則に従って実装しています。

- セレクタの判定では、開始タグだけで判定する処理（`run_direct_match.rs`）と、要素の親子関係まで解析する処理（`run_selector_state_machine.rs`）が、同じトークナイザー（`tag_tokenizer.rs`）を使用します。
- 開始タグの属性は、HTMLのトークナイザーと同じ規則で解析します（`start_tag_attributes.rs`）。ソースの引用符が欠けたページでは、ブラウザが出力したHTMLの属性名に`"`が含まれます。引用符の対応だけで判定すると、開始タグの終わりの位置を間違えます。
- セレクタの判定が正しいことは、`@nitpicker/query`の`html-matches-selector.oracle.spec.ts`で検証しています。直列化する前のDOMの`querySelector`の結果と比較します。
- 文字列検索の正規表現は、Unicodeモードでコンパイルします（`search_pattern.rs`）。`\d`・`\w`・`\s`・`\b`は、Unicodeの定義に従います。技術の検出のように、保存する値を計算する正規表現は、JavaScriptの動作に合わせるために、Unicodeモードを使用しません。

### スクリプトで生成したデータ

`crates/nitpicker_html_parser`には、スクリプトで生成したデータが2つあります。どちらも、このリポジトリの依存関係に含まれないパッケージの、決まったバージョンから生成します。そのバージョンを作業用のディレクトリにインストールし、ディレクトリのパスを引数で渡してください。詳しい手順と理由は、各スクリプトの冒頭に書いてあります。

| データ                                                                               | 生成するコマンド                                                                | 生成し直すとき                                                                             |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `src/html_decode_tree.rs`（エンティティの表）                                        | `node scripts/generate-html-decode-tree.mjs <entities@8.0.0のディレクトリ>`     | デコードの動作を意図して変えるとき                                                         |
| `tests/htmlparser2-fixture-events.tsv`（パーサーのテストで比較する、イベントの記録） | `node scripts/record-htmlparser2-events.mjs <htmlparser2@12.0.0のディレクトリ>` | `@nitpicker/archive`の`src/template-classification/page-cluster/__fixtures__/`を変えたとき |

## 関連リンク

- [NitpickerのREADME](../../../README.md)
- [ARCHITECTURE.md](../../../ARCHITECTURE.md)

## ライセンス

Apache-2.0
