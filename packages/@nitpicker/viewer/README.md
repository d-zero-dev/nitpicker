# @nitpicker/viewer

`.nitpicker`アーカイブや、クロールを中断したときに残るstubディレクトリの内容を、ブラウザで表示するローカルビューアです。

通常は、[@nitpicker/cli](../cli/README.md)の`viewer`コマンドで起動します。

## 対応ブラウザ

次のバージョン以降のブラウザで使えます。

- Chrome/Edge 135
- Firefox 147
- Safari 26.2

このバージョンは、次の2つの機能に対応しているかどうかで決めています。

| 機能                                                                                                                        | 使用箇所                 | Chrome/Edge | Firefox | Safari |
| --------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ----------- | ------- | ------ |
| [Invoker Commands API](https://developer.mozilla.org/ja/docs/Web/API/Invoker_Commands_API)（`<button command commandfor>`） | ボタンの操作             | 135         | 144     | 26.2   |
| CSS Anchor Positioning                                                                                                      | 列のフィルターの表示位置 | 125         | 147     | 26     |

ポリフィルは使用していません。対応していないブラウザでは、ボタンを押しても動作せず、警告も表示されません。

`nitpicker report -H`で出力する静的HTMLレポートでも、テーマの切り替えボタンに同じAPIを使用しています。対応していないブラウザでは、テーマの切り替えボタンだけが動作しません。レポートの内容は問題なく表示されます（最初のテーマは、OSの設定に従います）。

## 開発

`web/components/*`の汎用UIコンポーネントは、Storybookで単独で表示して確認できます（`web/routes/*`の画面は対象外です）。`web/`は`@nitpicker/query`のビルド成果物（`lib/`）を読み込むので、先に`yarn build`を実行してください。

```sh
yarn workspace @nitpicker/viewer storybook
```

## 関連リンク

- [NitpickerのREADME](../../../README.md)
- [`viewer`コマンドの使い方](../cli/docs/viewer.md)

## ライセンス

Apache-2.0
