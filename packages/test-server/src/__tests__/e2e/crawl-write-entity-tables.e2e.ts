import type { Knex } from 'knex';

import { buildViewerReadModel } from '@nitpicker/query';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type CrawlResult, cleanup, crawl } from './helpers.js';
import { TEST_SERVER_PORT } from './test-server-port.js';

/**
 * Legacy flat tables that fresh archives no longer carry — the crawler's
 * write path targets `content_items` / `page_meta` / `anchor_edges` /
 * `resource_items` / `resource_ref_edges` / `image_items` directly and
 * `initSchema` does not declare the legacy DDL at all (the tables only
 * exist inside pre-0.13 archives as the migration script's populate
 * source).
 */
const LEGACY_TABLES = ['pages', 'anchors', 'images', 'resources', 'resources-referrers'];

/**
 * Entity/edge tables the crawler's write path targets directly during a
 * crawl (not a crawl-end derived layer).
 */
const ENTITY_TABLES = [
	'content_items',
	'page_meta',
	'anchor_edges',
	'resource_items',
	'resource_ref_edges',
	'image_items',
];

/**
 * Counts the rows in the given table via a raw `count(*)`.
 * @param knex - Knex query builder connected to the archive DB.
 * @param table - The table name to count.
 * @returns The row count.
 */
async function countRows(knex: Knex, table: string): Promise<number> {
	const row = await knex(table).count<{ c: number }>({ c: '*' }).first();
	return Number(row?.c ?? 0);
}

describe('crawler write path targets entity tables directly (issue #196)', () => {
	let result: CrawlResult;

	beforeAll(async () => {
		// `/resource-reuse/` exercises pages, anchors, images (as both inline
		// sub-resources and direct anchors), sub-resources, a redirect chain,
		// and an external host in a single crawl — every entity table this
		// suite asserts on gets at least one row from one crawl. `image: true`
		// overrides the helper's default (`false`) so `<img>` elements are
		// extracted into `images` / `image_items`.
		result = await crawl([`http://localhost:${TEST_SERVER_PORT}/resource-reuse/`], {
			image: true,
		});
	}, 120_000);

	afterAll(async () => {
		await cleanup(result);
	});

	it('legacy テーブル（pages/anchors/images/resources/resources-referrers）は存在しない', async () => {
		const knex = result.accessor.getKnex();
		for (const table of LEGACY_TABLES) {
			const exists = await knex.schema.hasTable(table);
			expect(exists, `expected ${table} to be absent`).toBe(false);
		}
	});

	it('entity/edge テーブル（content_items/page_meta/anchor_edges/resource_items/resource_ref_edges/image_items）に row が作られる', async () => {
		const knex = result.accessor.getKnex();
		for (const table of ENTITY_TABLES) {
			const count = await countRows(knex, table);
			expect(count, `expected ${table} to be non-empty`).toBeGreaterThan(0);
		}
	});

	it('viewer read model が新 writer の書いた entity テーブルから実データを再構成できる', async () => {
		// テーブルの行数を確認するだけでは、viewerが内容を読み取れることを検証できない。
		// そのため、read modelを作成し、実際のページのURLがviewer_pagesに含まれることまで
		// 確認する。read modelの作成では書き込みが発生するので、読み取り専用のaccessorではなく、
		// 書き込みできるarchiveを渡す。
		await buildViewerReadModel(result.archive);
		const knex = result.accessor.getKnex();
		const viewerPages = await knex('viewer_pages').select<{ url: string }[]>('url');
		expect(viewerPages.length).toBeGreaterThan(0);
		expect(viewerPages.map((p) => p.url)).toContain(
			`http://localhost:${TEST_SERVER_PORT}/resource-reuse/`,
		);
	});

	it('image_items の dom_path が実 DOM 由来の値を持つ（unknown/ フォールバックに落ちていない）', async () => {
		// クロール中に、captureImageDomPathsがページからDOMのパスを取得できていれば、
		// 少なくとも1行は、実際のパス（`html/...`の形）になる。取得できなかった画像の値は、
		// `unknown/<n>`になる。
		const knex = result.accessor.getKnex();
		const rows = await knex('image_items as ii')
			.join('text_refs as tr', 'ii.dom_path_text_id', 'tr.id')
			.select<{ domPath: string }[]>('tr.text as domPath');
		expect(rows.length).toBeGreaterThan(0);
		const realPaths = rows.filter((r) => r.domPath.startsWith('html/'));
		expect(
			realPaths.length,
			`expected at least one real dom path, got: ${rows.map((r) => r.domPath).join(', ')}`,
		).toBeGreaterThan(0);
	});
});
