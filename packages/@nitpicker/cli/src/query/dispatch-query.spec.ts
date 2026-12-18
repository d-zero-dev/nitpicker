import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';

import { dispatchQuery } from './dispatch-query.js';

vi.mock('@nitpicker/query', () => ({
	getSummaryFastPath: vi
		.fn()
		.mockResolvedValue({ baseUrl: 'https://example.com', totalPages: 10 }),
	getErrorKindsFastPath: vi
		.fn()
		.mockResolvedValue({ total: 0, channelSource: 'none', groups: [] }),
	listPages: vi.fn().mockResolvedValue({ items: [], total: 0, offset: 0, limit: 100 }),
	getPageDetail: vi.fn().mockResolvedValue({ url: 'https://example.com', status: 200 }),
	listInboundLinks: vi.fn().mockResolvedValue({
		url: 'https://example.com',
		items: [],
		total: 0,
		limit: 100,
		offset: 0,
		nextCursor: null,
		prevCursor: null,
	}),
	getPageHtml: vi.fn().mockResolvedValue({ html: '<html></html>', truncated: false }),
	listLinks: vi.fn().mockResolvedValue({ items: [], total: 0 }),
	searchHtml: vi.fn().mockResolvedValue({
		items: [],
		total: 0,
		offset: 0,
		limit: 100,
		scannedSnapshots: 0,
		candidatePages: 0,
	}),
	listPagesByResource: vi
		.fn()
		.mockResolvedValue({ items: [], total: 0, offset: 0, limit: 100 }),
	getResourceHostInventory: vi
		.fn()
		.mockResolvedValue({ items: [], total: 0, offset: 0, limit: 100 }),
	listResources: vi
		.fn()
		.mockResolvedValue({ items: [], total: 0, offset: 0, limit: 100 }),
	getImagesFastPath: vi
		.fn()
		.mockResolvedValue({ items: [], total: 0, offset: 0, limit: 100 }),
	getDuplicatesFastPath: vi.fn().mockResolvedValue({
		items: [],
		total: 0,
		limit: 50,
		offset: 0,
		nextCursor: null,
		prevCursor: null,
	}),
	findDuplicateBodies: vi.fn().mockResolvedValue([]),
	listDuplicateBodyClusters: vi.fn().mockResolvedValue([]),
	listDedupeCapEvents: vi.fn().mockResolvedValue({ items: [], total: 0 }),
	getMismatchesFastPath: vi.fn().mockResolvedValue({
		items: [],
		total: 0,
		limit: 100,
		offset: 0,
		nextCursor: null,
		prevCursor: null,
	}),
	getHeaderChecksFastPath: vi
		.fn()
		.mockResolvedValue({ items: [], total: 0, offset: 0, limit: 100 }),
	getResourceReferrers: vi.fn().mockResolvedValue({
		resourceUrl: 'https://example.com/style.css',
		pageUrls: [],
		total: 0,
	}),
	listReconcileRuns: vi.fn().mockResolvedValue({ items: [], total: 0 }),
	listNetworkOutages: vi.fn().mockResolvedValue({ items: [], total: 0 }),
	listIsolatedPagesFastPath: vi.fn().mockResolvedValue({ items: [], total: 0 }),
	listIsolatedClustersFastPath: vi.fn().mockResolvedValue({ items: [], total: 0 }),
	getIsolatedClusterFastPath: vi.fn().mockResolvedValue(null),
	listUnusedResources: vi.fn().mockResolvedValue({ items: [], total: 0 }),
	listConsoleLogs: vi.fn().mockResolvedValue({ items: [], total: 0 }),
	getPageConsoleLogs: vi.fn().mockResolvedValue([]),
	matchUrlList: vi.fn().mockResolvedValue([]),
	matchSelector: vi.fn().mockResolvedValue({ items: [], total: 0 }),
	ArchiveManager: vi.fn(),
}));

vi.mock('../read-url-list-file.js', () => ({
	readUrlListFile: vi
		.fn()
		.mockResolvedValue({ urls: [], invalid: [], bytes: Buffer.from('') }),
}));

/** Mock accessor for testing dispatch calls. */
const mockAccessor = {} as never;

/** Default empty flags for testing. */
const emptyFlags = {} as never;

