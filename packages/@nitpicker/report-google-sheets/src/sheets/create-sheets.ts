import type { CreateSheet } from './types.js';
import type { StepContext, TaskListPipeline } from '@d-zero/dealer';
import type { ErrorHandlerMessage, Sheets } from '@d-zero/google-sheets';
import type { ArchiveAccessor } from '@nitpicker/archive/archive-accessor';

import { TaskList } from '@d-zero/dealer';
import { requireViewerReadModel } from '@nitpicker/query';

import { sheetLog } from '../debug.js';
import { dedupeProgressMessage } from '../dedupe-progress-message.js';
import { formatProgressCount } from '../format-progress-count.js';

import { createCellData } from './create-cell-data.js';
import { defaultCellFormat } from './default-cell-format.js';
import { CELL_BUDGET_LIMIT, estimateCellBudget } from './estimate-cell-budget.js';

/** A `write()`-only sink that renders nothing, for `options.silent`. */
const NULL_STREAM: NodeJS.WritableStream = {
	write: () => true,
	on: () => NULL_STREAM,
	off: () => NULL_STREAM,
} as unknown as NodeJS.WritableStream;

/**
 * Parameters for {@link createSheets}.
 */
export interface CreateSheetsParams {
	/** Google Sheets APIのラッパー */
	readonly sheets: Sheets;
	/** アーカイブの読み取り専用アクセサ */
	readonly accessor: ArchiveAccessor;
	/**
	 * シートの定義を作成する関数の配列。**セル数は、先頭のシートから順に割り当てる**。
	 * 呼び出し元（`report.ts`）は、利用者が選んだシートを、優先順位の順に並べ替えてから渡す。
	 */
	readonly createSheetList: CreateSheet[];
	readonly options?: {
		/**
		 * Plain-text warning sink (e.g. cell-budget truncation notices).
		 * `report.ts` wires this to `process.stderr.write` — `create-sheets.ts`
		 * itself stays UI-agnostic.
		 */
		readonly onWarn?: (message: string) => void;
		/** Render target for the `TaskList` display. Defaults to `process.stderr`. Overridable so tests don't render to the real terminal. */
		readonly stream?: NodeJS.WritableStream;
		/** Passed to `TaskList.run()` — append-only output instead of cursor overwrite. Defaults to `!process.stdout.isTTY`. */
		readonly verbose?: boolean;
		/** When `true`, suppresses the `TaskList` display entirely (routes it to a no-op stream) — every other behavior is unchanged. */
		readonly silent?: boolean;
	};
}

