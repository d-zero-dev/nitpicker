import type { FollowResponse } from 'follow-redirects';
import type { FetchRobotsTxtOptions, RobotsResult } from './types.js';
import type { IncomingMessage } from 'node:http';

import { createRequire } from 'node:module';

import redirects from 'follow-redirects';

import { crawlerLog } from '../debug.js';

import { classifyRobotsFetchError } from './classify-robots-fetch-error.js';
import { createUnreachableRobots } from './create-unreachable-robots.js';
import { MAX_RESPONSE_HEADER_SIZE } from './max-response-header-size.js';

/** How long the robots.txt request may take before the origin counts as unreachable. */
const DEFAULT_TIMEOUT_MS = 10_000;

const require = createRequire(import.meta.url);
const robotsParser = require('robots-parser') as (
	url: string,
	robotstxt: string,
) => RobotsResult;

/**
 * Fetches and parses the robots.txt file for a given origin URL.
 *
 * Deliberately sends neither the user's extra request headers
 * (`--header` / `--authorization`) nor Basic credentials: robots.txt is
 * fetched per origin (external ones included), and a credential must stay
 * inside the crawl scope. A protected site that answers 401 here is read as
 * "no robots.txt" — everything allowed — which is RFC 9309 §2.3.1's reading
 * of any 4xx.
 *
 * Sends an HTTP(S) GET request to `{origin}/robots.txt` and parses a 200
 * response with `robots-parser`. The outcomes mirror RFC 9309 §2.3.1:
 *
 * - 200 → the parsed rules;
 * - any other status below 500 (404, 401, 403, …), or a request error that
 *   means there are no rules to obey (no server, or too many redirects; see
 *   {@link classifyRobotsFetchError}) → `null`, no rules, everything allowed;
 * - 5xx, a timeout, a response error, response headers over
 *   `MAX_RESPONSE_HEADER_SIZE`, or any other request error → the disallow-all
 *   stand-in from {@link createUnreachableRobots} (`unreachable: true`).
 *   Reading these as "no robots.txt" would crawl what the site may forbid.
 * @param origin - The origin URL (e.g., `https://example.com`).
 * @param userAgent - Optional User-Agent string to send with the request.
 * @param options - Overrides; `timeoutMs` replaces the 10-second response timeout.
 * @returns The parsed rules, `null` when there are none to obey, or the
 *   unreachable stand-in.
 * @example
 * const robots = await fetchRobotsTxt('https://example.com', 'Nitpicker');
 * robots?.unreachable; // true when the origin could not be consulted
 */
export async function fetchRobotsTxt(
	origin: string,
	userAgent?: string,
	options?: Partial<FetchRobotsTxtOptions>,
): Promise<RobotsResult | null> {
	const robotsUrl = `${origin}/robots.txt`;
	/**
	 * Builds the unreachable stand-in and logs why.
	 * @param reason - Why the fetch failed.
	 * @returns The disallow-all stand-in.
	 */
	const unreachable = (reason: string) => {
		crawlerLog('robots.txt unreachable for %s: %s', origin, reason);
		return createUnreachableRobots(reason);
	};
	return new Promise((resolve) => {
		const protocol = robotsUrl.startsWith('https') ? redirects.https : redirects.http;
		const req = protocol.get(
			robotsUrl,
			{
				headers: userAgent ? { 'User-Agent': userAgent } : {},
				maxHeaderSize: MAX_RESPONSE_HEADER_SIZE,
				timeout: options?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
			},
			(res: IncomingMessage & FollowResponse) => {
				if (res.statusCode !== 200) {
					res.resume();
					resolve(
						res.statusCode !== undefined && res.statusCode >= 500
							? unreachable(`HTTP ${res.statusCode}`)
							: null,
					);
					return;
				}
				const chunks: Buffer[] = [];
				res.on('data', (chunk: Buffer) => chunks.push(chunk));
				res.on('end', () => {
					const body = Buffer.concat(chunks).toString('utf8');
					resolve(robotsParser(robotsUrl, body));
				});
				res.on('error', (error) =>
					resolve(unreachable(`response error: ${error.message}`)),
				);
			},
		);
		req.on('error', (error) => {
			resolve(
				classifyRobotsFetchError(error.message) === 'absent'
					? null
					: unreachable(`request error: ${error.message}`),
			);
		});
		req.on('timeout', () => {
			req.destroy();
			resolve(unreachable('timeout'));
		});
	});
}
