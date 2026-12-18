import type { Knex } from 'knex';

import knex from 'knex';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createAdjunctTables } from '../../../create-adjunct-tables.js';
import { createEntityTables } from '../../../create-entity-tables.js';
import { createRefTables } from '../../../create-ref-tables.js';
import { LibsqlDialect } from '../../../libsql-dialect.js';
import { ROBOTS_TXT_UNREACHABLE_SKIP_REASON } from '../../../robots-txt-unreachable-skip-reason.js';
import { seedContentItem } from '../../../test-utils/seed-content-item.js';
import { computeShapeKey } from '../../../url-pattern/compute-shape-key.js';
import { insertDedupeCapEvent } from '../../dedupe-cap/insert-dedupe-cap-event.js';
import { resetFailedPages } from '../reset/reset-failed-pages.js';
import { resetPagesByUrls } from '../reset/reset-pages-by-urls.js';

import { getCrawlingState } from './get-crawling-state.js';

describe('getCrawlingState — robots.txt-unreachable marker', () => {
	let db: Knex;

	beforeEach(async () => {
		db = knex({
			client: LibsqlDialect,
			connection: { filename: ':memory:' },
			useNullAsDefault: true,
		});
		await createRefTables(db);
		await createEntityTables(db);
		await createAdjunctTables(db);
	});

	afterEach(async () => {
		await db.destroy();
	});

	it('puts an anchor-less in-scope page (a crawl root) back in pending after a reset', async () => {
		const url = 'https://example.com/';
		const pageId = await seedContentItem(db, url);
		await db('content_items')
			.where('id', pageId)
			.update({ is_skipped: 1, skip_reason: ROBOTS_TXT_UNREACHABLE_SKIP_REASON });
		const before = await getCrawlingState(db);
		expect(before.pending).toEqual([]);

		await resetFailedPages(db);

		const after = await getCrawlingState(db);
		expect(after.pending).toEqual([url]);
	});

	it('puts an external page back in pending after a reset', async () => {
		const url = 'https://external.example/page';
		const pageId = await seedContentItem(db, url, { isExternal: 1 });
		await db('content_items')
			.where('id', pageId)
			.update({ is_skipped: 1, skip_reason: ROBOTS_TXT_UNREACHABLE_SKIP_REASON });

		await resetFailedPages(db);

		const { pending } = await getCrawlingState(db);
		expect(pending).toEqual([url]);
	});

	it('still leaves an external scraped=0 row without the marker out of pending', async () => {
		await seedContentItem(db, 'https://external.example/anomaly', {
			isExternal: 1,
			scraped: 0,
		});

		const { pending } = await getCrawlingState(db);
		expect(pending).toEqual([]);
	});

	it('puts a page back in pending after a --recrawl style reset by URL', async () => {
		const url = 'https://example.com/recrawled';
		const pageId = await seedContentItem(db, url);
		await db('content_items')
			.where('id', pageId)
			.update({ is_skipped: 1, skip_reason: ROBOTS_TXT_UNREACHABLE_SKIP_REASON });

		const reset = await resetPagesByUrls(db, [url]);
		const state = await getCrawlingState(db);

		expect(reset.resetUrls).toEqual([url]);
		expect(state.pending).toEqual([url]);
	});

	it('keeps a marked page of a confirmed same-cluster trap shape out of pending', async () => {
		const url = 'https://example.com/item/1';
		const pageId = await seedContentItem(db, url);
		await db('content_items').where('id', pageId).update({
			scraped: 0,
			is_skipped: 0,
			skip_reason: ROBOTS_TXT_UNREACHABLE_SKIP_REASON,
		});
		await insertDedupeCapEvent(db, {
			shapeKey: computeShapeKey(url)!,
			sampleUrl: 'https://example.com/item/2',
			bodyHash: Buffer.from('a'),
			effectiveThreshold: 50,
			observedCount: 100,
			detectedAt: 1000,
		});

		const { pending } = await getCrawlingState(db);

		expect(pending).toEqual([]);
	});
});
