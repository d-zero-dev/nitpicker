import type { RobotsCheckerOptions, RobotsResult, RobotsVerdict } from './types.js';
import type { ExURL } from '@d-zero/shared/parse-url';

import { crawlerLog } from '../debug.js';

import { fetchRobotsTxt } from './fetch-robots-txt.js';
import { robotsUnreachableOrigins } from './robots-unreachable-origins.js';

/**
 * How long an `unreachable` result is trusted before robots.txt is fetched
 * again: long enough not to hammer a server that is down, short enough that
 * a brief outage (a 5xx blip, the crawler's own connection dropping) does
 * not skip the origin's remaining pages after it has recovered.
 */
const UNREACHABLE_RETRY_AFTER_MS = 60_000;

/**
 * Derives the origin string from an ExURL (e.g., `https://example.com:8080`).
 * @param url - The extended URL.
 * @returns The origin string.
 */
function getOrigin(url: ExURL): string {
	return `${url.protocol}//${url.hostname}${url.port ? `:${url.port}` : ''}`;
}

/** One cached fetch result. `retryAt` is set only for an `unreachable` result. */
interface CacheEntry {
	readonly robot: RobotsResult | null;
	readonly retryAt?: number;
}

/**
 * Checks whether a URL is allowed by the site's robots.txt rules.
 *
 * Caches robots.txt per origin so each origin is fetched at most once per
 * session — except an origin whose robots.txt could not be fetched, which is
 * a full disallow (RFC 9309 §2.3.1) and is fetched again after
 * {@link UNREACHABLE_RETRY_AFTER_MS}.
 * When disabled (i.e., `ignoreRobots` mode), all URLs are allowed.
 */
export class RobotsChecker {
	/**
	 * Cache of robots.txt per origin, holding the fetch itself so concurrent
	 * workers share one request. An entry's `robot` is `null` when there are no
	 * rules to obey (absent, or no server).
	 */
	readonly #cache = new Map<string, Promise<CacheEntry>>();
	/** When `false`, robots.txt checking is disabled and all URLs are allowed. */
	readonly #enabled: boolean;
	/** Clock for the unreachable retry window; injectable for tests. */
	readonly #now: () => number;
	/** User-Agent string used for robots.txt rule matching and HTTP requests. */
	readonly #userAgent: string;

	/**
	 * Create a new RobotsChecker.
	 * @param userAgent - User-Agent string for rule matching and fetching robots.txt.
	 * @param enabled - Whether robots.txt checking is enabled. When `false`, {@link isAllowed} always returns `true` and {@link check} always returns `'allowed'`.
	 * @param options - Overrides; see {@link RobotsCheckerOptions}.
	 */
	constructor(
		userAgent: string,
		enabled: boolean,
		options?: Partial<RobotsCheckerOptions>,
	) {
		this.#userAgent = userAgent;
		this.#enabled = enabled;
		this.#now = options?.now ?? Date.now;
	}

	/**
	 * Check whether the given URL is allowed by the site's robots.txt.
	 *
	 * Returns `true` if robots.txt checking is disabled, if no robots.txt
	 * exists, or if the URL is explicitly allowed; `false` for a disallowed URL
	 * and for an origin whose robots.txt is unreachable (use {@link check} to
	 * tell those apart).
	 * @param url - The URL to check.
	 * @returns `true` if the URL is allowed, `false` if blocked.
	 */
	async isAllowed(url: ExURL): Promise<boolean> {
		return (await this.check(url)) === 'allowed';
	}

	/**
	 * Check a URL against its origin's robots.txt and say why it is blocked.
	 *
	 * Fetches and caches robots.txt per origin on first access. An
	 * `unreachable` verdict also records the origin in
	 * {@link robotsUnreachableOrigins} for the end-of-crawl notice, on every
	 * call so a later auto-retry round reports it again.
	 * @param url - The URL to check.
	 * @returns `'allowed'`, `'disallowed'` by a rule, or `'unreachable'`.
	 * @example
	 * if ((await checker.check(url)) === 'unreachable') {
	 *   // skip the URL, record why
	 * }
	 */
	async check(url: ExURL): Promise<RobotsVerdict> {
		if (!this.#enabled) {
			return 'allowed';
		}

		if (!url.isHTTP) {
			return 'allowed';
		}

		const origin = getOrigin(url);
		const entry = await this.#resolveEntry(origin);

		const { robot } = entry;
		if (!robot) {
			return 'allowed';
		}
		if (robot.unreachable) {
			robotsUnreachableOrigins.set(origin, robot.unreachableReason ?? 'unknown');
			return 'unreachable';
		}

		return robot.isAllowed(url.href, this.#userAgent) === false
			? 'disallowed'
			: 'allowed';
	}

	/**
	 * Returns the origin's cached robots.txt result, fetching it when there is
	 * none or when an `unreachable` result has aged past its retry window.
	 * Callers that arrive while a fetch is in flight await that same fetch.
	 * @param origin - The origin string.
	 * @returns The origin's current cache entry.
	 */
	async #resolveEntry(origin: string): Promise<CacheEntry> {
		for (;;) {
			let pending = this.#cache.get(origin);
			if (pending === undefined) {
				pending = this.#fetch(origin);
				this.#cache.set(origin, pending);
			}
			const entry = await pending;
			if (entry.retryAt === undefined || this.#now() < entry.retryAt) {
				return entry;
			}
			// Only the first caller to see the expiry evicts it; the rest find the
			// replacement fetch on the next turn.
			if (this.#cache.get(origin) === pending) {
				this.#cache.delete(origin);
			}
		}
	}

	/**
	 * Fetches one origin's robots.txt and stamps an `unreachable` result with
	 * the time it may be retried.
	 * @param origin - The origin string.
	 * @returns The cache entry for the fetched result.
	 */
	async #fetch(origin: string): Promise<CacheEntry> {
		crawlerLog('Fetching robots.txt for %s', origin);
		const robot = await fetchRobotsTxt(origin, this.#userAgent);
		return robot?.unreachable
			? { robot, retryAt: this.#now() + UNREACHABLE_RETRY_AFTER_MS }
			: { robot };
	}
}
