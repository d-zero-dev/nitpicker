import type { QuerySubCommand } from './types.js';
import type { commandDef } from '../commands/query-def.js';
import type { InferFlags } from '@d-zero/roar';
import type { ArchiveAccessor } from '@nitpicker/archive/archive-accessor';
import type {
	ListPagesOptions,
	ListLinksOptions,
	ListResourcesOptions,
	ListPagesByResourceOptions,
	GetResourceHostInventoryOptions,
	SearchHtmlOptions,
	MatchSelectorOptions,
	ListImagesOptions,
	GetDuplicatesFastPathOptions,
	FindMismatchesFastPathOptions,
	ListConsoleLogsOptions,
	TechnologySignalEntry,
} from '@nitpicker/query';

import {
	countPagesByJsonLdType,
	countPagesByTechnology,
	findDuplicateBodies,
	getDuplicatesFastPath,
	getErrorKindsFastPath,
	getHeaderChecksFastPath,
	getImagesFastPath,
	getIsolatedClusterFastPath,
	getMismatchesFastPath,
	getPageConsoleLogs,
	getPageDetail,
	getPageHtml,
	getPageJsonLd,
	getPageJsonLdOverview,
	getPageTechnologies,
	getResourceHostInventory,
	getResourceReferrers,
	getSummaryFastPath,
	getTechnologyInventoryFastPath,
	listConsoleLogs,
	listDedupeCapEvents,
	listDuplicateBodyClusters,
	listInboundLinks,
	listIsolatedClustersFastPath,
	listIsolatedPagesFastPath,
	listLinks,
	listNetworkOutages,
	listPages,
	listPagesByJsonLdType,
	listPagesByResource,
	listPagesByTechnology,
	listReconcileRuns,
	listResources,
	listUnusedResources,
	matchUrlList,
	searchHtml,
	matchSelector,
} from '@nitpicker/query';
import { countFoundNotTarget } from '@nitpicker/query/count-found-not-target';

import { readUrlListFile } from '../read-url-list-file.js';

import { mapFlagsToQueryOptions } from './map-flags-to-query-options.js';

/** Parsed flag values for the query CLI command. */
type QueryFlags = InferFlags<typeof commandDef.flags>;

/**
 * Dispatches a query sub-command to the appropriate `@nitpicker/query` function.
 *
 * Maps each sub-command name to its corresponding query function, builds the
 * options from CLI flags via {@link mapFlagsToQueryOptions}, and returns the
 * JSON-serializable result.
 * @param accessor - The opened archive accessor.
 * @param subCommand - The sub-command name.
 * @param flags - The parsed CLI flags.
 * @param onProgress - Receives human-readable status lines for long
 *   phases. Forwarded as `onSortProgress` to `pages`/`mismatches`'
 *   underlying `listPages`/`findMismatches` calls (issue #294, while a cold
 *   connection's `sortBy: 'url'` lazily builds the URL natural-sort TEMP
 *   table) and as `onProgress` to `search-html` and `match-selector` (one
 *   line per scanned chunk of HTML snapshots). Omit for silent (the default).
 * @returns The query result as a JSON-serializable value.
 * @throws {Error} If a required resource is not found (page-detail, html, resource-referrers).
 * @throws {UnsupportedSelectorError} If the `match-selector` selector is invalid or outside the supported grammar.
 */
