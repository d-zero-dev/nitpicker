import { getSummary, listPages } from '@nitpicker/query';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type CrawlResult, cleanup, crawl } from './helpers.js';
import { TEST_SERVER_ORIGIN } from './test-server-port.js';

describe('Resource reuse', () => {
	let result: CrawlResult;
	let requests: { method: string; path: string }[];

	beforeAll(async () => {
		// テストサーバーはほかのテストと共有しているので、前のテストのリクエストの記録を削除する。
		// 記録が残っていると、完全一致のアサーションが失敗するので、削除に成功したことを確認する。
		const reset = await fetch(`${TEST_SERVER_ORIGIN}/resource-reuse/__stats`, {
			method: 'DELETE',
		});
		if (!reset.ok) {
			throw new Error(`__stats reset failed: ${reset.status}`);
		}
		result = await crawl([`${TEST_SERVER_ORIGIN}/resource-reuse/`]);
		const res = await fetch(`${TEST_SERVER_ORIGIN}/resource-reuse/__stats`);
		requests = await res.json();
	}, 120_000);

	afterAll(async () => {
		await cleanup(result);
	});

	it('サブリソースとして取得済みの直リンク画像には HEAD が飛ばない（レンダリング時の1回のみ）', () => {
		const counted = requests.filter((r) => r.path === '/resource-reuse/counted.png');
		expect(counted).toHaveLength(1);
		expect(counted[0]!.method).toBe('GET');
	});

	it('再利用された画像も pages に記録される', async () => {
		const pages = await result.accessor.getPages();
		const page = pages.find((p) => p.url.pathname === '/resource-reuse/counted.png');
		expect(page).toBeDefined();
		expect(page!.status).toBe(200);
		expect(page!.contentType).toBe('image/png');
	});

	it('再利用された画像は resources にも記録される', async () => {
		const resources = await result.accessor.getResources();
		const resource = resources.find((r) => r.url.includes('/resource-reuse/counted.png'));
		expect(resource).toBeDefined();
		expect(resource!.status).toBe(200);
		expect(resource!.contentType).toBe('image/png');
	});

	it('画像（非HTMLリソース）はページ一覧・サマリのページ数から除外される（end-to-end）', async () => {
		// crawlerが記録したcontent-type（image/png）をもとに、queryがページかどうかを判定する。
		// 画像の記録は残るが、listPagesとgetSummaryのページの件数には含めない。
		const { items, total } = await listPages(result.accessor);
		const paths = items.map((p) => new URL(p.url).pathname);
		expect(paths).toContain('/resource-reuse/');
		expect(paths).not.toContain('/resource-reuse/counted.png');
		expect(paths).not.toContain('/resource-reuse/uncounted.png');
		// 一覧に含めるのは、HTMLと、content-typeが不明なものだけである
		for (const item of items) {
			expect(item.contentType === null || item.contentType === 'text/html').toBe(true);
		}
		// HTMLのページは/resource-reuse/だけなので（ほかのリンク先はすべて画像）、listPagesは
		// 1件になる。getSummaryは、viewerの「ページ」の画面と同じ範囲を数えるので、301を返す
		// /resource-reuse/redirected.png（リダイレクト元で、Content-Typeが不明）も含めて2件に
		// なる。listPagesはリダイレクト元を除外するので、2つの件数は一致しない。2つを比較すると、
		// 両方が同時に間違ったときに検出できないので、それぞれの値を検証する。
		expect(total).toBe(1);
		const summary = await getSummary(result.accessor);
		expect(summary.totalPages).toBe(2);
	});

	it('サブリソースに無い直リンク画像は従来どおり HEAD でフォールバックする', () => {
		const uncounted = requests.filter((r) => r.path === '/resource-reuse/uncounted.png');
		expect(uncounted).toHaveLength(1);
		expect(uncounted[0]!.method).toBe('HEAD');
	});

	it('フォールバックした画像も pages に記録される', async () => {
		const pages = await result.accessor.getPages();
		const page = pages.find((p) => p.url.pathname === '/resource-reuse/uncounted.png');
		expect(page).toBeDefined();
		expect(page!.status).toBe(200);
		expect(page!.contentType).toBe('image/png');
	});

	it('リダイレクトするサブリソース（非2xx行）は再利用せず HEAD でフォールバックする', () => {
		const redirected = requests.filter(
			(r) => r.path === '/resource-reuse/redirected.png',
		);
		// 1回目：ブラウザがページを描画するときのGET（301が返る）
		// 2回目：リンク先として処理するときのHEAD
		expect(redirected.map((r) => r.method)).toEqual(['GET', 'HEAD']);
	});

	it('リダイレクトするサブリソースは source→dest の辺として記録され、最終URLが 200 を持つ', async () => {
		const pages = await result.accessor.getPages();
		// HEADでリダイレクトを追跡すると（trackRedirects）、redirected.pngからactual.pngに
		// 到達する。最終的な宛先のactual.pngは、200、image/pngとして記録される。
		const actual = pages.find((p) => p.url.pathname === '/resource-reuse/actual.png');
		expect(actual).toBeDefined();
		expect(actual!.status).toBe(200);
		expect(actual!.contentType).toBe('image/png');
		// redirected.pngは、宛先を上書きせず、リダイレクト元として記録される
		expect(
			actual!.redirectFrom.some((r) => r.url.includes('/resource-reuse/redirected.png')),
		).toBe(true);
	});

	it('external サブリソース（127.0.0.1）への直リンクも再利用され HEAD が飛ばない', () => {
		const ext = requests.filter((r) => r.path === '/resource-reuse/ext.png');
		expect(ext.map((r) => r.method)).toEqual(['GET']);
	});

	it('再利用された external 画像は isTarget=false で pages に記録される', async () => {
		const pages = await result.accessor.getPages();
		const page = pages.find(
			(p) =>
				p.url.hostname === '127.0.0.1' && p.url.pathname === '/resource-reuse/ext.png',
		);
		expect(page).toBeDefined();
		expect(page!.status).toBe(200);
		expect(page!.contentType).toBe('image/png');
		expect(page!.isTarget).toBe(false);
	});
});

describe('Resource reuse (list mode)', () => {
	let result: CrawlResult;

	beforeAll(async () => {
		// list mode (recursive: false): the root page is fully rendered, and every
		// discovered anchor — internal ones included — is queued as metadataOnly
		result = await crawl([`${TEST_SERVER_ORIGIN}/resource-reuse/`], {
			list: true,
		});
	}, 120_000);

	afterAll(async () => {
		await cleanup(result);
	});

	it('metadataOnly の internal 画像も再利用され isTarget=false で記録される', async () => {
		const pages = await result.accessor.getPages();
		const page = pages.find((p) => p.url.pathname === '/resource-reuse/counted.png');
		expect(page).toBeDefined();
		expect(page!.status).toBe(200);
		expect(page!.contentType).toBe('image/png');
		expect(page!.isTarget).toBe(false);
	});
});
