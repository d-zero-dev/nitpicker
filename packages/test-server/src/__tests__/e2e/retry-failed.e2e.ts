import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import Archive from '@nitpicker/archive/archive';
import { CrawlerOrchestrator } from '@nitpicker/crawler';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { TEST_SERVER_ORIGIN } from './test-server-port.js';

/**
 * Run a baseline crawl that creates a `.nitpicker` archive on disk, then close
 * it so the caller can re-open it via `Archive.open`.
 * @param urls - One or more URLs to crawl.
 * @param options - Optional crawl configuration overrides.
 * @returns Paths to the produced archive and its cwd.
 */
async function crawlAndPersist(
	urls: string[],
	options: Record<string, unknown> = {},
): Promise<{ filePath: string; cwd: string }> {
	const cwd = path.join(os.tmpdir(), `nitpicker-retry-${crypto.randomUUID()}`);
	await fs.mkdir(cwd, { recursive: true });

	const orchestrator = await CrawlerOrchestrator.crawling(urls, {
		cwd,
		interval: 0,
		parallels: 1,
		image: false,
		...options,
	});
	const filePath = orchestrator.archive.filePath;
	await orchestrator.write();
	await orchestrator.archive.close();
	orchestrator.garbageCollect();

	return { filePath, cwd };
}

/**
 * Toggle the `/flaky/recoverable` route between failing (500) and healed (200).
 * @param state - `'heal'` to serve 200, `'reset'` to serve 500.
 */
async function setFlakyState(state: 'heal' | 'reset'): Promise<void> {
	const res = await fetch(`${TEST_SERVER_ORIGIN}/flaky/control/${state}`);
	await res.text();
}

/**
 * Read one URL's `content_items` row directly. The page filters of
 * `Archive#getPages` list only full-scrape targets, so a metadata-only row
 * (a page known only through a link) is invisible to them.
 * @param archive - An opened archive.
 * @param pathname - The path on the test server, e.g. `/flaky/recoverable`.
 * @returns The row's status, scraped flag and target flag, or `undefined` when no row exists.
 */
async function readRow(archive: Archive, pathname: string) {
	return (await archive
		.getKnex()('content_items as ci')
		.join('url_refs as ur', 'ci.url_id', 'ur.id')
		.select('ci.status as status', 'ci.scraped as scraped', 'ci.is_target as isTarget')
		.where('ur.url', `${TEST_SERVER_ORIGIN}${pathname}`)
		.first()) as { status: number; scraped: number; isTarget: number } | undefined;
}

describe('Retry failed crawl (recursive, default)', () => {
	let filePath: string;
	let cwd: string;
	let accessor: Archive;
	let rootLastCrawledAtBeforeRetry: number | null;

	beforeAll(async () => {
		// 1) Baseline crawl while /flaky/recoverable returns 500. The page is
		//    recorded with status 500 and its (healed-only) child stays unseen.
		await setFlakyState('reset');
		const baseline = await crawlAndPersist([`${TEST_SERVER_ORIGIN}/flaky/`]);
		filePath = baseline.filePath;
		cwd = baseline.cwd;
		const baselineArchive = await Archive.open({ filePath, cwd });
		const baselinePages = await baselineArchive.getPages('page');
		rootLastCrawledAtBeforeRetry =
			baselinePages.find((p) => p.url.pathname === '/flaky/')?.lastCrawledAt ?? null;
		await baselineArchive.close();

		// 2) Heal the endpoint, then retry the failed pages. The 5xx page is
		//    reset, re-fetched as a 200, and its newly-exposed child is crawled.
		await setFlakyState('heal');
		const orchestrator = await CrawlerOrchestrator.retryFailed(filePath, { cwd });
		await orchestrator.write();
		await orchestrator.archive.close();
		orchestrator.garbageCollect();

		accessor = await Archive.open({ filePath, cwd });
	}, 240_000);

	afterAll(async () => {
		await accessor?.close();
		await fs.rm(cwd, { recursive: true, force: true });
		await setFlakyState('reset');
	});

	it('the recoverable 5xx page is re-fetched and now records status 200', async () => {
		const pages = await accessor.getPages('page');
		const recoverable = pages.find((p) => p.url.pathname === '/flaky/recoverable');
		expect(recoverable).toBeDefined();
		expect(recoverable!.status).toBe(200);
	});

	it('a URL discovered only after recovery is crawled as a full internal page', async () => {
		const pages = await accessor.getPages('page');
		const child = pages.find((p) => p.url.pathname === '/flaky/healed-child');
		expect(child).toBeDefined();
		expect(child!.isExternal).toBe(false);
		expect(child!.isTarget).toBe(true);
	});

	it('retry-failed は失敗していない root を再スクレイプしない', async () => {
		const pages = await accessor.getPages('page');
		const root = pages.find((p) => p.url.pathname === '/flaky/');
		expect(root).toBeDefined();
		expect(root!.lastCrawledAt).toBe(rootLastCrawledAtBeforeRetry);
	});

	it('removes the .bak backup file once the retry succeeds', async () => {
		const exists = await fs
			.stat(filePath + '.bak')
			.then(() => true)
			.catch(() => false);
		expect(exists).toBe(false);
	});
});

