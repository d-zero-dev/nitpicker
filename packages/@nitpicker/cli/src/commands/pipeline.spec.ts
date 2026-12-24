import type { CrawlerError } from '@nitpicker/archive/utils/types/types';
import type * as NitpickerCrawler from '@nitpicker/crawler';

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import {
	assertChromeIsInstalled,
	assertPuppeteerSharedWithBeholder,
} from '@nitpicker/crawler';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';

import { ExitCode } from '../exit-code.js';

import { CrawlAggregateError } from './crawl-aggregate-error.js';
import { startCrawl as startCrawlFn } from './crawl.js';
import { pipeline } from './pipeline.js';
import { report as reportFn } from './report.js';

vi.mock('./crawl.js', () => {
	return {
		startCrawl: vi.fn(),
	};
});

vi.mock('@nitpicker/crawler', async () => {
	// `PendingUrlsRemainError` is used with `instanceof` in `pipeline.ts`'s
	// catch block (issue #350) — pull the REAL class through `importActual`
	// (see `crawl.spec.ts`'s identical mock for the same rationale) rather
	// than re-declaring a look-alike.
	const actual = await vi.importActual<typeof NitpickerCrawler>('@nitpicker/crawler');
	return {
		assertChromeIsInstalled: vi.fn(),
		assertPuppeteerSharedWithBeholder: vi.fn(),
		PendingUrlsRemainError: actual.PendingUrlsRemainError,
	};
});

vi.mock('./report.js', () => ({
	report: vi.fn(),
}));

/** Sentinel error thrown by the process.exit mock to halt execution. */
class ExitError extends Error {
	/** The exit code passed to process.exit(). */
	readonly code: number;
	constructor(code: number) {
		super(`process.exit(${code})`);
		this.code = code;
	}
}