/**
 * 選択されたシートを作成し、データを書き込んで、書式を設定する。
 *
 * ## 処理の順序
 *
 * 次の処理を`@d-zero/dealer`の`TaskList`に登録し、上から1つずつ実行する。
 *
 * ```
 * Create sheet: <name>   選択されたシートごとに1回。シートを作成し、見出しの行を書き込む
 * Estimate cell budget   全体で1回。行数を見積もり、上限を超えそうなら警告する
 * Insert rows: <name>    選択されたシートごとに1回。行を生成し、送信する
 * Format sheet: <name>   `updateSheet`を実装したシートごとに1回。書式を設定する
 * ```
 *
 * 並列に実行しないのは、リクエストを同時に送信すると、
 * Google Sheets APIの回数の制限（レート制限）に達しやすくなるためである。
 *
 * 行の生成と送信は、1つの処理（`Insert rows`）にまとめている。
 * `sheet.appendRow()`は、バッファの行数が2500行に達した時点で送信するので、別の処理には分けられない。
 *
 * ## セル数の割り当て
 *
 * 1つのスプレッドシートに書き込めるのは、1,000万セルまでである。
 * そこで、余裕を持たせた上限（`CELL_BUDGET_LIMIT`）を、`createSheetList`の先頭のシートから順に割り当てる。
 *
 * - `Estimate cell budget`では、見積もった行数で割り当てを計算する。
 *   途中までしか書き込めないシートがあれば警告する（`options.onWarn`）。
 * - `Insert rows`では、残りのセル数を列数で割った値を、そのシートの上限（`maxRows`）にする。
 *   残りのセル数は、見積もりではなく、実際に送信した行数（`sheet.sentCount`）から計算する。
 *   前のシートの行数が見積もりより少なければ、その分は後のシートに割り当てられる。
 * - `run()`は、`maxRows`に達すると終了する。
 *   書き込めなかった行があるシートには、途中までであることを示す行（`TRUNCATED: ...`）を追加し、警告する。
 * - 残りのセル数が足りず、1行も書き込めないシートは、`run()`を呼び出さずに警告する。
 *   見出しの行は、最初の処理ですでに書き込んでいる。
 *
 * ## 進捗の表示
 *
 * `Insert rows`では、`1,234/5,000 rows (25%)`の形式で表示する（`formatProgressCount`）。
 *
 * - 全体の行数には、見積もった行数（`ctx.estimatedTotal`）を使用する。
 *   `maxRows`は、セル数から計算した上限であり、実際の行数とは関係がないので使用しない。
 * - 前回と同じ内容なら、再描画しない（`dedupeProgressMessage`）。
 *   `run()`は1行ごとに進捗を通知するので、行数の多いシートでは、描画の回数が多くなりすぎるためである。
 * - 2500行ごとの送信が完了したときにも、表示を更新する（`sheet.onProgress`）。
 * - `run()`が終了した後に、送信していない行が残っていれば、`flushing N rows...`と表示してから送信する
 *   （`sheet.pendingCount`）。`run()`の中で送信すると、この表示が出ず、
 *   完了するまで100%のまま停止しているように見えるので、`run()`の中では`flush()`を呼び出さない。
 * - Google Sheets APIのエラー（429/403/5xx/ECONNRESET）で再試行を待機している間は、
 *   理由と残りの時間を、実行中の処理の行に表示する（`sheets.onLog`）。
 *   表示しなければ、数十秒間、停止しているように見えるためである。
 *
 * ## 値を後から計算するセルを使わない
 *
 * `run()`は、データを順に読み込みながら行を生成し、そのたびに`sheet.appendRow()`に渡す。
 * 関数を渡して後から値を計算するセル（`createCellData(() => ...)`）は使わない。
 * 1つでもあると、`@d-zero/google-sheets`が2500行ごとに行う自動の送信が停止し、
 * `flush()`を呼び出すまで、すべての行がメモリに残るためである
 * （`@d-zero/google-sheets`の`Sheet#appendRow`のJSDocを参照）。
 * どの列の値も、処理中の行のデータだけで決まるので、後から計算する必要はない。
 * @param params - シートの作成に必要なパラメータ
 * @example
 * ```ts
 * await createSheets({
 *   sheets: new Sheets(sheetUrl, auth),
 *   accessor,
 *   createSheetList: [createPageList(), createLinks()],
 *   options: { onWarn: (message) => warnings.push(message) },
 * });
 * ```
 */