export async function dispatchQuery(
	accessor: ArchiveAccessor,
	subCommand: QuerySubCommand,
	flags: QueryFlags,
	onProgress?: (message: string) => void,
): Promise<unknown> {
	const options = mapFlagsToQueryOptions(subCommand, flags);

	switch (subCommand) {
		case 'summary': {
			return getSummaryFastPath(accessor);
		}
		case 'pages': {
			return listPages(accessor, {
				...(options as ListPagesOptions),
				onSortProgress: onProgress,
			});
		}
		case 'page-detail': {
			const { url } = options as { url: string };
			const result = await getPageDetail(accessor, url);
			if (!result) {
				throw new Error(`Page not found: ${url}`);
			}
			return result;
		}
		case 'inbound-links': {
			const { url, limit, offset, cursor, direction } = options as {
				url: string;
				limit?: number;
				offset?: number;
				cursor?: string;
				direction?: 'next' | 'prev';
			};
			const result = await listInboundLinks(accessor, {
				url,
				limit,
				offset,
				cursor,
				direction,
			});
			if (!result) {
				throw new Error(`Page not found: ${url}`);
			}
			return result;
		}
		case 'html': {
			const { url, maxLength } = options as { url: string; maxLength?: number };
			const result = await getPageHtml(accessor, url, maxLength);
			if (!result) {
				throw new Error(`Page HTML not found: ${url}`);
			}
			return result;
		}
		case 'links': {
			return listLinks(accessor, options as ListLinksOptions);
		}
		case 'resources': {
			return listResources(accessor, options as ListResourcesOptions);
		}
		case 'pages-by-resource': {
			return listPagesByResource(accessor, options as ListPagesByResourceOptions);
		}
		case 'resource-hosts': {
			return getResourceHostInventory(
				accessor,
				options as GetResourceHostInventoryOptions,
			);
		}
		case 'search-html': {
			return searchHtml(accessor, { ...(options as SearchHtmlOptions), onProgress });
		}
		case 'match-selector': {
			return matchSelector(accessor, {
				...(options as MatchSelectorOptions),
				onProgress,
			});
		}
		case 'images': {
			return getImagesFastPath(accessor, options as ListImagesOptions);
		}
		case 'duplicates': {
			return getDuplicatesFastPath(accessor, options as GetDuplicatesFastPathOptions);
		}
		case 'duplicate-bodies': {
			const { limit, offset } = options as { limit?: number; offset?: number };
			return findDuplicateBodies(accessor, limit, offset);
		}
		case 'duplicate-clusters': {
			return listDuplicateBodyClusters(
				accessor,
				options as {
					minCount?: number;
					limit?: number;
					offset?: number;
					samplePagesLimit?: number;
				},
			);
		}
		case 'dedupe-cap-events': {
			const { limit, offset } = options as { limit?: number; offset?: number };
			return listDedupeCapEvents(accessor, { limit, offset });
		}
		case 'mismatches': {
			const { type, ...rest } = options as {
				type: 'canonical' | 'og:title' | 'og:description';
			} & FindMismatchesFastPathOptions;
			return getMismatchesFastPath(accessor, type, {
				...rest,
				onSortProgress: onProgress,
			});
		}
		case 'headers': {
			return getHeaderChecksFastPath(
				accessor,
				options as { limit?: number; offset?: number; missingOnly?: boolean },
			);
		}
		case 'resource-referrers': {
			const { url, limit, cursor } = options as {
				url: string;
				limit?: number;
				cursor?: string;
			};
			const result = await getResourceReferrers(accessor, {
				resourceUrl: url,
				limit,
				cursor,
			});
			if (!result) {
				throw new Error(`Resource not found: ${url}`);
			}
			return result;
		}
		case 'error-kinds': {
			return getErrorKindsFastPath(accessor);
		}
		case 'pages-by-technology': {
			const { technology, minConfidence, signalType, limit, offset } = options as {
				technology: string;
				minConfidence?: number;
				signalType?: TechnologySignalEntry['signalType'];
				limit?: number;
				offset?: number;
			};
			return listPagesByTechnology(accessor, {
				technology,
				minConfidence,
				signalType,
				limit,
				offset,
			});
		}
		case 'count-pages-by-technology': {
			const { technology, minConfidence, signalType } = options as {
				technology: string;
				minConfidence?: number;
				signalType?: TechnologySignalEntry['signalType'];
			};
			return countPagesByTechnology(accessor, { technology, minConfidence, signalType });
		}
		case 'pages-by-jsonld-type': {
			const { type, limit, offset } = options as {
				type: string;
				limit?: number;
				offset?: number;
			};
			return listPagesByJsonLdType(accessor, { type, limit, offset });
		}
		case 'count-pages-by-jsonld-type': {
			const { type } = options as { type: string };
			return countPagesByJsonLdType(accessor, { type });
		}
		case 'technology-inventory': {
			return getTechnologyInventoryFastPath(accessor);
		}
		case 'page-jsonld': {
			const { url, full } = options as { url: string; full?: boolean };
			return getPageJsonLd(accessor, url, !full);
		}
		case 'page-jsonld-overview': {
			const { url } = options as { url: string };
			return getPageJsonLdOverview(accessor, url);
		}
		case 'isolated-pages': {
			const { limit, offset } = options as { limit?: number; offset?: number };
			return listIsolatedPagesFastPath(accessor, { limit, offset });
		}
		case 'isolated-clusters': {
			const { limit, offset } = options as { limit?: number; offset?: number };
			return listIsolatedClustersFastPath(accessor, { limit, offset });
		}
		case 'get-isolated-cluster': {
			const { representativeUrl } = options as { representativeUrl: string };
			const result = await getIsolatedClusterFastPath(accessor, representativeUrl);
			if (result === null) {
				throw new Error(
					`No isolated cluster found for representativeUrl: ${representativeUrl}`,
				);
			}
			return result;
		}
		case 'unused-resources': {
			const { limit, offset } = options as { limit?: number; offset?: number };
			return listUnusedResources(accessor, { limit, offset });
		}
		case 'list-reconcile-runs': {
			const { limit, offset } = options as { limit?: number; offset?: number };
			return listReconcileRuns(accessor, { limit, offset });
		}
		case 'outages': {
			const { limit, offset } = options as { limit?: number; offset?: number };
			return listNetworkOutages(accessor, { limit, offset });
		}
		case 'page-technologies': {
			const { url } = options as { url: string };
			return getPageTechnologies(accessor, url);
		}
		case 'console-logs': {
			return listConsoleLogs(accessor, options as ListConsoleLogsOptions);
		}
		case 'page-console-logs': {
			const { url } = options as { url: string };
			return getPageConsoleLogs(accessor, url);
		}
		case 'match-urls': {
			const { urlListFilePath } = options as { urlListFilePath: string };
			const { urls, invalid } = await readUrlListFile(urlListFilePath);
			const results = await matchUrlList(accessor, urls);
			return {
				results,
				invalidLines: invalid,
				summary: {
					total: urls.length + invalid.length,
					invalid: invalid.length,
					found: results.filter((r) => r.found).length,
					notFound: results.filter((r) => !r.found).length,
					foundNotTarget: countFoundNotTarget(results),
				},
			};
		}
		default: {
			const _exhaustive: never = subCommand;
			throw new Error(`Unknown sub-command: ${String(_exhaustive)}`);
		}
	}
}