describe('dispatchQuery', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('dispatches summary sub-command', async () => {
		const { getSummaryFastPath } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'summary', emptyFlags);
		expect(result).toEqual({ baseUrl: 'https://example.com', totalPages: 10 });
		expect(getSummaryFastPath).toHaveBeenCalledWith(mockAccessor);
	});

	it('dispatches error-kinds sub-command through the fast path, not the legacy function directly', async () => {
		const { getErrorKindsFastPath } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'error-kinds', emptyFlags);
		expect(result).toEqual({ total: 0, channelSource: 'none', groups: [] });
		expect(getErrorKindsFastPath).toHaveBeenCalledWith(mockAccessor);
	});

	it('dispatches pages sub-command', async () => {
		const { listPages } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'pages', emptyFlags);
		expect(result).toEqual({ items: [], total: 0, offset: 0, limit: 100 });
		expect(listPages).toHaveBeenCalledWith(mockAccessor, expect.any(Object));
	});

	it('forwards onSortProgress to listPages for the pages sub-command (issue #294)', async () => {
		const { listPages } = await import('@nitpicker/query');
		const onSortProgress = vi.fn();
		await dispatchQuery(mockAccessor, 'pages', emptyFlags, onSortProgress);
		expect(listPages).toHaveBeenCalledWith(
			mockAccessor,
			expect.objectContaining({ onSortProgress }),
		);
	});

	it('forwards onSortProgress to getMismatchesFastPath for the mismatches sub-command (issue #294)', async () => {
		const { getMismatchesFastPath } = await import('@nitpicker/query');
		const onSortProgress = vi.fn();
		await dispatchQuery(
			mockAccessor,
			'mismatches',
			{ type: 'canonical' } as never,
			onSortProgress,
		);
		expect(getMismatchesFastPath).toHaveBeenCalledWith(
			mockAccessor,
			'canonical',
			expect.objectContaining({ onSortProgress }),
		);
	});

	it('dispatches page-detail sub-command', async () => {
		const { getPageDetail } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'page-detail', {
			url: 'https://example.com',
		} as never);
		expect(result).toEqual({ url: 'https://example.com', status: 200 });
		expect(getPageDetail).toHaveBeenCalledWith(mockAccessor, 'https://example.com');
	});

	it('throws when page-detail returns null', async () => {
		const { getPageDetail } = await import('@nitpicker/query');
		vi.mocked(getPageDetail).mockResolvedValueOnce(null);

		await expect(
			dispatchQuery(mockAccessor, 'page-detail', {
				url: 'https://missing.example.com',
			} as never),
		).rejects.toThrow('Page not found: https://missing.example.com');
	});

	it('dispatches inbound-links sub-command', async () => {
		const { listInboundLinks } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'inbound-links', {
			url: 'https://example.com',
		} as never);
		expect(result).toEqual({
			url: 'https://example.com',
			items: [],
			total: 0,
			limit: 100,
			offset: 0,
			nextCursor: null,
			prevCursor: null,
		});
		expect(listInboundLinks).toHaveBeenCalledWith(mockAccessor, {
			url: 'https://example.com',
			limit: undefined,
			offset: undefined,
			cursor: undefined,
			direction: undefined,
		});
	});

	it('dispatches inbound-links sub-command with limit, offset, cursor, direction', async () => {
		const { listInboundLinks } = await import('@nitpicker/query');
		await dispatchQuery(mockAccessor, 'inbound-links', {
			url: 'https://example.com',
			limit: 10,
			offset: 20,
			cursor: 'abc',
			direction: 'prev',
		} as never);
		expect(listInboundLinks).toHaveBeenCalledWith(mockAccessor, {
			url: 'https://example.com',
			limit: 10,
			offset: 20,
			cursor: 'abc',
			direction: 'prev',
		});
	});

	it('throws when inbound-links returns null', async () => {
		const { listInboundLinks } = await import('@nitpicker/query');
		vi.mocked(listInboundLinks).mockResolvedValueOnce(null);

		await expect(
			dispatchQuery(mockAccessor, 'inbound-links', {
				url: 'https://missing.example.com',
			} as never),
		).rejects.toThrow('Page not found: https://missing.example.com');
	});

	it('dispatches html sub-command', async () => {
		const { getPageHtml } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'html', {
			url: 'https://example.com',
		} as never);
		expect(result).toEqual({ html: '<html></html>', truncated: false });
		expect(getPageHtml).toHaveBeenCalledWith(
			mockAccessor,
			'https://example.com',
			undefined,
		);
	});

	it('dispatches html sub-command with maxLength', async () => {
		const { getPageHtml } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'html', {
			url: 'https://example.com',
			maxLength: 5000,
		} as never);
		expect(result).toEqual({ html: '<html></html>', truncated: false });
		expect(getPageHtml).toHaveBeenCalledWith(mockAccessor, 'https://example.com', 5000);
	});

	it('throws when html returns null', async () => {
		const { getPageHtml } = await import('@nitpicker/query');
		vi.mocked(getPageHtml).mockResolvedValueOnce(null);

		await expect(
			dispatchQuery(mockAccessor, 'html', {
				url: 'https://missing.example.com',
			} as never),
		).rejects.toThrow('Page HTML not found: https://missing.example.com');
	});

	it('dispatches links sub-command', async () => {
		const { listLinks } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'links', {
			type: 'broken',
		} as never);
		expect(result).toEqual({ items: [], total: 0 });
		expect(listLinks).toHaveBeenCalledWith(
			mockAccessor,
			expect.objectContaining({ type: 'broken' }),
		);
	});

	it('dispatches resources sub-command', async () => {
		const { listResources } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'resources', emptyFlags);
		expect(result).toEqual({ items: [], total: 0, offset: 0, limit: 100 });
		expect(listResources).toHaveBeenCalledWith(mockAccessor, expect.any(Object));
	});

	it('dispatches search-html and forwards onProgress', async () => {
		const { searchHtml } = await import('@nitpicker/query');
		const onProgress = vi.fn();
		await dispatchQuery(
			mockAccessor,
			'search-html',
			{ pattern: 'font-family' } as never,
			onProgress,
		);
		expect(searchHtml).toHaveBeenCalledWith(
			mockAccessor,
			expect.objectContaining({ pattern: 'font-family', onProgress }),
		);
	});

	it('dispatches match-selector and forwards onProgress', async () => {
		const { matchSelector } = await import('@nitpicker/query');
		const onProgress = vi.fn();
		const result = await dispatchQuery(
			mockAccessor,
			'match-selector',
			{ selector: 'nav a', limit: 3 } as never,
			onProgress,
		);
		expect(result).toEqual({ items: [], total: 0 });
		expect(matchSelector).toHaveBeenCalledWith(mockAccessor, {
			selector: 'nav a',
			limit: 3,
			offset: undefined,
			onProgress,
		});
	});

	it('match-selector sub-command throws when --selector is missing', async () => {
		await expect(
			dispatchQuery(mockAccessor, 'match-selector', {} as never),
		).rejects.toThrow('--selector is required for the match-selector sub-command');
	});

	it('dispatches pages-by-resource sub-command', async () => {
		const { listPagesByResource } = await import('@nitpicker/query');
		await dispatchQuery(mockAccessor, 'pages-by-resource', {
			urlPattern: '%example.net%',
		} as never);
		expect(listPagesByResource).toHaveBeenCalledWith(
			mockAccessor,
			expect.objectContaining({ urlPattern: '%example.net%' }),
		);
	});

	it('dispatches resource-hosts sub-command', async () => {
		const { getResourceHostInventory } = await import('@nitpicker/query');
		await dispatchQuery(mockAccessor, 'resource-hosts', { isExternal: true } as never);
		expect(getResourceHostInventory).toHaveBeenCalledWith(
			mockAccessor,
			expect.objectContaining({ isExternal: true }),
		);
	});

	it('dispatches images sub-command', async () => {
		const { getImagesFastPath } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'images', emptyFlags);
		expect(result).toEqual({ items: [], total: 0, offset: 0, limit: 100 });
		expect(getImagesFastPath).toHaveBeenCalledWith(mockAccessor, expect.any(Object));
	});

	it('dispatches duplicates sub-command with default field through the fast path', async () => {
		const { getDuplicatesFastPath } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'duplicates', emptyFlags);
		expect(result).toEqual({
			items: [],
			total: 0,
			limit: 50,
			offset: 0,
			nextCursor: null,
			prevCursor: null,
		});
		expect(getDuplicatesFastPath).toHaveBeenCalledWith(
			mockAccessor,
			expect.objectContaining({ field: 'title' }),
		);
	});

	it('dispatches duplicates sub-command with custom field, limit, pagesLimit, cursor, direction', async () => {
		const { getDuplicatesFastPath } = await import('@nitpicker/query');
		await dispatchQuery(mockAccessor, 'duplicates', {
			field: 'description',
			limit: 10,
			pagesLimit: 5,
			cursor: 'abc',
			direction: 'prev',
		} as never);
		expect(getDuplicatesFastPath).toHaveBeenCalledWith(mockAccessor, {
			field: 'description',
			limit: 10,
			pagesLimit: 5,
			cursor: 'abc',
			direction: 'prev',
			offset: undefined,
		});
	});

	it('dispatches mismatches sub-command through the fast path', async () => {
		const { getMismatchesFastPath } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'mismatches', {
			type: 'canonical',
		} as never);
		expect(result).toEqual({
			items: [],
			total: 0,
			limit: 100,
			offset: 0,
			nextCursor: null,
			prevCursor: null,
		});
		expect(getMismatchesFastPath).toHaveBeenCalledWith(mockAccessor, 'canonical', {
			limit: undefined,
			offset: undefined,
			cursor: undefined,
			direction: undefined,
			onSortProgress: undefined,
		});
	});

	it('dispatches mismatches sub-command with limit, offset, cursor, direction', async () => {
		const { getMismatchesFastPath } = await import('@nitpicker/query');
		await dispatchQuery(mockAccessor, 'mismatches', {
			type: 'og:title',
			limit: 5,
			offset: 10,
			cursor: 'xyz',
			direction: 'next',
		} as never);
		expect(getMismatchesFastPath).toHaveBeenCalledWith(mockAccessor, 'og:title', {
			limit: 5,
			offset: 10,
			cursor: 'xyz',
			direction: 'next',
			onSortProgress: undefined,
		});
	});

	it('dispatches headers sub-command', async () => {
		const { getHeaderChecksFastPath } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'headers', emptyFlags);
		expect(result).toEqual({ items: [], total: 0, offset: 0, limit: 100 });
		expect(getHeaderChecksFastPath).toHaveBeenCalledWith(
			mockAccessor,
			expect.any(Object),
		);
	});

	it('dispatches headers sub-command with missingOnly', async () => {
		const { getHeaderChecksFastPath } = await import('@nitpicker/query');
		await dispatchQuery(mockAccessor, 'headers', {
			missingOnly: true,
			limit: 25,
		} as never);
		expect(getHeaderChecksFastPath).toHaveBeenCalledWith(
			mockAccessor,
			expect.objectContaining({ missingOnly: true, limit: 25 }),
		);
	});

	it('dispatches resource-referrers sub-command', async () => {
		const { getResourceReferrers } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'resource-referrers', {
			url: 'https://example.com/style.css',
		} as never);
		expect(result).toEqual({
			resourceUrl: 'https://example.com/style.css',
			pageUrls: [],
			total: 0,
		});
		expect(getResourceReferrers).toHaveBeenCalledWith(mockAccessor, {
			resourceUrl: 'https://example.com/style.css',
			limit: undefined,
			cursor: undefined,
		});
	});

	it('dispatches resource-referrers sub-command with limit and cursor', async () => {
		const { getResourceReferrers } = await import('@nitpicker/query');
		await dispatchQuery(mockAccessor, 'resource-referrers', {
			url: 'https://example.com/style.css',
			limit: 10,
			cursor: '5',
		} as never);
		expect(getResourceReferrers).toHaveBeenCalledWith(mockAccessor, {
			resourceUrl: 'https://example.com/style.css',
			limit: 10,
			cursor: '5',
		});
	});

	it('throws when resource-referrers returns null', async () => {
		const { getResourceReferrers } = await import('@nitpicker/query');
		vi.mocked(getResourceReferrers).mockResolvedValueOnce(null);

		await expect(
			dispatchQuery(mockAccessor, 'resource-referrers', {
				url: 'https://missing.example.com/style.css',
			} as never),
		).rejects.toThrow('Resource not found: https://missing.example.com/style.css');
	});

	it('dispatches isolated-pages sub-command with limit and offset', async () => {
		const { listIsolatedPagesFastPath } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'isolated-pages', {
			limit: 50,
			offset: 25,
		} as never);
		expect(result).toEqual({ items: [], total: 0 });
		expect(listIsolatedPagesFastPath).toHaveBeenCalledWith(mockAccessor, {
			limit: 50,
			offset: 25,
		});
	});

	it('dispatches duplicate-bodies sub-command with limit and offset', async () => {
		const { findDuplicateBodies } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'duplicate-bodies', {
			limit: 50,
			offset: 25,
		} as never);
		expect(result).toEqual([]);
		expect(findDuplicateBodies).toHaveBeenCalledWith(mockAccessor, 50, 25);
	});

	it('dispatches duplicate-clusters sub-command with minCount/limit/offset/samplePagesLimit', async () => {
		const { listDuplicateBodyClusters } = await import('@nitpicker/query');
		// `pagesLimit` is the CLI flag name; `dispatchQuery` runs it through the
		// real `mapFlagsToQueryOptions`, which renames it to `samplePagesLimit`.
		const result = await dispatchQuery(mockAccessor, 'duplicate-clusters', {
			minCount: 5,
			limit: 50,
			offset: 25,
			pagesLimit: 3,
		} as never);
		expect(result).toEqual([]);
		expect(listDuplicateBodyClusters).toHaveBeenCalledWith(mockAccessor, {
			minCount: 5,
			limit: 50,
			offset: 25,
			samplePagesLimit: 3,
		});
	});

	it('dispatches dedupe-cap-events sub-command with limit and offset', async () => {
		const { listDedupeCapEvents } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'dedupe-cap-events', {
			limit: 25,
			offset: 5,
		} as never);
		expect(result).toEqual({ items: [], total: 0 });
		expect(listDedupeCapEvents).toHaveBeenCalledWith(mockAccessor, {
			limit: 25,
			offset: 5,
		});
	});

	it('dispatches unused-resources sub-command with limit and offset', async () => {
		const { listUnusedResources } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'unused-resources', {
			limit: 10,
			offset: 0,
		} as never);
		expect(result).toEqual({ items: [], total: 0 });
		expect(listUnusedResources).toHaveBeenCalledWith(mockAccessor, {
			limit: 10,
			offset: 0,
		});
	});

	it('dispatches list-reconcile-runs sub-command with limit and offset', async () => {
		const { listReconcileRuns } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'list-reconcile-runs', {
			limit: 25,
			offset: 5,
		} as never);
		expect(result).toEqual({ items: [], total: 0 });
		expect(listReconcileRuns).toHaveBeenCalledWith(mockAccessor, {
			limit: 25,
			offset: 5,
		});
	});

	it('dispatches outages sub-command with limit and offset', async () => {
		const { listNetworkOutages } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'outages', {
			limit: 25,
			offset: 5,
		} as never);
		expect(result).toEqual({ items: [], total: 0 });
		expect(listNetworkOutages).toHaveBeenCalledWith(mockAccessor, {
			limit: 25,
			offset: 5,
		});
	});

	it('dispatches console-logs sub-command with type/sortBy/sortOrder/limit/offset', async () => {
		const { listConsoleLogs } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'console-logs', {
			type: 'error',
			sortBy: 'totalCount',
			sortOrder: 'desc',
			limit: 25,
			offset: 5,
		} as never);
		expect(result).toEqual({ items: [], total: 0 });
		expect(listConsoleLogs).toHaveBeenCalledWith(mockAccessor, {
			type: 'error',
			sortBy: 'totalCount',
			sortOrder: 'desc',
			limit: 25,
			offset: 5,
		});
	});

	it('dispatches page-console-logs sub-command with url', async () => {
		const { getPageConsoleLogs } = await import('@nitpicker/query');
		const result = await dispatchQuery(mockAccessor, 'page-console-logs', {
			url: 'https://example.com',
		} as never);
		expect(result).toEqual([]);
		expect(getPageConsoleLogs).toHaveBeenCalledWith(mockAccessor, 'https://example.com');
	});

	it('page-console-logs sub-command throws when --url is missing', async () => {
		await expect(
			dispatchQuery(mockAccessor, 'page-console-logs', {} as never),
		).rejects.toThrow('--url is required for the page-console-logs sub-command.');
	});

	it('dispatches match-urls sub-command, combining matchUrlList results with a summary', async () => {
		const { readUrlListFile } = await import('../read-url-list-file.js');
		const { matchUrlList } = await import('@nitpicker/query');
		vi.mocked(readUrlListFile).mockResolvedValueOnce({
			urls: ['https://example.com/a', 'https://example.com/missing'],
			invalid: [{ value: 'not-a-url', line: 3, column: 1 }],
			bytes: Buffer.from(''),
		});
		vi.mocked(matchUrlList).mockResolvedValueOnce([
			{
				url: 'https://example.com/a',
				normalizedUrl: 'https://example.com/a',
				found: true,
				pageId: 1,
				status: 200,
				statusText: 'OK',
				contentType: 'text/html',
				title: 'A',
				isExternal: false,
				isSkipped: false,
				skipReason: null,
				firstCrawledAt: 1,
				lastCrawledAt: 2,
				redirectDestUrl: null,
			},
			{
				url: 'https://example.com/missing',
				normalizedUrl: 'https://example.com/missing',
				found: false,
				pageId: null,
				status: null,
				statusText: null,
				contentType: null,
				title: null,
				isExternal: null,
				isSkipped: null,
				skipReason: null,
				firstCrawledAt: null,
				lastCrawledAt: null,
				redirectDestUrl: null,
			},
		]);

		const result = await dispatchQuery(mockAccessor, 'match-urls', {
			urls: '/tmp/urls.txt',
		} as never);

		expect(readUrlListFile).toHaveBeenCalledWith('/tmp/urls.txt');
		expect(matchUrlList).toHaveBeenCalledWith(mockAccessor, [
			'https://example.com/a',
			'https://example.com/missing',
		]);
		expect(result).toMatchObject({
			summary: { total: 3, invalid: 1, found: 1, notFound: 1 },
		});
	});

	it('match-urls summary counts foundNotTarget only for internal non-target rows', async () => {
		const { readUrlListFile } = await import('../read-url-list-file.js');
		const { matchUrlList } = await import('@nitpicker/query');
		const base = {
			normalizedUrl: null,
			found: true,
			pageId: 1,
			status: 200,
			statusText: 'OK',
			contentType: 'text/html',
			title: null,
			isExternal: false,
			isSkipped: false,
			skipReason: null,
			firstCrawledAt: 1,
			lastCrawledAt: 2,
			redirectDestUrl: null,
			isTarget: true,
		};
		const rows = [
			{ ...base, url: 'https://example.com/target' },
			{ ...base, url: 'https://example.com/linked-only', isTarget: false },
			{
				...base,
				url: 'https://example.com/discovered-only',
				isTarget: false,
				status: null,
			},
			{
				...base,
				url: 'https://external.example.com/',
				isExternal: true,
				isTarget: false,
			},
			{ ...base, url: 'https://example.com/blocked', isSkipped: true, isTarget: false },
			{
				...base,
				url: 'https://example.com/old',
				isTarget: false,
				redirectDestUrl: 'https://example.com/target',
			},
			{
				...base,
				url: 'https://example.com/missing',
				found: false,
				pageId: null,
				status: null,
				isExternal: null,
				isSkipped: null,
				isTarget: null,
			},
		];
		vi.mocked(readUrlListFile).mockResolvedValueOnce({
			urls: rows.map((r) => r.url),
			invalid: [],
			bytes: Buffer.from(''),
		});
		vi.mocked(matchUrlList).mockResolvedValueOnce(rows);

		const result = await dispatchQuery(mockAccessor, 'match-urls', {
			urls: '/tmp/urls.txt',
		} as never);

		expect(result).toMatchObject({
			summary: { total: 7, invalid: 0, found: 6, notFound: 1, foundNotTarget: 2 },
		});
	});

	it('match-urls sub-command throws when --urls is missing', async () => {
		await expect(dispatchQuery(mockAccessor, 'match-urls', {} as never)).rejects.toThrow(
			'--urls <file> is required for the match-urls sub-command.',
		);
	});
});
