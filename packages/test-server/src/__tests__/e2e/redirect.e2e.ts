import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type CrawlResult, cleanup, crawl } from './helpers.js';
import { TEST_SERVER_EXTERNAL_ORIGIN, TEST_SERVER_ORIGIN } from './test-server-port.js';

describe('Redirect handling', () => {
	let result: CrawlResult;

	beforeAll(async () => {
		result = await crawl([`${TEST_SERVER_ORIGIN}/redirect/`]);
	}, 60_000);

	afterAll(async () => {
		await cleanup(result);
	});

	it('リダイレクトチェーンを辿って最終ページをスクレイプする', async () => {
		const pages = await result.accessor.getPages('internal-page');
		const dest = pages.find((p) => p.url.pathname === '/redirect/dest');
		expect(dest).toBeDefined();
		expect(dest!.title).toBe('Redirect Destination');
		expect(dest!.status).toBe(200);
	});

	it('リダイレクト元ページもDBに記録される', async () => {
		// フィルタを指定せずに全ページを取得し、リダイレクト元が含まれることを確認する
		const allPages = await result.accessor.getPages();
		const startPage = allPages.find((p) => p.url.href.includes('/redirect/start'));
		expect(startPage).toBeDefined();
		// リダイレクト元は、内容を取得する対象ではない
		expect(startPage!.isTarget).toBe(false);
	});

	it('redirectFrom でリダイレクト元URLが取得できる', async () => {
		const pages = await result.accessor.getPages('internal-page');
		const dest = pages.find((p) => p.url.pathname === '/redirect/dest');
		expect(dest).toBeDefined();

		expect(dest!.redirectFrom.length).toBeGreaterThan(0);
		expect(dest!.redirectFrom.some((r) => r.url.includes('/redirect/start'))).toBe(true);
	});

	it('最終ページからのリンクも収集される', async () => {
		const pages = await result.accessor.getPages('internal-page');
		const dest = pages.find((p) => p.url.pathname === '/redirect/dest');
		expect(dest).toBeDefined();

		const anchors = await dest!.getAnchors();
		const anchorUrls = anchors.map((a) => a.url);
		expect(anchorUrls.some((u) => u.includes('/redirect/start'))).toBe(true);
	});

	it('被リンクが redirect 元経由で宛先に合算される（end-to-end, #71）', async () => {
		// /redirect/は/redirect/startにリンクし、startは301と302を経てdestに到達する。
		// 被リンクはリダイレクトを解決して求めるので、/redirect/は、最終的な宛先である
		// /redirect/destのリンク元になる。解決しないと、destの被リンクは0件になる。
		// httpからhttpsへのリダイレクトも同じ処理なので、httpどうしのリダイレクトで検証する。
		const pages = await result.accessor.getPages('internal-page');
		const dest = pages.find((p) => p.url.pathname === '/redirect/dest');
		expect(dest).toBeDefined();

		const referrers = await dest!.getReferrers();
		const fromTop = referrers.find((r) => new URL(r.url).pathname === '/redirect/');
		expect(fromTop).toBeDefined();
		// throughは、アンカーが実際に指しているURL（リダイレクト元の/redirect/start）になる
		expect(new URL(fromTop!.through).pathname).toBe('/redirect/start');
	});
});

describe('Redirect convergence (#73): 多対一リダイレクト先を1回だけ描画する', () => {
	let result: CrawlResult;
	let redirectEvents = 0;

	beforeAll(async () => {
		result = await crawl([`${TEST_SERVER_ORIGIN}/converge/`], undefined, (q) => {
			q.on('redirect', () => {
				redirectEvents++;
			});
		});
	}, 60_000);

	afterAll(async () => {
		await cleanup(result);
	});

	it('3 ソース中、宛先描画後の 2 ソースは描画されず redirect 辺だけ記録される', () => {
		// 3つのうち最初の1つを処理するときに、宛先のcanonicalを描画する。残りの2つは、
		// 宛先がすでに描画済みなので、リダイレクトの関係だけを記録し、redirectイベントが
		// 2回発生する。描画済みかどうかを確認しないと、canonicalを3回描画し、
		// redirectイベントは発生しない。
		expect(redirectEvents).toBe(2);
	});

	it('宛先 canonical は 1 ページとして正しく記録される', async () => {
		const pages = await result.accessor.getPages('internal-page');
		const dest = pages.find((p) => p.url.pathname === '/converge/canonical');
		expect(dest).toBeDefined();
		expect(dest!.title).toBe('Converge Canonical');
		expect(dest!.status).toBe(200);
	});

	it('3 つの legacy URL すべてが canonical へのリダイレクト元として記録される', async () => {
		const pages = await result.accessor.getPages('internal-page');
		const dest = pages.find((p) => p.url.pathname === '/converge/canonical');
		expect(dest).toBeDefined();

		const fromPaths = dest!.redirectFrom.map((r) => new URL(r.url).pathname).toSorted();
		expect(fromPaths).toEqual([
			'/converge/legacy-1',
			'/converge/legacy-2',
			'/converge/legacy-3',
		]);
	});

	it('宛先のアンカーは集約で多重化しない（1セットだけ）', async () => {
		const pages = await result.accessor.getPages('internal-page');
		const dest = pages.find((p) => p.url.pathname === '/converge/canonical');
		expect(dest).toBeDefined();

		const anchors = await dest!.getAnchors();
		// canonicalにあるのは、/converge/へのリンク1件だけである。3つのURLからリダイレクトしても増えない。
		const backLinks = anchors.filter((a) => new URL(a.url).pathname === '/converge/');
		expect(backLinks).toHaveLength(1);
	});
});

