# query

`.nitpicker`アーカイブの内容を検索・集計して、結果をJSONで出力します。MCPサーバーと同じ関数（`@nitpicker/query`）を使用します。

## 基本形

```sh
npx @nitpicker/cli query <archive>.nitpicker <sub-command> [options]
```

例：

```sh
npx @nitpicker/cli query ./site.nitpicker summary --pretty
npx @nitpicker/cli query ./site.nitpicker pages --status-min 400 --pretty
npx @nitpicker/cli query ./site.nitpicker page-detail --url https://example.com/ --pretty
```

結果は標準出力に、進捗とエラーは標準エラー出力に出力します。

## 共通のオプション

| オプション       | 型      | 説明                     |
| ---------------- | ------- | ------------------------ |
| `--limit`, `-l`  | number  | 取得する件数の上限       |
| `--offset`, `-o` | number  | 先頭からスキップする件数 |
| `--pretty`       | boolean | JSONを整形して出力する   |

`--limit`と`--offset`は、一部のサブコマンドでだけ使えます。`--limit`の既定は100件です。ただし、`duplicates`・`duplicate-bodies`・`duplicate-clusters`の既定は50件です。

説明に「SQLの`LIKE`のパターン」と書いてあるオプションでは、`%`が任意の文字列に、`_`が任意の1文字に一致します（`%.pdf`なら、末尾が`.pdf`のURL）。

## サブコマンド一覧

| サブコマンド                 | 用途                                                                                                                    |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `summary`                    | サイト全体の集計                                                                                                        |
| `pages`                      | ページの一覧                                                                                                            |
| `page-detail`                | 指定したページの詳細                                                                                                    |
| `inbound-links`              | 指定したページにリンクしているページの一覧                                                                              |
| `html`                       | 指定したページのHTMLスナップショット                                                                                    |
| `links`                      | リンクの一覧（リンク切れや外部リンクに絞り込める）                                                                      |
| `resources`                  | リソース（CSS、JavaScript、画像、フォントなど）の一覧                                                                   |
| `pages-by-resource`          | 条件に一致するリソースを読み込んでいるページの一覧                                                                      |
| `resource-hosts`             | リソースをホストごとに集計した結果                                                                                      |
| `search-html`                | 保存したHTMLを、文字列か正規表現で検索した結果                                                                          |
| `match-selector`             | 保存したHTMLに、CSSセレクタに一致する要素があるページの一覧                                                             |
| `images`                     | 画像の一覧（`alt`がない画像や、幅か高さが`0`で表示された画像に絞り込める）                                              |
| `duplicates`                 | タイトルかdescriptionが同じページのグループ                                                                             |
| `duplicate-bodies`           | 本文が同じページのグループ                                                                                              |
| `duplicate-clusters`         | 本文とタイトルが同じページのグループ（クローラートラップを見つけるときに使う）                                          |
| `dedupe-cap-events`          | クロールを抑制した履歴（`crawl --dedupe-cap`）                                                                          |
| `mismatches`                 | canonical URLやOGPの値が、ページの値と一致しないページの一覧                                                            |
| `headers`                    | セキュリティヘッダーの有無                                                                                              |
| `resource-referrers`         | 指定したリソースを参照しているページの一覧                                                                              |
| `error-kinds`                | クロールに失敗した原因を集計した結果                                                                                    |
| `outages`                    | クロール中に検出したネットワーク断の履歴                                                                                |
| `pages-by-technology`        | 指定した技術を検出したページの一覧                                                                                      |
| `count-pages-by-technology`  | 指定した技術を検出したページの数                                                                                        |
| `pages-by-jsonld-type`       | 指定した型のJSON-LDがあるページの一覧                                                                                   |
| `count-pages-by-jsonld-type` | 指定した型のJSON-LDがあるページの数                                                                                     |
| `technology-inventory`       | サイト全体で検出した技術の一覧                                                                                          |
| `page-jsonld`                | 指定したページのJSON-LD                                                                                                 |
| `page-jsonld-overview`       | 指定したページのJSON-LDの概要                                                                                           |
| `page-technologies`          | 指定したページで検出した技術の一覧（検出の根拠を含む）                                                                  |
| `isolated-pages`             | `crawl --inventory`で取り込んだページのうち、取り込んだほかのページとリンクでつながっていないページ（孤立ページ）の一覧 |
| `isolated-clusters`          | `crawl --inventory`で取り込んだページのうち、互いにリンクでつながっているページのまとまり（孤立集合）の一覧             |
| `get-isolated-cluster`       | 指定した孤立集合に含まれるページの一覧                                                                                  |
| `unused-resources`           | どのページからも参照されていないリソースの一覧                                                                          |
| `list-reconcile-runs`        | `crawl --inventory`と`crawl --recrawl`の実行履歴                                                                        |
| `console-logs`               | クロール中に記録したコンソールログを、内容ごとに集計した結果                                                            |
| `page-console-logs`          | 指定したページのコンソールログ                                                                                          |
| `match-urls`                 | URLリストの各URLが、アーカイブにどう記録されているかの一覧                                                              |

## サブコマンドごとの説明

### `summary`

```sh
npx @nitpicker/cli query ./site.nitpicker summary --pretty
```

サイト全体の集計を返します。固有のオプションはありません。

### `pages`

```sh
npx @nitpicker/cli query ./site.nitpicker pages --status-min 400 --sort-by url --sort-order asc --pretty
```

| オプション                | 型      | 説明                                                                                           |
| ------------------------- | ------- | ---------------------------------------------------------------------------------------------- |
| `--status`                | number  | HTTPステータスが一致するページだけにする                                                       |
| `--status-min`            | number  | HTTPステータスの下限                                                                           |
| `--status-max`            | number  | HTTPステータスの上限                                                                           |
| `--is-external`           | boolean | 外部ページだけにする（`--no-is-external`なら内部ページだけにする）                             |
| `--content-type-category` | string  | Content-Typeの分類で絞り込む（下の説明を参照）                                                 |
| `--missing-title`         | boolean | タイトルがないページだけにする                                                                 |
| `--missing-description`   | boolean | descriptionがないページだけにする                                                              |
| `--noindex`               | boolean | noindexが指定されているページだけにする                                                        |
| `--is-dedupe-capped`      | boolean | クロールを抑制したURL形状に該当する、記録済みのページだけにする                                |
| `--dedupe-cap-event-id`   | number  | 指定した抑制のURL形状に該当する、記録済みのページだけにする（`dedupe-cap-events`の`id`を指定） |
| `--url-pattern`           | string  | URLで絞り込む（SQLの`LIKE`のパターン）                                                         |
| `--directory`             | string  | ディレクトリで絞り込む（下の説明を参照）                                                       |
| `--sort-by`               | string  | `url`（既定）/`status`/`title`                                                                 |
| `--sort-order`            | string  | `asc`（既定）/`desc`                                                                           |
| `--limit`, `-l`           | number  | 取得する件数の上限                                                                             |
| `--offset`, `-o`          | number  | 先頭からスキップする件数                                                                       |

