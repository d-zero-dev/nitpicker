# pipeline

`crawl`と`report`を、1つのコマンドで続けて実行します。

## 基本形

```sh
npx @nitpicker/cli pipeline <URL> [options]
npx @nitpicker/cli pipeline --list-file <urls.txt> [options]
```

例：

```sh
npx @nitpicker/cli pipeline https://example.com
npx @nitpicker/cli pipeline https://example.com --sheet <Google Sheets URL> --all
npx @nitpicker/cli pipeline --list-file ./urls.txt --sheet <Google Sheets URL> --all
```

`--list`か`--list-file`を指定したときは、リストのURLだけを取得します。このときは、`<URL>`を省略できます。

`report`を実行するのは、`--sheet`を指定したときだけです。指定しないと、`crawl`だけを実行します。

`crawl`でエラーが発生したときは、`report`を実行せずに終了します。外部リンクのエラーだけが発生したときも同じです。このときはアーカイブが作成されているので、[`report`](./report.md)コマンドでレポートを生成できます。

`crawl`と同じように、Chromeが必要です。詳しくは、[Puppeteer用のChrome](./crawl.md#puppeteer用のchrome)を参照してください。

## オプション一覧

### crawlのオプション

詳しい説明は、[`crawl`](./crawl.md)を参照してください。

| オプション                               | 型               | 説明                                                                                                                         |
| ---------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `--recursive`/`--no-recursive`           | boolean          | 見つかったリンク先もクロールするか。既定は有効                                                                               |
| `--single`                               | boolean          | 指定した1つのURLだけを取得し、リンク先はクロールしない                                                                       |
| `--list`                                 | string（複数可） | 指定したURLだけを取得し、リンク先はクロールしない                                                                            |
| `--list-file`                            | string           | ファイルに書いたURLだけを取得し、リンク先はクロールしない                                                                    |
| `--exclude`                              | string（複数可） | 除外するページのパス（globパターン）                                                                                         |
| `--exclude-keyword`                      | string（複数可） | 除外するキーワード。本文にキーワードが含まれるページを除外する                                                               |
| `--exclude-url`                          | string（複数可） | 除外するURLの先頭の文字列                                                                                                    |
| `--disable-queries`, `-Q`                | boolean          | URLのクエリ文字列を除去してクロールする                                                                                      |
| `--dedupe-cap`                           | number           | 同じ内容のページが何件見つかったら、クロールを抑制するか。既定は`10`、`0`なら無効                                            |
| `--dedupe-map-cap`                       | number           | `--dedupe-cap`で同時に記憶するURL形状（[クロール抑制](./crawl.md#クロール抑制--dedupe-cap)を参照）の数の上限。既定は`100000` |
| `--interval`, `-I`                       | number           | リクエストの間隔（ミリ秒）                                                                                                   |
| `--parallels`, `-P`                      | number           | 同時に取得するページの数                                                                                                     |
| `--retry`                                | number           | ページの取得に失敗したときに再試行する回数。既定は`3`                                                                        |
| `--max-auto-retry`                       | number           | クロールの終了時に未取得のページが残っているとき、自動でクロールを再試行する回数。既定は`3`、`0`なら再試行しない             |
| `--image`/`--no-image`                   | boolean          | 画像を取得するか。既定は有効                                                                                                 |
| `--fetch-external`/`--no-fetch-external` | boolean          | 外部リンクを取得するか。既定は有効                                                                                           |
| `--user-agent`                           | string           | リクエストのUser-Agent                                                                                                       |
| `--header`                               | string（複数可） | リクエストに追加するヘッダー（`"Name: value"`）。スコープ内のURLにだけ送信し、値は保存しない                                 |
| `--authorization`                        | string           | `Authorization`ヘッダーの値。`--header "Authorization: <値>"`と同じ                                                          |
| `--header-file`                          | string           | 追加するヘッダーを1行に1つずつ書いたファイル                                                                                 |
| `--ignore-robots`                        | boolean          | robots.txtの制限を無視する。robots.txtを取得できないoriginもスキップしない                                                   |
| `--main-content-selector`                | string           | メインコンテンツの領域を指定するCSSセレクタ。指定しないと、領域を自動で検出する                                              |
| `--skip-technology-js-scan`              | boolean          | クロールが完了した後の、JavaScriptのスキャンを省略する                                                                       |
| `--skip-templates`                       | boolean          | クロールが完了した後の、テンプレート分類を省略する                                                                           |
| `--template-memory-budget`               | number           | テンプレート分類の類似度の表に使用するメモリの上限（MiB）。既定は`512`                                                       |
| `--image-file-size-threshold`            | number           | 画像ファイルサイズのしきい値                                                                                                 |
| `--max-excluded-depth`                   | number           | 除外するパスの最大の深さ                                                                                                     |
| `--output`, `-o`                         | string           | 出力する`.nitpicker`ファイルのパス                                                                                           |
| `--strict`                               | boolean          | 外部リンクのエラーも、致命的なエラーとして扱う（終了コードは`1`）                                                            |

### reportのオプション

詳しい説明は、[`report`](./report.md)を参照してください。

| オプション                                   | 型      | 説明                                                                                                                                                                          |
| -------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--sheet`, `-S`                              | string  | 出力先のGoogle SheetsのURLか、DriveフォルダのURL。指定したときだけ`report`を実行する                                                                                          |
| `--credentials`, `-C`                        | string  | Googleの認証情報のファイル。省略すると、環境変数`GOOGLE_AUTH_CREDENTIALS`、`./credentials.json`、ADC（Application Default Credentials）の順に、最初に見つかったものを使用する |
| `--all`                                      | boolean | 選択を省略して、すべてのシートを生成する                                                                                                                                      |
| `--dedupe-resources`/`--no-dedupe-resources` | boolean | Resourcesシートで、クエリの値だけが違うURLを1行に集約するか。既定は有効                                                                                                       |

### 共通のオプション

| オプション  | 型      | 説明                 |
| ----------- | ------- | -------------------- |
| `--verbose` | boolean | 詳しいログを出力する |
| `--silent`  | boolean | ログを出力しない     |

## 終了コード

クロールの結果による終了コードは、[`crawl`](./crawl.md#終了コード)と同じです。`report`でエラーが発生したときは、`1`で終了します。

## ネイティブ処理の環境変数

テンプレート分類など、Rustで書いた処理（ネイティブ処理）が使用するスレッドの数と、同時に実行する処理の数は、環境変数で変更できます。

| 環境変数                       | 既定値     | 内容                                                           |
| ------------------------------ | ---------- | -------------------------------------------------------------- |
| `NITPICKER_NATIVE_THREADS`     | 論理コア数 | ネイティブ処理に使用するスレッドの数                           |
| `NITPICKER_NATIVE_CONCURRENCY` | 1          | 同時に実行する非同期のネイティブ処理の数（超えた分は待機する） |

正の整数以外を指定すると、処理を開始する前にエラーになり、終了コード`1`で終了します。詳しくは、[@nitpicker/core](../../core/README.md)を参照してください。
