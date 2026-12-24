# @nitpicker/report-html

`.nitpicker`アーカイブの内容を、1つの静的HTMLファイルに出力する内部パッケージです。ビューアと同じサマリーと、内部ページの一覧（10,000件まで）を出力します。Googleの認証は必要ありません。出力したファイルは、サーバーを起動しなくても、ブラウザで直接開けます（`file://`）。

通常は、[@nitpicker/cli](../cli/README.md)の`report`コマンドに`--html`を付けて使います。内部ページが10,000件を超えるときは、実行中に、出力するディレクトリの入力を求められます。

```sh
npx @nitpicker/cli report ./site.nitpicker --html
```

APIを直接呼び出すこともできます。内部ページが10,000件を超えるときは、`directoryInput`で、出力するディレクトリを指定してください。

```ts
import { report } from '@nitpicker/report-html';

await report({ filePath: './site.nitpicker' });
```

## 関連リンク

- [NitpickerのREADME](../../../README.md)
- [`report`コマンドの使い方](../cli/docs/report.md)
- [ARCHITECTURE.md](../../../ARCHITECTURE.md)

## ライセンス

Apache-2.0
