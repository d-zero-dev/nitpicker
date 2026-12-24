# @nitpicker/mcp-server

`.nitpicker`アーカイブの内容を検索・集計する、MCP（Model Context Protocol）サーバーです。AIアシスタントなどのMCPクライアントから利用できます。内部では、[@nitpicker/query](../query/README.md)を使用しています。

## セットアップ

Claude Desktopで使うときは、設定ファイルに次の内容を追加します。

```json
{
	"mcpServers": {
		"nitpicker": {
			"command": "npx",
			"args": ["@nitpicker/mcp-server"]
		}
	}
}
```

標準入出力（stdio）で通信します。最初に`open_archive`でアーカイブを開いてから、ほかのツールで、ページ・リンク・リソースなどを検索・集計します。

`search_html`と`match_selector`は、クライアントがリクエストをキャンセルしたときと、接続が切れたときに、検索を中止します。

## 主なツール

| ツール                        | 説明                                                                                                |
| ----------------------------- | --------------------------------------------------------------------------------------------------- |
| `open_archive`                | `.nitpicker`アーカイブか、中断したクロールの途中の状態（stubディレクトリ）を開き、`archiveId`を返す |
| `close_archive`               | アーカイブを閉じる                                                                                  |
| `get_summary`                 | サイト全体の集計を返す                                                                              |
| `list_pages`                  | ページの一覧を返す                                                                                  |
| `get_page_detail`             | 指定したページの詳細を返す                                                                          |
| `list_inbound_links`          | 指定したページにリンクしているページの一覧を返す                                                    |
| `get_page_html`               | 指定したページのHTMLスナップショットを返す                                                          |
| `search_html`                 | 保存したHTMLを、文字列か正規表現で検索する。アーカイブは変更しない                                  |
| `match_selector`              | 保存したHTMLに、CSSセレクタに一致する要素があるページの一覧を返す                                   |
| `list_links`                  | リンクの一覧を返す。リンク切れ、外部リンク、リンク元やリンク先のURLのパターンで絞り込める           |
| `list_resources`              | リソースの一覧を返す。URLのパターンやContent-Typeの分類で絞り込める                                 |
| `list_pages_by_resource`      | 条件に一致するリソース（フォントなど）を読み込んでいるページの一覧を返す                            |
| `get_resource_host_inventory` | リソースをホストごとに集計する。外部サービスの利用状況を調べるときに使う                            |
| `list_images`                 | 画像の一覧を返す                                                                                    |
| `list_console_logs`           | クロール中に記録したコンソールログとページのエラーを、サイト全体で内容ごとに集計して返す            |

## ネイティブ処理の環境変数

HTMLの検索など、Rustで書いた処理（ネイティブ処理）が使用するスレッドの数と、同時に実行する処理の数は、環境変数で変更できます。

| 環境変数                       | 既定値     | 内容                                                           |
| ------------------------------ | ---------- | -------------------------------------------------------------- |
| `NITPICKER_NATIVE_THREADS`     | 論理コア数 | ネイティブ処理に使用するスレッドの数                           |
| `NITPICKER_NATIVE_CONCURRENCY` | 1          | 同時に実行する非同期のネイティブ処理の数（超えた分は待機する） |

正の整数以外を指定すると、起動時にエラーになります。詳しくは、[@nitpicker/core](../core/README.md)を参照してください。

## 関連リンク

- [NitpickerのREADME](../../../README.md)
- [`query`コマンドの使い方](../cli/docs/query.md)
- [ARCHITECTURE.md](../../../ARCHITECTURE.md)

## ライセンス

Apache-2.0
