import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { tryParseUrl as parseUrl } from '@d-zero/shared/parse-url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { Database } from '../../../database.js';
import { ROBOTS_TXT_UNREACHABLE_SKIP_REASON } from '../../../robots-txt-unreachable-skip-reason.js';

describe('insertPage — skip_reason on a scraped row', () => {
	let dir: string;
	let db: Database;

	beforeEach(async () => {
		dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nitpicker-insert-page-'));
		db = await Database.connect({ filename: path.join(dir, 'db.sqlite') });
	});

	afterEach(async () => {
		await db.destroy();
		await fs.rm(dir, { recursive: true, force: true });
	});

	/**
	 * Writes a scraped 200 page for the URL.
	 * @param url - The page URL.
	 */
	async function writePage(url: string): Promise<void> {
		await db.updatePage(
			{
				url: parseUrl(url)!,
				redirectPaths: [],
				isExternal: false,
				status: 200,
				statusText: 'OK',
				contentLength: 10,
				contentType: 'text/html',
				responseHeaders: {},
				meta: { title: '' },
				anchorList: [],
				imageList: [],
				html: '<html></html>',
				isSkipped: false,
			},
			true,
			true,
		);
	}

	/**
	 * Reads the stored skip columns for the URL.
	 * @param url - The page URL.
	 * @returns The row's `is_skipped` and `skip_reason`.
	 */
	async function readSkip(url: string) {
		return await db
			.getKnex()
			.from('content_items')
			.join('url_refs', 'content_items.url_id', 'url_refs.id')
			.where('url_refs.url', url)
			.select(
				'content_items.is_skipped as isSkipped',
				'content_items.skip_reason as reason',
			)
			.first();
	}

	it('drops the robots.txt-unreachable marker once the page is really written', async () => {
		const url = 'http://localhost/marked';
		await db.setSkippedPage(url, ROBOTS_TXT_UNREACHABLE_SKIP_REASON, false);
		await db.getKnex()('content_items').update({ scraped: 0, is_skipped: 0 });

		await writePage(url);

		expect(await readSkip(url)).toEqual({ isSkipped: 0, reason: null });
	});

	it('leaves any other skip reason alone', async () => {
		const url = 'http://localhost/excluded';
		await db.setSkippedPage(url, 'excluded', false);

		await writePage(url);

		const row = await readSkip(url);
		expect(row?.reason).toBe('excluded');
	});
});
