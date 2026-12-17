import type { AddressInfo } from 'node:net';

import http from 'node:http';

import { describe, it, expect, beforeAll, afterAll } from 'vitest';

import { fetchRobotsTxt } from './fetch-robots-txt.js';
import { MAX_RESPONSE_HEADER_SIZE } from './max-response-header-size.js';

const ROBOTS_TXT = `
User-agent: *
Disallow: /secret/
Allow: /public/

User-agent: Nitpicker
Disallow: /admin/
`;

let server: http.Server;
let port: number;
let headerServer: http.Server;
let headerServerOrigin: string;
/** Size of the `X-Padding` header the header server sends; set per test. */
let headerBytes = 0;

beforeAll(async () => {
	server = http.createServer((req, res) => {
		if (req.url === '/robots.txt') {
			res.writeHead(200, { 'Content-Type': 'text/plain' });
			res.end(ROBOTS_TXT);
		} else {
			res.writeHead(404);
			res.end();
		}
	});
	await new Promise<void>((resolve) => {
		server.listen(0, () => resolve());
	});
	const address = server.address();
	port = typeof address === 'object' && address ? address.port : 0;

	headerServer = http.createServer((_req, res) => {
		res.writeHead(200, {
			'Content-Type': 'text/plain',
			'X-Padding': 'x'.repeat(headerBytes),
		});
		res.end(ROBOTS_TXT);
	});
	await new Promise<void>((resolve) => {
		headerServer.listen(0, '127.0.0.1', () => resolve());
	});
	headerServerOrigin = `http://127.0.0.1:${(headerServer.address() as AddressInfo).port}`;
});

afterAll(async () => {
	for (const s of [server, headerServer]) {
		await new Promise<void>((resolve) => {
			s.close(() => resolve());
		});
	}
});

describe('fetchRobotsTxt', () => {
	it('returns a parsed Robot object for a valid robots.txt', async () => {
		const robot = await fetchRobotsTxt(`http://127.0.0.1:${port}`);
		expect(robot).not.toBeNull();
		expect(robot!.isAllowed(`http://127.0.0.1:${port}/public/page`, '*')).toBe(true);
		expect(robot!.isAllowed(`http://127.0.0.1:${port}/secret/page`, '*')).toBe(false);
	});

	it('respects user-agent specific rules', async () => {
		const robot = await fetchRobotsTxt(`http://127.0.0.1:${port}`);
		expect(robot).not.toBeNull();
		expect(robot!.isAllowed(`http://127.0.0.1:${port}/admin/page`, 'Nitpicker')).toBe(
			false,
		);
	});

	it('parses a robots.txt whose response headers exceed the Node.js 16KB default', async () => {
		headerBytes = 20_000;

		const robot = await fetchRobotsTxt(headerServerOrigin);

		expect(robot).not.toBeNull();
		expect(robot!.isAllowed(`${headerServerOrigin}/secret/page`, '*')).toBe(false);
	});

	it('reads a robots.txt as absent (null) when its headers exceed the crawler limit', async () => {
		// A failed request and a missing file are deliberately the same outcome
		// (see the JSDoc), so this pins the over-limit failure mode only.
		headerBytes = MAX_RESPONSE_HEADER_SIZE + 1;

		const robot = await fetchRobotsTxt(headerServerOrigin);

		// Behavior change: an over-limit response is now unreachable (a disallow-all stand-in), no longer absent (null)
		expect(robot?.unreachable).toBe(true);
		// expect(robot).toBeNull(); // previous
	});

	it('returns null when robots.txt does not exist', async () => {
		const noRobotsServer = http.createServer((_req, res) => {
			res.writeHead(404);
			res.end();
		});
		await new Promise<void>((resolve) => {
			noRobotsServer.listen(0, () => resolve());
		});
		const address = noRobotsServer.address();
		const noRobotsPort = typeof address === 'object' && address ? address.port : 0;

		try {
			const robot = await fetchRobotsTxt(`http://127.0.0.1:${noRobotsPort}`);
			expect(robot).toBeNull();
		} finally {
			await new Promise<void>((resolve) => {
				noRobotsServer.close(() => resolve());
			});
		}
	});

	it('returns null when the server is unreachable', async () => {
		const robot = await fetchRobotsTxt('http://127.0.0.1:1');
		expect(robot).toBeNull();
	});
});
