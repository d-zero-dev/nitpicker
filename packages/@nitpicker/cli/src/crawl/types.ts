import type { Lanes } from '@d-zero/dealer';
import type { CrawlRuntimeOptionsPatch } from '@nitpicker/crawler';

/**
 * Parsed result of one line typed into the crawl console (`create-crawl-console.ts`).
 * `'patch'` carries the `CrawlRuntimeOptionsPatch` to apply plus a `label`
 * describing the command for `format-crawl-console-result.ts`; `'help'` and
 * `'empty'` need no further action; `'error'` carries a user-facing message
 * for an unrecognized command or bad argument.
 */
export type CrawlConsoleCommandResult =
	| {
			readonly kind: 'patch';
			readonly patch: CrawlRuntimeOptionsPatch;
			readonly label: string;
	  }
	| { readonly kind: 'help' }
	| { readonly kind: 'empty' }
	| { readonly kind: 'error'; readonly message: string };

/**
 * The subset of `process.stdin`'s interface `create-crawl-console.ts` needs.
 * Narrowed so tests can pass a fake `EventEmitter`-backed double instead of
 * mutating the real `process.stdin` (raw mode, encoding) during a test run.
 */
export interface CrawlConsoleInput {
	readonly isTTY?: boolean;
	setRawMode(mode: boolean): unknown;
	setEncoding(encoding: BufferEncoding): unknown;
	on(event: 'data', listener: (chunk: string) => void): unknown;
	off(event: 'data', listener: (chunk: string) => void): unknown;
	resume(): unknown;
	pause(): unknown;
}

/** Return value of `createCrawlConsole` — the only way to release stdin/the Lanes footer. */
export interface CrawlConsoleHandle {
	/**
	 * Restores stdin (raw mode off, listener removed, paused) and clears the
	 * footer line. Idempotent.
	 */
	dispose(): void;
}

/** Options for `createCrawlConsole` (`create-crawl-console.ts`). */
export interface CreateCrawlConsoleOptions {
	/** The stdin-like stream to read keystrokes from. */
	readonly stdin: CrawlConsoleInput;
	/**
	 * The `Lanes` instance the crawl body's `deal()` call is also using
	 * (injected via `Crawler`'s `lanes` option) — the console renders its
	 * input line as this `Lanes`' footer, below the crawl progress lanes.
	 */
	readonly lanes: Lanes;
	/**
	 * The stream `lanes` itself renders to (`process.stderr` in
	 * `commands/crawl.ts`). Used only to hide/show the terminal's own
	 * cursor — see `createCrawlConsole`'s JSDoc for why.
	 */
	readonly stream: Pick<NodeJS.WritableStream, 'write'>;
	/**
	 * Status line shown above the input line before any command has been
	 * submitted (e.g. the command list) — otherwise the console starts with
	 * no indication of what it accepts.
	 */
	readonly initialStatus?: string;
	/**
	 * Called with the trimmed, non-empty line once Enter is pressed. The
	 * resolved string becomes the status line shown above the input line
	 * until the next command is submitted. Must always resolve, never
	 * reject — report a failure as an error-shaped status string instead
	 * (`createCrawlConsoleCommandHandler` in `commands/crawl.ts` does this
	 * for every branch, including `updateRuntimeOptions` throwing). A
	 * rejection is still handled defensively (see `create-crawl-console.ts`'s
	 * `runCommand`), but only as a last resort — an unhandled rejection here
	 * would otherwise crash the whole crawl process outright.
	 */
	readonly onCommand: (line: string) => Promise<string>;
	/** Called on Ctrl-C — the caller decides what "interrupt" means (abort the crawl, same as the terminal's own SIGINT would have). */
	readonly onInterrupt: () => void;
}

/** A parsed `Name: value` request header. */
export interface ParsedHeader {
	/** Header field name, as written. */
	readonly name: string;
	/** Header field value, trimmed. */
	readonly value: string;
}

/**
 * The CLI flags that carry extra request headers.
 */
export interface RequestHeaderFlags {
	/** Repeated `--header "Name: value"`. */
	readonly header?: readonly string[];
	/** `--authorization "<value>"`, shorthand for `Authorization: <value>`. */
	readonly authorization?: string;
	/** `--header-file <path>`. */
	readonly headerFile?: string;
}

/**
 * The CLI arguments that `resolvePageList` builds a page list from.
 */
