# @nitpicker/cli

Webサイトをクロールし、その結果を検索・表示したり、Google SheetsやHTMLのレポートに出力したりするためのCLIです。

## 実行方法

```sh
npx @nitpicker/cli <command> [options]
```

## コマンド

| コマンド       | 用途                                                                                                       | 詳細                                   |
| -------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `crawl`        | Webサイトをクロールして、`.nitpicker`アーカイブを作成・更新する                                            | [docs/crawl.md](./docs/crawl.md)       |
| `report`       | アーカイブの内容を、Google Sheetsか静的HTMLに出力する                                                      | [docs/report.md](./docs/report.md)     |
| `pipeline`     | `crawl`と`report`を続けて実行する                                                                          | [docs/pipeline.md](./docs/pipeline.md) |
| `query`        | アーカイブの内容を検索・集計して、JSONで出力する                                                           | [docs/query.md](./docs/query.md)       |
| `viewer`       | アーカイブか、中断したクロールの途中の状態（stubディレクトリ）を、ローカルのビューアで表示する             | [docs/viewer.md](./docs/viewer.md)     |
| `viewer-build` | ビューアで一覧や集計を高速に表示するためのデータ（read model）を作成し、ページをテンプレートごとに分類する | `viewer-build --help`                  |
| `concat`       | 複数のアーカイブを1つに結合する                                                                            | [docs/concat.md](./docs/concat.md)     |
| `split`        | アーカイブから、指定したURLの配下（スコープ）のページだけを抽出する                                        | [docs/split.md](./docs/split.md)       |
| `cache`        | ディスク上のキャッシュ（アーカイブを展開したもの）を一覧表示・削除する                                     | `cache --help`                         |

## よく使う例

```sh
npx @nitpicker/cli crawl https://example.com
npx @nitpicker/cli crawl ./example.com.nitpicker --retry-failed
npx @nitpicker/cli report ./example.com.nitpicker --sheet <Google Sheets URL> --all
npx @nitpicker/cli report ./example.com.nitpicker --html
npx @nitpicker/cli query ./example.com.nitpicker summary --pretty
npx @nitpicker/cli viewer ./example.com.nitpicker
npx @nitpicker/cli concat a.nitpicker b.nitpicker -o merged
npx @nitpicker/cli split ./example.com.nitpicker https://example.com/blog/ -o blog-only
```

## `.nitpicker`アーカイブ

`.nitpicker`は`crawl`が生成するファイルです。ページ・リンク・リソース・画像の情報と、HTMLスナップショットを保存します。`report`・`query`・`viewer`は、このファイルを読み込みます。

保存形式とスキーマの概要は、リポジトリの[ARCHITECTURE.md](../../../ARCHITECTURE.md)を参照してください。

### 展開できないHTMLスナップショット

HTMLスナップショットはzstdで圧縮して保存し、読み込むときに展開します。データが壊れているスナップショットと、展開後のサイズが約1.5GiB（クローラーが保存できる最大のサイズ）を超えるスナップショットは、展開できません。

展開できないスナップショットがあると、次の処理はエラーで終了します。一致しなかったページや、HTMLがないページとして扱うことはありません。エラーには、保存したHTMLのハッシュ（`page_html_blobs`テーブルの値）を表示します。`query`の`html`とread modelの作成では、ページのIDも表示します。

- `query`の`search-html`と`match-selector`
- 保存したHTMLスナップショットの読み出し（`query`の`html`など）
- read modelの作成（`viewer-build`/`concat`/`split`と、クロールが完了したときの自動作成）

## ネイティブ処理の環境変数

`crawl`/`pipeline`/`query`/`viewer`/`viewer-build`/`concat`/`split`は、テンプレート分類、HTMLの検索、URLの並べ替えなどを、Rustで書いた処理（ネイティブ処理）で実行します。使用するスレッドの数と、同時に実行する処理の数は、環境変数で変更できます。

| 環境変数                       | 既定値     | 内容                                                           |
| ------------------------------ | ---------- | -------------------------------------------------------------- |
| `NITPICKER_NATIVE_THREADS`     | 論理コア数 | ネイティブ処理に使用するスレッドの数                           |
| `NITPICKER_NATIVE_CONCURRENCY` | 1          | 同時に実行する非同期のネイティブ処理の数（超えた分は待機する） |

正の整数以外を指定すると、処理を開始する前にエラーになり、終了コード`1`で終了します。`report`と`cache`はこの環境変数を使用しません。詳しくは[@nitpicker/core](../core/README.md)を参照してください。

## ライセンス

Apache-2.0
