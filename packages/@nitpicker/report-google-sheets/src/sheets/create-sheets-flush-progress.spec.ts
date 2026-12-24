import type { CreateSheet } from './types.js';
import type { PageListStreamRow } from '@nitpicker/query';

import { Sheets } from '@d-zero/google-sheets';
import {
	buildRedirectFromUrlsByDestId,
	getInboundReferrerUrlsByPageIds,
	getOutboundLinkFactsByPageIds,
	getResourceReferrerUrlsByResourceIds,
	streamAllContentItems,
	streamAllImages,
	streamAllResourcesRaw,
	streamAnchorFactEdges,
	streamPageListRows,
	streamResourceGroups,
	streamResourceReferrerEdges,
} from '@nitpicker/query';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { createImageList } from '../data/create-image-list.js';
import { createLinks } from '../data/create-links.js';
import { createPageList } from '../data/create-page-list.js';
import { createReferrersRelationalTable } from '../data/create-referrers-relational-table.js';
import { createResourcesRelationalTable } from '../data/create-resources-relational-table.js';
import { createResources } from '../data/create-resources.js';
import { oneChunk } from '../test-helpers/one-chunk.js';

import { createSheets } from './create-sheets.js';

vi.mock('@nitpicker/query', () => ({
	requireViewerReadModel: vi.fn(),
	buildRedirectFromUrlsByDestId: vi.fn(),
	getInboundReferrerUrlsByPageIds: vi.fn(),
	getOutboundLinkFactsByPageIds: vi.fn(),
	getResourceReferrerUrlsByResourceIds: vi.fn(),
	streamAllContentItems: vi.fn(),
	streamAllImages: vi.fn(),
	streamAllResourcesRaw: vi.fn(),
	streamAnchorFactEdges: vi.fn(),
	streamPageListRows: vi.fn(),
	streamResourceGroups: vi.fn(),
	streamResourceReferrerEdges: vi.fn(),
}));

const NO_ACCESSOR = undefined as never;

/** Every sheet `report.ts` can select, including both modes of Resources. */
const SHEETS: readonly { title: string; createSheet: CreateSheet }[] = [
	{ title: 'Page List', createSheet: createPageList() },
	{ title: 'Links', createSheet: createLinks() },
	{ title: 'Resources (raw)', createSheet: createResources({ dedupe: false }) },
	{ title: 'Resources (dedupe)', createSheet: createResources({ dedupe: true }) },
	{ title: 'Images', createSheet: createImageList() },
	{ title: 'Referrers Relational Table', createSheet: createReferrersRelationalTable },
	{ title: 'Resources Relational Table', createSheet: createResourcesRelationalTable },
];

/**
 * Runs `createSheets` for one sheet through the real `Sheet` class, with the
 * two `Sheets` methods that access the network replaced.
 * @param createSheet - The sheet to run.
 * @returns The requests that write cells and the "flushing" messages, in order.
 */
async function recordSendsAndMessages(createSheet: CreateSheet): Promise<string[]> {
	const events: string[] = [];
	const sheets = new Sheets(
		'https://docs.google.com/spreadsheets/d/example/edit',
		undefined as never,
	);
	vi.spyOn(sheets, 'getRawSheetList').mockResolvedValue([
		{ properties: { sheetId: 1, title: 'Sheet' } },
	]);
	vi.spyOn(sheets, 'batchUpdate').mockImplementation((request) => {
		if (request.updateCells) {
			events.push(`send ${request.updateCells.rows?.length} row(s)`);
		}
		return Promise.resolve({} as never);
	});

	await createSheets({
		sheets,
		accessor: NO_ACCESSOR,
		createSheetList: [
			async (accessor) => ({
				...(await createSheet(accessor)),
				name: 'Sheet',
				estimateRowCount: () => 1,
			}),
		],
		options: {
			stream: {
				write: (chunk: string) => {
					const message = /flushing .+ rows\.\.\./.exec(String(chunk))?.[0];
					if (message) {
						events.push(message);
					}
					return true;
				},
			} as never,
			verbose: true,
		},
	});

	return events;
}

describe('createSheets (last rows of each sheet)', () => {
	beforeEach(() => {
		vi.mocked(buildRedirectFromUrlsByDestId).mockResolvedValue(new Map());
		vi.mocked(getInboundReferrerUrlsByPageIds).mockResolvedValue(new Map());
		vi.mocked(getOutboundLinkFactsByPageIds).mockResolvedValue(new Map());
		vi.mocked(getResourceReferrerUrlsByResourceIds).mockResolvedValue(new Map());
		vi.mocked(streamPageListRows).mockReturnValue(
			oneChunk([{ pageId: 1, url: 'https://example.com/' } as PageListStreamRow]),
		);
		vi.mocked(streamAllContentItems).mockReturnValue(
			oneChunk([
				{
					pageId: 1,
					url: 'https://example.com/',
					title: 'Page',
					status: 200,
					statusText: 'OK',
					contentType: 'text/html',
					isSkipped: false,
					skipReason: null,
					responseHeaders: {},
					redirectFromUrls: [],
				},
			]),
		);
		vi.mocked(streamAllResourcesRaw).mockReturnValue(
			oneChunk([
				{
					resourceId: 1,
					url: 'https://example.com/style.css',
					status: 200,
					statusText: 'OK',
					contentType: 'text/css',
					contentLength: 1000,
					referrerCount: 1,
				},
			]),
		);
		vi.mocked(streamResourceGroups).mockReturnValue(
			oneChunk([
				{
					canonicalUrl: 'https://example.com/pixel?id',
					status: 200,
					statusText: 'OK',
					contentType: 'image/gif',
					contentLengthMin: 100,
					contentLengthMax: 100,
					count: 1,
					referrerCount: 1,
					referrerNote: 'https://example.com/',
					queryPattern: 'id=1',
				},
			]),
		);
		vi.mocked(streamAllImages).mockReturnValue(
			oneChunk([
				{
					pageUrl: 'https://example.com/',
					src: 'https://example.com/a.png',
					currentSrc: 'https://example.com/a.png',
					alt: 'A',
					width: 100,
					height: 50,
					isLazy: false,
					domPath: 'html/body[1]/img[1]',
				},
			]),
		);
		vi.mocked(streamAnchorFactEdges).mockReturnValue(
			oneChunk([
				{
					destUrl: 'https://example.com/target',
					sourceUrl: 'https://example.com/',
					rawDestUrl: 'https://example.com/target',
					textContent: 'Click here',
					status: 200,
					statusText: 'OK',
					contentType: 'text/html',
					count: 1,
				},
			]),
		);
		vi.mocked(streamResourceReferrerEdges).mockReturnValue(
			oneChunk([
				{
					pageUrl: 'https://example.com/',
					resourceUrl: 'https://example.com/style.css',
					status: 200,
					statusText: 'OK',
					contentType: 'text/css',
					contentLength: 1000,
				},
			]),
		);
	});

	it.each(SHEETS)(
		'shows how many rows are left before sending them: $title',
		async ({ createSheet }) => {
			await expect(recordSendsAndMessages(createSheet)).resolves.toEqual([
				'send 1 row(s)', // the header row
				'flushing 1 rows...',
				'send 1 row(s)',
			]);
		},
	);
});