describe('Redirect convergence dedup はクエリ違いの別ページを潰さない（#73 回帰）', () => {
	let result: CrawlResult;

	beforeAll(async () => {
		result = await crawl([`${TEST_SERVER_ORIGIN}/query-distinct/`]);
	}, 60_000);

	afterAll(async () => {
		await cleanup(result);
	});

	it('パスが同じでクエリだけ違う2ページが両方とも描画・記録される', async () => {
		const pages = await result.accessor.getPages('internal-page');
		const items = pages
			.filter((p) => p.url.pathname === '/query-distinct/item')
			.map((p) => p.title)
			.toSorted();
		// 描画済みかどうかを、クエリを無視して判定すると、kind=betaがkind=alphaと同じページと
		// みなされて描画されず、1ページしか記録されない。両方のタイトルが残ることを検証する。
		expect(items).toEqual(['Item alpha', 'Item beta']);
	});
});

describe('HEAD と GET で到達先が違っても描画した宛先で claim する（#73 #5 回帰）', () => {
	let result: CrawlResult;

	beforeAll(async () => {
		result = await crawl([`${TEST_SERVER_ORIGIN}/diverge/`]);
	}, 60_000);

	afterAll(async () => {
		await cleanup(result);
	});

	it('ブラウザが描画した browser-dest が記録される', async () => {
		const pages = await result.accessor.getPages();
		const browserDest = pages.find((p) => p.url.pathname === '/diverge/browser-dest');
		expect(browserDest).toBeDefined();
		expect(browserDest!.title).toBe('Diverge Browser dest');
	});

	it('HEAD だけが到達する head-dest の幽霊ページが作られない', async () => {
		const pages = await result.accessor.getPages();
		const headDest = pages.find((p) => p.url.pathname === '/diverge/head-dest');
		// HEADで到達したURLを描画済みとして扱うと、2つ目のリダイレクト元を処理するときに、
		// recordRedirectが、内容のないhead-destの行を作成してしまう。実際に描画した
		// browser-destを描画済みとして扱えば、head-destの行は作成されない。
		expect(headDest).toBeUndefined();
	});
});

describe('metadataOnly のリダイレクト元が描画済み宛先を上書きしない（#73 #2 回帰）', () => {
	let result: CrawlResult;

	beforeAll(async () => {
		result = await crawl([`${TEST_SERVER_ORIGIN}/clobber/`]);
	}, 60_000);

	afterAll(async () => {
		await cleanup(result);
	});

	it('外部 metadataOnly リダイレクト元が internal 宛先を external/title-only に潰さない', async () => {
		// extは、canonicalにある外部リンクから見つかるので、canonicalが必ず先に描画される。
		// 描画済みかどうかの確認が、メタデータだけを取得する処理より後にあると、extから取得した
		// タイトルだけの結果で、canonicalが上書きされる（isExternal=true、isTarget=false）。
		// その場合、canonicalはinternal-pageに含まれなくなる。
		const pages = await result.accessor.getPages('internal-page');
		const canonical = pages.find((p) => p.url.pathname === '/clobber/canonical');
		expect(canonical).toBeDefined();
		expect(canonical!.title).toBe('Clobber Canonical');
		expect(canonical!.isTarget).toBe(true);
	});
});

describe('クロスホストリダイレクト先の観測データは記録されない（external 反転前に張られたリスナーの取りこぼし対策）', () => {
	let result: CrawlResult;

	beforeAll(async () => {
		result = await crawl([`${TEST_SERVER_ORIGIN}/cross-host/`]);
	}, 60_000);

	afterAll(async () => {
		await cleanup(result);
	});

	it('リダイレクト先ホストの console.warn が記録されない', async () => {
		const knex = result.accessor.getKnex();
		const rows = await knex('page_console_logs as pcl')
			.join('content_items as ci', 'ci.id', 'pcl.pageId')
			.join('url_refs as ur', 'ur.id', 'ci.url_id')
			.where('ur.url', `${TEST_SERVER_EXTERNAL_ORIGIN}/cross-host/dest`)
			.select('pcl.pageId as pageId');
		expect(rows).toHaveLength(0);
	});

	it('リダイレクト先ホストが読み込んだ CSS がリソースとして記録されない', async () => {
		const knex = result.accessor.getKnex();
		const rows = await knex('resource_items as ri')
			.join('url_refs as ur', 'ur.id', 'ri.url_id')
			.where('ur.url', `${TEST_SERVER_EXTERNAL_ORIGIN}/cross-host/dest.css`)
			.select('ri.id as id');
		expect(rows).toHaveLength(0);
	});

	it('リダイレクト辺自体は通常どおり記録される（positive pin）', async () => {
		const pages = await result.accessor.getPages();
		const dest = pages.find(
			(p) => p.url.hostname === '127.0.0.1' && p.url.pathname === '/cross-host/dest',
		);
		expect(dest).toBeDefined();
		expect(
			dest!.redirectFrom.some((r) => new URL(r.url).pathname === '/cross-host/start'),
		).toBe(true);
	});
});
