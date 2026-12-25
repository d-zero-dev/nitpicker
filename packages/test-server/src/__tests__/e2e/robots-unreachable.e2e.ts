import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import Archive from '@nitpicker/archive/archive';
import { CrawlerOrchestrator } from '@nitpicker/crawler';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { TEST_SERVER_EXTERNAL_ORIGIN, TEST_SERVER_ORIGIN } from './test-server-port.js';

type RobotsState = 'down' | 'disallow' | 'up';

/**
 * Switch the test server's `/robots.txt` (see `routes/robots-unreachable.ts`).
 * @param state - `'down'` answers 503, `'disallow'` serves a `Disallow`, `'up'` answers 404 (no robots.txt) everywhere.
 * @param host - Limit `down` / `disallow` to one host (`localhost` or `127.0.0.1`); every host when omitted.
 */
async function setRobots(state: RobotsState, host?: string): Promise<void> {
	const query = host ? `?host=${host}` : '';
	const res = await fetch(
		`${TEST_SERVER_ORIGIN}/robots-unreachable/control/${state}${query}`,
	);
	await res.text();
}

/** What a crawl session leaves behind for the assertions. */
interface Session {
	filePath: string;
	cwd: string;
	notices: string[];
}

/**
 * Runs a fresh crawl, writes the archive and closes it.
 * @param urls - Start URLs.
 * @param options - Crawl option overrides.
 * @returns The archive path, its cwd and the `[robots]` notices of the session.
 */
async function crawlAndPersist(
	urls: string[],
	options: Record<string, unknown> = {},
): Promise<Session> {
	const cwd = path.join(os.tmpdir(), `nitpicker-robots-${crypto.randomUUID()}`);
	await fs.mkdir(cwd, { recursive: true });
	const notices: string[] = [];
	const orchestrator = await CrawlerOrchestrator.crawling(
		urls,
		{ cwd, interval: 0, parallels: 1, image: false, ...options },
		(o) => {
			o.on('crawlSessionNotice', ({ message }) => notices.push(message));
		},
	);
	const filePath = orchestrator.archive.filePath;
	await orchestrator.write();
	await orchestrator.archive.close();
	orchestrator.garbageCollect();
	return { filePath, cwd, notices };
}

/**
 * Runs `--retry-failed` on an archive and returns the session's `[robots]` notices.
 * @param session - The session whose archive is retried.
 * @returns The notices the retry session emitted.
 */
async function retryFailed(session: Session): Promise<string[]> {
	const notices: string[] = [];
	const orchestrator = await CrawlerOrchestrator.retryFailed(
		session.filePath,
		{ cwd: session.cwd },
		(o) => {
			o.on('crawlSessionNotice', ({ message }) => notices.push(message));
		},
	);
	await orchestrator.write();
	await orchestrator.archive.close();
	orchestrator.garbageCollect();
	return notices;
}

/**
 * Reads every page of an archive with its skip columns.
 * @param session - The session whose archive is read.
 * @returns The archive's pages.
 */
async function readPages(session: Session) {
	const archive = await Archive.open({ filePath: session.filePath, cwd: session.cwd });
	try {
		const pages = await archive.getPages();
		return pages.map((p) => ({
			pathname: p.url.pathname,
			isExternal: p.isExternal,
			isSkipped: p.isSkipped,
			skipReason: p.skipReason,
			status: p.status,
		}));
	} finally {
		await archive.close();
	}
}

afterAll(async () => {
	await setRobots('up');
});

describe('robots.txt unreachable on the crawl root: skipped as a full disallow, recovered by --retry-failed', () => {
	let session: Session;
	let baseline: Awaited<ReturnType<typeof readPages>>;
	let retryNotices: string[];
	let retried: Awaited<ReturnType<typeof readPages>>;

	beforeAll(async () => {
		await setRobots('down');
		session = await crawlAndPersist([`${TEST_SERVER_ORIGIN}/robots-unreachable/`]);
		baseline = await readPages(session);
		await setRobots('up');
		retryNotices = await retryFailed(session);
		retried = await readPages(session);
	}, 240_000);

	afterAll(async () => {
		await fs.rm(session.cwd, { recursive: true, force: true });
	});

	it('records the start URL as skipped with the unreachable reason, fetching nothing', () => {
		expect(baseline.filter((p) => p.isSkipped)).toEqual([
			{
				pathname: '/robots-unreachable/',
				isExternal: false,
				isSkipped: true,
				skipReason: 'robots.txt unreachable',
				status: null,
			},
		]);
	});

	it('tells the user at the end of the crawl which origin was unreachable, and why', () => {
		expect(session.notices).toHaveLength(1);
		expect(session.notices[0]).toContain(
			'[robots] robots.txt unreachable for 1 origin(s)',
		);
		expect(session.notices[0]).toContain('(HTTP 503)');
		expect(session.notices[0]).toContain('--retry-failed');
	});

	it('--retry-failed fetches the skipped start URL and leaves no skip marks', () => {
		const root = retried.find((p) => p.pathname === '/robots-unreachable/');
		expect(root).toMatchObject({ status: 200, isSkipped: false, skipReason: null });
	});

	it('--retry-failed then crawls the pages the start URL links to', () => {
		const child = retried.find((p) => p.pathname === '/robots-unreachable/child');
		expect(child).toMatchObject({ status: 200, isSkipped: false, skipReason: null });
	});

	it('emits no [robots] notice once robots.txt is reachable again', () => {
		expect(retryNotices).toEqual([]);
	});
});

