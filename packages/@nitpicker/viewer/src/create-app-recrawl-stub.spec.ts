import type { Meta } from '@nitpicker/archive/meta/types';

import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

import { tryParseUrl as parseUrl } from '@d-zero/shared/parse-url';
import Archive from '@nitpicker/archive/archive';
import { ArchiveManager, buildViewerReadModel } from '@nitpicker/query';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from './create-app.js';

const __filename = new URL(import.meta.url).pathname;
const __dirname = path.dirname(__filename);

const BASE_CONFIG = {
	baseUrl: 'https://example.com',
	name: 'test',
	version: '0.13.0',
	recursive: true,
	interval: 0,
	image: true,
	fetchExternal: false,
	parallels: 1,
	roots: ['https://example.com'],
	excludes: [],
	excludeKeywords: [],
	excludeUrls: [],
	maxExcludedDepth: 0,
	retry: 3,
	fromList: false,
	disableQueries: false,
	userAgent: 'test',
	ignoreRobots: false,
};

const EMPTY_META: Meta = {
	title: '',
	jsonLd: [],
	speculationRules: [],
	tags: { detected: {}, entries: [] },
	others: {
		meta: {},
		property: {},
		httpEquiv: {},
		itemprop: {},
		link: [],
		script: [],
		iframe: [],
	},
	originTrial: [],
};

/**
 * Stores a page together with one of everything the list routes report: a
 * broken link, an external link, an image, a canonical mismatch, a
 * technology, and a resource nothing refers to. Every URL carries `slug`, so
 * a response that lists any of them can be told apart by its text.
 * @param archive - The archive to write to.
 * @param slug - Distinguishes this page's URLs from those of other pages.
 */
async function storePage(archive: Archive, slug: string) {
	const brokenUrl = parseUrl(`https://example.com/${slug}-broken`)!;
	const externalUrl = parseUrl(`https://${slug}.example.net/`)!;
	const page = {
		redirectPaths: [],
		isTarget: true,
		contentType: 'text/html',
		contentLength: 100,
		responseHeaders: {},
		html: '<html></html>',
		meta: EMPTY_META,
		anchorList: [],
		imageList: [],
		isSkipped: false,
	};
	await archive.setPage({
		...page,
		url: parseUrl(`https://example.com/${slug}`)!,
		isExternal: false,
		status: 200,
		statusText: 'OK',
		html: '<html><div id="__next"></div></html>',
		meta: {
			...EMPTY_META,
			title: 'Same title',
			link: { canonical: `https://example.com/${slug}-canonical` },
		},
		anchorList: [
			{ href: brokenUrl, isExternal: false, title: null, textContent: 'Broken' },
			{ href: externalUrl, isExternal: true, title: null, textContent: 'External' },
		],
		imageList: [
			{
				src: `https://example.com/${slug}.png`,
				currentSrc: `https://example.com/${slug}.png`,
				alt: '',
				width: 1,
				height: 1,
				naturalWidth: 1,
				naturalHeight: 1,
				isLazy: false,
				viewportWidth: 1200,
				sourceCode: '<img>',
			},
		],
	});
	await archive.setPage({
		...page,
		url: brokenUrl,
		isExternal: false,
		status: 404,
		statusText: 'Not Found',
	});
	await archive.setPage({
		...page,
		url: externalUrl,
		isExternal: true,
		isTarget: false,
		status: 200,
		statusText: 'OK',
	});
	await archive.setResources({
		url: parseUrl(`https://example.com/${slug}.css`)!,
		isExternal: false,
		isError: false,
		status: 200,
		statusText: 'OK',
		contentType: 'text/css',
		contentLength: 100,
		compress: false,
		cdn: false,
		headers: {},
	});
}

describe('createApp on the working directory of a re-crawl in progress', () => {
	const workingDir = path.resolve(__dirname, '__test_fixtures_create_app_recrawl_stub__');
	const filePath = path.resolve(workingDir, 'fixture.nitpicker');
	const manager = new ArchiveManager();
	let recrawl: Archive;
	let app: ReturnType<typeof createApp>;

	beforeAll(async () => {
		mkdirSync(workingDir, { recursive: true });
		const finished = await Archive.create({ filePath, cwd: workingDir });
		await finished.setConfig(BASE_CONFIG);
		await storePage(finished, 'before');
		await buildViewerReadModel(finished);
		await finished.close();

		recrawl = await Archive.open({
			filePath,
			cwd: workingDir,
			openPluginData: true,
			invalidateViewerReadModel: true,
		});
		await storePage(recrawl, 'after');

		const { archiveId, mode } = await manager.open(recrawl.tmpDir);
		app = createApp({
			context: {
				manager,
				archiveId,
				filePath: recrawl.tmpDir,
				mode,
				crawlerLockHolder: null,
			},
			publicDir: '/tmp/no-such-dir-create-app-recrawl-stub-spec',
		});
	});

	afterAll(async () => {
		await manager.closeAll();
		await recrawl.close();
		rmSync(workingDir, { recursive: true, force: true });
	});

	it.each([
		'/api/pages',
		'/api/resources',
		'/api/unused-resources',
		'/api/links?type=broken',
		'/api/links?type=external',
		'/api/images',
		'/api/headers',
		'/api/duplicates',
		'/api/mismatches?type=canonical',
	])('%s lists both the earlier pages and the one just re-crawled', async (route) => {
		const res = await app.request(route);

		expect(res.status).toBe(200);
		const body = await res.text();
		expect(body).toContain('before');
		expect(body).toContain('after');
	});

	it('/api/technologies counts the page just re-crawled', async () => {
		const res = await app.request('/api/technologies');

		expect(res.status).toBe(200);
		const body = (await res.json()) as {
			inventory: { technology: string; pageCount: number }[];
		};
		expect(body.inventory).toEqual([
			expect.objectContaining({ technology: 'Next.js', pageCount: 2 }),
		]);
	});

	it('/api/directory-tree is empty, as it is while an archive is crawled for the first time', async () => {
		const res = await app.request('/api/directory-tree');

		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ roots: [] });
	});
});