describe('Retry failed crawl (--no-recursive)', () => {
	let filePath: string;
	let cwd: string;
	let accessor: Archive;

	beforeAll(async () => {
		await setFlakyState('reset');
		const baseline = await crawlAndPersist([`${TEST_SERVER_ORIGIN}/flaky/`]);
		filePath = baseline.filePath;
		cwd = baseline.cwd;

		await setFlakyState('heal');
		const orchestrator = await CrawlerOrchestrator.retryFailed(filePath, {
			cwd,
			recursive: false,
		});
		await orchestrator.write();
		await orchestrator.archive.close();
		orchestrator.garbageCollect();

		accessor = await Archive.open({ filePath, cwd });
	}, 240_000);

	afterAll(async () => {
		await accessor?.close();
		await fs.rm(cwd, { recursive: true, force: true });
		await setFlakyState('reset');
	});

	it('still re-fetches the failed page itself (status 200)', async () => {
		const pages = await accessor.getPages('page');
		const recoverable = pages.find((p) => p.url.pathname === '/flaky/recoverable');
		expect(recoverable).toBeDefined();
		expect(recoverable!.status).toBe(200);
	});

	it('does not crawl newly-discovered URLs as full pages', async () => {
		const pages = await accessor.getPages('page');
		const child = pages.find((p) => p.url.pathname === '/flaky/healed-child');
		expect(child).toBeUndefined();
	});
});

describe('Retry failed crawl: permanent-kind exclusion converges across iterations', () => {
	let filePath: string;
	let cwd: string;
	let accessor: Archive;

	beforeAll(async () => {
		// 1) Baseline crawl while `/flaky/recoverable` returns 500. The page
		//    enters the archive with status=500, classified as a recoverable
		//    candidate by the SQL fail-shape filter.
		await setFlakyState('reset');
		const baseline = await crawlAndPersist([`${TEST_SERVER_ORIGIN}/flaky/`]);
		filePath = baseline.filePath;
		cwd = baseline.cwd;

		// 2) Annotate the failed page with a PERMANENT-kind message (DNS
		//    NXDOMAIN). In production this is what a real archive looks like
		//    when a host stops resolving — the SQL fail-shape filter still
		//    picks it up (status=5xx / -1 / NULL), but `resetFailedPages`
		//    consults `getFailedPageMessages` and classifies the latest
		//    message as `dns ∈ PERMANENT_ERROR_KINDS`. We inject the message
		//    directly so the test does not depend on actually triggering a
		//    DNS failure (which is hard to simulate hermetically on a CI
		//    runner).
		const archive = await Archive.open({ filePath, cwd });
		const knex = archive.getKnex();
		const baselinePages = await archive.getPages('page');
		const recoverable = baselinePages.find(
			(p) => p.url.pathname === '/flaky/recoverable',
		);
		expect(recoverable).toBeDefined();
		expect(recoverable!.status).toBe(500);
		// `Page` does not expose a public `id` getter — fetch it via the
		// `content_items`/`url_refs` join so the `page_errors` foreign key is real.
		const recoverableRow = (await knex('content_items as ci')
			.join('url_refs as ur', 'ci.url_id', 'ur.id')
			.select('ci.id as id')
			.where('ur.url', `${TEST_SERVER_ORIGIN}/flaky/recoverable`)
			.first()) as { id: number } | undefined;
		expect(recoverableRow).toBeDefined();
		await knex('page_errors').insert({
			pageId: recoverableRow!.id,
			phase: 'crawl',
			message: 'getaddrinfo ENOTFOUND permanent-dns.example.invalid',
			createdAt: 1_700_000_000_000,
		});
		await archive.write();
		await archive.close();

		// 3) Heal the flaky endpoint and run --retry-failed TWICE in a row.
		//    Without the PERMANENT_ERROR_KINDS exclusion, the recoverable
		//    page would be reset on every pass, re-fetched (and healed) into
		//    a 200, then on pass 2 it would already be 200 → not a
		//    candidate. WITH the exclusion, the page is treated as
		//    permanently-DNS-failed and NEVER re-fetched, so its
		//    `status=500` persists across both passes. Verifying the
		//    status remains 500 across two iterations is the structural
		//    proof that the exclusion converges (i.e. the retry pool
		//    shrinks even though the SQL filter would otherwise re-add the
		//    page every iteration).
		await setFlakyState('heal');
		for (let pass = 0; pass < 2; pass++) {
			const orchestrator = await CrawlerOrchestrator.retryFailed(filePath, { cwd });
			await orchestrator.write();
			await orchestrator.archive.close();
			orchestrator.garbageCollect();
		}

		accessor = await Archive.open({ filePath, cwd });
	}, 240_000);

	afterAll(async () => {
		await accessor?.close();
		await fs.rm(cwd, { recursive: true, force: true });
		await setFlakyState('reset');
	});

	it('a candidate whose latest message classifies as PERMANENT is NOT reset across --retry-failed passes', async () => {
		const pages = await accessor.getPages('page');
		const recoverable = pages.find((p) => p.url.pathname === '/flaky/recoverable');
		expect(recoverable).toBeDefined();
		// The page is still recorded as status=500 — proves the exclusion
		// kept it out of the retry target set on both passes. Without the
		// exclusion, the healed endpoint would have set it to 200.
		expect(recoverable!.status).toBe(500);
	});
});

