# Nitpickerへのコントリビューション

Nitpickerへのコントリビューションを歓迎します。

## 開発環境の準備

```sh
# リポジトリをクローンする
git clone https://github.com/d-zero-dev/nitpicker.git
cd nitpicker

# 依存パッケージをインストールする（yarnだけを使う。npmを使うのは、corepackを入れるときだけ）
# Node 26以降にはcorepackが付属していないので、入っていなければ先に入れる
npm install -g corepack
corepack enable
yarn install --immutable

# 全パッケージをビルドする
yarn build

# テストを実行する
yarn test
```

### 必要な環境

- Node.js 24.11以上。Voltaでのバージョン管理をおすすめします。
- Yarn 4。`corepack enable`を実行すると、`package.json`で指定しているバージョンが使えるようになります。コマンドはすべて`yarn`で実行し、`npm`は使わないでください。
- Rustのツールチェーン（[rustup](https://rustup.rs/)）。`yarn build`が、`@nitpicker/core`のネイティブアドオンを`cargo`でビルドするので、必ず入れてください。バージョンは、リポジトリのルートの`rust-toolchain.toml`で固定しています。初めて`cargo`を実行したときに、rustupが自動で取得します（rustfmtとclippyも含みます）。
- macOS（Apple silicon）か、Linux x64（glibc。WSL2を含む）。ほかの環境では、ネイティブアドオンをビルドすることも読み込むこともできません。

```sh
# rustupが入っていないときだけ実行する
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

## 開発の進め方

### ブランチ

- 作業用のブランチは、`dev`ブランチから作ってください。PRのマージ先も`dev`です。`main`は公開用のブランチで、自動で作成されるRelease PRだけを受け付けます。
- ブランチの名前は、`feat/機能名`、`fix/バグ名`、`docs/ドキュメント名`のように付けてください。

### コマンドの実行ルール

- パッケージのディレクトリに`cd`せず、常にリポジトリのルートで実行してください。
- ビルドには必ず`yarn build`を使ってください。変更したパッケージが1つだけのときも、全パッケージをビルドして確かめます。`npx tsc`や`yarn tsc`は使わないでください。

```sh
# 全パッケージのビルド
yarn build

# ユニットテスト
yarn test

# Rustのユニットテスト（@nitpicker/core）
yarn test:rust

# ベンチマークの動作確認（先にyarn buildを実行する。詳細はscripts/README.md）
yarn bench:smoke

# E2Eテスト
yarn vitest run --config vitest.e2e.config.ts

# lint（oxlint、oxfmt、rustfmt、clippyなどを実行する。型情報を使用するので、先にyarn buildを実行する）
yarn lint:check
```

#### lintの構成

- **oxlint**（`oxlint.config.mts`）：型情報を使用するルール（`--type-aware`）が各パッケージの`lib/*.d.ts`を読み込むので、`yarn build`の後に実行してください。ビルドしていないと、`@nitpicker/*`の型が`any`になり、誤検知が発生します。ESLintにしかないルール（`#private`を使うこと、importの順序、正規表現とStorybookに関するもの）は検査しません。一覧は設定ファイルの先頭のコメントにあります。
- **viewerの`web/`の型検査**（`lint:tsc-web`）：`tsc -p packages/@nitpicker/viewer/tsconfig.web.json --noEmit`を実行します。viewerのビルドで`tsc`が検査するのは`src/`だけなので、`web/`（コンポーネント、routes、stories、spec）の型はここで検査します。`yarn lint`と`yarn lint:check`に含めているので、CIでも必ず実行されます。`lib/*.d.ts`を読み込むので、`yarn build`の後に実行してください。`tsc -p`を直接実行せず、このスクリプトを使ってください。
- **pre-commit**（lint-staged）：ここで実行するoxlintは、型情報を使用しません。型情報が必要なルール（`no-floating-promises`など）の違反は、CIの`yarn lint:check`で初めて報告されます。
- **oxfmt**（`.oxfmtrc.json`）：16進数リテラルの英字を常に小文字にします。そのため、大文字を求める`unicorn/number-literal-case`は無効にしています。
- **markuplint**（`.markuplintrc.json`）：D-ZEROのクラス名規約はクライアントサイト向けなので、規約を含まない`@d-zero/markuplint-config/base`を使用します。
  - viewerのtsxでは、ボタンを`onClick`ではなく、Invoker Commands（`command`/`commandfor`）で動かします。詳細は、`ARCHITECTURE.md`の「CLIとviewerの表示」を参照してください。
  - 例外は、`.markuplintrc.json`に要素ごとに書きます。たとえば、flexboxで組んだpaged-tableとvirtual-tableに付けた、ARIAのroleがこれにあたります。
  - 例外の`selector`には、コンポーネントのクラス名やid（`.vt-table`、`tr[role=row]`、`button.tree-toggle`、`#tree-collapse-depth-input`、`.hp-frame`など）を使用しています。クラス名やidを変えるときは、この設定も直してください。
  - JSONにはコメントを書けないので、例外にする理由は、コンポーネントのコメントに書いてください。
- スペルチェック（cspell）は使っていません。

### コミットメッセージ

[Conventional Commits](https://www.conventionalcommits.org/)に従って書いてください。

```
feat(crawler): add retry logic for failed requests
fix(query): prevent summary counts from being silently empty
docs: update README with new CLI options
```

`.commitlintrc`に設定はありますが、GitフックでもCIでも形式は検査していません。コミットする前に、自分で確かめてください。CIの`commit-check`が検査するのは、マージ先のブランチで認めていない破壊的変更が含まれていないかだけです。

## コーディング規約

### ファイル構成

- 1つのファイルからエクスポートする関数やクラスは、1つだけにしてください。
- `index.ts`は作らず、`package.json`の`exports`でモジュールを公開してください。
- 型は、機能ごとに専用の`types.ts`を作ってまとめてください。

### TypeScript

- 公開する関数、クラス、`interface`、`type`には、必ずJSDocを書いてください。
- 型の定義には`interface`を使ってください。`type`を使うのは、ユニオン型や交差型のように、`type`でしか定義できないときだけです。
- 引数が3つ以上になる関数では、引数を1つのオブジェクトにまとめてください。
- テストでは、`import { describe, it, expect } from 'vitest'`を必ず書いてください（Vitestの`globals`を有効にしていないためです）。

### テスト

- 関数は1つのファイルに1つずつ書き、必ずユニットテストを付けてください。
- バグの修正や、仕様が明確な機能の追加では、実装より先にテストを書くことをおすすめします。

### Google Sheetsレポートのシート

シートは`packages/@nitpicker/report-google-sheets/src/data/create-*.ts`で1つずつ実装しています。新しいシートを加えるときは、次の点に注意してください。

- `sheets/types.ts`の`CreateSheetSetting`に合わせて実装します。`run()`では、1行作るたびに`sheet.appendRow()`に渡してください。全行を配列にためてから渡さないでください。渡した行数が`ctx.maxRows`に達したら、そこで終了してください。
- 値を後から計算するセル（`createCellData(() => ...)`）は使わないでください。1つでもあると、`@d-zero/google-sheets`が2,500行ごとに行う自動の送信が停止します。`flush()`を呼び出すまで全行がメモリに残るので、大きなアーカイブではメモリが不足します。
- `test-helpers/assert-no-lazy-cells.ts`の`assertNoLazyCells`を使い、値を後から計算するセルがないことをテストで確かめてください。

詳細は、`sheets/types.ts`と`sheets/create-sheets.ts`のJSDoc、`ARCHITECTURE.md`の「レポート」と「Google Sheetsのシートの追加」を参照してください。

## 互換性の方針

- `0.x`（現行）では、SemVerの仕様のとおり、互換性を保証しません。公開API、CLIのオプション、アーカイブの形式は、予告なく変更することがあります。マイグレーションガイドも必要ありません。
- `1.0.0`以降は、破壊的変更をメジャーバージョンにだけ含めます。マイナーバージョンとパッチバージョンには含めません。破壊的変更には、必ずマイグレーションガイドを付けてください。
- 非推奨にするときは、JSDocの`@deprecated`タグに、削除する予定のバージョンと移行先を書いてください。

マイグレーションガイドには、次の内容を書いてください。

- 影響を受けるAPI・設定・データ構造の一覧
- 変更前と変更後の具体的な例
- 段階的な移行の手順（一度に移行するのが難しいときは、途中の状態も書く）

## PRを出すとき

1. 変更の目的をはっきり書いてください。
2. テストを加えるか、更新してください。
3. `yarn build`、`yarn test`、`yarn lint:check`がすべて成功することを確かめてください。
4. `1.0.0`以降のメジャーバージョンで破壊的変更をするときは、マイグレーションガイドを付けてください（`0.x`では必要ありません）。

## パッケージ構成

[ARCHITECTURE.md](./ARCHITECTURE.md)を参照してください。

## D-ZEROが公開している依存パッケージ

いずれもnpmで公開しています。

| パッケージ              | 用途                                                                       |
| ----------------------- | -------------------------------------------------------------------------- |
| `@d-zero/beholder`      | Puppeteerを使用したスクレイピング                                          |
| `@d-zero/dealer`        | 並列処理の制御と進捗の表示                                                 |
| `@d-zero/shared`        | 共通の関数（`@d-zero/shared/delay`のように、サブパスを指定してimportする） |
| `@d-zero/roar`          | CLIフレームワーク                                                          |
| `@d-zero/google-auth`   | Googleの認証                                                               |
| `@d-zero/google-sheets` | Google Sheets APIのクライアント                                            |

## ライセンス

Apache License 2.0です。詳細は[LICENSE](./LICENSE)を参照してください。