describe('robots.txt unreachable on an external origin: skipped, kept while still down, recovered', () => {
	let session: Session;
	let baseline: Awaited<ReturnType<typeof readPages>>;
	let stillDownNotices: string[];
	let stillDown: Awaited<ReturnType<typeof readPages>>;
	let recovered: Awaited<ReturnType<typeof readPages>>;

	beforeAll(async () => {
		await setRobots('down', '127.0.0.1');
		session = await crawlAndPersist([
			`${TEST_SERVER_ORIGIN}/robots-unreachable/external/`,
		]);
		baseline = await readPages(session);
		stillDownNotices = await retryFailed(session);
		stillDown = await readPages(session);
		await setRobots('up');
		await retryFailed(session);
		recovered = await readPages(session);
	}, 240_000);

	afterAll(async () => {
		await fs.rm(session.cwd, { recursive: true, force: true });
	});

	it('crawls the in-scope root normally and skips only the external link', () => {
		const root = baseline.find((p) => p.pathname === '/robots-unreachable/external/');
		const external = baseline.find(
			(p) => p.pathname === '/robots-unreachable/external-target',
		);
		expect(root).toMatchObject({ status: 200, isSkipped: false });
		expect(external).toMatchObject({
			isExternal: true,
			isSkipped: true,
			skipReason: 'robots.txt unreachable',
		});
	});

	it('--retry-failed keeps it skipped, and says so again, while robots.txt is still down', () => {
		const external = stillDown.find(
			(p) => p.pathname === '/robots-unreachable/external-target',
		);
		expect(external).toMatchObject({
			isSkipped: true,
			skipReason: 'robots.txt unreachable',
		});
		expect(stillDownNotices).toHaveLength(1);
		expect(stillDownNotices[0]).toContain(TEST_SERVER_EXTERNAL_ORIGIN);
	});

	it('--retry-failed re-fetches the external link once robots.txt is reachable, without skip marks', () => {
		const external = recovered.find(
			(p) => p.pathname === '/robots-unreachable/external-target',
		);
		expect(external).toMatchObject({
			isExternal: true,
			status: 200,
			isSkipped: false,
			skipReason: null,
		});
	});
});

describe('a robots.txt Disallow keeps its own skip reason', () => {
	let session: Session;
	let pages: Awaited<ReturnType<typeof readPages>>;

	beforeAll(async () => {
		await setRobots('disallow');
		session = await crawlAndPersist([
			`${TEST_SERVER_ORIGIN}/robots-unreachable/external/`,
		]);
		pages = await readPages(session);
	}, 240_000);

	afterAll(async () => {
		await setRobots('up');
		await fs.rm(session.cwd, { recursive: true, force: true });
	});

	it('records a disallowed URL as blocked by robots.txt, not as unreachable', () => {
		const blocked = pages.find((p) => p.pathname === '/robots-unreachable/blocked');
		expect(blocked).toMatchObject({
			isSkipped: true,
			skipReason: 'blocked by robots.txt',
		});
	});

	it('emits no unreachable notice for a rule-based block', () => {
		expect(session.notices).toEqual([]);
	});
});

describe('--no-fetch-external does not consult robots.txt for external URLs', () => {
	let session: Session;
	let pages: Awaited<ReturnType<typeof readPages>>;

	beforeAll(async () => {
		await setRobots('disallow', '127.0.0.1');
		session = await crawlAndPersist(
			[`${TEST_SERVER_ORIGIN}/robots-unreachable/external/`],
			{
				fetchExternal: false,
			},
		);
		pages = await readPages(session);
	}, 240_000);

	afterAll(async () => {
		await setRobots('up');
		await fs.rm(session.cwd, { recursive: true, force: true });
	});

	it('records the external link as an external page even though its origin disallows the path', () => {
		const external = pages.find(
			(p) => p.pathname === '/robots-unreachable/external-target',
		);
		expect(external).toMatchObject({
			isExternal: true,
			isSkipped: false,
			skipReason: null,
		});
	});
});