`--content-type-category`には次の値を指定できます。指定しないときは、HTMLのページと、Content-Typeを取得できなかったページを返します。指定すると、PDFなど、HTML以外のコンテンツも取得できます。

```
html pdf csv word excel powerpoint image css javascript json
xml font audio video archive text other unknown
```

`--directory`を指定すると、そのディレクトリ自身のページと、その下にあるすべてのページが対象になります。`search-html`と`match-selector`の`--directory`も同じ規則です。`report`の`--html-dirs`もほぼ同じですが、複数のホストのページを含むアーカイブでは、完全なURLで指定する必要があります。

- `/`で区切って判定します。`/blog`を指定すると、`/blog`・`/blog/`・`/blog?page=2`・`/blog/2024/post`は対象になり、`/blogging`・`/en/blog/post`は対象になりません。
- パスだけ（`/blog`）を指定すると、すべてのホストが対象になります。URL（`https://example.com/blog`）を指定すると、そのホストだけが対象になります。スキームとポートは比較しません。
- スキームを省略した`example.com/blog`は、`/example.com/blog`というパスとして扱います。
- パスは保存しているURL（パーセントエンコードした形）と比較します。大文字と小文字は区別します。`%`と`_`は、ワイルドカードではなく、通常の文字として扱います。
- 空白だけの値やHTTP(S)以外のURLを指定すると、アーカイブを開く前にエラーになり、終了コード`1`で終了します。

### `page-detail`

```sh
npx @nitpicker/cli query ./site.nitpicker page-detail --url https://example.com/ --pretty
```

| オプション | 型             | 説明        |
| ---------- | -------------- | ----------- |
| `--url`    | string（必須） | ページのURL |

### `inbound-links`

```sh
npx @nitpicker/cli query ./site.nitpicker inbound-links --url https://example.com/ --pretty
npx @nitpicker/cli query ./site.nitpicker inbound-links --url https://example.com/ --limit 100 --cursor <前回のnextCursor>
```

| オプション       | 型             | 説明                                                       |
| ---------------- | -------------- | ---------------------------------------------------------- |
| `--url`          | string（必須） | ページのURL                                                |
| `--limit`, `-l`  | number         | 取得する件数の上限。`0`なら、件数（`total`）だけを取得する |
| `--offset`, `-o` | number         | 先頭からスキップする件数                                   |
| `--cursor`       | string         | 続きを取得する位置。前回の結果の`nextCursor`か`prevCursor` |
| `--direction`    | string         | `--cursor`の位置から取得する方向。`next`（既定）/`prev`    |

ビューア用に事前に集計したデータ（read model）を使用します。read modelがないアーカイブと、以前のバージョンで作成したread modelしかないアーカイブでは、エラーになります。その場合は、先に`viewer-build`を実行してください。

### `html`

```sh
npx @nitpicker/cli query ./site.nitpicker html --url https://example.com/ --max-length 20000
```

| オプション     | 型             | 説明                       |
| -------------- | -------------- | -------------------------- |
| `--url`        | string（必須） | ページのURL                |
| `--max-length` | number         | 取得するHTMLの文字数の上限 |

### `links`

```sh
npx @nitpicker/cli query ./site.nitpicker links --type broken --pretty
npx @nitpicker/cli query ./site.nitpicker links --type external --include-redirect-sources --pretty
npx @nitpicker/cli query ./site.nitpicker links --dest-url-pattern '%.pdf' --pretty
```

| オプション                   | 型      | 説明                                                                                  |
| ---------------------------- | ------- | ------------------------------------------------------------------------------------- |
| `--type`                     | string  | `broken`（リンク切れ）/`external`（外部リンク）/`all`（すべて。既定）                 |
| `--url-pattern`              | string  | リンク元かリンク先のURLで絞り込む（SQLの`LIKE`のパターン）                            |
| `--source-url-pattern`       | string  | リンク元のURLで絞り込む（SQLの`LIKE`のパターン）                                      |
| `--dest-url-pattern`         | string  | リンク先のURLで絞り込む（SQLの`LIKE`のパターン）                                      |
| `--status`                   | number  | リンク先のHTTPステータスが一致するリンクだけにする                                    |
| `--sort-by`                  | string  | `sourceUrl`（既定）/`destUrl`/`status`/`isExternal`/`textContent`                     |
| `--sort-order`               | string  | `asc`（既定）/`desc`                                                                  |
| `--include-redirect-sources` | boolean | リダイレクトをたどらずに、リンクに書かれているURLで判定する（原因を調べるときに使う） |
| `--limit`, `-l`              | number  | 取得する件数の上限                                                                    |
| `--offset`, `-o`             | number  | 先頭からスキップする件数                                                              |

リンク先がリダイレクトされるときは、最終的なリダイレクト先のURLとHTTPステータスで判定します。リンク切れとして扱うのは、HTTPステータスが404のリンクだけです。403や5xxは含みません。

### `resources`

```sh
npx @nitpicker/cli query ./site.nitpicker resources --content-type image/ --pretty
npx @nitpicker/cli query ./site.nitpicker resources --content-type-category font --sort-by referrerCount --sort-order desc --pretty
```

| オプション                | 型      | 説明                                                                                                    |
| ------------------------- | ------- | ------------------------------------------------------------------------------------------------------- |
| `--url-pattern`           | string  | リソースのURLで絞り込む（SQLの`LIKE`のパターン）                                                        |
| `--status`                | number  | HTTPステータスが一致するリソースだけにする                                                              |
| `--content-type`          | string  | Content-Typeの先頭の文字列で絞り込む（`image/`など）                                                    |
| `--content-type-category` | string  | Content-Typeの分類で絞り込む（値は`pages`と同じ）                                                       |
| `--is-external`           | boolean | 外部リソースだけにする（`--no-is-external`なら内部リソースだけにする）                                  |
| `--sort-by`               | string  | `url`/`status`/`statusText`/`contentType`/`contentLength`/`isExternal`/`referrerCount`/`compress`/`cdn` |
| `--sort-order`            | string  | `asc`/`desc`                                                                                            |
| `--limit`, `-l`           | number  | 取得する件数の上限                                                                                      |
| `--offset`, `-o`          | number  | 先頭からスキップする件数                                                                                |

アーカイブに保存するのは、リソースのURL・Content-Type・HTTPステータス・サイズなどです。CSS・JavaScript・フォントのファイルの中身は保存しません。フォントを使用しているかどうかを調べるときは、`--content-type-category font`を指定して、ブラウザが実際に取得したフォントファイルがあるかを確かめてください。

### `pages-by-resource`