describe('Retry failed crawl: list-mode archive', () => {
	describe('a failed page that is itself in the URL list', () => {
		let filePath: string;
		let cwd: string;
		let accessor: Archive;

		beforeAll(async () => {
			// `/flaky/recoverable` is both listed and linked from `/flaky/`, so the
			// list-mode crawl also records it as a metadata-only anchor target —
			// the retry must still render it as a full page because it is a root.
			await setFlakyState('reset');
			const baseline = await crawlAndPersist(
				[`${TEST_SERVER_ORIGIN}/flaky/`, `${TEST_SERVER_ORIGIN}/flaky/recoverable`],
				{ list: true },
			);
			filePath = baseline.filePath;
			cwd = baseline.cwd;

			await setFlakyState('heal');
			// The CLI passes `list: false` and the default `recursive: true`; the
			// archive's own list mode must win over both.
			const orchestrator = await CrawlerOrchestrator.retryFailed(filePath, {
				cwd,
				list: false,
				recursive: true,
			});
			await orchestrator.write();
			await orchestrator.archive.close();
			orchestrator.garbageCollect();

			accessor = await Archive.open({ filePath, cwd });
		}, 240_000);

		afterAll(async () => {
			await accessor?.close();
			await fs.rm(cwd, { recursive: true, force: true });
			await setFlakyState('reset');
		});

		it('re-fetches the failed listed page as a full page (status 200, title stored)', async () => {
			const pages = await accessor.getPages('page');
			const recoverable = pages.find((p) => p.url.pathname === '/flaky/recoverable');
			expect(recoverable).toBeDefined();
			expect(recoverable!.status).toBe(200);
			expect(recoverable!.title).toBe('Recovered');
		});

		it('does not crawl links found on the re-fetched page as full pages', async () => {
			// The link target may be recorded as a metadata-only row (as in the
			// original list-mode crawl), but never as a crawl target.
			const child = await readRow(accessor, '/flaky/healed-child');
			expect(child?.isTarget ?? 0).toBe(0);
		});
	});

	describe('a failed page that was only discovered through a link', () => {
		let filePath: string;
		let cwd: string;
		let accessor: Archive;

		beforeAll(async () => {
			await setFlakyState('reset');
			const baseline = await crawlAndPersist([`${TEST_SERVER_ORIGIN}/flaky/`], {
				list: true,
			});
			filePath = baseline.filePath;
			cwd = baseline.cwd;

			await setFlakyState('heal');
			const orchestrator = await CrawlerOrchestrator.retryFailed(filePath, { cwd });
			await orchestrator.write();
			await orchestrator.archive.close();
			orchestrator.garbageCollect();

			accessor = await Archive.open({ filePath, cwd });
		}, 240_000);

		afterAll(async () => {
			await accessor?.close();
			await fs.rm(cwd, { recursive: true, force: true });
			await setFlakyState('reset');
		});

		it('re-fetches the discovered page so its recorded status is no longer the failure', async () => {
			// A discovered page is a metadata-only row, which the page filters
			// (`getPages`) do not list — read the row itself.
			const row = await readRow(accessor, '/flaky/recoverable');
			expect(row).toBeDefined();
			expect(row!.scraped).toBe(1);
			expect(row!.status).toBe(200);
		});

		it('keeps it metadata-only: it does not become a crawl target and its links are not crawled', async () => {
			const row = await readRow(accessor, '/flaky/recoverable');
			expect(row!.isTarget).toBe(0);
			const child = await readRow(accessor, '/flaky/healed-child');
			expect(child?.isTarget ?? 0).toBe(0);
		});
	});
});
