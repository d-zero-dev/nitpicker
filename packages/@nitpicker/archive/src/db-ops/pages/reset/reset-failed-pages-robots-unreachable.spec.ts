import type { Knex } from 'knex';

import knex from 'knex';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createAdjunctTables } from '../../../create-adjunct-tables.js';
import { createEntityTables } from '../../../create-entity-tables.js';
import { createRefTables } from '../../../create-ref-tables.js';
import { LibsqlDialect } from '../../../libsql-dialect.js';
import { ROBOTS_TXT_UNREACHABLE_SKIP_REASON } from '../../../robots-txt-unreachable-skip-reason.js';
import { seedContentItem } from '../../../test-utils/seed-content-item.js';

import { resetFailedPages } from './reset-failed-pages.js';

describe('resetFailedPages — robots.txt unreachable skips', () => {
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

	it('resets a page skipped for an unreachable robots.txt, keeping the reason as the pending marker', async () => {
		const url = 'https://example.com/a';
		const pageId = await seedContentItem(db, url, { contentType: 'text/html' });
		await db('content_items')
			.where('id', pageId)
			.update({ is_skipped: 1, skip_reason: ROBOTS_TXT_UNREACHABLE_SKIP_REASON });

		const reset = await resetFailedPages(db);

		expect(reset).toEqual([url]);
		const row = await db('content_items').where('id', pageId).first();
		expect(row.scraped).toBe(0);
		expect(row.is_skipped).toBe(0);
		expect(row.skip_reason).toBe(ROBOTS_TXT_UNREACHABLE_SKIP_REASON);
	});

	it('resets an external page skipped for an unreachable robots.txt', async () => {
		const url = 'https://external.example/a';
		const pageId = await seedContentItem(db, url, { isExternal: 1 });
		await db('content_items')
			.where('id', pageId)
			.update({ is_skipped: 1, skip_reason: ROBOTS_TXT_UNREACHABLE_SKIP_REASON });

		const reset = await resetFailedPages(db);

		expect(reset).toEqual([url]);
	});

	it.each(['excluded', 'blocked by robots.txt'])(
		'leaves a page skipped for "%s" untouched',
		async (reason) => {
			const url = 'https://example.com/b';
			const pageId = await seedContentItem(db, url, { contentType: 'text/html' });
			await db('content_items')
				.where('id', pageId)
				.update({ is_skipped: 1, skip_reason: reason });

			const reset = await resetFailedPages(db);

			expect(reset).toEqual([]);
			const row = await db('content_items').where('id', pageId).first();
			expect(row.scraped).toBe(1);
			expect(row.is_skipped).toBe(1);
			expect(row.skip_reason).toBe(reason);
		},
	);

	it('leaves is_skipped NULL as NULL on an ordinary failed row it resets', async () => {
		const pageId = await seedContentItem(db, 'https://example.com/failed');
		await db('content_items')
			.where('id', pageId)
			.update({ status: 500, is_skipped: null });

		await resetFailedPages(db);

		const row = await db('content_items').where('id', pageId).first();
		expect(row.scraped).toBe(0);
		expect(row.is_skipped).toBeNull();
	});
});
