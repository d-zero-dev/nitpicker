import { isValidUrl } from './is-valid-url.js';

/**
 * Checks that every entry of a URL list given on the command line is a valid
 * URL, so a typo stops the command before anything is crawled.
 * @param urls - The URLs to check.
 * @throws {Error} When an entry is not a valid URL. The message names the first one.
 * @example
 * ```ts
 * validateUrls(['https://example.com/']); // returns
 * validateUrls(['not-a-url']); // throws 'Invalid URL: "not-a-url". ...'
 * ```
 */
export function validateUrls(urls: readonly string[]): void {
	for (const url of urls) {
		if (!isValidUrl(url)) {
			throw new Error(
				`Invalid URL: "${url}". Please provide a valid URL (e.g., https://example.com)`,
			);
		}
	}
}
