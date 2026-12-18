import type { AddressInfo } from 'node:net';

import http from 'node:http';

import { afterEach, describe, expect, it } from 'vitest';

import { fetchRobotsTxt } from './fetch-robots-txt.js';
import { MAX_RESPONSE_HEADER_SIZE } from './max-response-header-size.js';

const ROBOTS_TXT = 'User-agent: *\nDisallow: /secret/\n';

let server: http.Server | undefined;

/**
 * Starts a local server and returns its origin.
 * @param handler - Request handler.
 * @returns The `http://127.0.0.1:<port>` origin.
 */
async function start(handler: http.RequestListener): Promise<string> {
	server = http.createServer(handler);
	await new Promise<void>((resolve) => {
		server!.listen(0, '127.0.0.1', () => resolve());
	});
	return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

afterEach(async () => {
	const s = server;
	server = undefined;
	if (s) {
		s.closeAllConnections();
		await new Promise<void>((resolve) => {
			s.close(() => resolve());
		});
	}
});

describe('fetchRobotsTxt — a robots.txt that cannot be fetched', () => {
	it.each([500, 502, 503])(
		'answers a %d with the disallow-all unreachable stand-in',
		async (status) => {
			const origin = await start((_req, res) => {
				res.writeHead(status);
				res.end();
			});

			const robots = await fetchRobotsTxt(origin);

			expect(robots?.unreachable).toBe(true);
			expect(robots?.isAllowed(`${origin}/any`, '*')).toBe(false);
		},
	);

	it('answers response headers over the limit with the unreachable stand-in', async () => {
		const origin = await start((_req, res) => {
			res.writeHead(200, { 'X-Padding': 'x'.repeat(MAX_RESPONSE_HEADER_SIZE + 1) });
			res.end(ROBOTS_TXT);
		});

		const robots = await fetchRobotsTxt(origin);

		expect(robots?.unreachable).toBe(true);
		expect(robots?.isAllowed(`${origin}/public`, '*')).toBe(false);
	});

	it('answers a dropped connection with the unreachable stand-in', async () => {
		const origin = await start((req) => {
			req.socket.destroy();
		});

		const robots = await fetchRobotsTxt(origin);

		expect(robots?.unreachable).toBe(true);
	});

	it.each([404, 401, 403, 410])(
		'keeps a %d as absent (null, everything allowed)',
		async (status) => {
			const origin = await start((_req, res) => {
				res.writeHead(status);
				res.end();
			});

			expect(await fetchRobotsTxt(origin)).toBeNull();
		},
	);

	it('does not mark a fetched robots.txt unreachable', async () => {
		const origin = await start((_req, res) => {
			res.writeHead(200, { 'Content-Type': 'text/plain' });
			res.end(ROBOTS_TXT);
		});

		const robots = await fetchRobotsTxt(origin);

		expect(robots?.unreachable).toBeUndefined();
		expect(robots?.isAllowed(`${origin}/secret/x`, '*')).toBe(false);
		expect(robots?.isAllowed(`${origin}/public`, '*')).toBe(true);
	});

	it('answers a redirect loop with null (RFC 9309: too many redirects is unavailable)', async () => {
		const origin = await start((req, res) => {
			res.writeHead(302, { Location: `${req.url}?again` });
			res.end();
		});

		expect(await fetchRobotsTxt(origin)).toBeNull();
	});

	it('answers a refused connection with null (no server, nothing to obey)', async () => {
		expect(await fetchRobotsTxt('http://127.0.0.1:1')).toBeNull();
	});

	it('answers a response that never arrives with the unreachable stand-in after the timeout', async () => {
		const origin = await start(() => {
			// Never answers.
		});

		const robots = await fetchRobotsTxt(origin, undefined, { timeoutMs: 50 });

		expect(robots?.unreachable).toBe(true);
		expect(robots?.unreachableReason).toBe('timeout');
	});

	it('answers a response cut off mid-body with the unreachable stand-in', async () => {
		const origin = await start((req, res) => {
			res.writeHead(200, { 'Content-Length': '1000' });
			res.write('User-agent: *\n');
			setTimeout(() => req.socket.destroy(), 20);
		});

		const robots = await fetchRobotsTxt(origin);

		expect(robots?.unreachable).toBe(true);
	});

	it('carries the HTTP status as the reason of a 5xx', async () => {
		const origin = await start((_req, res) => {
			res.writeHead(503);
			res.end();
		});

		const robots = await fetchRobotsTxt(origin);

		expect(robots?.unreachableReason).toBe('HTTP 503');
	});
});
