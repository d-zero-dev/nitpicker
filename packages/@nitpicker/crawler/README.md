# @nitpicker/crawler

ヘッドレスブラウザでWebサイトをクロールし、`.nitpicker`アーカイブを作成・更新する内部パッケージです。担当するのは、Puppeteer、`@d-zero/beholder`、`@d-zero/dealer`を使用したクロールの制御だけです。アーカイブの読み書き（スキーマ、マイグレーション、結合と分割など）は、[@nitpicker/archive](../archive/README.md)が担当します。

通常は、[@nitpicker/cli](../cli/README.md)の`crawl`コマンドから使います。

## 関連リンク

- [NitpickerのREADME](../../../README.md)
- [`crawl`コマンドの使い方](../cli/docs/crawl.md)
- [ARCHITECTURE.md](../../../ARCHITECTURE.md)

## ライセンス

Apache-2.0
