import type { commandDef } from './pipeline-def.js';
import type { InferFlags } from '@d-zero/roar';

import {
	assertChromeIsInstalled,
	assertPuppeteerSharedWithBeholder,
	PendingUrlsRemainError,
} from '@nitpicker/crawler';

import { assertTemplateMemoryBudget } from '../crawl/assert-template-memory-budget.js';
import { resolvePageList } from '../crawl/resolve-page-list.js';
import { resolveRequestHeaders } from '../crawl/resolve-request-headers.js';
import { ExitCode } from '../exit-code.js';
import { formatCliError } from '../format-cli-error.js';

import { CrawlAggregateError } from './crawl-aggregate-error.js';
import { startCrawl } from './crawl.js';
import { report } from './report.js';

/** Parsed flag values for the `pipeline` CLI command. */
type PipelineFlags = InferFlags<typeof commandDef.flags>;

/**
 * Main entry point for the `pipeline` CLI command.
 *
 * Executes the full workflow sequentially: crawl → report.
 * The crawl step generates a `.nitpicker` archive. If `--sheet` is provided,
 * the report step then publishes it to Google Sheets.
 *
 * When the crawl step encounters only external link errors and `--strict`
 * is not set, the pipeline exits with code 2 (warning).
 * @param args - Positional arguments; the first argument is the root URL to crawl.
 *   It can be omitted with `--list` / `--list-file`, which name the pages to
 *   crawl instead (see `resolvePageList` for how they combine with the
 *   positional URLs).
 * @param flags - Parsed CLI flags from the `pipeline` command.
 * @returns Resolves when all pipeline steps complete.
 */
export async function pipeline(args: string[], flags: PipelineFlags) {
	const usesPageList = !!flags.listFile || !!flags.list?.length;

	if (!args[0] && !usesPageList) {
		// oxlint-disable-next-line no-console
		console.error('Error: No URL specified.');
		// oxlint-disable-next-line no-console
		console.error('Usage: npx @nitpicker/cli pipeline <URL> [options]');
		process.exit(ExitCode.Fatal);
	}

	if (flags.single && usesPageList) {
		// oxlint-disable-next-line no-console
		console.warn('Warning: --single is ignored when --list or --list-file is specified.');
	}

	const silent = !!flags.silent;
	const verbose = !!flags.verbose;

	// Step 1: Crawl
	if (!silent) {
		// oxlint-disable-next-line no-console
		console.log('\n📡 [pipeline] Step 1/2: Crawling...');
	}

	let archivePath: string;
	try {
		// Header flags are validated (and `--header-file` read) first, so a
		// malformed header fails before the browser check or any archive I/O —
		// the same order `crawl` itself uses.
		const requestHeaders = await resolveRequestHeaders(flags);
		if (!flags.skipTemplates) {
			assertTemplateMemoryBudget(flags.templateMemoryBudget);
		}
		// Fails fast if Chrome is missing, before the crawl step does any
		// archive I/O — see `assertChromeIsInstalled`'s JSDoc.
		await assertChromeIsInstalled();
		assertPuppeteerSharedWithBeholder();

		const pageList = await resolvePageList({
			args,
			list: flags.list,
			listFile: flags.listFile,
		});

		archivePath = await startCrawl(pageList ?? args.slice(0, 1), {
			interval: flags.interval,
			image: flags.image,
			fetchExternal: flags.fetchExternal,
			parallels: flags.parallels,
			recursive: flags.recursive,
			exclude: flags.exclude,
			excludeKeyword: flags.excludeKeyword,
			excludeUrl: flags.excludeUrl,
			disableQueries: flags.disableQueries,
			imageFileSizeThreshold: flags.imageFileSizeThreshold,
			single: flags.single,
			maxExcludedDepth: flags.maxExcludedDepth,
			retry: flags.retry,
			maxAutoRetry: flags.maxAutoRetry,
			list: pageList ?? flags.list,
			listFile: flags.listFile,
			userAgent: flags.userAgent,
			requestHeaders,
			ignoreRobots: flags.ignoreRobots,
			mainContentSelector: flags.mainContentSelector,
			output: flags.output,
			strict: flags.strict,
			verbose: flags.verbose,
			silent: flags.silent,
			resume: undefined,
			append: [],
			retryFailed: false,
			inventory: undefined,
			// pipeline has no `--recrawl` flag of its own yet — if that changes,
			// add it to `pipeline-def.ts`'s "crawl flags" section and forward
			// `flags.recrawl` here, the same pattern `dedupeCap` follows below.
			recrawl: undefined,
			diff: undefined,
			dedupeCap: flags.dedupeCap,
			dedupeMapCap: flags.dedupeMapCap,
			skipTechnologyJsScan: flags.skipTechnologyJsScan,
			skipTemplates: flags.skipTemplates,
			templateMemoryBudget: flags.templateMemoryBudget,
		});
	} catch (error) {
		if (error instanceof PendingUrlsRemainError) {
			// Same rationale as `crawl.ts`'s identical branch (issue #350):
			// an expected, recoverable outcome (`--resume`/`--retry-failed`),
			// not a crash — must not fall through to the generic `throw
			// error` below, which the pipeline's own top-level handler
			// treats as `ExitCode.Fatal`.
			formatCliError(error, verbose);
			process.exit(ExitCode.Incomplete);
		}
		if (
			error instanceof CrawlAggregateError &&
			error.hasOnlyExternalErrors &&
			!flags.strict
		) {
			formatCliError(error, verbose);
			process.exit(ExitCode.Warning);
		}
		throw error;
	}

	// Step 2: Report (only if --sheet is provided)
	if (flags.sheet) {
		if (!silent) {
			// oxlint-disable-next-line no-console
			console.log('\n📊 [pipeline] Step 2/2: Reporting...');
		}
		await report([archivePath], {
			html: undefined,
			output: undefined,
			htmlDirs: undefined,
			// pipeline has no `--urls` flag of its own yet — if that changes,
			// thread it through the same way `dedupeCap` is threaded above.
			urls: undefined,
			sheet: flags.sheet,
			// pipeline has no `--sheets` flag of its own yet — same rationale
			// as `urls` above.
			sheets: undefined,
			credentials: flags.credentials,
			all: flags.all,
			dedupeResources: flags.dedupeResources,
			verbose: flags.verbose,
			silent: flags.silent,
		});
	} else if (!silent) {
		// oxlint-disable-next-line no-console
		console.log('\n📊 [pipeline] Step 2/2: Skipped (no --sheet specified)');
	}

	if (!silent) {
		// oxlint-disable-next-line no-console
		console.log('\n✅ [pipeline] All steps completed.');
	}
}
