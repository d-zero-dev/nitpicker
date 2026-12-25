import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type CrawlResult, cleanup, crawl } from './helpers.js';
import { TEST_SERVER_ORIGIN } from './test-server-port.js';

describe('Large response headers', () => {
	let result: CrawlResult;

	beforeAll(async () => {
		result = await crawl([`${TEST_SERVER_ORIGIN}/large-header/`], {
			fetchExternal: true,
		});
	}, 60_000);

	afterAll(async () => {
		await cleanup(result);
	});

	it('records a 16KB+ header internal resource with its real status', async () => {
		// Non-HTML on purpose: an HTML-looking URL whose HEAD pre-flight fails is
		// retried in the browser, which would mask a header-overflow regression.
		const pages = await result.accessor.getPages('internal-no-page');
		const page = pages.find((p) => p.url.pathname === '/large-header/internal.json');
		expect(page).toBeDefined();
		expect(page!.status).toBe(200);
	});

	it('records a 16KB+ header external page with its real status, not a header-overflow failure', async () => {
		const pages = await result.accessor.getPages('external-page');
		const page = pages.find((p) => p.url.pathname === '/large-header/external');
		expect(page).toBeDefined();
		expect(page!.status).toBe(200);
	});
});
