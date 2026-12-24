import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { compareStrings } from './compare-strings.js';
import { type CrawlResult, cleanup, crawl } from './helpers.js';
import { TEST_SERVER_PORT } from './test-server-port.js';

describe('Speculative pagination (path-based)', () => {
	let result: CrawlResult;

	beforeAll(async () => {
		result = await crawl([`http://localhost:${TEST_SERVER_PORT}/pagination/`], {
			parallels: 5,
		});
		// 11ページ分のブラウザの起動だけで約119秒かかる（実測）ので、120_000では余裕がない。
		// さらに、detached-frameなどの一時的なエラーで取得できなかったページがあると、
		// クロールの最後に、30秒以上待ってから自動で再クロールするので、上限を超えることがある。
		// そのため、多くのページをクロールするほかのE2Eテスト（append、retry-failed、recrawl）と
		// 同じ240_000にする。
	}, 240_000);

	afterAll(async () => {
		await cleanup(result);
	});

	it('page/1〜page/10 が全てDBに保存されている', async () => {
		const pages = await result.accessor.getPages('internal-page');
		const pathnames = pages.map((p) => p.url.pathname).toSorted(compareStrings);
		for (let i = 1; i <= 10; i++) {
			expect(pathnames).toContain(`/pagination/page/${i}`);
		}
	});

	it('page/11 以降（投機的に生成されたが404）はDBに保存されていない', async () => {
		const pages = await result.accessor.getPages('page');
		const pathnames = pages.map((p) => p.url.pathname);
		for (let i = 11; i <= 15; i++) {
			expect(pathnames).not.toContain(`/pagination/page/${i}`);
		}
	});

	it('各ページの status が 200 である', async () => {
		const pages = await result.accessor.getPages('internal-page');
		const paginationPages = pages.filter((p) =>
			p.url.pathname.startsWith('/pagination/page/'),
		);
		for (const page of paginationPages) {
			expect(page.status).toBe(200);
		}
	});
});