export interface PageListFlags {
	/** The positional URLs. */
	readonly args: readonly string[];
	/** Repeated `--list <URL>`. */
	readonly list?: readonly string[];
	/** `--list-file <path>`. */
	readonly listFile?: string;
}

/**
 * CLI crawl flag names that need to be mapped to CrawlConfig properties.
 *
 * CLI flags use singular names (e.g., `exclude`) for better UX,
 * while the internal CrawlConfig uses plural names (e.g., `excludes`).
 * This interface captures the subset of CLI flags relevant to crawl configuration.
 */
export interface CrawlFlagInput {
	/** Excluding page URL path (glob pattern). Maps to `excludes` in CrawlConfig. */
	readonly exclude?: string[];
	/** Exclude keyword in document of page. Maps to `excludeKeywords` in CrawlConfig. */
	readonly excludeKeyword?: string[];
	/** Exclude external URL prefix. Maps to `excludeUrls` in CrawlConfig. */
	readonly excludeUrl?: string[];
	/** An interval time on request when crawling. */
	readonly interval?: number;
	/** Whether to collect image data during crawling. */
	readonly image?: boolean;
	/** Whether to fetch external links. */
	readonly fetchExternal?: boolean;
	/** Number of parallel scraping processes. */
	readonly parallels?: number;
	/** Whether to recursively follow links. */
	readonly recursive?: boolean;
	/** Whether to disable URL query strings. */
	readonly disableQueries?: boolean;
	/** Image file size threshold in bytes. */
	readonly imageFileSizeThreshold?: number;
	/** Maximum directory depth for excluded paths. */
	readonly maxExcludedDepth?: number;
	/** Maximum number of retry attempts per URL on scrape failure. */
	readonly retry?: number;
	/** See `crawl-def.ts`'s `maxAutoRetry` flag description (issue #350). */
	readonly maxAutoRetry?: number;
	/** Custom User-Agent string for HTTP requests. */
	readonly userAgent?: string;
	/**
	 * Extra request headers, already resolved from `--header` / `--authorization`
	 * / `--header-file` by `resolveRequestHeaders`. Maps to `requestHeaders` in CrawlConfig.
	 */
	readonly requestHeaders?: Readonly<Record<string, string>>;
	/** Whether to ignore robots.txt restrictions. */
	readonly ignoreRobots?: boolean;
	/** Whether to enable verbose logging output. */
	readonly verbose?: boolean;
	/** CSS selector overriding beholder's automatic main-content detection. */
	readonly mainContentSelector?: string;
	/** Same-cluster soft-cap threshold. `undefined` disables the feature (mapped to `null`). */
	readonly dedupeCap?: number;
	/** Hard cap on the number of distinct URL shapes `dedupeCap` tracks at once. */
	readonly dedupeMapCap?: number;
}

/**
 * Where {@link import('./resolve-template-memory-budget.js').resolveTemplateMemoryBudget}
 * reads the template classification's memory budget from.
 * @example
 * ```ts
 * const sources: TemplateMemoryBudgetSources = {
 * 	flag: 512,
 * 	env: process.env.NITPICKER_TEMPLATE_MEMORY_BUDGET,
 * };
 * ```
 */
export interface TemplateMemoryBudgetSources {
	/** The `--template-memory-budget` flag, in MiB. */
	readonly flag: number | undefined;
	/** The `NITPICKER_TEMPLATE_MEMORY_BUDGET` environment variable, in MiB. */
	readonly env: string | undefined;
}

/**
 * Options of {@link import('./classify-templates-quietly.js').classifyTemplatesQuietly}.
 * @example
 * ```ts
 * const options: ClassifyTemplatesQuietlyOptions = {
 * 	onProgress: (message) => ctx.progress(message),
 * 	templateMemoryBudget: flags.templateMemoryBudget,
 * };
 * ```
 */
export interface ClassifyTemplatesQuietlyOptions {
	/**
	 * Called with the rendered progress / summary message whenever it changes.
	 * Omit for no progress reporting (a failure still goes to `console.error`).
	 */
	readonly onProgress: (message: string) => void;
	/**
	 * The `--template-memory-budget` flag, in MiB; the
	 * `NITPICKER_TEMPLATE_MEMORY_BUDGET` variable applies when it is omitted.
	 */
	readonly templateMemoryBudget: number | undefined;
}
