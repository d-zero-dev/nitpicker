import type { RobotsResult } from './types.js';

/**
 * Builds the {@link RobotsResult} for an origin whose robots.txt could not
 * be fetched: everything is disallowed (RFC 9309 §2.3.1), and
 * `unreachable` lets the checker tell this apart from a robots.txt
 * that really says `Disallow: /`.
 * @param reason - Why the fetch failed (e.g. `HTTP 503`, `timeout`).
 * @returns A disallow-all result marked `unreachable`.
 * @example
 * createUnreachableRobots('HTTP 503').isAllowed('https://example.com/', 'Nitpicker'); // false
 */
export function createUnreachableRobots(reason: string): RobotsResult {
	return {
		unreachable: true,
		unreachableReason: reason,
		isAllowed: () => false,
		isDisallowed: () => true,
		getCrawlDelay: () => {},
		getSitemaps: () => [],
	};
}
