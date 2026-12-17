/** How many origins the notice names before collapsing the rest into `+N more`. */
const MAX_LISTED_ORIGINS = 5;

/**
 * Formats the end-of-crawl notice for origins whose robots.txt could not be
 * fetched, so their URLs were skipped as a full disallow.
 * @param origins - The unreachable origins with the cause of each, in the order they were met.
 * @returns The `[robots] …` line `crawlSessionNotice` carries.
 * @example
 * formatRobotsUnreachableNotice([['https://example.com', 'HTTP 503']]);
 * // '[robots] robots.txt unreachable for 1 origin(s), their URLs were skipped (retry with --retry-failed or --recrawl, or pass --ignore-robots): https://example.com (HTTP 503)'
 */
export function formatRobotsUnreachableNotice(
	origins: readonly (readonly [origin: string, reason: string])[],
): string {
	const listed = origins
		.slice(0, MAX_LISTED_ORIGINS)
		.map(([origin, reason]) => `${origin} (${reason})`)
		.join(', ');
	const rest = origins.length - MAX_LISTED_ORIGINS;
	return `[robots] robots.txt unreachable for ${origins.length} origin(s), their URLs were skipped (retry with --retry-failed or --recrawl, or pass --ignore-robots): ${listed}${rest > 0 ? `, +${rest} more` : ''}`;
}