describe('pipeline command', () => {
	let exitSpy: ReturnType<typeof vi.spyOn>;
	let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
	let consoleLogSpy: ReturnType<typeof vi.spyOn>;

	/** Default flags with all values set to their defaults or undefined. */
	const defaultFlags = {
		interval: undefined,
		image: true,
		fetchExternal: true,
		parallels: undefined,
		recursive: true,
		exclude: undefined,
		excludeKeyword: undefined,
		excludeUrl: undefined,
		disableQueries: undefined,
		imageFileSizeThreshold: undefined,
		single: undefined,
		maxExcludedDepth: undefined,
		retry: 3,
		list: undefined,
		listFile: undefined,
		userAgent: undefined,
		ignoreRobots: undefined,
		output: undefined,
		strict: undefined,
		all: undefined,
		sheet: undefined,
		credentials: './credentials.json',
		verbose: undefined,
		silent: undefined,
	} as const;

	beforeEach(() => {
		vi.clearAllMocks();
		exitSpy = vi.spyOn(process, 'exit').mockImplementation((code) => {
			throw new ExitError(code as number);
		});
		consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('exits with error when no URL is provided', async () => {
		await expect(pipeline([], defaultFlags)).rejects.toThrow(ExitError);

		expect(consoleErrorSpy).toHaveBeenCalledWith('Error: No URL specified.');
		expect(consoleErrorSpy).toHaveBeenCalledWith(
			'Usage: npx @nitpicker/cli pipeline <URL> [options]',
		);
		expect(exitSpy).toHaveBeenCalledWith(ExitCode.Fatal);
	});

	it('runs crawl without report when --sheet is not provided', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');

		await pipeline(['https://example.com'], defaultFlags);

		expect(startCrawlFn).toHaveBeenCalledWith(
			['https://example.com'],
			expect.objectContaining({
				image: true,
				recursive: true,
				retry: 3,
				resume: undefined,
				diff: undefined,
				// pipeline can never trigger append mode — it always passes an
				// empty array so the dispatcher's `hasAppendFlag` stays false.
				append: [],
			}),
		);
		expect(reportFn).not.toHaveBeenCalled();
		expect(consoleLogSpy).toHaveBeenCalledWith('\n📡 [pipeline] Step 1/2: Crawling...');
		expect(consoleLogSpy).toHaveBeenCalledWith(
			'\n📊 [pipeline] Step 2/2: Skipped (no --sheet specified)',
		);
	});

	it('ヘッダ系フラグ（header / authorization / headerFile）が pipeline-def にも定義されている（手書き複製ゆえの同期漏れガード）', async () => {
		const { commandDef } = await import('./pipeline-def.js');
		const { commandDef: crawlDef } = await import('./crawl-def.js');
		for (const key of ['header', 'authorization', 'headerFile'] as const) {
			expect(commandDef.flags[key].type).toBe(crawlDef.flags[key].type);
		}
		expect(commandDef.flags.header.isMultiple).toBe(true);
	});

	it('--header / --authorization を解決して requestHeaders として startCrawl に渡す', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');

		await pipeline(['https://example.com'], {
			...defaultFlags,
			header: ['X-Api-Key: k'],
			authorization: 'Bearer t',
		});

		expect(startCrawlFn).toHaveBeenCalledWith(
			['https://example.com'],
			expect.objectContaining({
				requestHeaders: { 'X-Api-Key': 'k', Authorization: 'Bearer t' },
			}),
		);
	});

	it('dedupeCap フラグは commandDef 側も default: 10 で crawl.ts と揃えている（手書き複製ゆえの同期漏れガード）', async () => {
		const { commandDef } = await import('./pipeline-def.js');
		expect(commandDef.flags.dedupeCap.default).toBe(10);
	});

	it("forwards --dedupe-cap/--dedupe-map-cap to startCrawl (pipeline.ts hand-writes its own flags object rather than reusing crawl.ts's mapper, see the TODO on commandDef.flags)", async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');

		await pipeline(['https://example.com'], {
			...defaultFlags,
			dedupeCap: 5,
			dedupeMapCap: 2000,
		});

		expect(startCrawlFn).toHaveBeenCalledWith(
			['https://example.com'],
			expect.objectContaining({
				dedupeCap: 5,
				dedupeMapCap: 2000,
			}),
		);
	});

	it('forwards --skip-templates to startCrawl', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');

		await pipeline(['https://example.com'], { ...defaultFlags, skipTemplates: true });

		expect(startCrawlFn).toHaveBeenCalledWith(
			['https://example.com'],
			expect.objectContaining({ skipTemplates: true }),
		);
	});

	it('forwards --template-memory-budget to startCrawl', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');

		await pipeline(['https://example.com'], {
			...defaultFlags,
			templateMemoryBudget: 512,
		});

		expect(startCrawlFn).toHaveBeenCalledWith(
			['https://example.com'],
			expect.objectContaining({ templateMemoryBudget: 512 }),
		);
	});

	it('rejects an invalid --template-memory-budget before crawling', async () => {
		await expect(
			pipeline(['https://example.com'], { ...defaultFlags, templateMemoryBudget: -1 }),
		).rejects.toThrow('Invalid template memory budget (--template-memory-budget -1)');

		expect(startCrawlFn).not.toHaveBeenCalled();
	});

	it('runs crawl and report when --sheet is provided', async () => {
		const sheetUrl = 'https://docs.google.com/spreadsheets/d/xxx';
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');
		vi.mocked(reportFn).mockResolvedValue();

		await pipeline(['https://example.com'], {
			...defaultFlags,
			sheet: sheetUrl,
			all: true,
		});

		expect(startCrawlFn).toHaveBeenCalledWith(
			['https://example.com'],
			expect.objectContaining({ image: true }),
		);
		expect(reportFn).toHaveBeenCalledWith(
			['/tmp/site.nitpicker'],
			expect.objectContaining({
				sheet: sheetUrl,
				credentials: './credentials.json',
				all: true,
			}),
		);
		expect(consoleLogSpy).toHaveBeenCalledWith('\n📡 [pipeline] Step 1/2: Crawling...');
		expect(consoleLogSpy).toHaveBeenCalledWith('\n📊 [pipeline] Step 2/2: Reporting...');
	});

	it('passes an omitted --credentials through to the report step as undefined', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');
		vi.mocked(reportFn).mockResolvedValue();

		await pipeline(['https://example.com'], {
			...defaultFlags,
			sheet: 'https://docs.google.com/spreadsheets/d/xxx',
			credentials: undefined,
		});

		expect(reportFn).toHaveBeenCalledWith(
			['/tmp/site.nitpicker'],
			expect.objectContaining({ credentials: undefined }),
		);
	});

	it('passes verbose and silent flags to the crawl step', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');

		await pipeline(['https://example.com'], {
			...defaultFlags,
			verbose: true,
			silent: undefined,
		});

		expect(startCrawlFn).toHaveBeenCalledWith(
			expect.any(Array),
			expect.objectContaining({ verbose: true, silent: undefined }),
		);
	});

	it('passes silent flag to crawl and report', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');
		vi.mocked(reportFn).mockResolvedValue();

		await pipeline(['https://example.com'], {
			...defaultFlags,
			silent: true,
			sheet: 'https://docs.google.com/spreadsheets/d/xxx',
		});

		expect(startCrawlFn).toHaveBeenCalledWith(
			expect.any(Array),
			expect.objectContaining({ silent: true }),
		);
		expect(reportFn).toHaveBeenCalledWith(
			expect.any(Array),
			expect.objectContaining({ silent: true }),
		);
	});

	it('passes crawl output path to report', async () => {
		const archivePath = '/custom/output/site.nitpicker';
		vi.mocked(startCrawlFn).mockResolvedValue(archivePath);
		vi.mocked(reportFn).mockResolvedValue();

		await pipeline(['https://example.com'], {
			...defaultFlags,
			output: '/custom/output/site',
			sheet: 'https://docs.google.com/spreadsheets/d/xxx',
		});

		expect(reportFn).toHaveBeenCalledWith([archivePath], expect.any(Object));
	});

	it('passes --single flag to startCrawl', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');

		await pipeline(['https://example.com'], {
			...defaultFlags,
			single: true,
		});

		expect(startCrawlFn).toHaveBeenCalledWith(
			['https://example.com'],
			expect.objectContaining({ single: true }),
		);
	});

	it('propagates error when startCrawl rejects', async () => {
		const crawlError = new Error('Crawl failed');
		vi.mocked(startCrawlFn).mockRejectedValue(crawlError);

		await expect(pipeline(['https://example.com'], defaultFlags)).rejects.toThrow(
			'Crawl failed',
		);

		expect(reportFn).not.toHaveBeenCalled();
	});

	it('propagates error when report rejects', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');
		vi.mocked(reportFn).mockRejectedValue(new Error('Report failed'));

		await expect(
			pipeline(['https://example.com'], {
				...defaultFlags,
				sheet: 'https://docs.google.com/spreadsheets/d/xxx',
			}),
		).rejects.toThrow('Report failed');
	});

	it('suppresses pipeline log output when --silent is set', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');

		await pipeline(['https://example.com'], {
			...defaultFlags,
			silent: true,
			all: true,
		});

		expect(consoleLogSpy).not.toHaveBeenCalled();
	});

	it('suppresses pipeline log output when --silent is set with --sheet', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');
		vi.mocked(reportFn).mockResolvedValue();

		await pipeline(['https://example.com'], {
			...defaultFlags,
			silent: true,
			sheet: 'https://docs.google.com/spreadsheets/d/xxx',
		});

		expect(consoleLogSpy).not.toHaveBeenCalled();
	});

	it('shows completion message after all steps', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');

		await pipeline(['https://example.com'], defaultFlags);

		expect(consoleLogSpy).toHaveBeenCalledWith('\n✅ [pipeline] All steps completed.');
	});

	it('exits with warning (code 2) when crawl has only external errors', async () => {
		const externalError: CrawlerError = {
			pid: 1,
			isMainProcess: true,
			url: 'https://external.example.com',
			isExternal: true,
			error: new Error('DNS lookup failed'),
		};
		vi.mocked(startCrawlFn).mockRejectedValue(new CrawlAggregateError([externalError]));

		await expect(pipeline(['https://example.com'], defaultFlags)).rejects.toThrow(
			ExitError,
		);
		expect(exitSpy).toHaveBeenCalledWith(ExitCode.Warning);
	});

	it('auto-retry が力尽きて PendingUrlsRemainError が throw されたら ExitCode.Incomplete で終了する（issue #350、crash と区別する）', async () => {
		const { PendingUrlsRemainError } = await import('@nitpicker/crawler');
		vi.mocked(startCrawlFn).mockRejectedValue(
			new PendingUrlsRemainError({
				pendingCount: 3,
				attemptsMade: 3,
				maxAutoRetry: 3,
				reason: 'exhausted',
				stubPath: '/tmp/._nitpicker-fake-stub',
			}),
		);

		await expect(pipeline(['https://example.com'], defaultFlags)).rejects.toThrow(
			ExitError,
		);
		expect(exitSpy).toHaveBeenCalledWith(ExitCode.Incomplete);
	});

	it('propagates CrawlAggregateError with internal errors', async () => {
		const internalError: CrawlerError = {
			pid: 1,
			isMainProcess: true,
			url: 'https://example.com/page',
			isExternal: false,
			error: new Error('Internal failure'),
		};
		vi.mocked(startCrawlFn).mockRejectedValue(new CrawlAggregateError([internalError]));

		await expect(pipeline(['https://example.com'], defaultFlags)).rejects.toThrow(
			CrawlAggregateError,
		);
	});

	it('exits with fatal (code 1) when --strict and external-only errors', async () => {
		const externalError: CrawlerError = {
			pid: 1,
			isMainProcess: true,
			url: 'https://external.example.com',
			isExternal: true,
			error: new Error('DNS lookup failed'),
		};
		vi.mocked(startCrawlFn).mockRejectedValue(new CrawlAggregateError([externalError]));

		await expect(
			pipeline(['https://example.com'], { ...defaultFlags, strict: true }),
		).rejects.toThrow(CrawlAggregateError);
	});

	it('passes --strict flag to startCrawl', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');

		await pipeline(['https://example.com'], {
			...defaultFlags,
			strict: true,
		});

		expect(startCrawlFn).toHaveBeenCalledWith(
			['https://example.com'],
			expect.objectContaining({ strict: true }),
		);
	});

	it('crawl 開始前に assertChromeIsInstalled を呼び出す', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');

		await pipeline(['https://example.com'], defaultFlags);

		expect(assertChromeIsInstalled).toHaveBeenCalled();
		expect(vi.mocked(assertChromeIsInstalled).mock.invocationCallOrder[0]).toBeLessThan(
			vi.mocked(startCrawlFn).mock.invocationCallOrder[0]!,
		);
	});

	it('assertChromeIsInstalled が失敗した場合、crawl を開始せずエラーを伝播する', async () => {
		vi.mocked(assertChromeIsInstalled).mockRejectedValueOnce(
			new Error('Chrome executable not found at: /fake/chrome'),
		);

		await expect(pipeline(['https://example.com'], defaultFlags)).rejects.toThrow(
			'Chrome executable not found at: /fake/chrome',
		);
		expect(startCrawlFn).not.toHaveBeenCalled();
	});

	it('crawl 開始前に assertPuppeteerSharedWithBeholder を呼び出す', async () => {
		vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');

		await pipeline(['https://example.com'], defaultFlags);

		expect(assertPuppeteerSharedWithBeholder).toHaveBeenCalled();
		expect(
			vi.mocked(assertPuppeteerSharedWithBeholder).mock.invocationCallOrder[0],
		).toBeLessThan(vi.mocked(startCrawlFn).mock.invocationCallOrder[0]!);
	});

	it('assertPuppeteerSharedWithBeholder が失敗した場合、crawl を開始せずエラーを伝播する', async () => {
		vi.mocked(assertPuppeteerSharedWithBeholder).mockImplementationOnce(() => {
			throw new Error("crawler's puppeteer and @d-zero/beholder's puppeteer differ");
		});

		await expect(pipeline(['https://example.com'], defaultFlags)).rejects.toThrow(
			"crawler's puppeteer and @d-zero/beholder's puppeteer differ",
		);
		expect(startCrawlFn).not.toHaveBeenCalled();
	});

	describe('--list / --list-file', () => {
		let dir: string;

		beforeEach(async () => {
			dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nitpicker-pipeline-list-'));
			vi.mocked(startCrawlFn).mockResolvedValue('/tmp/site.nitpicker');
		});

		afterEach(async () => {
			await fs.rm(dir, { recursive: true, force: true });
		});

		it('crawls the --list URLs and the positional URLs as a page list', async () => {
			await pipeline(['https://example.com/arg'], {
				...defaultFlags,
				list: ['https://example.com/a', 'https://example.com/b'],
			});

			const pageList = [
				'https://example.com/a',
				'https://example.com/b',
				'https://example.com/arg',
			];
			expect(startCrawlFn).toHaveBeenCalledWith(
				pageList,
				expect.objectContaining({ list: pageList }),
			);
		});

		it('crawls the URLs written in the --list-file', async () => {
			const listFile = path.join(dir, 'urls.txt');
			await fs.writeFile(listFile, 'https://example.com/a\nhttps://example.com/b\n');

			await pipeline(['https://example.com/'], { ...defaultFlags, listFile });

			const pageList = ['https://example.com/a', 'https://example.com/b'];
			expect(startCrawlFn).toHaveBeenCalledWith(
				pageList,
				expect.objectContaining({ list: pageList }),
			);
		});

		it('does not require <URL> when a page list is given', async () => {
			const listFile = path.join(dir, 'urls.txt');
			await fs.writeFile(listFile, 'https://example.com/from-file\n');

			await pipeline([], { ...defaultFlags, list: ['https://example.com/a'] });
			await pipeline([], { ...defaultFlags, listFile });

			expect(exitSpy).not.toHaveBeenCalled();
			expect(vi.mocked(startCrawlFn).mock.calls.map(([urls]) => urls)).toEqual([
				['https://example.com/a'],
				['https://example.com/from-file'],
			]);
		});

		it('rejects a --list-file that contains no URLs before crawling', async () => {
			const listFile = path.join(dir, 'empty.txt');
			await fs.writeFile(listFile, '');

			await expect(pipeline([], { ...defaultFlags, listFile })).rejects.toThrow(
				`No URLs found in list file: ${listFile}`,
			);
			expect(startCrawlFn).not.toHaveBeenCalled();
		});

		it('rejects an invalid URL in the page list before crawling', async () => {
			await expect(
				pipeline([], { ...defaultFlags, list: ['not-a-url'] }),
			).rejects.toThrow('Invalid URL: "not-a-url"');
			expect(startCrawlFn).not.toHaveBeenCalled();
		});

		it('warns that --single is ignored when a page list is given', async () => {
			const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

			await pipeline([], {
				...defaultFlags,
				single: true,
				list: ['https://example.com/a'],
			});

			expect(consoleWarnSpy).toHaveBeenCalledWith(
				'Warning: --single is ignored when --list or --list-file is specified.',
			);
		});

		it('keeps crawling only from <URL> when no page list is given', async () => {
			await pipeline(['https://example.com/'], defaultFlags);

			expect(startCrawlFn).toHaveBeenCalledWith(
				['https://example.com/'],
				expect.objectContaining({ list: undefined }),
			);
		});
	});
});