```sh
npx @nitpicker/cli query ./site.nitpicker pages-by-resource --content-type-category font --pretty
npx @nitpicker/cli query ./site.nitpicker pages-by-resource --url-pattern '%fonts.example.net%' --resources-limit 5 --pretty
```

| オプション                | 型      | 説明                                                                   |
| ------------------------- | ------- | ---------------------------------------------------------------------- |
| `--url-pattern`           | string  | リソースのURLで絞り込む（SQLの`LIKE`のパターン）                       |
| `--content-type-category` | string  | リソースのContent-Typeの分類で絞り込む（値は`pages`と同じ）            |
| `--is-external`           | boolean | 外部リソースだけにする（`--no-is-external`なら内部リソースだけにする） |
| `--status`                | number  | HTTPステータスが一致するリソースだけにする                             |
| `--resources-limit`       | number  | ページごとに返す、一致したリソースのURLの数の上限。既定は`20`          |
| `--limit`, `-l`           | number  | 取得する件数の上限                                                     |
| `--offset`, `-o`          | number  | 先頭からスキップする件数                                               |

`--url-pattern`と`--content-type-category`は、どちらか一方を必ず指定してください（両方を指定してもかまいません）。

ページごとに、一致したリソースの数（`matchedResourceCount`）と、一致したリソースのURL（`matchedResources`。`--resources-limit`の件数まで）も返します。調べるリソースのURLが決まっているときは、`resource-referrers`を使ってください。

### `resource-hosts`

```sh
npx @nitpicker/cli query ./site.nitpicker resource-hosts --is-external --sort-by pageCount --pretty
```

| オプション       | 型      | 説明                                                                   |
| ---------------- | ------- | ---------------------------------------------------------------------- |
| `--is-external`  | boolean | 外部リソースだけにする（`--no-is-external`なら内部リソースだけにする） |
| `--sort-by`      | string  | `resourceCount`（既定）/`pageCount`/`host`                             |
| `--sort-order`   | string  | `asc`/`desc`。省略すると、`host`は昇順、ほかは降順になる               |
| `--limit`, `-l`  | number  | 取得する件数の上限                                                     |
| `--offset`, `-o` | number  | 先頭からスキップする件数                                               |

ホスト（ポートを含む）ごとに、リソースの数、参照しているページの数、Content-Typeの分類ごとの内訳（`categories`）を返します。外部サービスの利用状況を調べるときに使います。`data:` URIのリソースは、ホストがないので集計に含めません。

### `search-html`

```sh
npx @nitpicker/cli query ./site.nitpicker search-html --pattern 'fonts.example.org' --pretty
npx @nitpicker/cli query ./site.nitpicker search-html --pattern '/font-family\s*:\s*"?Sample/i' --directory /blog --limit 0
```

| オプション         | 型             | 説明                                                                         |
| ------------------ | -------------- | ---------------------------------------------------------------------------- |
| `--pattern`        | string（必須） | 検索する文字列か、`/pattern/flags`の形の正規表現（「パターンの仕様」を参照） |
| `--literal`        | boolean        | `/…/flags`の形でも、正規表現ではなく文字列として検索する                     |
| `--url-pattern`    | string         | 検索するページをURLで絞り込む（SQLの`LIKE`のパターン）                       |
| `--directory`      | string         | 検索するページをディレクトリで絞り込む（規則は`pages`と同じ）                |
| `--snippet-length` | number         | スニペットの文字数（Unicodeスカラー値の数）。既定は`160`                     |
| `--limit`, `-l`    | number         | 取得する件数の上限。`0`なら、件数（`total`）だけを取得する                   |
| `--offset`, `-o`   | number         | 先頭からスキップする件数                                                     |

保存したHTMLスナップショット（`html`で取得できるもの）を、文字列か正規表現で検索します。HTMLのソース全体を検索するので、`<script>`や`<style>`の中と、すべての属性も対象になります。アーカイブは変更しません。CSSやJavaScriptのファイルは、中身を保存していないので検索できません。

保存したHTMLをすべて展開して検索するので、大きなアーカイブでは時間がかかります。先に`--limit 0`を指定して、一致するページの数（`total`）を確かめることをおすすめします。

結果には次の値が含まれます。

| 値                   | 内容                                                                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `items[].url`        | 一致したページのURL                                                                                                                      |
| `items[].matchCount` | 一致した箇所の数（重なっている箇所は含まない）                                                                                           |
| `items[].snippet`    | 最初に一致した箇所と、その前後の文字列                                                                                                   |
| `total`              | 一致したページの数                                                                                                                       |
| `offset`/`limit`     | 適用した`--offset`と`--limit`の値                                                                                                        |
| `scannedSnapshots`   | 検索したHTMLスナップショットの数（内容が同じHTMLは1件として集計する）                                                                    |
| `candidatePages`     | 検索の対象になったページの数。HTMLスナップショットがあり、スキップされていないページを、`--url-pattern`と`--directory`で絞り込んだ後の数 |

`total`が`0`のときは、`candidatePages`も確かめてください。`--url-pattern`と`--directory`を指定せずに検索して`candidatePages`が`0`なら、HTMLは1件も保存されていません。ページの数に比べて極端に少なければ、HTMLが保存されていないページがあります。どちらの場合も、一致するページがないとは判断できません。

