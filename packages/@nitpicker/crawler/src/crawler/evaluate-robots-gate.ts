import type { RobotsChecker } from './robots-checker.js';
import type { RobotsGate } from './types.js';
import type { ExURL } from '@d-zero/shared/parse-url';

/** Parameters for {@link evaluateRobotsGate}. */
interface EvaluateRobotsGateParams {
	/** The session's robots.txt checker. */
	readonly checker: RobotsChecker;
	/** The URL about to be fetched. */
	readonly url: ExURL;
	/** Whether the URL is outside the crawl scope. */
	readonly isExternal: boolean;
	/** The crawl's `fetchExternal` option. */
	readonly fetchExternal: boolean;
}

/**
 * Decides whether a URL may be fetched under the site's robots.txt.
 *
 * An external URL that will not be fetched (`fetchExternal` off) is recorded
 * as an external page without any request, so there is nothing for robots.txt
 * to govern: consulting it would cost a request to every external origin and
 * would record the link as skipped instead of as the external page it is.
 * @param params - See {@link EvaluateRobotsGateParams}.
 * @returns `'proceed'`, `'blocked'` by a rule, or `'unreachable'` when the
 *   origin's robots.txt could not be fetched (a full disallow, RFC 9309 §2.3.1).
 * @example
 * const gate = await evaluateRobotsGate({ checker, url, isExternal, fetchExternal: true });
 * if (gate !== 'proceed') {
 *   // record the skip
 * }
 */
export async function evaluateRobotsGate(
	params: EvaluateRobotsGateParams,
): Promise<RobotsGate> {
	const { checker, url, isExternal, fetchExternal } = params;
	if (isExternal && !fetchExternal) {
		return 'proceed';
	}
	const verdict = await checker.check(url);
	if (verdict === 'allowed') {
		return 'proceed';
	}
	return verdict === 'unreachable' ? 'unreachable' : 'blocked';
}