export async function createSheets(params: CreateSheetsParams) {
	const { sheets, accessor, createSheetList, options } = params;
	if (!createSheetList) {
		sheetLog('createSheetList is empty');
		return;
	}
	const onWarn = options?.onWarn;

	sheetLog('Initializing %d sheet setting(s)', createSheetList.length);
	const settings = await Promise.all(
		createSheetList.map((createSheet) => Promise.resolve(createSheet(accessor))),
	);
	sheetLog(
		'Sheet settings initialized: %O',
		settings.map((s) => s.name),
	);

	if (settings.length === 0) {
		sheetLog('No sheets selected');
		return;
	}

	if (settings.some((s) => s.requiresReadModel)) {
		sheetLog('At least one selected sheet requires the viewer read model — checking');
		await requireViewerReadModel(accessor);
	}

	const updateSheetSettings = settings.filter((s) => s.updateSheet);
	const headerColumnsByName = new Map<string, number>();
	let estimatedRowsByName = new Map<string, number>();

	// Rate-limit backoff routes onto whichever TaskList row is currently
	// running: Google's API can pause a request for tens of seconds, and the
	// operator needs to see *why* that row looks stalled instead of assuming
	// it's hung. Overwritten by the row's own next progress update once the
	// wait resolves and the retry succeeds — there is nothing to restore here
	// when `message.waiting` is `false`.
	let active: ((message: string) => void) | null = null;
	let countdownSeq = 0;
	sheets.onLog = (message: ErrorHandlerMessage) => {
		if (!message.waiting || !message.waitTime) {
			return;
		}
		const id = countdownSeq++;
		const label =
			message.message === 'TooManyRequestError'
				? 'Too Many Requests (429)'
				: message.message === 'UserRateLimitExceededError'
					? 'Rate Limit Exceeded (403)'
					: message.message === 'ServerError'
						? `Server Error (${message.code ?? '5xx'})`
						: 'Connection Reset';
		active?.(`${label}: waiting %countdown(${message.waitTime}, rateLimit_${id}, s)%s`);
	};

	// Carries the remaining cell budget (in cells) between steps, threaded
	// through the whole pipeline as a `number` — the "Create sheet" and "Format
	// sheet" steps don't care about it and pass it through unchanged; only the
	// "Estimate cell budget" and "Insert rows" steps actually read/update it. A
	// single consistent carried type avoids the `StepFn<T, R>` mismatches a
	// per-step type change would cause when reassigning back into one
	// `let pipeline` across the loop below (see `cli`'s CLAUDE.md note on
	// annotating `TaskList` step types explicitly).
	let pipeline: TaskListPipeline<number> = TaskList.from(0);

	// Create every selected sheet and set its headers, unconditionally — regardless
	// of whether the cell budget will later let it send any rows.
	for (const setting of settings) {
		pipeline = pipeline.pipe(
			`Create sheet: ${setting.name}`,
			async (input: number, ctx: StepContext<number>): Promise<number> => {
				active = dedupeProgressMessage((message) => ctx.progress(message));
				active('creating...');
				const sheet = await sheets.create(setting.name);
				active('setting headers...');
				const headers = await setting.createHeaders();
				await sheet.setHeaders(headers);
				headerColumnsByName.set(setting.name, headers.length);
				return input;
			},
		);
	}

	// Advisory warning (informational only — see estimate-cell-budget.ts's
	// docs for why the real enforcement below uses live sentCount instead of
	// these estimates) + the initial cell budget every "Insert rows" step decrements.
	pipeline = pipeline.pipe(
		'Estimate cell budget',
		async (_input: number, ctx: StepContext<number>): Promise<number> => {
			active = dedupeProgressMessage((message) => ctx.progress(message));
			active('counting rows per sheet...');
			const estimates = await Promise.all(
				settings.map(async (setting) => ({
					name: setting.name,
					columns: headerColumnsByName.get(setting.name) ?? 0,
					estimatedRows: await setting.estimateRowCount(),
				})),
			);
			const allocations = estimateCellBudget(estimates);
			estimatedRowsByName = new Map(allocations.map((a) => [a.name, a.estimatedRows]));
			const anyTruncated = allocations.some((a) => a.truncated);
			if (anyTruncated) {
				const summary = allocations
					.filter((a) => a.truncated)
					.map(
						(a) =>
							`  - ${a.name}: ~${a.estimatedRows} rows estimated, budget allows ~${a.maxRows}`,
					)
					.join('\n');
				onWarn?.(
					`Warning: this report's estimated size exceeds Google Sheets' 10,000,000-cell ` +
						`document limit. The following sheet(s) will be truncated:\n${summary}\n`,
				);
			}
			// Header-row cost for every selected sheet is already spent by the "Create
			// sheet" steps, unconditionally — subtracted up front, mirroring
			// estimate-cell-budget.ts's own up-front header deduction.
			const headerCost = allocations.reduce((sum, a) => sum + a.columns, 0);
			const remainingCells = Math.max(0, CELL_BUDGET_LIMIT - headerCost);
			active(`${remainingCells.toLocaleString()} cells remaining`);
			return remainingCells;
		},
	);

	// Run every sheet's `run()` in priority order (array order), sequentially
	// — each sheet's actual sent-row count decrements the shared
	// remaining-cell budget (carried as this step's input/output) before the
	// next sheet starts, so an earlier sheet sending fewer rows than its
	// allocation lets the remainder roll over to the next sheet.
	//
	// Every actual Sheets API access in these steps is one thing, repeated
	// per 2500-row chunk: grow the grid, then `updateCells` it
	// (`@d-zero/google-sheets`'s `Sheet#addRowData`, reached both by
	// `appendRow()`'s own auto-flush and by the explicit `flush()` call
	// below). Row generation and that network round trip cannot be split
	// into separate steps — `appendRow()` sends as it goes — so each sheet
	// gets a single step here, not a "build" step followed by an "upload"
	// step.
	for (const setting of settings) {
		pipeline = pipeline.pipe(
			`Insert rows: ${setting.name}`,
			async (remainingCells: number, ctx: StepContext<number>): Promise<number> => {
				active = dedupeProgressMessage((message) => ctx.progress(message));
				const columns = headerColumnsByName.get(setting.name) ?? 0;
				const maxRows =
					columns > 0 ? Math.max(0, Math.floor(remainingCells / columns)) : 0;

				if (maxRows <= 0) {
					sheetLog('[%s] Skipped: cell budget exhausted', setting.name);
					active('skipped (cell budget exhausted)');
					onWarn?.(
						`Warning: "${setting.name}" was skipped entirely — the cell budget was already exhausted by higher-priority sheets.\n`,
					);
					return remainingCells;
				}

				sheetLog('[%s] Running (maxRows=%d)', setting.name, maxRows);
				const sheet = await sheets.create(setting.name);
				// Real per-chunk numbers for whichever flush is in flight —
				// `appendRow()`'s own 2500-row auto-flush during `run()` below,
				// and the explicit `flush()` call after it, can each be a
				// multi-second network round trip with no other progress
				// signal until they resolve.
				sheet.onProgress = (chunkSent: number, remaining: number) => {
					active?.(formatProgressCount(chunkSent, chunkSent + remaining, 'rows'));
				};

				const estimatedRows = estimatedRowsByName.get(setting.name) ?? 0;
				let sent = 0;
				active('inserting...');
				await setting.run({
					sheet,
					maxRows,
					estimatedTotal: estimatedRows,
					onProgress: (progressSent, total) => {
						sent = progressSent;
						active?.(formatProgressCount(sent, total, 'rows'));
					},
				});

				// Truncation is decided live, against this sheet's own maxRows as
				// actually computed above — not against the advisory `truncated` flag of
				// "Estimate cell budget", which can go stale: an earlier sheet sending
				// more or fewer rows than *its own* estimate predicted shifts how
				// much budget later sheets really get, so a sheet the advisory
				// pass scored as "not truncated" can still be cut short for real.
				const truncated = sent >= maxRows && estimatedRows > maxRows;
				if (truncated) {
					await sheet.appendRow([
						createCellData(
							{
								value: `TRUNCATED: this sheet was cut off at ${sent} rows to stay under Google Sheets' 10,000,000-cell document limit.`,
							},
							defaultCellFormat,
						),
					]);
				}
				// `run()` leaves the rows below the 2500-row threshold in the
				// buffer (see `CreateSheetSetting.run`), and the TRUNCATED
				// marker row above joins them. `flush()` is a no-op on an empty
				// buffer, so calling it unconditionally here is safe.
				//
				// `run()`'s own onProgress already reported 100% once the last
				// row was buffered (see this function's JSDoc) — without this
				// message, the display would sit frozen at 100% for the entire
				// network round trip below, with nothing to show it's still
				// working.
				if (sheet.pendingCount > 0) {
					active?.(`flushing ${sheet.pendingCount.toLocaleString()} rows...`);
				}
				await sheet.flush();
				if (truncated) {
					onWarn?.(
						`Warning: "${setting.name}" was truncated at ${sent} rows (cell budget).\n`,
					);
				}

				sheetLog('[%s] Done (%d rows sent)', setting.name, sheet.sentCount);
				return Math.max(0, remainingCells - sheet.sentCount * columns);
			},
		);
	}

	// Format the sheets that implement `updateSheet`.
	for (const setting of updateSheetSettings) {
		pipeline = pipeline.pipe(
			`Format sheet: ${setting.name}`,
			async (input: number, ctx: StepContext<number>): Promise<number> => {
				active = dedupeProgressMessage((message) => ctx.progress(message));
				active('applying formatting...');
				const sheet = await sheets.create(setting.name);
				await setting.updateSheet!(sheet);
				await sheet.overwriteHeaderFormat();
				return input;
			},
		);
	}

	await pipeline.run({
		stream: options?.silent ? NULL_STREAM : (options?.stream ?? process.stderr),
		verbose: options?.verbose ?? !process.stdout.isTTY,
		keepElapsed: true,
	});
}