展開できないHTMLスナップショットがあると、終了コード`1`で終了します。詳しくは、[展開できないHTMLスナップショット](../README.md#展開できないhtmlスナップショット)を参照してください。

#### パターンの仕様

`--pattern`の値が`/pattern/flags`の形なら正規表現、それ以外なら文字列として検索します。`/assets/js/x`のように、最後の`/`の後ろにフラグではない文字があるものも、文字列として検索します。

`/static/images/`のように`/`で囲まれた文字列や、`/a/s`のように最後の`/`の後ろがフラグと同じ文字の文字列は、正規表現として扱います。文字列として検索するときは、`--literal`を付けてください。

使えるフラグは次のとおりです。

| フラグ      | 動作                                     |
| ----------- | ---------------------------------------- |
| `i`         | 大文字と小文字を区別しない               |
| `m`         | `^`と`$`が、各行の先頭と末尾にも一致する |
| `s`         | `.`が改行にも一致する                    |
| `g`/`u`     | 指定しなくても、常に有効                 |
| `d`/`v`/`y` | 使えない（エラーになる）                 |

正規表現の処理には、Rustの`regex`ライブラリを使用します。JavaScriptの正規表現とは次の点が違います。

| 構文                                                                     | 動作                                                                                                                                    |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| 後方参照（`\1`）、先読み（`(?=…)` `(?!…)`）、後読み（`(?<=…)` `(?<!…)`） | 使えない（エラーになる）                                                                                                                |
| `a{`（エスケープしていない`{`）、`a{,3}`、`[\w-.]`、`[^]`、`\0`、`\cJ`   | 使えない（エラーになる）。文字としての`{`は、`\{`と書く                                                                                 |
| `\<`、`\>`                                                               | 単語の境界に一致する。HTMLの`<`と`>`を検索するときは、エスケープしない                                                                  |
| `i`フラグ                                                                | Unicodeの規則に従って、大文字と小文字を同じとみなす。`k`は`K`（ケルビン記号、U+212A）にも一致する                                       |
| `\d`、`\w`、`\s`、`\b`                                                   | Unicodeの定義に従う。`\d`はUnicodeの数字に、`\w`は日本語や`é`にも一致する                                                               |
| `.`                                                                      | `\r`と`\n`以外の1文字（Unicodeスカラー値）に一致する。1つのUnicodeスカラー値で表す絵文字は、1文字として扱う。U+2028とU+2029にも一致する |
| `m`フラグの`^`と`$`                                                      | `\n`、`\r`、`\r\n`を行の区切りとして扱う                                                                                                |
| `(?i)`、`(?x)`など                                                       | Rustのインラインフラグとして使える                                                                                                      |

検索にかかる時間はHTMLの長さに比例します。パターンが原因で、極端に遅くなることはありません。

次のパターンを指定すると、アーカイブを開く前に、理由を表示して終了コード`1`で終了します。

- 使えない構文やフラグを含むパターン
- コンパイル後のサイズが上限を超える、巨大なパターン
- 空文字列に一致するパターン（すべての位置に一致してしまうため）

単語の境界を表す`\b`は、文字ではなく位置に一致しますが、使えます。`matchCount`は、一致した位置の数になります。`^`や`$`だけのパターンは、空文字列に一致するので使えません。

スニペットは、HTML全体の連続する空白（JavaScriptの`\s`と同じ範囲）を1つの半角スペースに置き換えてから、最初に一致した箇所を中心に、`--snippet-length`の文字数だけ抽出したものです。先に空白を置き換えるので、インデントが深いHTMLでも、必要な長さの文字列を取得できます。抽出した文字列の前後の空白は除去します。`--snippet-length`に指定できるのは、0以上4,294,967,295以下の整数です（`0`なら、スニペットは空文字列になります）。ほかの値を指定すると、終了コード`1`で終了します（MCPサーバーでは、エラーの結果（`isError`）を返します）。

### `match-selector`

```sh
npx @nitpicker/cli query ./site.nitpicker match-selector --selector 'nav > a[href^="/products/"]' --pretty
npx @nitpicker/cli query ./site.nitpicker match-selector --selector 'img:not([alt]), a[target="_blank"]:not([rel~="noopener"])' --limit 0
npx @nitpicker/cli query ./site.nitpicker match-selector --selector 'table:not([class])' --directory /news --limit 0
```

| オプション       | 型             | 説明                                                                    |
| ---------------- | -------------- | ----------------------------------------------------------------------- |
| `--selector`     | string（必須） | CSSセレクタ。カンマで区切って複数指定できる（「使えるセレクタ」を参照） |
| `--url-pattern`  | string         | 判定するページをURLで絞り込む（SQLの`LIKE`のパターン）                  |
| `--directory`    | string         | 判定するページをディレクトリで絞り込む（規則は`pages`と同じ）           |
| `--limit`, `-l`  | number         | 取得する件数の上限。`0`なら、件数（`total`）だけを取得する              |
| `--offset`, `-o` | number         | 先頭からスキップする件数                                                |

保存したHTMLスナップショットに、セレクタに一致する要素が1つ以上あるページを返します。判定にDOMは使用しません（「HTMLの解釈規則」を参照）。一致した要素の位置や数は返しません。アーカイブは変更しません。MCPの`match_selector`も同じ関数を使用し、同じ絞り込みを指定すると、同じ結果を返します。

対象になるページは`search-html`と同じです。時間がかかること、`candidatePages`の見方、展開できないスナップショットがあると終了コード`1`で終了することも、`search-html`と同じです。

結果には次の値が含まれます。

| 値                     | 内容                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------ |
| `selector`             | 指定したセレクタ                                                                           |
| `items`                | 一致したページの`pageId`と`url`（`pageId`の順）                                            |
| `total`                | 一致したページの数                                                                         |
| `offset`/`limit`       | 適用した`--offset`と`--limit`の値                                                          |
| `scannedSnapshots`     | 判定したHTMLスナップショットの数（内容が同じHTMLは1件として集計する）                      |
| `candidatePages`       | 判定の対象になったページの数（数え方は`search-html`と同じ）                                |
| `matchedSnapshots`     | 一致したHTMLスナップショットの数                                                           |
| `prefilteredSnapshots` | セレクタに一致するために必要な文字列が現れず、タグを解析せずに除外したスナップショットの数 |
| `tokenizedSnapshots`   | 要素の親子関係まで解析して判定したスナップショットの数                                     |

最後の2つの値は、どの方法で判定したかを表します。判定は時間のかからない方法から順に行います。

1. セレクタに一致するために必要な文字列（タグ名、id、クラス、属性値など）が、セレクタに書いた順に、HTMLに現れるかを確認します（ASCIIの大文字と小文字は区別しません）。現れなければ、一致しないと判定します（`prefilteredSnapshots`）。`:not(.zz) > :not(.yy)`のように、必要な文字列が決まらないセレクタでは、この確認を省略します。
2. `img[alt]`や`.nav`のように、1つの開始タグだけで一致するかどうかが決まるセレクタは、開始タグだけを走査して判定します。
3. それ以外のセレクタと、`template`要素を含むHTMLは、要素の親子関係まで解析して判定します（`tokenizedSnapshots`）。結合子、順番の条件（`:first-child`や`:nth-child()`など）、`<`か`>`を含む属性値のどれかを使用するセレクタが該当します。

#### 使えるセレクタ

| 種類           | 使えるもの                                                                                                                              |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 要素           | `*`、タグ名、`.class`、`#id`                                                                                                            |
| 属性           | `[attr]` `[attr=v]` `[attr~=v]` `[attr\|=v]` `[attr^=v]` `[attr$=v]` `[attr*=v]`（`i`フラグと`s`フラグも使える）                        |
| 結合子         | 子孫（`a b`）、子（`a > b`）                                                                                                            |
| 疑似クラス     | `:first-child`、`:nth-child(An+B)`、`:first-of-type`、`:nth-of-type(An+B)`、`:not()`（中に書けるのは、結合子を含まないセレクタ1つだけ） |
| 複数のセレクタ | カンマで区切ったリスト                                                                                                                  |

次のセレクタは使えません。指定すると、アーカイブを開く前に、使えるセレクタの一覧を表示して終了コード`1`で終了します（MCPサーバーでは、エラーの結果（`isError`）を返します）。

- 後に続くHTMLがないと判定できないもの（`+`と`~`の結合子、`:last-child`、`:only-child`、`:nth-last-*`、`:has()`）
- `:is()`、`:where()`、`:root`、`:empty`など、上の表にない疑似クラス
- 疑似要素
- 名前空間
- `:nth-child()`の`of S`
- `:not()`の中に書いた、カンマで区切ったリスト、結合子、別の`:not()`
- ペアになっていないサロゲートを含むもの（コピーしたときに途切れた絵文字など。HTMLはUTF-8で保存するので、この文字は含まれない）

#### HTMLの解釈規則

保存したHTMLを、次の規則で要素のツリーとして解釈し、セレクタに一致するかを判定します。元のDOMに対する判定と、結果が一致するとは限りません。異なるDOMが、同じHTMLになることがあるためです。たとえば、`</script><img><script>`というテキストが入った`script`のDOMと、空の`script`・`img`・空の`script`が並ぶDOMは、同じHTMLになります。

1. `<!--`から最初の`-->`まで、`<![CDATA[`から最初の`]]>`まで、`<!`から最初の`>`までは、タグとして扱いません。
2. `script`・`style`・`xmp`・`iframe`・`noembed`・`noframes`・`plaintext`・`noscript`は、開始タグだけを要素として判定し、内容は解析しません。
   - 内容は終了タグの前までとします。終了タグは、`</名前`の後に空白・`/`・`>`のどれかが続くものです。終了タグがないときと`plaintext`では、HTMLの末尾までを内容とします。
   - 名前だけで判定するので、`svg`の中にある同じ名前の要素も同じ扱いになります。
   - `noscript`も含めるのは、JavaScriptが有効なブラウザでは、中の要素がテキストとして出力されるためです。
3. そのほかの要素は、開始タグと終了タグを対応付けて、要素のツリーを構築します。
   - HTMLの仕様にある、省略された終了タグを補う規則は適用しません。`<p><div></div></p>`は`p > div`に一致します。
   - 空要素（`br`や`img`など、終了タグがない要素）と、`/>`で終わる要素には、子要素がないものとします。
   - 終了タグの名前が、開いている要素のうち一番内側のものと違うときは、その終了タグを無視します。閉じられていない要素は開いたままとします。`<div><b></div><p>`では、`p`は`b`の子になります。
   - 開始タグの属性は、HTMLの仕様と同じ規則で解釈します。名前は、空白・`/`・`>`・`=`の前までです。値は、二重引用符か一重引用符で囲まれた範囲です。引用符がなければ、空白か`>`の前までです。引用符の中の`<`と`>`は、タグの始まりや終わりとして扱いません。
   - 属性名には`"`が含まれていてもかまいません。ソースの引用符が欠けていると、ブラウザがこの形で出力するためです。
   - `>`で閉じられていない開始タグは、テキストとして扱います。
4. `template`要素自身は判定の対象ですが、中にある要素は対象にしません（`querySelectorAll`と同じです）。
5. 名前と値は次の規則で比較します。
   - タグ名と属性名は、大文字と小文字を区別しません。DOMでは大文字と小文字を区別するSVGの`linearGradient`も、`lineargradient`で一致します。
   - 属性値は、`i`フラグを付けない限り、大文字と小文字を区別します。ただし、`type`・`rel`・`lang`・`target`・`method`のように、HTMLの仕様が区別しないと定めている属性は、`s`フラグを付けない限り区別しません。
   - 大文字と小文字を区別しない比較の対象は、ASCIIの文字だけです（`K`（ケルビン記号、U+212A）は`k`に一致しません）。
   - 属性値の文字参照は、`&amp;` `&lt;` `&gt;` `&quot;` `&nbsp;`だけを元の文字に戻します。
   - `~=`は、ASCIIの空白だけを区切りとして扱います。
   - 同じ名前の属性が複数あるときは、最初のものを使用します。
   - UTF-8として正しくないバイトは、U+FFFDとして扱います。

この規則は、ブラウザが出力したHTMLを前提にしています。ほかの方法で生成されたHTMLの結果は保証しません。

### `images`

```sh
npx @nitpicker/cli query ./site.nitpicker images --missing-alt --pretty
```

| オプション              | 型      | 説明                                                                                         |
| ----------------------- | ------- | -------------------------------------------------------------------------------------------- |
| `--missing-alt`         | boolean | `alt`がない画像か、`alt`が空の画像だけにする                                                 |
| `--missing-dimensions`  | boolean | 表示したときの幅か高さが`0`の画像だけにする（`width`属性や`height`属性の有無では判定しない） |
| `--oversized-threshold` | number  | 元の画像の幅か高さが、指定した値（px）を超える画像だけにする                                 |
| `--url-pattern`         | string  | 画像のURLで絞り込む（SQLの`LIKE`のパターン）                                                 |
| `--limit`, `-l`         | number  | 取得する件数の上限                                                                           |
| `--offset`, `-o`        | number  | 先頭からスキップする件数                                                                     |

### `duplicates`

```sh
npx @nitpicker/cli query ./site.nitpicker duplicates --field title --pretty
```

| オプション       | 型     | 説明                                                       |
| ---------------- | ------ | ---------------------------------------------------------- |
| `--field`        | string | 比較する項目。`title`（既定）/`description`                |
| `--pages-limit`  | number | グループごとに返すURLの数の上限。既定は`20`                |
| `--limit`, `-l`  | number | 取得するグループの数の上限。既定は`50`                     |
| `--offset`, `-o` | number | 先頭からスキップするグループの数                           |
| `--cursor`       | string | 続きを取得する位置。前回の結果の`nextCursor`か`prevCursor` |
| `--direction`    | string | `--cursor`の位置から取得する方向。`next`（既定）/`prev`    |

タイトルかdescriptionが同じページをグループにして返します。本文は比較しません。

`--pages-limit`・`--cursor`・`--direction`は、read modelを使用するときだけ有効です。read modelがないアーカイブと、以前のバージョンで作成したread modelしかないアーカイブでは、無視されます（グループのURLをすべて返し、`nextCursor`は`null`になります）。使うときは、先に`viewer-build`を実行してください。

### `duplicate-bodies`

```sh
npx @nitpicker/cli query ./site.nitpicker duplicate-bodies --pretty
```

| オプション       | 型     | 説明                                   |
| ---------------- | ------ | -------------------------------------- |
| `--limit`, `-l`  | number | 取得するグループの数の上限。既定は`50` |
| `--offset`, `-o` | number | 先頭からスキップするグループの数       |

`<body>`の内容が同じページを、グループにして返します（ページの数が多い順）。

次の2つは違いとみなしません。そのため、商品コードだけが違うページも、同じグループになることがあります。

- 英字と数字が混ざった8文字以上の文字列（アクセスするたびに変わるIDなど）
- URLの末尾の`/index.html`などの有無

本文のハッシュを記録していない古いアーカイブでは、エラーになります。その場合は、先に`viewer-build`を実行してください。

### `duplicate-clusters`

```sh
npx @nitpicker/cli query ./site.nitpicker duplicate-clusters --min-count 100 --pretty
```

| オプション       | 型     | 説明                                           |
| ---------------- | ------ | ---------------------------------------------- |
| `--min-count`    | number | グループに含まれるページの数の下限。既定は`10` |
| `--pages-limit`  | number | グループごとに返すURLの数の上限。既定は`20`    |
| `--limit`, `-l`  | number | 取得するグループの数の上限。既定は`50`         |
| `--offset`, `-o` | number | 先頭からスキップするグループの数               |

`<body>`の内容とタイトルがどちらも同じページをグループにして返します。同じ内容のページを際限なく生成するURL（クローラートラップ）を見つけるときに使います。

クローラートラップの可能性が高い順に返します。具体的には、`og:url`がそのページ自身のURLと違うページの割合（`ogUrlMismatchRatio`）が高い順、割合が同じならページの数が多い順です。

`duplicate-bodies`と同じように、古いアーカイブではエラーになるので、先に`viewer-build`を実行してください。

### `dedupe-cap-events`

```sh
npx @nitpicker/cli query ./site.nitpicker dedupe-cap-events --pretty
```

| オプション       | 型     | 説明                     |
| ---------------- | ------ | ------------------------ |
| `--limit`, `-l`  | number | 取得する件数の上限       |
| `--offset`, `-o` | number | 先頭からスキップする件数 |

[クロール抑制](./crawl.md#クロール抑制--dedupe-cap)の履歴を新しい順に返します。

| 値                    | 内容                                                                         |
| --------------------- | ---------------------------------------------------------------------------- |
| `shape_key`           | 抑制したURL形状                                                              |
| `sample_url`          | そのURL形状に該当するURLの例                                                 |
| `effective_threshold` | 抑制を開始したときのしきい値（`--dedupe-cap`の値か、条件に応じて減らした値） |
| `rejected_count`      | 抑制を開始した後に除外したリンクの数。クロールが完了しなかったときは`null`   |
| `captured_page_count` | そのURL形状に該当し、アーカイブに記録されているページの数                    |

`pages`の`--dedupe-cap-event-id`に`id`の値を指定すると、該当するページの一覧を取得できます。

### `mismatches`

```sh
npx @nitpicker/cli query ./site.nitpicker mismatches --type canonical --pretty
```

| オプション       | 型             | 説明                                                       |
| ---------------- | -------------- | ---------------------------------------------------------- |
| `--type`         | string（必須） | 比較する項目。`canonical`/`og:title`/`og:description`      |
| `--limit`, `-l`  | number         | 取得する件数の上限                                         |
| `--offset`, `-o` | number         | 先頭からスキップする件数                                   |
| `--cursor`       | string         | 続きを取得する位置。前回の結果の`nextCursor`か`prevCursor` |
| `--direction`    | string         | `--cursor`の位置から取得する方向。`next`（既定）/`prev`    |

`canonical`はページのURLと、`og:title`はタイトルと、`og:description`はdescriptionと比較して、一致しないページを返します。

`--cursor`と`--direction`は、`duplicates`と同じように、read modelを使用するときだけ有効です。

### `headers`

```sh
npx @nitpicker/cli query ./site.nitpicker headers --missing-only --pretty
```

| オプション       | 型      | 説明                                           |
| ---------------- | ------- | ---------------------------------------------- |
| `--missing-only` | boolean | 設定されていないヘッダーがあるページだけにする |
| `--limit`, `-l`  | number  | 取得する件数の上限                             |
| `--offset`, `-o` | number  | 先頭からスキップする件数                       |

内部ページごとに、次のセキュリティヘッダーがあるかどうかを返します。

- `Content-Security-Policy`
- `X-Frame-Options`
- `X-Content-Type-Options`
- `Strict-Transport-Security`

### `resource-referrers`

```sh
npx @nitpicker/cli query ./site.nitpicker resource-referrers --url https://example.com/app.css --pretty
```

| オプション      | 型             | 説明                                         |
| --------------- | -------------- | -------------------------------------------- |
| `--url`         | string（必須） | リソースのURL                                |
| `--limit`, `-l` | number         | 取得する件数の上限                           |
| `--cursor`      | string         | 続きを取得する位置。前回の結果の`nextCursor` |

### `error-kinds`

```sh
npx @nitpicker/cli query ./site.nitpicker error-kinds --pretty
```

クロールに失敗した原因を、ホスト・種類（`kind`）・判定（`attribution`）の組み合わせごとに集計します。`attribution`は、`outages`の期間に起きた失敗なら`network`、それ以外なら`site`です。固有のオプションはありません。

### `outages`

```sh
npx @nitpicker/cli query ./site.nitpicker outages --pretty
```

| オプション       | 型     | 説明                     |
| ---------------- | ------ | ------------------------ |
| `--limit`, `-l`  | number | 取得する件数の上限       |
| `--offset`, `-o` | number | 先頭からスキップする件数 |

クロールを実行した環境のネットワークが切れていた（または、その疑いがある）期間を新しい順に返します。開始（`started_at`）と終了（`ended_at`）の時刻、検出に使用したホスト（`probe_host`）などを確認できます。

### `pages-by-technology`/`count-pages-by-technology`

```sh
npx @nitpicker/cli query ./site.nitpicker pages-by-technology --technology "Next.js" --pretty
npx @nitpicker/cli query ./site.nitpicker count-pages-by-technology --technology "Next.js" --min-confidence 50
```

| オプション         | 型             | 説明                                                                                                                         |
| ------------------ | -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `--technology`     | string（必須） | 技術の名前（`Next.js`、`Google Tag Manager`など）                                                                            |
| `--min-confidence` | number         | 確信度の下限（0〜100）                                                                                                       |
| `--signal-type`    | string         | 検出の根拠の種類。`wappalyzer`/`meta-generator`/`html-marker`/`url-pattern`/`scoped-attr`/`weak-marker`/`js-license-comment` |
| `--limit`, `-l`    | number         | 取得する件数の上限（`pages-by-technology`だけ）                                                                              |
| `--offset`, `-o`   | number         | 先頭からスキップする件数（`pages-by-technology`だけ）                                                                        |

### `pages-by-jsonld-type`/`count-pages-by-jsonld-type`

```sh
npx @nitpicker/cli query ./site.nitpicker pages-by-jsonld-type --type Article --pretty
npx @nitpicker/cli query ./site.nitpicker count-pages-by-jsonld-type --type Product
```

| オプション       | 型             | 説明                                                   |
| ---------------- | -------------- | ------------------------------------------------------ |
| `--type`         | string（必須） | JSON-LDの型（`@type`の値）                             |
| `--limit`, `-l`  | number         | 取得する件数の上限（`pages-by-jsonld-type`だけ）       |
| `--offset`, `-o` | number         | 先頭からスキップする件数（`pages-by-jsonld-type`だけ） |

### `technology-inventory`

```sh
npx @nitpicker/cli query ./site.nitpicker technology-inventory --pretty
```

サイト全体で検出した技術ごとに、検出したページの数と、確信度の平均を返します。固有のオプションはありません。

### `page-jsonld`

```sh
npx @nitpicker/cli query ./site.nitpicker page-jsonld --url https://example.com/ --pretty
npx @nitpicker/cli query ./site.nitpicker page-jsonld --url https://example.com/ --full --pretty
```

| オプション | 型             | 説明                                                    |
| ---------- | -------------- | ------------------------------------------------------- |
| `--url`    | string（必須） | ページのURL                                             |
| `--full`   | boolean        | 元のテキスト（`raw`）と、解析した結果（`parsed`）も返す |

### `page-jsonld-overview`

```sh
npx @nitpicker/cli query ./site.nitpicker page-jsonld-overview --url https://example.com/ --pretty
```

| オプション | 型             | 説明        |
| ---------- | -------------- | ----------- |
| `--url`    | string（必須） | ページのURL |

### `page-technologies`

```sh
npx @nitpicker/cli query ./site.nitpicker page-technologies --url https://example.com/ --pretty
```

| オプション | 型             | 説明        |
| ---------- | -------------- | ----------- |
| `--url`    | string（必須） | ページのURL |

指定したページで検出した技術を確信度が高い順に返します。技術ごとに、分類（`category`）、バージョン（`version`）、検出の根拠（`signals`）を確認できます。

### `isolated-pages`

```sh
npx @nitpicker/cli query ./site.nitpicker isolated-pages --pretty
```

| オプション       | 型     | 説明                     |
| ---------------- | ------ | ------------------------ |
| `--limit`, `-l`  | number | 取得する件数の上限       |
| `--offset`, `-o` | number | 先頭からスキップする件数 |

`crawl --inventory`で取り込んだページのうち、孤立ページを返します。孤立ページは、通常のクロールでは見つからず、取り込んだほかのページともリンクでつながっていないページです。

### `isolated-clusters`

```sh
npx @nitpicker/cli query ./site.nitpicker isolated-clusters --pretty
```

| オプション       | 型     | 説明                     |
| ---------------- | ------ | ------------------------ |
| `--limit`, `-l`  | number | 取得する件数の上限       |
| `--offset`, `-o` | number | 先頭からスキップする件数 |

`crawl --inventory`で取り込んだページのうち、孤立集合を返します。孤立集合は、互いにリンクでつながっているものの、通常のクロールでは見つからなかった、2ページ以上のまとまりです。

### `get-isolated-cluster`

```sh
npx @nitpicker/cli query ./site.nitpicker get-isolated-cluster --representative-url https://example.com/orphan/ --pretty
```

| オプション             | 型             | 説明                                               |
| ---------------------- | -------------- | -------------------------------------------------- |
| `--representative-url` | string（必須） | `isolated-clusters`の結果にある`representativeUrl` |

### `unused-resources`

```sh
npx @nitpicker/cli query ./site.nitpicker unused-resources --pretty
```

| オプション       | 型     | 説明                     |
| ---------------- | ------ | ------------------------ |
| `--limit`, `-l`  | number | 取得する件数の上限       |
| `--offset`, `-o` | number | 先頭からスキップする件数 |

内部リソースのうち、アーカイブのどのページからも参照されていないものを返します。`crawl --inventory`で取り込んだリソースかどうかは、`source`で確認できます。

### `list-reconcile-runs`

```sh
npx @nitpicker/cli query ./site.nitpicker list-reconcile-runs --pretty
```

| オプション       | 型     | 説明                     |
| ---------------- | ------ | ------------------------ |
| `--limit`, `-l`  | number | 取得する件数の上限       |
| `--offset`, `-o` | number | 先頭からスキップする件数 |

`crawl --inventory`と`crawl --recrawl`の実行履歴（`list_reconcile_runs`テーブル）を新しい順に返します。`list_label`が`inventory-`で始まるものは`--inventory`、`recrawl-`で始まるものは`--recrawl`の履歴です。

### `console-logs`

```sh
npx @nitpicker/cli query ./site.nitpicker console-logs --type error --sort-by totalCount --sort-order desc --pretty
```

| オプション       | 型     | 説明                                                   |
| ---------------- | ------ | ------------------------------------------------------ |
| `--type`         | string | コンソールログの種類（`error`/`warn`/`pageerror`など） |
| `--sort-by`      | string | `totalCount`（既定）/`pageCount`/`text`/`type`         |
| `--sort-order`   | string | `asc`/`desc`（既定）                                   |
| `--limit`, `-l`  | number | 取得する件数の上限                                     |
| `--offset`, `-o` | number | 先頭からスキップする件数                               |

クロール中に記録したコンソールログとページのエラーを、サイト全体で内容ごとに集計します。`pageCount`は発生したページの数、`totalCount`は発生した回数の合計です。

### `page-console-logs`

```sh
npx @nitpicker/cli query ./site.nitpicker page-console-logs --url https://example.com/ --pretty
```

| オプション | 型             | 説明        |
| ---------- | -------------- | ----------- |
| `--url`    | string（必須） | ページのURL |

指定したページで記録したコンソールログとページのエラーを、発生した順に返します。引数（`args`）、発生箇所、スタックトレース（`pageerror`だけ）も返します。

### `match-urls`

```sh
npx @nitpicker/cli query ./site.nitpicker match-urls --urls ./urls.txt --pretty
```

| オプション | 型             | 説明                                                                      |
| ---------- | -------------- | ------------------------------------------------------------------------- |
| `--urls`   | string（必須） | URLリストのファイル。1行に1つのURLを書く。空行と、`#`で始まる行は無視する |

リストの各URLが、アーカイブにどう記録されているかをリストの順に返します。`report -H --urls`や`report -S --urls`のレポートに出力されなかったURLについて、理由を調べるときに使います。

| 値             | 内容                                                                                   |
| -------------- | -------------------------------------------------------------------------------------- |
| `results`      | URLごとの詳細（`found`、`isTarget`、`isExternal`、`isSkipped`、`redirectDestUrl`など） |
| `invalidLines` | URLとして解釈できなかった行                                                            |
| `summary`      | 件数の集計（`total`、`invalid`、`found`、`notFound`、`foundNotTarget`）                |

`found`が`true`でも、ページの内容を取得しているとは限りません。`found`が表すのは、そのURLがアーカイブに記録されていることだけです。取得の対象になったかどうかは、`isTarget`で確かめてください。

`isTarget`が`false`になるのは、次の場合です。

| URLの種類                  | 見分け方                    | ビューアの「サマリー」「ページ」                               | `report --urls` |
| -------------------------- | --------------------------- | -------------------------------------------------------------- | --------------- |
| リダイレクト元             | `redirectDestUrl`に値がある | 含まれる                                                       | 含まれる        |
| 外部ページ                 | `isExternal`が`true`        | 含まれる（「ページ」では、絞り込みで「外部」を選んだときだけ） | 含まれない      |
| スキップしたページ         | `isSkipped`が`true`         | 含まれない                                                     | 含まれない      |
| 内容を取得していないページ | 上のどれにも該当しない      | 含まれない                                                     | 含まれない      |

外部ページ（リダイレクト元を除く）のうち、「サマリー」と「ページ」に含まれるのは、取得したページだけです。`--no-fetch-external`を指定したときなど、一度も取得していないページ（`lastCrawledAt`が`null`）は含まれません。`crawl --list`か`crawl --list-file`で作成したアーカイブでは、リダイレクト元も、リストに指定したURLだけが含まれます。

「内容を取得していないページ」は、タイトルなどのメタデータだけを取得したページ、`crawl --inventory`で登録しただけのページ、リンクを検出しただけのページのどれかです。`status`は、`200`のことも`null`のこともあります。件数は`summary.foundNotTarget`で確認できます。取得するには`crawl <archive> --recrawl <urls.txt>`を実行してください。

`isTarget`が`true`でも、次のページは、ビューアの「サマリー」「ページ」と`report --urls`に含まれません。

- まだ取得していないページ
- 同じページを表す別のURLに統合したページ
- `crawl --list`か`crawl --list-file`で作成したアーカイブの内部ページのうち、リストに指定したURLでも、そのリダイレクト先や統合先でもないページ

PDFなど、HTML以外のファイルは、`report --urls`と、「ページ」の既定の表示には含まれません（「サマリー」の総コンテンツ数には含まれます）。

## 全オプション一覧

| オプション                   | 型      | 使えるサブコマンド                                                                                                                                                       |
| ---------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--limit`, `-l`              | number  | 一覧やグループを返すサブコマンド（`error-kinds`/`technology-inventory`/`page-jsonld`/`page-technologies`/`page-console-logs`/`match-urls`/`get-isolated-cluster`を除く） |
| `--offset`, `-o`             | number  | `--limit`を使えるサブコマンド（`resource-referrers`を除く）                                                                                                              |
| `--cursor`                   | string  | `inbound-links`/`duplicates`/`mismatches`/`resource-referrers`                                                                                                           |
| `--direction`                | string  | `inbound-links`/`duplicates`/`mismatches`                                                                                                                                |
| `--url`                      | string  | `page-detail`/`inbound-links`/`html`/`resource-referrers`/`page-jsonld`/`page-jsonld-overview`/`page-technologies`/`page-console-logs`                                   |
| `--status`                   | number  | `pages`/`links`/`resources`/`pages-by-resource`                                                                                                                          |
| `--status-min`               | number  | `pages`                                                                                                                                                                  |
| `--status-max`               | number  | `pages`                                                                                                                                                                  |
| `--is-external`              | boolean | `pages`/`resources`/`pages-by-resource`/`resource-hosts`                                                                                                                 |
| `--missing-title`            | boolean | `pages`                                                                                                                                                                  |
| `--missing-description`      | boolean | `pages`                                                                                                                                                                  |
| `--noindex`                  | boolean | `pages`                                                                                                                                                                  |
| `--is-dedupe-capped`         | boolean | `pages`                                                                                                                                                                  |
| `--dedupe-cap-event-id`      | number  | `pages`                                                                                                                                                                  |
| `--url-pattern`              | string  | `pages`/`links`/`resources`/`pages-by-resource`/`search-html`/`match-selector`/`images`                                                                                  |
| `--source-url-pattern`       | string  | `links`                                                                                                                                                                  |
| `--dest-url-pattern`         | string  | `links`                                                                                                                                                                  |
| `--include-redirect-sources` | boolean | `links`                                                                                                                                                                  |
| `--directory`                | string  | `pages`/`search-html`/`match-selector`                                                                                                                                   |
| `--sort-by`                  | string  | `pages`/`links`/`resources`/`resource-hosts`/`console-logs`                                                                                                              |
| `--sort-order`               | string  | `pages`/`links`/`resources`/`resource-hosts`/`console-logs`                                                                                                              |
| `--type`                     | string  | `links`/`mismatches`/`pages-by-jsonld-type`/`count-pages-by-jsonld-type`/`console-logs`                                                                                  |
| `--content-type`             | string  | `resources`                                                                                                                                                              |
| `--content-type-category`    | string  | `pages`/`resources`/`pages-by-resource`                                                                                                                                  |
| `--resources-limit`          | number  | `pages-by-resource`                                                                                                                                                      |
| `--pattern`                  | string  | `search-html`                                                                                                                                                            |
| `--literal`                  | boolean | `search-html`                                                                                                                                                            |
| `--snippet-length`           | number  | `search-html`                                                                                                                                                            |
| `--selector`                 | string  | `match-selector`                                                                                                                                                         |
| `--missing-alt`              | boolean | `images`                                                                                                                                                                 |
| `--missing-dimensions`       | boolean | `images`                                                                                                                                                                 |
| `--oversized-threshold`      | number  | `images`                                                                                                                                                                 |
| `--field`                    | string  | `duplicates`                                                                                                                                                             |
| `--pages-limit`              | number  | `duplicates`/`duplicate-clusters`                                                                                                                                        |
| `--min-count`                | number  | `duplicate-clusters`                                                                                                                                                     |
| `--missing-only`             | boolean | `headers`                                                                                                                                                                |
| `--max-length`               | number  | `html`                                                                                                                                                                   |
| `--technology`               | string  | `pages-by-technology`/`count-pages-by-technology`                                                                                                                        |
| `--min-confidence`           | number  | `pages-by-technology`/`count-pages-by-technology`                                                                                                                        |
| `--signal-type`              | string  | `pages-by-technology`/`count-pages-by-technology`                                                                                                                        |
| `--full`                     | boolean | `page-jsonld`                                                                                                                                                            |
| `--representative-url`       | string  | `get-isolated-cluster`                                                                                                                                                   |
| `--urls`                     | string  | `match-urls`                                                                                                                                                             |
| `--pretty`                   | boolean | すべて                                                                                                                                                                   |

## ネイティブ処理の環境変数

HTMLの検索やURLの並べ替えなど、Rustで書いた処理（ネイティブ処理）が使用するスレッドの数と、同時に実行する処理の数は、環境変数で変更できます。

| 環境変数                       | 既定値     | 内容                                                           |
| ------------------------------ | ---------- | -------------------------------------------------------------- |
| `NITPICKER_NATIVE_THREADS`     | 論理コア数 | ネイティブ処理に使用するスレッドの数                           |
| `NITPICKER_NATIVE_CONCURRENCY` | 1          | 同時に実行する非同期のネイティブ処理の数（超えた分は待機する） |

正の整数以外を指定すると、処理を開始する前にエラーになり、終了コード`1`で終了します。詳しくは、[@nitpicker/core](../../core/README.md)を参照してください。
