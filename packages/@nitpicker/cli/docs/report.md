# report

`.nitpicker`アーカイブの内容を、Google Sheetsか1つの静的HTMLファイルに出力します。

## 基本形

```sh
npx @nitpicker/cli report <archive>.nitpicker --sheet <Google Sheets URL> [options]
npx @nitpicker/cli report <archive>.nitpicker --html [options]
```

`--sheet`と`--html`は、どちらか一方を指定します。

例：

```sh
npx @nitpicker/cli report ./site.nitpicker --sheet <Google Sheets URL> --all
npx @nitpicker/cli report ./site.nitpicker --html --output ./site.html
```

Google Sheetsに出力するときは、生成するシートを対話形式で選べます。`--all`を指定すると、選択を省略して、すべてのシートを生成します。CIのように標準出力がターミナルでない環境では、入力を待って停止しないように、`--all`を指定しなくても、すべてのシートを生成します。進捗は、上書きせずに1行ずつ出力します。エラーが発生したときは、詳細も表示します。

## Driveフォルダへの新規作成

`--sheet`にDriveフォルダのURL（`https://drive.google.com/drive/folders/<id>`）を指定すると、そのフォルダに新しいスプレッドシートを作成し、レポートを書き込みます。スプレッドシートの名前は、アーカイブのファイル名から`.nitpicker`を除いたものです（`./example.com.nitpicker`なら`example.com`）。作成したスプレッドシートのURLは、実行中に表示します。

```sh
npx @nitpicker/cli report ./example.com.nitpicker --sheet https://drive.google.com/drive/folders/<id> --all
```

- 実行するたびに、新しいスプレッドシートを作成します。同じ名前のファイルがあっても、再利用しません。
- 認証では、Driveにファイルを作成する権限（`drive.file`スコープ）も要求します。前にスプレッドシートのURLを指定して実行していると、保存されている`token.json`では権限が足りません。`token.json`を削除して、もう一度認証してください。
- スプレッドシートはシートを選んだ後に作成します。選択をキャンセルしても、空のファイルは残りません。

## 静的HTMLレポート

`--html`を指定すると、ビューアと同じサマリーと、内部ページの一覧を、1つのHTMLファイルに出力します。サーバーを起動しなくても、ファイルをブラウザで直接開けます（`file://`）。Googleの認証は必要ありません。

出力先は`--output`で指定します。省略すると、現在のディレクトリに、アーカイブと同じ名前の`.html`ファイルを作成します。出力先のディレクトリは自動では作成しないので、先に作っておいてください。同じ名前のファイルがあると、確認せずに上書きします。

内部ページの一覧に出力できるのは、10,000件までです。10,000件を超えるアーカイブでは、実行中に、出力するディレクトリの入力を求められます。カンマ区切りで入力してください。標準出力がターミナルでない環境では、`--html-dirs`で指定してください。

```sh
npx @nitpicker/cli report ./site.nitpicker --html --html-dirs /docs,/help
```

ディレクトリは、`/docs`のようなパスか、完全なURLで指定します。複数のホストのページを含むアーカイブでは、完全なURLで指定してください。

## URLリストでの絞り込み（`--urls`）

`--urls`にURLリストのファイルを指定すると、リストにあるページだけを出力します。リストには1行に1つずつURLを書きます。空行と`#`で始まる行は無視されます。`--html-dirs`と併用すると、両方に一致するページだけを出力します。

```sh
npx @nitpicker/cli report ./site.nitpicker --html --urls ./urls.txt
npx @nitpicker/cli report ./site.nitpicker --sheet <Google Sheets URL> --all --urls ./urls.txt
```

Google Sheetsでは、1つの行が1つのページのデータであるシート（Page List/Links/Images）だけを生成します。ほかのシート（Resources/Referrers Relational Table/Resources Relational Table）は、1つの行に複数のページが関係することがあり、どのページのURLで絞り込むかが決まらないので、生成しません。`--sheets`でほかのシートを指定すると、絞り込まずに生成します。

リストのURLがレポートに見つからないと、その件数を警告として表示します。アーカイブにない、外部ページである、HTML以外のファイルであるなどの理由は、`query`の[`match-urls`](./query.md#match-urls)で調べられます。

## Resourcesシートの集約（`--dedupe-resources`）

広告や解析のタグは、クエリの値がリクエストごとに違うURLを、大量に読み込むことがあります。このURLを1行ずつ出力すると、Google Sheetsのセル数の上限（1つのスプレッドシートで1,000万セル）を超えることがあります。

そのため、Resourcesシートでは、クエリの値だけが違うURLを1行に集約します。URL（クエリの値を除いて、キーを並べ替えたもの）、HTTPステータス、Content-Typeがすべて同じリソースを1行にして、件数を`Count`列に出力します。この動作は既定で有効です。URLごとに1行ずつ出力するには、`--no-dedupe-resources`を指定します。

```sh
npx @nitpicker/cli report ./site.nitpicker --sheet <Google Sheets URL> --all --no-dedupe-resources
```

アーカイブが大きいときは、Node.jsが使えるメモリ（ヒープ）の上限を増やして実行してください。

```sh
NODE_OPTIONS=--max-old-space-size=8192 npx @nitpicker/cli report ./site.nitpicker --sheet <Google Sheets URL> --all
```

## オプション一覧

| オプション                                   | 型      | 説明                                                                                                                                                                                                                                                                                                                                           |
| -------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--sheet`, `-S`                              | string  | 出力先のGoogle SheetsのURL。DriveフォルダのURLを指定すると、新しいスプレッドシートを作成する                                                                                                                                                                                                                                                   |
| `--html`, `-H`                               | boolean | 静的HTMLのレポートを生成する                                                                                                                                                                                                                                                                                                                   |
| `--output`, `-o`                             | string  | 静的HTMLの出力先                                                                                                                                                                                                                                                                                                                               |
| `--html-dirs`                                | string  | 静的HTMLに出力するディレクトリ（カンマ区切り）                                                                                                                                                                                                                                                                                                 |
| `--urls`                                     | string  | 出力するページのURLを1行に1つずつ書いたファイル                                                                                                                                                                                                                                                                                                |
| `--credentials`, `-C`                        | string  | Googleの認証情報のファイル。省略すると、環境変数`GOOGLE_AUTH_CREDENTIALS`、`./credentials.json`、ADC（Application Default Credentials）の順に、最初に見つかったものを使用する                                                                                                                                                                  |
| `--all`                                      | boolean | 選択を省略して、すべてのシートを生成する                                                                                                                                                                                                                                                                                                       |
| `--sheets`                                   | string  | Google Sheetsに生成するシートの名前（カンマ区切り）。選択を省略して、指定したシートだけを生成する（`--all`よりも優先する）。`pages`、`page-list`、`links`、`resources`、`images`、`referrers-rel-table`、`resources-rel-table`、`summary`のような短い名前でも指定できる。`summary`は未実装で、指定しても警告を表示するだけでシートは生成しない |
| `--dedupe-resources`/`--no-dedupe-resources` | boolean | Resourcesシートで、クエリの値だけが違うURLを1行に集約するか。既定は有効                                                                                                                                                                                                                                                                        |
| `--verbose`                                  | boolean | 詳しいログを出力する                                                                                                                                                                                                                                                                                                                           |
| `--silent`                                   | boolean | ログを出力しない                                                                                                                                                                                                                                                                                                                               |
