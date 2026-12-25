# @nitpicker/cliの開発ガイド（AIエージェント向け）

## 進捗表示のルール

`crawl`や`viewer-build`のように時間がかかるコマンドの進捗は、次のルールに従って表示する。

### 進捗を表示しない時間を作らない

- **処理の段階が変わったら、その時点で必ず表示を更新する**。前の段階で最後に表示した内容（`59/59 (100%)`など）を残したまま、次の段階に進まない。停止しているのか処理中なのかを、利用者が区別できなくなるためである。
- 件数や割合を取得できない処理（1回の同期SQL、トランザクションのコミット、WALのチェックポイント、tarの圧縮など）でも、段階の名前を表示する。`Lanes`で表示するときは、処理中だと分かるように、アニメーション用のプレースホルダー（`%dots%`/`%braille%`）も付ける。`TaskList`の行には付けない（理由は「順番に実行する処理」を参照）。
- 処理の段階を追加するときは、開始時に表示を更新する処理も一緒に実装する。レビューでは、それぞれの`await`を待つ間、画面に何が表示されているかを確認する。

### 順番に実行する処理

決まった処理を順番に実行するときは、`@d-zero/dealer`の`TaskList`を使用する。処理ごとに1行を表示し、状態を`[ ]`→`[%taskSpin%]`→`done`/`error`と更新する。`crawl`の起動時の処理（`crawl/create-setup-task-list.ts`）、クロールが完了した後の処理（`crawl/run-post-crawl-task-list.ts`）、`viewer-build`/`concat`/`split`の全体で使用している。

- `[%taskSpin%]`がスピナーになるので、`ctx.progress()`に渡すメッセージに`%braille%`/`%dots%`を含めない（アニメーションが二重になる）。`name: message`の`name`の部分は`TaskList`が付加するので、メッセージに行の名前を含めない。
- `TaskList.pipe()`と、それに続けて呼び出す`.pipe()`に渡す関数では、`(input, ctx)`の型を明示する（`StepContext<R>`など）。省略すると、`ctx: StepContext<R>`と戻り値が互いの型を参照するので、TypeScriptが`R`を`unknown`と推論することがある。
- クロージャの中だけで代入する値（`initializedCallback`の中で代入する、表示のハンドルなど）は、`let`の変数ではなく、オブジェクトのプロパティにする（`const state = { display: null as X | null }`）。`let`にすると、TypeScriptが型を`never`に絞り込むことがある。
- **`TaskList.run()`には必ず`keepElapsed: true`を渡す**。渡さないと、行が`done`/`error`になったときに経過時間が消え、それぞれの処理にかかった時間を、完了した後に確認できない。

### クロール中の表示

クロール中の進捗は`Lanes`で表示する。`@nitpicker/crawler`が呼び出す`deal()`が、並列に実行している処理を自身で`Lanes`に表示するためである。順番に実行することが前提の`TaskList`では表示できない。CLIの`crawl/attach-crawl-display.ts`が受け取るのは、`error`/`recoveringArchiveWrite`/`flushingPendingWrites`/`crawlSessionNotice`/`sortingUrls`の5つのイベントだけである。

- **この`Lanes`は、CLIが作成して`Crawler`に渡す**（`commands/crawl.ts`の`prepareCrawlDisplay`）。`--silent`のときは作成しない。`--verbose`のときと、標準エラー出力がTTYでないときは、verboseモードにする。`@nitpicker/crawler`は、受け取った`Lanes`をそのまま`deal()`に渡す。渡されないとき（`--silent`など）は、`deal()`が自分で`Lanes`を作成する。このときは、`--verbose`が指定されているか、標準出力がTTYでなければ、verboseモードになる。
- `deal()`は、渡された`Lanes`を破棄しない（`DealOptions.lanes`）。そのため、自動の再試行の待機中も表示が続く。破棄するのは`disposeCrawlDisplay`だけで、次の3か所から呼び出す（何度呼び出してもよい）。
  - `attachCrawlDisplay`の`onBeforeStart`：`Flushing pending writes`と`Sorting pages`の`TaskList`が、描画を開始する直前（`startIfNeeded()`の中）。
  - `createOrchestratorFailingSetupOnError`の`catch`：ファクトリ関数が例外を投げたとき。`initializedCallback`より前に失敗すると、`attachCrawlDisplay`は一度も呼び出されないので、ここでも破棄する。
  - `createCrawlInterruptAction`：Ctrl+Cなどで中断したとき。
