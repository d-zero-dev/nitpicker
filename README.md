# Nitpicker

[![Test](https://github.com/d-zero-dev/nitpicker/actions/workflows/test.yml/badge.svg)](https://github.com/d-zero-dev/nitpicker/actions/workflows/test.yml)

Nitpickerは、Webサイトをクロールして、ページの情報・リンク・リソース・HTMLスナップショットを`.nitpicker`アーカイブに保存し、レポートを出力するツールキットです。

ページはヘッドレスブラウザで表示するので、遅延読み込みされるコンテンツも取得できます。

コードを読むときは、先に[ARCHITECTURE.md](./ARCHITECTURE.md)を参照してください。全体構成、責務の分担、依存関係のルール、不変条件と禁止事項、変更の種類ごとに読むファイルをまとめています。実装の詳細は各ソースのJSDocにあります。

## 基本的な使い方

```sh
npx @nitpicker/cli crawl https://example.com
npx @nitpicker/cli report ./example.com.nitpicker --sheet <Google Sheets URL> --all
npx @nitpicker/cli report ./example.com.nitpicker --html
```

保存したアーカイブは、コマンドで検索してJSONで出力することも、ローカルのビューアで見ることもできます。

```sh
npx @nitpicker/cli query ./example.com.nitpicker summary --pretty
npx @nitpicker/cli viewer ./example.com.nitpicker
```

詳しい使い方とすべてのオプションは、[@nitpicker/cliのREADME](./packages/@nitpicker/cli/README.md)を参照してください。

## 動作環境

- Node.js 24.11以上
- macOS（Apple silicon）、またはLinux x64でglibc 2.28以上（WSL2を含む）

計算処理を実行する[@nitpicker/core](./packages/@nitpicker/core/README.md)は、ビルド済みのネイティブアドオンとして配布しています。JavaScriptだけで動作する版はないので、上記以外の環境（Intel Mac、linux-arm64、musl、Windowsネイティブ）では使えません。実行すると、対応する環境の一覧を含むエラーを表示して終了します。

## `.nitpicker`アーカイブ

`.nitpicker`は`crawl`が生成するファイルです。ページの情報、レンダリング後のHTMLスナップショット、リンク、リソース、画像の情報などを保存します。`report`・`query`・`viewer`は、このファイルを読み込みます。

保存形式とスキーマの概要は、[ARCHITECTURE.md](./ARCHITECTURE.md)の「アーカイブ（DBスキーマの概要）」を参照してください。テーブルは`packages/@nitpicker/archive/src/init-schema.ts`で定義しています。

## パッケージ

| パッケージ                                                                              | 用途                                                                         |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [@nitpicker/archive](./packages/@nitpicker/archive/README.md)                           | `.nitpicker`アーカイブの読み書き、古い形式からのマイグレーション、結合、分割 |
| [@nitpicker/cli](./packages/@nitpicker/cli/README.md)                                   | クロール、レポート、クエリ、ビューアを実行するCLI                            |
| [@nitpicker/core](./packages/@nitpicker/core/README.md)                                 | Rust（Node-API）で書いた計算処理                                             |
| [@nitpicker/crawler](./packages/@nitpicker/crawler/README.md)                           | ヘッドレスブラウザによるクロール                                             |
| [@nitpicker/query](./packages/@nitpicker/query/README.md)                               | `.nitpicker`アーカイブを検索・集計する関数                                   |
| [@nitpicker/report-google-sheets](./packages/@nitpicker/report-google-sheets/README.md) | Google Sheetsへのレポート出力                                                |
| [@nitpicker/report-html](./packages/@nitpicker/report-html/README.md)                   | 1つのファイルで完結する静的HTMLレポートの出力                                |
| [@nitpicker/mcp-server](./packages/@nitpicker/mcp-server/README.md)                     | `.nitpicker`アーカイブを検索・集計するMCPサーバー                            |
| [@nitpicker/viewer](./packages/@nitpicker/viewer/README.md)                             | `.nitpicker`アーカイブを閲覧するためのローカルビューア                       |
| [test-server](./packages/test-server/README.md)                                         | E2Eテスト用のサーバー                                                        |

## ライセンス

Apache-2.0
