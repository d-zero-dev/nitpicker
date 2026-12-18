import type { AddressInfo } from 'node:net';

import http from 'node:http';

import { tryParseUrl as parseUrl } from '@d-zero/shared/parse-url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { RobotsChecker } from './robots-checker.js';
import { robotsUnreachableOrigins } from './robots-unreachable-origins.js';

let server: http.Server;
let origin: string;
/** Status the server answers `/robots.txt` with; `0` means a Disallow body. */
let robotsStatus = 503;
let robotsRequests = 0;

beforeEach(async () => {
	robotsStatus = 503;
	robotsRequests = 0;
	robotsUnreachableOrigins.clear();
	server = http.createServer((_req, res) => {
		robotsRequests++;
		if (robotsStatus === 0) {
			res.writeHead(200, { 'Content-Type': 'text/plain' });
			res.end('User-agent: *\nDisallow: /secret/\n');
			return;
		}
		res.writeHead(robotsStatus);
		res.end();
	});
	await new Promise<void>((resolve) => {
		server.listen(0, '127.0.0.1', () => resolve());
	});
	origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
	robotsUnreachableOrigins.clear();
	server.closeAllConnections();
	await new Promise<void>((resolve) => {
		server.close(() => resolve());
	});
});

describe('RobotsChecker — unreachable robots.txt', () => {
	it('reports an unreachable verdict and records the origin', async () => {
		const checker = new RobotsChecker('Nitpicker', true);
		const url = parseUrl(`${origin}/page`)!;

		expect(await checker.check(url)).toBe('unreachable');
		expect(await checker.isAllowed(url)).toBe(false);
		expect([...robotsUnreachableOrigins]).toEqual([[origin, 'HTTP 503']]);
	});

	it('does not refetch within the retry window, and records the origin on every verdict', async () => {
		const now = 1_000_000;
		const checker = new RobotsChecker('Nitpicker', true, { now: () => now });
		const url = parseUrl(`${origin}/page`)!;

		await checker.check(url);
		robotsUnreachableOrigins.clear();
		expect(await checker.check(url)).toBe('unreachable');

		expect(robotsRequests).toBe(1);
		expect([...robotsUnreachableOrigins]).toEqual([[origin, 'HTTP 503']]);
	});

	it('fetches robots.txt again once the retry window has passed and recovers', async () => {
		let now = 1_000_000;
		const checker = new RobotsChecker('Nitpicker', true, { now: () => now });
		const url = parseUrl(`${origin}/secret/page`)!;
		expect(await checker.check(url)).toBe('unreachable');

		robotsStatus = 0;
		now += 60_001;

		expect(await checker.check(url)).toBe('disallowed');
		expect(robotsRequests).toBe(2);
	});

	it('keeps a fetched robots.txt for the whole session', async () => {
		robotsStatus = 0;
		let now = 1_000_000;
		const checker = new RobotsChecker('Nitpicker', true, { now: () => now });
		const url = parseUrl(`${origin}/public`)!;
		expect(await checker.check(url)).toBe('allowed');

		now += 10 * 60_000;
		await checker.check(url);

		expect(robotsRequests).toBe(1);
	});

	it.each([404, 403])(
		'treats a %d as absent: allowed, not unreachable',
		async (status) => {
			robotsStatus = status;
			const checker = new RobotsChecker('Nitpicker', true);

			expect(await checker.check(parseUrl(`${origin}/secret/x`)!)).toBe('allowed');
			expect(robotsUnreachableOrigins.size).toBe(0);
		},
	);

	it('is always allowed when disabled, without fetching', async () => {
		const checker = new RobotsChecker('Nitpicker', false);

		expect(await checker.check(parseUrl(`${origin}/page`)!)).toBe('allowed');
		expect(robotsRequests).toBe(0);
	});
	it('shares one in-flight fetch between concurrent checks of the same origin', async () => {
		const checker = new RobotsChecker('Nitpicker', true);
		const urls = Array.from({ length: 5 }, (_, i) => parseUrl(`${origin}/page-${i}`)!);

		const verdicts = await Promise.all(urls.map((url) => checker.check(url)));

		expect(verdicts).toEqual(Array.from({ length: 5 }, () => 'unreachable'));
		expect(robotsRequests).toBe(1);
	});

	it('shares one refetch between concurrent checks once the retry window has passed', async () => {
		let now = 1_000_000;
		const checker = new RobotsChecker('Nitpicker', true, { now: () => now });
		const urls = Array.from({ length: 5 }, (_, i) => parseUrl(`${origin}/page-${i}`)!);
		await checker.check(urls[0]!);
		robotsStatus = 0;
		now += 60_001;

		const verdicts = await Promise.all(urls.map((url) => checker.check(url)));

		expect(verdicts).toEqual(Array.from({ length: 5 }, () => 'allowed'));
		expect(robotsRequests).toBe(2);
	});
});
