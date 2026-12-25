import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import http from 'node:http';

import { tryParseUrl as parseUrl } from '@d-zero/shared/parse-url';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { destinationCache } from './destination-cache.js';
import { fetchDestination } from './fetch-destination.js';
import { MAX_RESPONSE_HEADER_SIZE } from './max-response-header-size.js';

/** Larger than Node's 16KB default, far below the crawler's limit. */
const LARGE_HEADER_BYTES = 20_000;
/** One byte beyond the crawler's limit. */
const OVERSIZED_HEADER_BYTES = MAX_RESPONSE_HEADER_SIZE + 1;

let server: Server;
let origin: string;

beforeAll(async () => {
	server = http.createServer((req, res) => {
		const pathname = new URL(req.url ?? '/', 'http://placeholder').pathname;
		if (pathname === '/redirect-to-large') {
			res.writeHead(302, { Location: '/large' });
			res.end();
			return;
		}
		if (pathname === '/large-redirect') {
			res.writeHead(302, {
				Location: '/plain',
				'X-Padding': 'x'.repeat(LARGE_HEADER_BYTES),
			});
			res.end();
			return;
		}
		if (pathname === '/plain') {
			res.writeHead(200, { 'Content-Type': 'text/html' });
			res.end('<title>plain</title>');
			return;
		}
		const size = pathname === '/oversized' ? OVERSIZED_HEADER_BYTES : LARGE_HEADER_BYTES;
		res.writeHead(200, {
			'Content-Type': 'text/html',
			'Content-Security-Policy': 'x'.repeat(size),
		});
		res.end('<title>large header</title>');
	});
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
	await new Promise<void>((resolve) => server.close(() => resolve()));
});

beforeEach(() => {
	destinationCache.clear();
});

describe('fetchDestination response header size', () => {
	it('records the real status of a HEAD response whose headers exceed 16KB', async () => {
		const page = await fetchDestination({
			url: parseUrl(`${origin}/large`)!,
			isExternal: true,
		});

		expect(page.status).toBe(200);
	});

	it('reads the title of a GET response whose headers exceed 16KB', async () => {
		const page = await fetchDestination({
			url: parseUrl(`${origin}/large`)!,
			isExternal: true,
			options: { titleBytesLimit: 4096 },
		});

		expect(page.status).toBe(200);
		expect(page.meta.title).toBe('large header');
	});

	it('applies the limit to the landing page of a redirect', async () => {
		const page = await fetchDestination({
			url: parseUrl(`${origin}/redirect-to-large`)!,
			isExternal: true,
		});

		expect(page.status).toBe(200);
		expect(page.redirectPaths).toEqual([`${origin}/large`]);
	});

	it('follows a redirect whose own response carries headers over 16KB', async () => {
		const page = await fetchDestination({
			url: parseUrl(`${origin}/large-redirect`)!,
			isExternal: true,
		});

		expect(page.status).toBe(200);
		expect(page.redirectPaths).toEqual([`${origin}/plain`]);
	});

	it('still rejects headers beyond the crawler limit', async () => {
		await expect(
			fetchDestination({ url: parseUrl(`${origin}/oversized`)!, isExternal: true }),
		).rejects.toThrow(/Header overflow/);
	});
});
