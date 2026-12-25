import type { UrlMatchResult } from './types.js';

/**
 * Counts the matched rows that exist in the archive but were never scraped as
 * a crawl target — the rows whose `found: true` is misleading for deciding
 * what to re-crawl, because the Page List and `report --urls` leave them out.
 *
 * A row counts when it is found, internal, `isTarget: false`, not skipped,
 * and not a redirect source. Skipped rows and redirect sources also have
 * `is_target = 0`, but they are reported through their own fields, and a
 * redirect source is in the Page List regardless of `is_target` (the
 * `redirect_dest_id IS NOT NULL` term of `applyPageListUniverse`), so counting
 * them would blur the re-crawl candidates. Metadata-only rows and never-scraped
 * rows are not told apart: {@link UrlMatchResult} carries neither `scraped`
 * nor `is_metadata_only`.
 *
 * The conditions mirror the `is_target` / `redirect_dest_id` terms of
 * `applyPageListUniverse`; change them together. The count is deliberately
 * not the whole set of rows missing from the Page List: the `scraped`,
 * `alias_of_id` and `fromList` terms of that universe are not part of
 * {@link UrlMatchResult}, so a never-scraped, alias-merged or out-of-scope row
 * with `isTarget: true` is not counted.
 * @param results - The per-URL results from `matchUrlList`.
 * @returns The number of results that are found but not crawl targets.
 * @example
 * const results = await matchUrlList(accessor, urls);
 * const foundNotTarget = countFoundNotTarget(results);
 */
export function countFoundNotTarget(results: readonly UrlMatchResult[]): number {
	return results.filter(
		(r) =>
			r.found &&
			r.isExternal === false &&
			r.isTarget === false &&
			r.isSkipped === false &&
			r.redirectDestUrl === null,
	).length;
}
