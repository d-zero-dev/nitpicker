import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type CrawlResult, cleanup, crawl } from './helpers.js';
import { TEST_SERVER_ORIGIN } from './test-server-port.js';

describe('Crawler options', () => {
	describe('fetchExternal: false', () => {
		let result: CrawlResult;

		beforeAll(async () => {
			result = await crawl([`${TEST_SERVER_ORIGIN}/options/`], {
				fetchExternal: false,
			});
		}, 60_000);

		afterAll(async () => {
			await cleanup(result);
		});

		it('外部リンクがフェッチされずにDBに記録される', async () => {
			// fetchExternal: falseでは、外部リンクを取得せず、URLだけを記録する。
			// contentTypeがないので、external-no-pageに分類される。
			const pages = await result.accessor.getPages('external-no-page');
			const externalPage = pages.find((p) => p.url.hostname === '127.0.0.1');
			expect(externalPage).toBeDefined();
			// 取得していないページは、statusがnull、titleが空文字列になる
			expect(externalPage!.status).toBeNull();
			expect(externalPage!.title).toBe('');

			// 取得した外部ページ（external-page）には含まれない
			const fetched = await result.accessor.getPages('external-page');
			expect(fetched.some((p) => p.url.hostname === '127.0.0.1')).toBe(false);
		});

		it('内部ページは通常通りスクレイプされる', async () => {
			const pages = await result.accessor.getPages('internal-page');
			const pageA = pages.find((p) => p.url.pathname === '/options/page-a');
			expect(pageA).toBeDefined();
			expect(pageA!.isTarget).toBe(true);
		});
	});

	describe('fetchExternal: true (no-page filters)', () => {
		let result: CrawlResult;

		beforeAll(async () => {
			result = await crawl([`${TEST_SERVER_ORIGIN}/options/`], {
				fetchExternal: true,
			});
		}, 60_000);

		afterAll(async () => {
			await cleanup(result);
		});

		it('internal-no-page で内部の非HTMLリソースが取得できる', async () => {
			const pages = await result.accessor.getPages('internal-no-page');
			const internalJson = pages.find((p) => p.url.pathname === '/options/data.json');
			expect(internalJson).toBeDefined();
			expect(internalJson!.url.hostname).toBe('localhost');
		});

		it('external-no-page で外部の非HTMLリソースが取得できる', async () => {
			const pages = await result.accessor.getPages('external-no-page');
			const externalJson = pages.find((p) => p.url.pathname === '/options/data.json');
			expect(externalJson).toBeDefined();
			expect(externalJson!.url.hostname).toBe('127.0.0.1');
		});
	});

	describe('list: true, fetchExternal: false（非 recursive モードでも fetchExternal を尊重する）', () => {
		let result: CrawlResult;

		beforeAll(async () => {
			result = await crawl([`${TEST_SERVER_ORIGIN}/options/`], {
				list: true,
				fetchExternal: false,
			});
		}, 60_000);

		afterAll(async () => {
			await cleanup(result);
		});

		it('外部リンクがフェッチされずにDBに記録される（recursive: false でも fetchExternal: false と同じ結果になる）', async () => {
			const pages = await result.accessor.getPages('external-no-page');
			const externalPage = pages.find((p) => p.url.hostname === '127.0.0.1');
			expect(externalPage).toBeDefined();
			expect(externalPage!.status).toBeNull();
			expect(externalPage!.title).toBe('');

			const fetched = await result.accessor.getPages('external-page');
			expect(fetched.some((p) => p.url.hostname === '127.0.0.1')).toBe(false);
		});
	});

	describe('disableQueries: true', () => {
		let result: CrawlResult;

		beforeAll(async () => {
			result = await crawl([`${TEST_SERVER_ORIGIN}/options/`], {
				disableQueries: true,
			});
		}, 60_000);

		afterAll(async () => {
			await cleanup(result);
		});

		it('クエリパラメータが除去されてURLが正規化される', async () => {
			const pages = await result.accessor.getPages('internal-page');
			const pageA = pages.find((p) => p.url.pathname === '/options/page-a');
			expect(pageA).toBeDefined();
			// disableQueries: trueなので、URLにクエリパラメータが含まれない
			expect(pageA!.url.query).toBeNull();
		});
	});
});