- **クロール中のキー入力（`crawl/create-crawl-console.ts`）は、この`Lanes`の`footer()`に表示する**。別の`Lanes`/`Display`は作成しない。
  - 入力を受け付けるのは、標準入力と標準エラー出力がどちらもTTYで、`--verbose`も`--silent`も指定していないときだけである。標準入力をraw modeにして、`parallels`/`interval`/`exclude`/`exclude-url`/`exclude-keyword`/`help`を受け付け（`crawl/parse-crawl-console-command.ts`）、`CrawlerOrchestrator#updateRuntimeOptions`に渡す。
  - raw modeでは、Ctrl+Cを押してもSIGINTが発生しない。そのため、`createCrawlConsole`の`onInterrupt`から、シグナルハンドラーと同じ処理（`createCrawlInterruptAction`）を直接呼び出す。
- **シグナルハンドラーは、`Lanes`を作成する前に登録する**（`prepareCrawlDisplay`）。`--resume`や`--append`などで、起動時の処理の`TaskList`も表示するときは、`createSetupTaskList`より前に`prepareCrawlDisplay`を呼び出す。verboseでない`Lanes`/`Display`は、自身でもSIGINTのハンドラーを登録する。CLIのシグナルハンドラーの登録が後になると、Ctrl+Cを押したときに`Display`の`process.exit(130)`が先に実行され、`orchestrator.abort()`と`garbageCollect()`が実行されない。

### `TaskList`と`Lanes`を同時に表示しない

`Lanes`/`Display`は、同じターミナルに2つ同時に表示できない（`ARCHITECTURE.md`の「CLIとviewerの表示」を参照）。`TaskList`も内部で同じ実装を使用するので、`.pipe()`に渡す関数の中で、別の`Lanes`や`deal()`を開始しない。

`crawl`は、最初に`Checking browser`の`TaskList`を表示して閉じ（新規のクロールでも表示する）、その後は次の順に表示を切り替える。変更したら、前の表示が閉じてから次の表示が始まることを確認する。

1. 起動時の処理の`TaskList`（新規のクロールでは表示しない）
2. クロール中の`Lanes`
3. `Flushing pending writes`と`Sorting pages`の`TaskList`
4. クロールが完了した後の処理の`TaskList`

### 通常の表示

- `Lanes`は1行を上書きして表示する（`stream: process.stderr`）。進捗の行（`N/M (x%)`）にも`%braille%`を付ける。更新の間隔が長いときに、停止しているように見えるのを防ぐためである。
- `TaskList`は処理ごとに1行を表示する。
- タイムスタンプは付けない。上書きするので履歴が残らず、付けても表示がちらつくだけになる。

### `--verbose`の表示

- `Lanes`ではverboseモード（`new Lanes({ verbose: true })`）を使用する。上書きせずに1行ずつ追加し、アニメーション用のプレースホルダーは`@d-zero/dealer`が除去する。verboseのときだけ`console.error`に直接出力する、という分岐は設けない。
- `TaskList`はタイムスタンプを付加しないので、`run({ verbose: true })`に加えて、`stream`に`createVerboseTimestampStream()`（`crawl/create-verbose-timestamp-stream.ts`）の戻り値を渡す。
- 各行の先頭に、ISO 8601形式のタイムスタンプを付ける。それぞれの処理にかかった時間を、後から確認できるようにするためである。

### 標準出力と標準エラー出力の使い分け

進捗や状態は標準エラー出力に、コマンドの結果のデータ（JSONなど）は標準出力に出力する。`nitpicker query ... | jq`のように、パイプでつないで使えるようにするためである。
