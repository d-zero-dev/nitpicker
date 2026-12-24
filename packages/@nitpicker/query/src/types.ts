/**
 * The opened-archive kind reported by {@link import('./archive-manager.js').ArchiveManager}.
 *
 * - `'archive'` — a finished `.nitpicker` tar file on disk, opened by
 *   extracting it into a fresh tmpDir.
 * - `'stub'` — an in-progress (or interrupted) crawl's tmpDir, opened in
 *   place for read-only inspection. No extraction, no lock acquisition,
 *   no write-back on close.
 */
export type ArchiveMode = 'archive' | 'stub';

// Re-export the canonical PageSource / ErrorKind owned by the archive
// package — keeps query consumers (CLI / MCP / viewer) from reaching across
// packages for the same enums. They live in archive (not here) because the
// crawler also needs them (ErrorKind for its DNS-burned host cache) and
// cannot depend on query.
export type { PageSource } from '@nitpicker/archive/types';
export type { ErrorKind } from '@nitpicker/archive/error-kind/types';
import type { FindMismatchesOptions } from './find-mismatches.js';
import type { HtmlSnapshotPageFilters } from './html-snapshot-scan/types.js';
import type {
	TemplateClusterBlockingEvidence,
	TemplateClusterLandmarkType,
	TemplateLabel,
} from '@nitpicker/archive/db-ops/templates/types';
import type { ErrorKind } from '@nitpicker/archive/error-kind/types';
import type { PageSource } from '@nitpicker/archive/types';
import type { Knex } from 'knex';

// The stored label shape is owned by the archive (it writes
// `page_template_labels`); re-exported so viewer / MCP consumers of
// `PageListItem.templateLabel` don't reach across packages for it.
export type { TemplateLabel } from '@nitpicker/archive/db-ops/templates/types';

// Re-exported for the viewer's cluster block-kind type, which is derived from
// `TemplateClusterBlockingEvidence['reason']['kind']`.
export type { TemplateClusterBlockingEvidence } from '@nitpicker/archive/db-ops/templates/types';

/**
 * One row of {@link import('./list-isolated-pages.js').listIsolatedPages} output — an isolated (singleton)
 * inventory-* HTML page with no resolved-anchor inbound from any other
 * inventory-* node.
 *
 * Source is typically `'inventory-seed'` — a freshly discovered page
 * normally carries its discoverer's anchor inbound and so is excluded
 * from singletons. However, an `'inventory-discovered'` row CAN appear
 * here if the crawled-wins downgrade later demoted its discoverer (the
 * discoverer became `'crawled'`, breaking the inventory-subgraph edge
 * even though the anchor row still exists in `anchors`). Both source
 * labels are valid and shown via the same `SourceBadge` UI.
 */
export interface IsolatedPageEntry {
	/** Page URL. */
	url: string;
	/** `<title>` value, or `null` if absent. */
	title: string | null;
	/** HTTP status of the page, or `null` if not yet known. */
	status: number | null;
	/** Provenance label — see {@link PageSource}. Either `'inventory-seed'` or `'inventory-discovered'`. */
	source: PageSource;
}

/**
 * Pagination options for {@link import('./list-isolated-pages.js').listIsolatedPages}.
 */
export interface ListIsolatedPagesOptions {
	/** URL pattern to search (SQL LIKE-ish substring for computed results). */
	urlPattern?: string;
	/** Filter by HTTP status. */
	status?: number;
	/** Filter by source. */
	source?: PageSource;
	/** Field to sort results by. */
	sortBy?: 'url' | 'title' | 'status' | 'source';
	/** Sort direction. */
	sortOrder?: SortOrder;
	/** Maximum rows to return. Defaults to 100. */
	limit?: number;
	/** Rows to skip from the start. Defaults to 0. */
	offset?: number;
	/**
	 * Pre-computed `computeIsolatedClusters` output. When provided, the
	 * function skips its own SQL pass and reuses the supplied components.
	 * The viewer caches the components per archive across the three
	 * isolated-* endpoints (listIsolatedPages / listIsolatedClusters /
	 * getIsolatedCluster) so that opening any one of them and then
	 * paging through the others does not re-pay the 20-30 s union-find
	 * cost on a 10 GB archive.
	 */
	precomputedComponents?: IsolatedComponent[];
}

/**
 * Pagination options for {@link import('./list-viewer-isolated-pages.js').listViewerIsolatedPages}
 * — the read-model fast-path counterpart of {@link ListIsolatedPagesOptions}.
 * A separate interface (rather than widening `ListIsolatedPagesOptions.status`/
 * `.source` themselves) because the live `listIsolatedPages` this type would
 * otherwise still be shared with filters via strict equality (`item.status
 * !== options.status`), which an array would silently break (never match).
 */
export interface ListViewerIsolatedPagesOptions extends Omit<
	ListIsolatedPagesOptions,
	'status' | 'source'
> {
	/** Filter by HTTP status, or any of several (OR). */
	status?: number | number[];
	/** Filter by source, or any of several (OR). */
	source?: PageSource | PageSource[];
}

/**
 * One row of {@link import('./list-isolated-clusters.js').listIsolatedClusters} output — a connected component of
 * the inventory-* subgraph with size ≥ 2.
 *
 * The cluster is identified by `representativeUrl` (the lexicographically
 * smallest member URL). The viewer / CLI / MCP all use this URL as the
 * cluster key when requesting member details via {@link import('./get-isolated-cluster.js').getIsolatedCluster}.
 */
export interface IsolatedClusterSummary {
	/** Lexicographically smallest member URL — the cluster's stable identifier. */
	representativeUrl: string;
	/** `<title>` of the representative member, or `null` if absent. */
	representativeTitle: string | null;
	/** HTTP status of the representative member, or `null` if not yet known. */
	representativeStatus: number | null;
	/** Number of pages in this cluster (always ≥ 2). */
	size: number;
}

/**
 * Result of {@link import('./get-isolated-cluster.js').getIsolatedCluster} — full member list for a single
 * isolated cluster, identified by its representative URL.
 */
export interface IsolatedClusterDetail {
	/** The cluster's representative URL (echoed for caller convenience). */
	representativeUrl: string;
	/** All pages in this cluster, sorted by URL ASC. */
	members: IsolatedClusterMember[];
	/** Number of members (`members.length` — duplicated for symmetry with the summary). */
	size: number;
}

/**
 * One member of an {@link IsolatedClusterDetail}.
 */
export interface IsolatedClusterMember {
	/** Member URL. */
	url: string;
	/** `<title>` value, or `null` if absent. */
	title: string | null;
	/** HTTP status of the member, or `null` if not yet known. */
	status: number | null;
	/** Provenance label — see {@link PageSource}. Either `'inventory-seed'` or `'inventory-discovered'`. */
	source: PageSource;
}

/**
 * Connected component of the inventory-* subgraph as computed by
 * `computeIsolatedClusters`. Both {@link import('./list-isolated-clusters.js').listIsolatedClusters} (size ≥ 2)
 * and {@link import('./list-isolated-pages.js').listIsolatedPages} (singletons, size === 1) consume this
 * shared result.
 */
export interface IsolatedComponent {
	/** Lexicographically smallest member URL — the cluster's stable identifier. */
	representativeUrl: string;
	/** All inventory-* pages in this component, sorted by URL ASC. */
	members: IsolatedClusterMember[];
	/** Member count (`members.length`, kept for sort convenience). */
	size: number;
}

/**
 * Pagination options for {@link import('./list-isolated-clusters.js').listIsolatedClusters}.
 */
export interface ListIsolatedClustersOptions {
	/** URL pattern to search representative URLs. */
	urlPattern?: string;
	/** Filter by representative member status. */
	status?: number;
	/** Field to sort results by. */
	sortBy?: 'representativeUrl' | 'representativeTitle' | 'representativeStatus' | 'size';
	/** Sort direction. */
	sortOrder?: SortOrder;
	/** Maximum clusters to return. Defaults to 100. */
	limit?: number;
	/** Clusters to skip from the start. Defaults to 0. */
	offset?: number;
	/**
	 * Pre-computed `computeIsolatedClusters` output. See
	 * {@link ListIsolatedPagesOptions.precomputedComponents} for the
	 * shared-cache rationale.
	 */
	precomputedComponents?: IsolatedComponent[];
}

/**
 * Pagination options for {@link import('./list-viewer-isolated-clusters.js').listViewerIsolatedClusters}
 * — the read-model fast-path counterpart of {@link ListIsolatedClustersOptions}.
 * A separate interface for the same reason as
 * {@link ListViewerIsolatedPagesOptions}: the live `listIsolatedClusters`
 * this type would otherwise still be shared with filters via strict equality.
 */
export interface ListViewerIsolatedClustersOptions extends Omit<
	ListIsolatedClustersOptions,
	'status'
> {
	/** Filter by representative member status, or any of several (OR). */
	status?: number | number[];
}

/**
 * Options for {@link import('./get-isolated-cluster.js').getIsolatedCluster}.
 */
export interface GetIsolatedClusterOptions {
	/** URL pattern to search member URLs. */
	urlPattern?: string;
	/** Filter by HTTP status. */
	status?: number;
	/** Filter by source. */
	source?: PageSource;
	/** Field to sort results by. */
	sortBy?: 'url' | 'title' | 'status' | 'source';
	/** Sort direction. */
	sortOrder?: SortOrder;
	/** Maximum members to return. */
	limit?: number;
	/** Members to skip. */
	offset?: number;
	/**
	 * Pre-computed `computeIsolatedClusters` output. See
	 * {@link ListIsolatedPagesOptions.precomputedComponents} for the
	 * shared-cache rationale.
	 */
	precomputedComponents?: IsolatedComponent[];
}

/**
 * Options for {@link import('./get-viewer-isolated-cluster.js').getViewerIsolatedCluster}
 * — the read-model fast-path counterpart of {@link GetIsolatedClusterOptions}.
 * A separate interface for the same reason as
 * {@link ListViewerIsolatedPagesOptions}: the live `getIsolatedCluster` this
 * type would otherwise still be shared with filters via strict equality.
 */
export interface GetViewerIsolatedClusterOptions extends Omit<
	GetIsolatedClusterOptions,
	'status' | 'source'
> {
	/** Filter by HTTP status, or any of several (OR). */
	status?: number | number[];
	/** Filter by source, or any of several (OR). */
	source?: PageSource | PageSource[];
}

/**
 * One row of {@link import('./list-unused-resources.js').listUnusedResources} output — an internal sub-resource
 * with zero referrers.
 */
export interface UnusedResourceEntry {
	/**
	 * Resource URL, or `null` when the resource's identity is a large
	 * `data:` URI routed to `blob_refs` instead of `url_refs` (mirrors
	 * `image_items`' src/blob convention).
	 */
	url: string | null;
	/** HTTP status of the resource, or `null` if not yet known. */
	status: number | null;
	/** Content-Type header value, or `null` if unknown. */
	contentType: string | null;
	/** Content-Length header value in bytes, or `null` if unknown. */
	contentLength: number | null;
	/** Provenance label — see {@link PageSource}. Shown as a viewer badge. */
	source: PageSource;
}

/**
 * Pagination options for {@link import('./list-unused-resources.js').listUnusedResources}.
 */
export interface ListUnusedResourcesOptions {
	/** URL pattern to search. */
	urlPattern?: string;
	/** Filter by HTTP status. */
	status?: number;
	/** Filter by content type prefix. */
	contentType?: string;
	/** Filter by source. */
	source?: PageSource;
	/** Field to sort results by. */
	sortBy?: 'url' | 'status' | 'contentType' | 'contentLength' | 'source';
	/** Sort direction. */
	sortOrder?: SortOrder;
	/** Maximum rows to return. Defaults to 100. */
	limit?: number;
	/** Rows to skip from the start. Defaults to 0. */
	offset?: number;
}

/**
 * Paginated result wrapper for {@link import('./list-unused-resources.js').listUnusedResources}.
 */
export interface PaginatedUnusedResourceList {
	/** Unused-resource entries. */
	items: UnusedResourceEntry[];
	/** Total matching unused resources. */
	total: number;
}

/**
 * Filter and pagination options for {@link import('./list-viewer-unused-resources.js').listViewerUnusedResources}
 * — the `viewer_resources` read-model-backed counterpart of
 * {@link ListUnusedResourcesOptions}.
 */
export interface ListViewerUnusedResourcesOptions {
	/** Filter by exact HTTP status code, or any of several (OR). */
	status?: number | number[];
	/** Filter by provenance, or any of several (OR) — see {@link PageSource}. */
	source?: PageSource | PageSource[];
	/**
	 * SQL LIKE pattern to match resource URLs against — a plain LIKE scan of
	 * the inlined `url_sort_key` (which holds the URL verbatim), the same
	 * shape as `ListViewerMismatchesOptions.urlPattern`.
	 */
	urlPattern?: string;
	/**
	 * Raw MIME-type prefix (e.g. `text/css`) — a prefix LIKE against the
	 * inlined `content_type_raw` column, matching live
	 * `listUnusedResources`'s `ctr.raw LIKE '<prefix>%'` semantics exactly.
	 */
	contentType?: string;
	/** Field to sort results by. Defaults to `'url'`. */
	sortBy?: 'url' | 'status' | 'source' | 'contentType' | 'contentLength';
	/** Sort direction. Defaults to `'asc'`. */
	sortOrder?: SortOrder;
	/** Maximum number of results to return. Defaults to 100. */
	limit?: number;
	/**
	 * Opaque keyset cursor from a previous {@link CursorPaginatedUnusedResourceList}'s
	 * `nextCursor`/`prevCursor`. Mutually exclusive with `offset` — when both
	 * are supplied, `cursor` wins. Omit for the first page.
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward). Ignored when `cursor` is omitted.
	 */
	direction?: 'next' | 'prev';
	/**
	 * Row offset for page-number jumps (MPA pagination). Mutually exclusive
	 * with `cursor`.
	 */
	offset?: number;
}

/**
 * Paginated result wrapper for {@link import('./list-viewer-unused-resources.js').listViewerUnusedResources}
 * — {@link PaginatedUnusedResourceList} plus keyset cursors for
 * virtual-scroll continuation.
 */
export interface CursorPaginatedUnusedResourceList extends PaginatedUnusedResourceList {
	/**
	 * Opaque cursor to fetch the next page in the current sort order, or
	 * `null` when this is the last page.
	 */
	nextCursor: string | null;
	/**
	 * Opaque cursor to fetch the preceding page, or `null` when this is
	 * already the first page.
	 */
	prevCursor: string | null;
}

/**
 * One row of {@link import('./list-reconcile-runs.js').listReconcileRuns} output — one record per successful
 * `--inventory <list>` or `--recrawl <list>` invocation against the archive.
 *
 * Schema-mirror of the `list_reconcile_runs` table. All NULL semantics, the
 * "ran_at is the only required field" backfill contract, and the
 * append-only invariant live on
 * {@link import('@nitpicker/archive/types').ListReconcileRunMeta} in the archive
 * package — this interface is the read-side shape.
 */
export interface ListReconcileRunEntry {
	/** Autoincrement primary key (monotonically increasing per archive). */
	id: number;
	/** ISO 8601 timestamp at which the run completed. */
	ran_at: string;
	/** Human-readable label (auto-generated as `inventory-${ran_at}` when the CLI did not supply one). */
	list_label: string | null;
	/** SHA-256 hex digest of the source file. `null` for programmatic callers that built the URL list in-memory (no source file to hash). */
	source_file_sha256: string | null;
	/** Number of valid URLs in the input list, after the CLI warned-and-dropped unparseable-URL lines but before scope filtering. */
	total_lines: number | null;
	/** Number of newly-inserted `pages` rows produced by this run. */
	new_pages: number | null;
	/** Number of newly-inserted `resources` rows produced by this run. */
	new_resources: number | null;
	/** Number of input URLs dropped because they fell outside the archived scope. */
	scope_skipped: number | null;
	/** Number of novel in-scope input URLs recorded as terminal skipped pages (`is_skipped=1`, `skip_reason='excluded'`) instead of being imported, because they matched the archive's `excludes` / `excludeUrls` config. `null` on rows written before ingestion-side exclusion existed — those runs imported their excluded URLs as real pages/resources. */
	exclude_skipped: number | null;
	/** Number of source-file lines the CLI warned-and-dropped for failing URL validation. `null` for programmatic callers that built the URL list in-memory. */
	invalid_skipped: number | null;
	/** Free-form annotation from a backfill or manual `INSERT`. */
	notes: string | null;
}

/**
 * Pagination options for {@link import('./list-reconcile-runs.js').listReconcileRuns}.
 */
export interface ListReconcileRunsOptions {
	/** Maximum rows to return. Defaults to 100. */
	limit?: number;
	/** Rows to skip from the start. Defaults to 0. */
	offset?: number;
}

/**
 * One row of {@link import('./list-network-outages.js').listNetworkOutages}
 * output — one recorded operator-network outage.
 *
 * Schema-mirror of the `network_outages` table. Field semantics live on
 * {@link import('@nitpicker/archive/types').NetworkOutageRow} in the archive
 * package — this interface is the read-side shape.
 */
export interface NetworkOutageEntry {
	/** Autoincrement primary key (monotonically increasing per archive). */
	id: number;
	/** Epoch ms, backdated to the earliest error still inside the detector's sliding window at trigger time. */
	started_at: number;
	/** Epoch ms the sliding window actually crossed both thresholds. */
	detected_at: number;
	/**
	 * Epoch ms the outage ended. Never `null` on read: a row left open by a
	 * crashed session is resolved on the fly to the archive's last observed
	 * activity timestamp (see `is-within-outage-window.ts` and
	 * `close-stale-open-network-outages.ts` in the archive package) — this
	 * read-side shape has no unresolved-open state to represent.
	 */
	ended_at: number;
	/** Hostname the recovery probe targeted, or `null` if none was available. */
	probe_host: string | null;
	/** Error count in the detector's window at trigger time. */
	trigger_error_count: number;
	/** Distinct host count in the detector's window at trigger time. */
	trigger_host_count: number;
}

/**
 * Pagination options for
 * {@link import('./list-network-outages.js').listNetworkOutages}.
 */
export interface ListNetworkOutagesOptions {
	/** Maximum rows to return. Defaults to 100. */
	limit?: number;
	/** Rows to skip from the start. Defaults to 0. */
	offset?: number;
}

/**
 * One row of {@link import('./list-dedupe-cap-events.js').listDedupeCapEvents}
 * output — one URL shape confirmed as a same-cluster trap during a crawl
 * (opt-in `--dedupe-cap`, issue #208).
 *
 * Schema-mirror of the `dedupe_cap_events` table.
 */
export interface DedupeCapEventEntry {
	/** Autoincrement primary key (monotonically increasing per archive). */
	id: number;
	/** The URL shape key that capped (e.g. `example.com/news/date/{n}/`) — a template, not a navigable URL. */
	shape_key: string;
	/** One concrete member URL, captured at cap time for human identification. */
	sample_url: string;
	/** `computeBodyHash` result recorded at cap time, as a 64-char hex string, or `null` if the page had no rendered body. */
	body_hash: string | null;
	/** The Misra-Gries threshold that actually triggered the cap, after halving for confidence signals — not necessarily `--dedupe-cap`'s raw value. */
	effective_threshold: number;
	/** The tracker's Misra-Gries counter value at cap time — a lower bound on matching-signature pages seen, not an exact observation count. */
	observed_count: number;
	/** Epoch ms the cap was confirmed. */
	detected_at: number;
	/**
	 * Number of anchors rejected for this shape after it capped, finalized
	 * once at `crawlEnd`. `null` means "unknown" (the crawl never reached
	 * `crawlEnd`) — unlike `NetworkOutageEntry.ended_at`, this is never
	 * resolved on the fly to a synthetic value, since there is no
	 * "unbounded window" correctness hazard to guard against here (see
	 * `dedupe_cap_events`'s DDL JSDoc).
	 */
	rejected_count: number | null;
	/**
	 * Count of `content_items` rows the post-hoc marking backfill (issue
	 * #264) pointed at this event — i.e. pages already in the archive when
	 * this shape capped. Always `0` on an archive predating that feature (no
	 * `content_items.dedupe_cap_event_id` column) — see
	 * `hasDedupeCapEventIdColumn`. Backs the Crawl Suppression view's
	 * "N pages captured" link to `/pages?dedupeCapEventId=<id>`.
	 */
	captured_page_count: number;
	/**
	 * Whether {@link DedupeCapEventEntry.sample_url} itself has a scraped
	 * `content_items` row in this archive — the sample is recorded at the
	 * instant the shape capped and is not guaranteed to have been crawled
	 * (it may be one of the rejected anchors). `false` links nowhere; `true`
	 * lets the Crawl Suppression view link the sample to its page detail.
	 */
	sample_url_archived: boolean;
}

/**
 * Pagination options for
 * {@link import('./list-dedupe-cap-events.js').listDedupeCapEvents}.
 */
export interface ListDedupeCapEventsOptions {
	/** Maximum rows to return. Defaults to 100. */
	limit?: number;
	/** Rows to skip from the start. Defaults to 0. */
	offset?: number;
}

/**
 * Options for opening a .nitpicker archive file.
 */
export interface OpenArchiveOptions {
	/** Absolute or relative path to the .nitpicker archive file. */
	filePath: string;
}

/**
 * Result returned after successfully opening an archive.
 */
export interface OpenArchiveResult {
	/** The identifier used to reference this archive in subsequent queries. */
	archiveId: string;
	/** The base URL of the crawled site stored in the archive. Equals `roots[0]` for multi-root archives. */
	baseUrl: string;
	/** All user-provided root URLs. Single-root archives report `[baseUrl]`. */
	roots: string[];
	/** Total number of pages stored in the archive. */
	totalPages: number;
}

/**
 * Coarse-grained Content-Type category used by the viewer summary and
 * page-list filter. The raw MIME string (after parameter stripping) is
 * mapped to one of these labels by `classifyContentType`.
 */
export type ContentTypeCategory =
	| 'html'
	| 'pdf'
	| 'csv'
	| 'word'
	| 'excel'
	| 'powerpoint'
	| 'image'
	| 'css'
	| 'javascript'
	| 'json'
	| 'xml'
	| 'font'
	| 'audio'
	| 'video'
	| 'archive'
	| 'text'
	| 'other'
	| 'unknown';

/**
 * Named outcome of a single device-preset `<img>` element scan performed by
 * `@d-zero/beholder`'s `Scraper#fetchImages`, mirroring its numeric
 * `IMAGE_SCAN_CODE` (0=ok, 1=degraded, 2=nav-unsettled, 3=frame-lost,
 * 4=scroll-height-exceeded, 255=unknown) as a name for the viewer/CLI/MCP
 * surfaces. `imageScanCodeToOutcome` (in `image-scan-outcome.ts`) converts
 * the stored integer to this name; a `page_meta.image_scan_*` column of
 * `null` (scan never attempted) has no corresponding outcome name — callers
 * represent that case as `null`, not as a member of this union.
 */
export type ImageScanOutcome =
	| 'ok'
	| 'degraded'
	| 'nav-unsettled'
	| 'frame-lost'
	| 'scroll-height-exceeded'
	| 'unknown';

/**
 * A count of in-scope rows (HTML pages + KNOWN non-HTML targets like PDF /
 * image / zip) grouped by their canonical {@link ContentTypeCategory} and
 * by `isExternal`. Errored / not-yet-classified rows are bucketed under
 * `'unknown'` so the user can see the broken slice at a glance.
 */
export interface ContentTypeCount {
	/** The canonical content-type category. */
	category: ContentTypeCategory;
	/** Number of internal (`isExternal = 0`) pages in this category. */
	internal: number;
	/** Number of external (`isExternal = 1`) pages in this category. */
	external: number;
}

/**
 * A count of distinct pages where a given technology was detected —
 * `getSummary`'s live-query counterpart of `getTechnologyInventory`, scoped
 * to page count only (no category/confidence — see `getTechnologyInventory`
 * for the fuller inventory).
 */
export interface TechnologyCount {
	technology: string;
	/** Number of distinct pages where this technology was detected. */
	pageCount: number;
}

/**
 * Site-wide summary statistics for a crawled archive.
 *
 * Every page/content count is taken over the same row universe the Page
 * List (`viewer_pages`) is built from, so Summary and Page List agree: on a
 * `fromList` archive internal rows count only when they are a root (or the
 * page a root redirects/aliases to), redirect-source rows count as pages
 * (Content-Type `unknown`, outside the metadata denominator), and internal
 * pages fetched only incidentally do not count. See `getSummary`.
 */
export interface SummaryResult {
	/** The base URL of the crawled site. Equals `roots[0]` for multi-root archives. */
	baseUrl: string;
	/** All user-provided root URLs. Single-root archives report `[baseUrl]`. */
	roots: string[];
	/** Maximum directory depth for excluded paths. */
	maxExcludedDepth: number;
	/** Keywords used to exclude pages from crawling. */
	excludeKeywords: string[];
	/** URL patterns to exclude from crawling. */
	excludes: string[];
	/** URL prefixes to exclude from crawling. */
	excludeUrls: string[];
	/**
	 * Total number of HTML pages (internal + external) — the historical
	 * "pages" count, restricted to `contentType IS NULL OR text/html` so
	 * PDFs / images / archives don't inflate it, and excluding every
	 * `status = 404` row regardless of provenance (a 404 URL has no page
	 * behind it; the 404s themselves stay visible in
	 * {@link SummaryResult.statusDistribution}). Kept on the API for
	 * backward compatibility (CLI / MCP consumers may surface it
	 * directly); the viewer dashboard now prefers
	 * {@link SummaryResult.internalPages} / {@link SummaryResult.internalContents} /
	 * {@link SummaryResult.externalContents} for clearer reads.
	 */
	totalPages: number;
	/**
	 * Number of internal HTML pages (`isExternal = 0` AND
	 * `contentType IS NULL OR text/html` AND `status != 404`). This is the
	 * "real pages we crawled and rendered" number, excluding non-HTML
	 * targets like PDFs or downloads and excluding 404s (no page exists
	 * behind a 404 URL).
	 */
	internalPages: number;
	/**
	 * Number of external HTML pages (`isExternal = 1` AND HTML-or-null AND
	 * `status != 404`). Kept for backward compatibility; the viewer now
	 * prefers {@link SummaryResult.externalContents} which counts every
	 * external link regardless of MIME.
	 */
	externalPages: number;
	/**
	 * Number of internal **content rows** (every `isExternal = 0` page
	 * in the archive — HTML pages plus typed non-HTML targets such as
	 * PDFs, CSVs, ZIPs, Office docs), excluding `status = 404` rows. This
	 * is the broader "how much stuff lives under the in-scope domains"
	 * number, with no MIME filter. Always `>= internalPages`.
	 */
	internalContents: number;
	/**
	 * Number of external **content rows** (every `isExternal = 1` page
	 * in the archive, any MIME, excluding `status = 404` rows). This is
	 * the "how many distinct outbound links did we find" number. Always
	 * `>= externalPages`.
	 */
	externalContents: number;
	/**
	 * Distribution of HTTP status codes across all pages. 404s are counted
	 * here (and only here — every total above excludes them), split into two
	 * rows by provenance: the plain `status === 404` row counts fix-target
	 * 404s, and a trailing {@link StatusCount.inventorySeed} row counts
	 * `source = 'inventory-seed'` input mistakes.
	 */
	statusDistribution: StatusCount[];
	/**
	 * Metadata fulfillment rates for internal pages. The denominator
	 * excludes `status = 404 AND source = 'inventory-seed'` rows (input
	 * mistakes — no such page should exist, so its missing metadata is not
	 * a quality signal) but KEEPS every other 404 (a fix-target broken page
	 * still owes its metadata) — deliberately asymmetric with the count
	 * fields above, which exclude all 404s as "not real pages".
	 */
	metadataFulfillment: MetadataFulfillment;
	/**
	 * Distribution of {@link ContentTypeCategory} across all in-scope rows
	 * (HTML pages plus known non-HTML targets such as PDFs), excluding
	 * `status = 404` rows the same way the count fields above do. Sorted by
	 * total count descending so the dominant types lead the chart.
	 */
	contentTypeDistribution: ContentTypeCount[];
	/**
	 * Distribution of detected technologies across the whole archive
	 * (`page_technologies`, one row per technology, live `GROUP BY`
	 * — see `getTechnologyInventory` for the fuller per-technology
	 * category/confidence inventory). Sorted by page count descending.
	 */
	technologyDistribution: TechnologyCount[];
	/**
	 * Count of currently-failed (`status = -1`) pages whose latest recorded
	 * error falls inside a recorded `network_outages` window — i.e. failures
	 * attributable to the crawl operator's own network rather than the
	 * target site, even though the message may classify into a normally
	 * "permanent" {@link ErrorKind} like `dns`. Always `<=` the `status ===
	 * -1` row's `count`. Zero on an archive with no recorded outages, so
	 * this field is meaningless-but-harmless (always 0) for every archive
	 * predating this feature. The viewer surfaces this as "N failures may
	 * clear after `crawl --retry-failed`".
	 */
	networkOutageAffectedFailures: number;
	/**
	 * Total `page_console_logs` occurrence counts (not distinct-message
	 * counts — the same message logged on 500 pages contributes 500, not 1)
	 * of `pageerror` / `error` / `warn` console log entries across the whole
	 * archive (issue #228). `log` / `debug` / `info` / other types are
	 * captured but not surfaced here — the viewer treats those as noise for
	 * a dashboard-level badge, though they remain queryable via
	 * `listConsoleLogs`. Always all-zero on an archive that predates this
	 * feature or has never been re-opened by a writer since (the tables are
	 * absent, not merely empty).
	 */
	consoleLogCounts: { pageerror: number; error: number; warn: number };
}

/**
 * A count of pages grouped by HTTP status code.
 */
export interface StatusCount {
	/** HTTP status code (e.g. 200, 301, 404). */
	status: number | null;
	/** Number of pages with this status code. */
	count: number;
	/**
	 * Present (and always `true`) only on the extra `status === 404` row that
	 * counts `source = 'inventory-seed'` rows — URLs that came straight from a
	 * `crawl --inventory` list and turned out not to exist, i.e. input
	 * mistakes rather than pages the site ever linked to. The plain
	 * `status === 404` row counts every OTHER 404 (fix-target broken pages).
	 * The two rows never merge; this one is ordered after every regular
	 * status row (but before the `status === null` row, when present) so the
	 * histogram reads "real statuses first, input noise last".
	 */
	inventorySeed?: true;
	/**
	 * Per-cause breakdown of the `status === -1` bucket, classified by
	 * {@link import('@nitpicker/archive/error-kind/classify-error-kind').classifyErrorKind} on the underlying message.
	 *
	 * Present only on the `status === -1` row (the hard-failure sentinel). The
	 * sum of `errorKindBreakdown[*].count` is always equal to the parent
	 * `count` — pages whose message cannot be resolved fall into the
	 * `'unknown'` bucket so the totals stay reconciled.
	 */
	errorKindBreakdown?: ErrorKindCount[];
}

/**
 * Who is responsible for a hard failure: the target site (`'site'`, the
 * default — the message's classified {@link ErrorKind} stands as-is) or the
 * crawl operator's own network (`'network'` — the message's timestamp fell
 * inside a recorded `network_outages` window, so a normally-permanent kind
 * like `dns` is actually a symptom of the operator's connectivity, not the
 * target site being gone). This axis is orthogonal to {@link ErrorKind}:
 * a `dns` failure can be `'site'` (the domain really doesn't resolve) or
 * `'network'` (the crawler's own resolver was down when this URL was
 * attempted) — the message alone cannot distinguish them, only the
 * timestamp-vs-outage-window check can.
 */
export type FailureAttribution = 'site' | 'network';

/**
 * One sub-row of {@link StatusCount.errorKindBreakdown} — count of hard-failed
 * pages whose underlying message classifies as this {@link ErrorKind} AND
 * share the same {@link FailureAttribution}. The same `kind` can appear
 * twice (once per attribution) when an archive has both site-caused and
 * outage-caused failures of that kind.
 */
export interface ErrorKindCount {
	/** Classified cause (e.g. `'dns'`, `'timeout'`, `'unknown'`). */
	kind: ErrorKind;
	/** Number of pages classified into this cause and attribution. */
	count: number;
	/** See {@link FailureAttribution}. */
	attribution: FailureAttribution;
}

/**
 * Metadata fulfillment rates as ratios (0.0–1.0).
 */
export interface MetadataFulfillment {
	/** Ratio of pages with a title set. */
	title: number;
	/** Ratio of pages with a description set. */
	description: number;
	/** Ratio of pages with keywords set. */
	keywords: number;
	/** Ratio of pages with og:title set. */
	ogTitle: number;
	/** Ratio of pages with og:description set. */
	ogDescription: number;
	/** Ratio of pages with og:image set. */
	ogImage: number;
}

/** Sort direction for paginated list queries. */
export type SortOrder = 'asc' | 'desc';

/**
 * Filter and pagination options for listing pages.
 */
export interface ListPagesOptions {
	/** Filter by HTTP status code. */
	status?: number;
	/** Filter by minimum status code (inclusive). */
	statusMin?: number;
	/** Filter by maximum status code (inclusive). */
	statusMax?: number;
	/** Filter by external (true) or internal (false) pages. */
	isExternal?: boolean;
	/** Filter by document language. */
	lang?: string;
	/**
	 * Restrict results to a single {@link ContentTypeCategory}. When set, the
	 * default HTML-or-null base restriction is RELAXED — passing `'pdf'` shows
	 * the PDFs that are normally hidden from the Pages view. Omit to keep the
	 * default (HTML + not-yet-classified rows).
	 */
	contentTypeCategory?: ContentTypeCategory;
	/** Filter to pages missing title metadata. */
	missingTitle?: boolean;
	/** Filter to pages missing description metadata. */
	missingDescription?: boolean;
	/** Filter to pages with noindex set. */
	noindex?: boolean;
	/** Filter by Content-Security-Policy header presence. */
	hasCSP?: boolean;
	/** Filter by X-Frame-Options header presence. */
	hasXFrameOptions?: boolean;
	/** Filter by X-Content-Type-Options header presence. */
	hasXContentTypeOptions?: boolean;
	/** Filter by Strict-Transport-Security header presence. */
	hasHSTS?: boolean;
	/**
	 * Filter to pages whose URL shape was captured by `--dedupe-cap` as a
	 * same-cluster crawl trap (see `dedupe_cap_events`). On an archive that
	 * predates this feature (no `content_items.dedupe_cap_event_id` column),
	 * `true` deterministically matches zero rows rather than throwing — the
	 * feature is opt-in, so a missing column means "nothing was ever
	 * marked," not an error. See `hasDedupeCapEventIdColumn`.
	 */
	isDedupeCapped?: boolean;
	/**
	 * Filter to pages captured by one specific `dedupe_cap_events` row (its
	 * `id`), rather than any capped shape — the landing filter for the
	 * viewer's Crawl Suppression view's "N pages captured" link. Same
	 * missing-column degrade as {@link ListPagesOptions.isDedupeCapped}: an
	 * archive predating this feature deterministically matches zero rows.
	 */
	dedupeCapEventId?: number;
	/**
	 * Filter to pages where the desktop OR mobile `<img>` element scan (see
	 * `@d-zero/beholder`'s `IMAGE_SCAN_CODE`) matched one of these outcomes —
	 * a page's two viewports can differ, so this is an OR across both
	 * `page_meta.image_scan_desktop` / `image_scan_mobile` columns, not a
	 * per-viewport filter. Omit for no filter.
	 */
	imageScan?: ImageScanOutcome | readonly ImageScanOutcome[];
	/** URL pattern to search (SQL LIKE pattern). */
	urlPattern?: string;
	/**
	 * Directory to filter by: its own page and everything beneath it, with
	 * `/` as the boundary (`/blog` matches `/blog` and `/blog/post`, not
	 * `/blogging` or `/en/blog/`). A pathname matches on every host; a full
	 * URL (`https://example.com/blog`) also requires the host.
	 */
	directory?: string;
	/**
	 * Filter by exact DOM-structure template classification group key.
	 * Also supported by {@link ListViewerPagesOptions}'s read-model fast
	 * path via a `page_id`-PK join to `page_templates` — see
	 * `applyViewerPagesFilters`.
	 */
	templateKey?: string;
	/**
	 * Restrict to pages where this technology was detected
	 * (`page_technologies.technology`). Also supported by
	 * {@link ListViewerPagesOptions}'s read-model fast path via a
	 * `page_id IN (subquery)` — see `applyViewerPagesFilters`.
	 */
	technology?: string;
	/** Field to sort results by. */
	sortBy?:
		| 'url'
		| 'status'
		| 'title'
		| 'contentType'
		| 'isExternal'
		| 'lang'
		| 'description'
		| 'keywords'
		| 'noindex'
		| 'nofollow'
		| 'noarchive'
		| 'canonical'
		| 'twitterCard'
		| 'ogSiteName'
		| 'ogUrl'
		| 'ogTitle'
		| 'ogDescription'
		| 'ogType'
		| 'ogImage'
		| 'ogImageAlt'
		| 'ogLocale'
		| 'ogArticlePublishedTime'
		| 'twitterSite'
		| 'twitterCreator'
		| 'twitterImage'
		| 'charset'
		| 'themeColor'
		| 'manifest'
		| 'robotsRaw'
		| 'tagCount'
		| 'tagsProvidersCsv'
		| 'jsonldCount'
		| 'hasCSP'
		| 'hasXFrameOptions'
		| 'hasXContentTypeOptions'
		| 'hasHSTS'
		| 'mainContentNodeName'
		| 'mainContentId'
		| 'mainContentRole'
		| 'mainContentSelector'
		| 'mainContentWordCount'
		| 'mainContentBodyWordCount'
		| 'mainContentHeadingCount'
		| 'mainContentImageCount'
		| 'mainContentTableCount'
		| 'mainContentButtonCount'
		| 'mainContentIframeCount'
		| 'mainContentVideoCount'
		| 'mainContentAudioCount'
		| 'mainContentCanvasCount'
		| 'mainContentCustomElementCount'
		| 'scrollHeightDesktop'
		| 'scrollHeightMobile'
		| 'consoleErrorCount';
	/** Sort direction. */
	sortOrder?: SortOrder;
	/** Maximum number of results to return. Defaults to 100. */
	limit?: number;
	/** Number of results to skip. Defaults to 0. */
	offset?: number;
	/**
	 * Called with human-readable status lines while `sortBy: 'url'` (the
	 * default) lazily builds the URL natural-sort TEMP table on a
	 * cold connection (issue #294) — see `ensureUrlSortTempTable`. Omit
	 * for silent (the default; e.g. when the read model already covers
	 * URL order and this never runs).
	 */
	onSortProgress?: (message: string) => void;
}

/**
 * Raw row shape projected by `listPages` / `listPagesByTechnology` /
 * `listPagesByJsonLdType` — the SQL columns each query selects from the
 * `pages` table. Kept here so all three callers project the same superset
 * and feed it to `mapPageRowToListItem`.
 */
export interface PageListRow {
	url: string;
	title: string | null;
	status: number | null;
	contentType: string | null;
	isExternal: 0 | 1;
	description: string | null;
	keywords: string | null;
	lang: string | null;
	charset: string | null;
	themeColor: string | null;
	manifest: string | null;
	robots_raw: string | null;
	robots_noindex: number | null;
	robots_nofollow: number | null;
	robots_noarchive: number | null;
	canonical: string | null;
	og_type: string | null;
	og_title: string | null;
	og_site_name: string | null;
	og_description: string | null;
	og_url: string | null;
	og_image: string | null;
	og_image_alt: string | null;
	og_locale: string | null;
	og_article_published_time: string | null;
	twitter_card: string | null;
	twitter_site: string | null;
	twitter_creator: string | null;
	twitter_image: string | null;
	tag_count: number | null;
	jsonld_count: number | null;
	tags_providers_csv: string | null;
	main_content_node_name: string | null;
	main_content_id: string | null;
	main_content_role: string | null;
	main_content_selector: string | null;
	main_content_class_list: string | null;
	main_content_word_count: number | null;
	main_content_body_word_count: number | null;
	main_content_heading_count: number | null;
	main_content_image_count: number | null;
	main_content_table_count: number | null;
	main_content_button_count: number | null;
	main_content_iframe_count: number | null;
	main_content_video_count: number | null;
	main_content_audio_count: number | null;
	main_content_canvas_count: number | null;
	main_content_custom_element_count: number | null;
	scroll_height_desktop: number | null;
	scroll_height_mobile: number | null;
	image_scan_desktop: number | null;
	image_scan_mobile: number | null;
	console_error_count: number | null;
	firstCrawledAt: number | null;
	lastCrawledAt: number | null;
	hasCSP: 0 | 1;
	hasXFrameOptions: 0 | 1;
	hasXContentTypeOptions: 0 | 1;
	hasHSTS: 0 | 1;
	templateKey: string | null;
	/** `page_template_labels.section` via the `ptl` join, or `null` (no label stored / site-wide label / no join). */
	templateLabelSection: string | null;
	/** `page_template_labels.ordinal` via the `ptl` join, or `null` when no label is stored or the join is absent. */
	templateLabelOrdinal: number | null;
	isDedupeCapped: 0 | 1;
	/**
	 * `viewer_pages.display_title` — `undefined` on the three live-only
	 * paths (`listPages`/`listPagesByTechnology`/`listPagesByJsonLdType`),
	 * which never join `viewer_pages` (see `PageListItem.displayTitle`'s
	 * docs for why). Only `joinViewerPageIdsToListItems` selects it.
	 */
	displayTitle?: string | null;
	/** `viewer_pages.inbound_link_count` — same live-path caveat as {@link displayTitle}. */
	inboundLinkCount?: number | null;
	/** `viewer_pages.dir_index_inbound_link_count` — same live-path caveat as {@link displayTitle}. */
	dirIndexInboundLinkCount?: number | null;
	/** `viewer_pages.protocol` — same live-path caveat as {@link displayTitle}. */
	protocol?: string | null;
	/** `viewer_pages.hostname` — same live-path caveat as {@link displayTitle}. */
	hostname?: string | null;
	/** `viewer_pages.path1` — same live-path caveat as {@link displayTitle}. */
	path1?: string | null;
	/** `viewer_pages.path2` — same live-path caveat as {@link displayTitle}. */
	path2?: string | null;
	/** `viewer_pages.path3` — same live-path caveat as {@link displayTitle}. */
	path3?: string | null;
	/** `viewer_pages.path4` — same live-path caveat as {@link displayTitle}. */
	path4?: string | null;
	/** `viewer_pages.path5` — same live-path caveat as {@link displayTitle}. */
	path5?: string | null;
	/** `viewer_pages.path6` — same live-path caveat as {@link displayTitle}. */
	path6?: string | null;
	/** `viewer_pages.path7` — same live-path caveat as {@link displayTitle}. */
	path7?: string | null;
	/** `viewer_pages.path8` — same live-path caveat as {@link displayTitle}. */
	path8?: string | null;
	/** `viewer_pages.path9` — same live-path caveat as {@link displayTitle}. */
	path9?: string | null;
	/** `viewer_pages.path10` — same live-path caveat as {@link displayTitle}. */
	path10?: string | null;
	/**
	 * `viewer_pages.is_redirect_source` — same live-path caveat as
	 * {@link displayTitle}: `listPages`/`listPagesByTechnology`/
	 * `listPagesByJsonLdType` never join `viewer_pages`, and separately
	 * always exclude `redirect_dest_id IS NOT NULL` rows outright anyway
	 * (unaffected by the schema-v33 `viewer_pages` change), so they would
	 * report `0`/`undefined` even if this were selected there.
	 */
	isRedirectSource?: 0 | 1;
	/**
	 * The redirect destination's URL, resolved once via `viewer_pages`'s
	 * `redirect_dest_url_ref_id` -> `viewer_url_refs` — same live-path
	 * caveat as {@link displayTitle}. `null`/`undefined` when
	 * {@link isRedirectSource} is falsy.
	 */
	redirectDestUrl?: string | null;
}

/**
 * A page list entry with core metadata derived from beholder 3.0.0 nested Meta.
 *
 * `meta_extras` (the JSON catch-all) is deliberately excluded so list views
 * (viewer pages grid, MCP `list_pages`, Sheets) stay token-bounded. Fetch
 * the full detail via `getPageDetail(url)` when extras are needed.
 */
export interface PageListItem {
	/** The page URL. */
	url: string;
	/** The page title. */
	title: string | null;
	/** HTTP status code. */
	status: number | null;
	/** Content type. */
	contentType: string | null;
	/** Whether the page is external. */
	isExternal: boolean;
	/** Whether the page has a description. */
	hasDescription: boolean;
	/** Whether the page has og:title. */
	hasOgTitle: boolean;
	/** Whether the robots:noindex directive is set. */
	noindex: boolean;
	/** Meta description. */
	description: string | null;
	/** Meta keywords. */
	keywords: string | null;
	/** Language attribute. */
	lang: string | null;
	/** Whether the robots:nofollow directive is set. */
	nofollow: boolean;
	/** Whether the robots:noarchive directive is set. */
	noarchive: boolean;
	/** Raw `<meta name="robots">` content. */
	robotsRaw: string | null;
	/** Absolutised canonical URL. */
	canonical: string | null;
	/** OG type. */
	ogType: string | null;
	/** OG title. */
	ogTitle: string | null;
	/** OG site name. */
	ogSiteName: string | null;
	/** OG description. */
	ogDescription: string | null;
	/** Absolutised OG URL. */
	ogUrl: string | null;
	/** Absolutised OG image URL. */
	ogImage: string | null;
	/** og:image:alt. */
	ogImageAlt: string | null;
	/** og:locale. */
	ogLocale: string | null;
	/** og:article:published_time. */
	ogArticlePublishedTime: string | null;
	/** Twitter card type. */
	twitterCard: string | null;
	/** twitter:site. */
	twitterSite: string | null;
	/** twitter:creator. */
	twitterCreator: string | null;
	/** Absolutised twitter:image. */
	twitterImage: string | null;
	/** `<meta charset>`. */
	charset: string | null;
	/** Primary theme color. */
	themeColor: string | null;
	/** Absolutised `<link rel="manifest">`. */
	manifest: string | null;
	/** Wappalyzer tag entry count (denormalised). */
	tagCount: number | null;
	/** JSON-LD + SpeculationRules count (denormalised). */
	jsonldCount: number | null;
	/** CSV of Wappalyzer providers (denormalised). */
	tagsProvidersCsv: string | null;
	/** Detected main-content element's `nodeName` (e.g. `'MAIN'`), or null. */
	mainContentNodeName: string | null;
	/** Detected main-content element's `id`, or null. */
	mainContentId: string | null;
	/** Detected main-content element's `role` attribute, or null. */
	mainContentRole: string | null;
	/** Diagnostic tag+id+class selector for the detected element, or null. */
	mainContentSelector: string | null;
	/** Detected main-content element's CSS classes, or null. */
	mainContentClassList: string[] | null;
	/** Character count of the main region's text content (denormalised). */
	mainContentWordCount: number | null;
	/** Character count of `document.body`'s text content (denormalised). */
	mainContentBodyWordCount: number | null;
	/** Number of headings within the main region (denormalised). */
	mainContentHeadingCount: number | null;
	/** Number of images within the main region (denormalised). */
	mainContentImageCount: number | null;
	/** Number of tables within the main region (denormalised). */
	mainContentTableCount: number | null;
	/** Number of button-like elements within the main region (denormalised). */
	mainContentButtonCount: number | null;
	/** Number of iframes within the main region (denormalised). */
	mainContentIframeCount: number | null;
	/** Number of videos within the main region (denormalised). */
	mainContentVideoCount: number | null;
	/** Number of audios within the main region (denormalised). */
	mainContentAudioCount: number | null;
	/** Number of canvases within the main region (denormalised). */
	mainContentCanvasCount: number | null;
	/** Number of Web Components (custom elements) within the main region (denormalised). */
	mainContentCustomElementCount: number | null;
	/** `document.body.scrollHeight` at the desktop-compact preset (denormalised). */
	scrollHeightDesktop: number | null;
	/** `document.body.scrollHeight` at the mobile-small preset (denormalised). */
	scrollHeightMobile: number | null;
	/** `<img>` element scan outcome at the desktop-compact preset (denormalised), or `null` when not attempted. */
	imageScanDesktop: ImageScanOutcome | null;
	/** `<img>` element scan outcome at the mobile-small preset (denormalised), or `null` when not attempted. */
	imageScanMobile: ImageScanOutcome | null;
	/**
	 * Count of `pageerror`+`error` console log occurrences on this page
	 * (denormalised, issue #228), or `null` on a page that predates the
	 * feature / has never been re-scraped since.
	 */
	consoleErrorCount: number | null;
	/** First-discovery UNIX ms (within-archive). */
	firstCrawledAt: number | null;
	/** Most-recent-success UNIX ms (within-archive). */
	lastCrawledAt: number | null;
	/** Whether Content-Security-Policy header is present. */
	hasCSP: boolean;
	/** Whether X-Frame-Options header is present. */
	hasXFrameOptions: boolean;
	/** Whether X-Content-Type-Options header is present. */
	hasXContentTypeOptions: boolean;
	/** Whether Strict-Transport-Security header is present. */
	hasHSTS: boolean;
	/** DOM-structure template group key from template classification, or null if never classified. */
	templateKey: string | null;
	/**
	 * The human-facing label of `templateKey`'s cluster (`events template A`),
	 * or `null` when the page is unclassified or the archive was classified
	 * before labels were stored — classifying the archive again (`viewer-build`) assigns them.
	 */
	templateLabel: TemplateLabel | null;
	/** Whether this page's URL shape matches a `--dedupe-cap` trap captured by any `dedupe_cap_events` row. */
	isDedupeCapped: boolean;
	/**
	 * The page's title with its directory index page's title prefix
	 * stripped (see `computeDisplayTitleByPageId`'s docs) — a
	 * read-model-only computed value with no write-model source, unlike
	 * every other field above. `null` when the read model has not computed
	 * it: either the source `title` was itself `null`, or this came from
	 * one of the three live-only paths (`listPages`/`listPagesByTechnology`/
	 * `listPagesByJsonLdType`), which never join `viewer_pages` — mixing a
	 * read-model dependency into those would make this data vanish exactly
	 * where those paths exist to keep working (stub mode, an unbuilt read
	 * model). Only `listViewerPages`/`listDirectoryPages` (via
	 * `joinViewerPageIdsToListItems`) populate this.
	 */
	displayTitle: string | null;
	/**
	 * Distinct-referrer count from `viewer_anchor_facts`
	 * (`viewer_pages.inbound_link_count`) — same read-model-only caveat as
	 * {@link displayTitle}. `null` on the three live-only paths; otherwise
	 * always a number (`0` for a page with no inbound links).
	 */
	inboundLinkCount: number | null;
	/**
	 * For a directory-index page, the combined `inboundLinkCount` of every
	 * index page sharing its directory (`viewer_pages.dir_index_inbound_link_count`,
	 * see `computeDirIndexInboundLinkCountByPageId`'s docs) — same
	 * read-model-only caveat as {@link displayTitle}. `null` for a
	 * non-index page, or on the three live-only paths.
	 */
	dirIndexInboundLinkCount: number | null;
	/**
	 * The URL's scheme, e.g. `"https:"` (`viewer_pages.protocol`) — same
	 * read-model-only caveat as {@link displayTitle}. `null` when the read
	 * model has not computed it (live-only paths), or when `url` failed to
	 * parse at build time.
	 */
	protocol: string | null;
	/** The URL's host name (`viewer_pages.hostname`) — same caveat as {@link protocol}. */
	hostname: string | null;
	/**
	 * The URL's first path segment (including a leading `/`), with the
	 * query string appended to whichever segment is last
	 * (`viewer_pages.path1`) — same caveat as {@link protocol}. `null` when
	 * the URL has no segment at this depth.
	 */
	path1: string | null;
	/** See {@link path1}. */
	path2: string | null;
	/** See {@link path1}. */
	path3: string | null;
	/** See {@link path1}. */
	path4: string | null;
	/** See {@link path1}. */
	path5: string | null;
	/** See {@link path1}. */
	path6: string | null;
	/** See {@link path1}. */
	path7: string | null;
	/** See {@link path1}. */
	path8: string | null;
	/** See {@link path1}. */
	path9: string | null;
	/** See {@link path1}. */
	path10: string | null;
	/**
	 * Whether this row is a redirect source pointing at
	 * {@link redirectDestUrl} instead of hosting its own content — see
	 * `viewer_pages.is_redirect_source`'s DDL comment. Every other field on
	 * such a row (title, description, main-content/scroll metrics, header
	 * presence, etc.) is `null`/`false`/`0` rather than whatever the page
	 * happened to look like before it became a redirect source. Always
	 * `false` on `listPages`/`listPagesByTechnology`/`listPagesByJsonLdType`,
	 * which exclude redirect-source rows outright.
	 */
	isRedirectSource: boolean;
	/**
	 * The redirect destination's URL when {@link isRedirectSource} is
	 * `true`, otherwise `null`.
	 */
	redirectDestUrl: string | null;
}

/**
 * Paginated result wrapper for page lists.
 */
export interface PaginatedPageList {
	/** The page list items. */
	items: PageListItem[];
	/** Total number of matching pages (before pagination). */
	total: number;
	/** Current offset. */
	offset: number;
	/** Current limit. */
	limit: number;
	/** Dynamic enum candidates for table filters, computed from all page rows. */
	facets?: PageListFacets;
}

/** Dynamic enum candidates for Pages table filters. */
export interface PageListFacets {
	/** Distinct HTTP statuses present in the page-list universe. */
	statuses: number[];
	/** Distinct language values present in the page-list universe. */
	langs: string[];
	/** Distinct internal/external flags present in the page-list universe. */
	types: boolean[];
	/**
	 * Distinct template classification group keys present in the
	 * page-list universe. Empty when the archive has never been classified
	 * (or `page_templates` doesn't exist yet — see `hasPageTemplatesTable`).
	 */
	templateKeys: string[];
	/**
	 * The stored label of each key in `templateKeys` that has one, so a
	 * filter UI can show "events template A" instead of the opaque key. A key
	 * missing here has no stored label (see {@link PageListItem.templateLabel}).
	 */
	templateLabelsByKey: Record<string, TemplateLabel>;
}

/**
 * Filter and pagination options for {@link listViewerPages} — the
 * `viewer_pages` read-model-backed counterpart of {@link ListPagesOptions}.
 *
 * Deliberately narrower than {@link ListPagesOptions}: `urlPattern`
 * (substring LIKE) is excluded — a `%pattern%` predicate can't seek an
 * index, so it cannot be part of the fast path's 100ms contract. Callers
 * that need it fall back to `listPages` instead. `source` is new (not on
 * {@link ListPagesOptions}, which has no equivalent contract to preserve).
 * `directory` IS supported here, unlike `urlPattern` — it is a prefix match
 * against the indexed `path_sort_key` column (a range scan, not a LIKE
 * scan), so it stays within the fast path's contract. `templateKey` IS also
 * included despite not being a `viewer_pages` column: it resolves via a
 * `page_id`-PK join to `page_templates`, not a wide-table scan, so it
 * doesn't need the LIKE/header-presence exclusion's rationale either.
 */
export interface ListViewerPagesOptions {
	/** Filter by external (true) or internal (false) pages, or both (OR — equivalent to no filter). */
	isExternal?: boolean | boolean[];
	/**
	 * Restrict results to one or more {@link ContentTypeCategory} values (OR
	 * across an array). Omit to keep the default (`'html'` + `'unknown'` —
	 * the pre-classified equivalent of `listPages`'s HTML-or-null base
	 * restriction).
	 */
	contentTypeCategory?: ContentTypeCategory | ContentTypeCategory[];
	/** Filter by exact HTTP status code, or any of several (OR). */
	status?: number | number[];
	/** Filter by minimum HTTP status code (inclusive). */
	statusMin?: number;
	/** Filter by maximum HTTP status code (inclusive). */
	statusMax?: number;
	/** Filter to pages missing (true) or having (false) title metadata, or both (OR — equivalent to no filter). */
	missingTitle?: boolean | boolean[];
	/** Filter to pages missing description metadata. */
	missingDescription?: boolean;
	/** Filter to pages with noindex set. */
	noindex?: boolean;
	/** Filter by exact `<html lang>` value, or any of several (OR — e.g. `['ja', 'en']`). */
	lang?: string | string[];
	/** Filter by Content-Security-Policy header presence, or both (OR — equivalent to no filter). See `viewer_pages.has_csp`'s DDL comment. */
	hasCSP?: boolean | boolean[];
	/** Filter by X-Frame-Options header presence, or both (OR — equivalent to no filter). */
	hasXFrameOptions?: boolean | boolean[];
	/** Filter by X-Content-Type-Options header presence, or both (OR — equivalent to no filter). */
	hasXContentTypeOptions?: boolean | boolean[];
	/** Filter by Strict-Transport-Security header presence, or both (OR — equivalent to no filter). */
	hasHSTS?: boolean | boolean[];
	/**
	 * Filter to pages matching a `--dedupe-cap`-captured URL shape, or both
	 * (OR — equivalent to no filter). Backed by `viewer_pages.is_dedupe_capped`
	 * (always present — the read model schema bump backfills it to `0` on
	 * archives that never used `--dedupe-cap`), so unlike {@link ListPagesOptions.isDedupeCapped}
	 * this never needs a missing-column fallback.
	 */
	isDedupeCapped?: boolean | boolean[];
	/**
	 * Filter to pages captured by one specific `dedupe_cap_events` row (its
	 * `id`). Backed by `viewer_pages.dedupe_cap_event_id` (always present —
	 * the read model schema bump backfills it to `null` on archives that
	 * never used `--dedupe-cap`), so unlike {@link ListPagesOptions.dedupeCapEventId}
	 * this never needs a missing-column fallback. Single-value only (not
	 * OR'able like the other filters here) — it targets one specific event
	 * as a link destination, not a facet.
	 */
	dedupeCapEventId?: number;
	/**
	 * Filter to pages where the desktop OR mobile `<img>` element scan
	 * matched one of these outcomes, or any of several (OR). Backed by
	 * `viewer_pages.image_scan_desktop` / `image_scan_mobile` (nullable —
	 * `null` on an archive predating this feature, or a page whose scan was
	 * never attempted).
	 */
	imageScan?: ImageScanOutcome | ImageScanOutcome[];
	/**
	 * Filter to redirect-source rows (true), non-redirect-source rows
	 * (false), or both (OR — equivalent to no filter). Backed by
	 * `viewer_pages.is_redirect_source` — see that column's DDL comment for
	 * what a redirect-source row is and why every audit-signal column on it
	 * is zeroed/nulled out.
	 */
	isRedirectSource?: boolean | boolean[];
	/** Filter by provenance — see {@link PageSource}. */
	source?: PageSource;
	/**
	 * Filter by exact DOM-structure template classification group key,
	 * or any of several (OR). This IS supported by the fast path:
	 * `page_templates` is joined by `page_id` (its PK), never the wide
	 * `pages` table — see `applyViewerPagesFilters`.
	 */
	templateKey?: string | string[];
	/**
	 * Filter to pages where this technology was detected, or any of several
	 * (OR). Supported by the fast path the same way `templateKey` is:
	 * `page_technologies` is a narrow adjunct table keyed by `pageId`, reached
	 * through a `page_id IN (subquery)` rather than a wide-table scan, so it
	 * needs no `viewer_pages` column and no schema bump.
	 */
	technology?: string | string[];
	/**
	 * Directory path prefix to filter by (e.g. `/blog/2024/`) — matches this
	 * directory and its entire subtree, not just direct children. A trailing
	 * `/` is added if missing, so `/blog` cannot accidentally prefix-match an
	 * unrelated sibling like `/blog2/`. Implemented as a `path_sort_key` range
	 * scan bounded by a maximal Unicode sentinel appended to the directory
	 * (`>= dir AND < dir` + sentinel), not a LIKE — see this interface's doc
	 * for why that keeps it inside the fast path's contract. Always
	 * host-agnostic: a multi-root archive with the same path under two
	 * different hosts is not disambiguated. Narrower than `listPages`'s
	 * `directory`, which also matches the directory's own page (`/blog`) and
	 * accepts a full URL to scope by host.
	 */
	directory?: string;
	/**
	 * SQL LIKE pattern to match page URLs against (e.g. `%blog%`).
	 *
	 * Matches any page's own URL (`viewer_pages.url`, a plain LIKE scan of
	 * the narrow read-model table — a substring LIKE can't seek an index
	 * anyway, so no index is even attempted), OR any URL that resolves to a
	 * different* row via an HTTP redirect (`content_items.redirect_dest_id`)
	 * or a URL-normalization alias (`content_items.alias_of_id`). The
	 * equivalence arms replicate `listPages`'s own `urlPattern` contract:
	 * searching an alias-member URL must still surface the representative
	 * row it was folded into (`viewer_pages` excludes `alias_of_id IS NOT
	 * NULL` rows unconditionally, so the LIKE against it alone would miss
	 * those). A redirect-source URL now matches twice on purpose — its own
	 * row (direct LIKE, `is_redirect_source: 1`) AND its destination's row
	 * (the redirect arm) — both are real listable rows since the
	 * `viewer_pages` schema-v33 change admits redirect sources; they carry
	 * distinct `page_id`s, so this is two results, not a duplicate. Two
	 * `UNION ALL`'d `IN` subqueries against `content_items`+`url_refs`, the
	 * same narrow-adjunct-table reach-through precedent `templateKey`'s
	 * `page_templates` subquery set.
	 */
	urlPattern?: string;
	/** Field to sort results by. Defaults to `'url'`. */
	sortBy?:
		| 'url'
		| 'status'
		| 'title'
		| 'mainContentWordCount'
		| 'mainContentBodyWordCount'
		| 'mainContentHeadingCount'
		| 'mainContentImageCount'
		| 'mainContentTableCount'
		| 'mainContentButtonCount'
		| 'mainContentIframeCount'
		| 'mainContentVideoCount'
		| 'mainContentAudioCount'
		| 'mainContentCanvasCount'
		| 'mainContentCustomElementCount'
		| 'scrollHeightDesktop'
		| 'scrollHeightMobile'
		| 'consoleErrorCount';
	/** Sort direction. Defaults to `'asc'`. */
	sortOrder?: 'asc' | 'desc';
	/** Maximum number of results to return. Defaults to 100. */
	limit?: number;
	/**
	 * Opaque keyset cursor from a previous {@link CursorPaginatedPageList}'s
	 * `nextCursor`/`prevCursor`. Mutually exclusive with `offset` — when both
	 * are supplied, `cursor` wins. Omit for the first page.
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward — used by "scroll up" / "previous page"). Ignored
	 * when `cursor` is omitted.
	 */
	direction?: 'next' | 'prev';
	/**
	 * Row offset for page-number jumps (MPA pagination). Mutually exclusive
	 * with `cursor`. `offset = 0` (or omitted, with no `cursor`) is the fast
	 * "initial query" path; `offset > 0` runs a direct `OFFSET` read against
	 * the narrow `viewer_pages` index rather than the wide `pages` table.
	 */
	offset?: number;
}

/**
 * Paginated result wrapper for {@link listViewerPages} — {@link PaginatedPageList}
 * plus keyset cursors for virtual-scroll continuation.
 */
export interface CursorPaginatedPageList extends PaginatedPageList {
	/**
	 * Opaque cursor to fetch the next page in the current sort order, or
	 * `null` when this is the last page.
	 */
	nextCursor: string | null;
	/**
	 * Opaque cursor to fetch the previous page in the current sort order, or
	 * `null` when this is already the first page.
	 */
	prevCursor: string | null;
}

/**
 * Detailed information about a single page.
 *
 * Includes the full flat meta column set, the `metaExtras` JSON catch-all,
 * and lightweight summaries of `page_jsonld` / `page_technologies`. The raw
 * JSON-LD payload and per-signal evidence are fetched via the dedicated
 * endpoints (`getPageJsonLd(url)` / `getPageTechnologies(url)`) so the
 * page-detail response stays token-bounded for MCP / LLM consumers.
 */
export interface PageDetail {
	/** The page URL. */
	url: string;
	/** HTTP status code. */
	status: number | null;
	/** HTTP status text. */
	statusText: string | null;
	/** Content type. */
	contentType: string | null;
	/** Content length in bytes. */
	contentLength: number | null;
	/** Whether the page is external. */
	isExternal: boolean;
	/**
	 * Whether the crawler skipped this URL (robots.txt / `excludeUrls` /
	 * `excludeKeywords`) instead of fetching it. When `true`, the metadata
	 * fields above are unpopulated — {@link PageDetail.skipReason} is the
	 * only field describing this row.
	 */
	isSkipped: boolean;
	/** Why the crawler skipped this URL, or `null` if it was not skipped. */
	skipReason: string | null;

	/**
	 * Whether this URL's shape was captured by `--dedupe-cap` as a
	 * same-cluster crawl trap. Unlike {@link PageDetail.isSkipped}, a
	 * dedupe-capped page WAS fetched — this only means its URL shape was
	 * later recomputed to match a `dedupe_cap_events` row (see
	 * `backfillDedupeCapEventId`), which can include pages crawled before
	 * the cap fired (see `DedupeCapTracker`). `false` on an archive that
	 * predates this feature (no `content_items.dedupe_cap_event_id` column).
	 */
	isDedupeCapped: boolean;
	/**
	 * The `--dedupe-cap` shape key that captured this page, or `null` when
	 * {@link PageDetail.isDedupeCapped} is `false`.
	 */
	dedupeCapShapeKey: string | null;
	/**
	 * The `dedupe_cap_events.id` that captured this page, or `null` when
	 * {@link PageDetail.isDedupeCapped} is `false` — lets the viewer link
	 * back to that event's entry in the Crawl Suppression view
	 * (`/crawl-suppression#event-<id>`).
	 */
	dedupeCapEventId: number | null;

	/** The page title. */
	title: string | null;
	/** Meta description. */
	description: string | null;
	/** Meta keywords. */
	keywords: string | null;
	/** Language attribute. */
	lang: string | null;
	/** `dir` attribute. */
	dir: string | null;
	/** `<meta charset>`. */
	charset: string | null;
	/** Absolutised `<base href>`. */
	baseHref: string | null;
	/** Raw `<meta name="viewport">` content. */
	viewportRaw: string | null;
	/** Primary `<meta name="theme-color">`. */
	themeColor: string | null;
	/** `<meta name="application-name">`. */
	applicationName: string | null;
	/** `<meta name="author">`. */
	author: string | null;
	/** `<meta name="generator">`. */
	generator: string | null;
	/** `<meta name="publisher">`. */
	publisher: string | null;

	/** Raw `<meta name="robots">` content. */
	robotsRaw: string | null;
	/** Whether the robots:noindex directive is set. */
	noindex: boolean;
	/** Whether the robots:nofollow directive is set. */
	nofollow: boolean;
	/** Whether the robots:noarchive directive is set. */
	noarchive: boolean;
	/** Whether the robots:noimageindex directive is set. */
	noimageindex: boolean;
	/** `<meta name="googlebot">` content. */
	googlebot: string | null;

	/** Absolutised `<link rel="canonical">` href. */
	canonical: string | null;
	/** Absolutised `<link rel="amphtml">` href. */
	amphtml: string | null;
	/** Absolutised `<link rel="manifest">` href. */
	manifest: string | null;
	/** Absolutised `<link rel="icon">` href. */
	iconHref: string | null;
	/** Absolutised `<link rel="apple-touch-icon">` href. */
	appleTouchIconHref: string | null;

	/** og:type. */
	ogType: string | null;
	/** og:title. */
	ogTitle: string | null;
	/** Absolutised og:url. */
	ogUrl: string | null;
	/** og:site_name. */
	ogSiteName: string | null;
	/** og:description. */
	ogDescription: string | null;
	/** Absolutised og:image. */
	ogImage: string | null;
	/** og:image:alt. */
	ogImageAlt: string | null;
	/** og:image:width. */
	ogImageWidth: string | null;
	/** og:image:height. */
	ogImageHeight: string | null;
	/** og:locale. */
	ogLocale: string | null;
	/** og:article:published_time. */
	ogArticlePublishedTime: string | null;
	/** og:article:modified_time. */
	ogArticleModifiedTime: string | null;

	/** Twitter card type. */
	twitterCard: string | null;
	/** twitter:site. */
	twitterSite: string | null;
	/** twitter:creator. */
	twitterCreator: string | null;
	/** twitter:title. */
	twitterTitle: string | null;
	/** twitter:description. */
	twitterDescription: string | null;
	/** Absolutised twitter:image. */
	twitterImage: string | null;

	/** Facebook app id (`fb:app_id`). */
	fbAppId: string | null;
	/** Google site verification token. */
	verificationGoogle: string | null;
	/** `format-detection` telephone flag (true / false / null). */
	formatDetectionTelephone: boolean | null;

	/** First-discovery UNIX ms (within-archive). */
	firstCrawledAt: number | null;
	/** Most-recent-success UNIX ms (within-archive). */
	lastCrawledAt: number | null;

	/** Wappalyzer tag entry count (denormalised). */
	tagCount: number | null;
	/** JSON-LD + SpeculationRules count (denormalised). */
	jsonldCount: number | null;
	/** CSV of Wappalyzer providers (denormalised). */
	tagsProvidersCsv: string | null;

	/** Detected main-content element's `nodeName` (e.g. `'MAIN'`), or null. */
	mainContentNodeName: string | null;
	/** Detected main-content element's `id`, or null. */
	mainContentId: string | null;
	/** Detected main-content element's `role` attribute, or null. */
	mainContentRole: string | null;
	/** Diagnostic tag+id+class selector for the detected element, or null. */
	mainContentSelector: string | null;
	/** Detected main-content element's CSS classes, or null. */
	mainContentClassList: string[] | null;
	/** Character count of the main region's text content (denormalised). */
	mainContentWordCount: number | null;
	/** Character count of `document.body`'s text content (denormalised). */
	mainContentBodyWordCount: number | null;
	/** Number of headings within the main region (denormalised; full detail via `getPageMainContents`). */
	mainContentHeadingCount: number | null;
	/** Number of images within the main region (denormalised; full detail via `getPageMainContents`). */
	mainContentImageCount: number | null;
	/** Number of tables within the main region (denormalised; full detail via `getPageMainContents`). */
	mainContentTableCount: number | null;
	/** Number of button-like elements within the main region (denormalised; full detail via `getPageMainContents`). */
	mainContentButtonCount: number | null;
	/** Number of iframes within the main region (denormalised; full detail via `getPageMainContents`). */
	mainContentIframeCount: number | null;
	/** Number of videos within the main region (denormalised; full detail via `getPageMainContents`). */
	mainContentVideoCount: number | null;
	/** Number of audios within the main region (denormalised; full detail via `getPageMainContents`). */
	mainContentAudioCount: number | null;
	/** Number of canvases within the main region (denormalised; full detail via `getPageMainContents`). */
	mainContentCanvasCount: number | null;
	/** Number of Web Components (custom elements) within the main region (denormalised; full detail via `getPageMainContents`). */
	mainContentCustomElementCount: number | null;
	/** `document.body.scrollHeight` at the desktop-compact preset (denormalised). */
	scrollHeightDesktop: number | null;
	/** `document.body.scrollHeight` at the mobile-small preset (denormalised). */
	scrollHeightMobile: number | null;
	/** `<img>` element scan outcome at the desktop-compact preset (denormalised; full detail via `getPageMainContents`), or `null` when not attempted. */
	imageScanDesktop: ImageScanOutcome | null;
	/** `<img>` element scan outcome at the mobile-small preset (denormalised; full detail via `getPageMainContents`), or `null` when not attempted. */
	imageScanMobile: ImageScanOutcome | null;
	/** DOM-structure template group key from template classification, or null if never classified. */
	templateKey: string | null;
	/** The human-facing label of `templateKey`'s cluster — see {@link PageListItem.templateLabel}. */
	templateLabel: TemplateLabel | null;

	/** Parsed `meta_extras` JSON catch-all (nested sub-objects not flattened). */
	metaExtras: Record<string, unknown>;
	/** Summary of JSON-LD entries (count + types + parseErrorCount). */
	jsonLd: JsonLdSummaryDto;
	/** Confidence-combined technology roll-up, confidence descending. Fetch per-signal evidence via `getPageTechnologies`. */
	technologies: readonly PageTechnologySummaryDto[];

	/** Response headers as key-value pairs. */
	responseHeaders: Record<string, string>;
	/** Outgoing links from this page. */
	outboundLinks: OutboundLink[];
	// Inbound links are deliberately not embedded here: a page's referrer
	// count can reach the hundreds of thousands on large sites (unlike
	// outbound links, which are bounded by that one page's own anchors), so
	// they are read separately via `listInboundLinks`, a bounded,
	// cursor-paginated query (#235).
	/** URLs that redirect to this page. */
	redirectFrom: string[];
	/** URLs merged into this page via URL-normalization equivalence (`content_items.alias_of_id`). */
	aliasUrls: string[];
	/**
	 * Console messages / page errors captured on this page (issue #228),
	 * in capture order. Empty on an archive that predates the feature or
	 * has never been re-scraped since — see {@link import('./get-page-console-logs.js').getPageConsoleLogs}.
	 */
	consoleLogs: PageConsoleLogEntry[];
}

/**
 * DTO mirror of {@link import('@nitpicker/archive/meta/types').JsonLdSummary}.
 *
 * Re-declared in query types so the public DTO does not leak archive
 * internals; same shape so callers can pass it straight through.
 */
export interface JsonLdSummaryDto {
	/** Total entries across `ld+json` and `speculationrules`. */
	count: number;
	/** Unique `@type` values (sorted). `'(unknown)'` denotes entries without a `@type`. */
	types: readonly string[];
	/** Number of entries that failed to parse. */
	parseErrorCount: number;
}

/**
 * DTO mirror of the confidence-combined technology roll-up returned by
 * `getPageDetail` — a lightweight per-technology summary (no `signals`
 * evidence array; fetch the full drill-down via `getPageTechnologies`).
 */
export interface PageTechnologySummaryDto {
	technology: string;
	category: string | null;
	version: string | null;
	confidence: number;
	signalCount: number;
}

/**
 * One JSON-LD entry returned by `getPageJsonLd(url)`.
 *
 * When `slim` is true (the default), `raw` and `parsed` are omitted so the
 * response stays token-bounded for MCP / LLM consumers. When `slim` is
 * false, both fields are present and the response may reach multi-MB for
 * e-commerce sites.
 */
export interface PageJsonLdEntry {
	/** `'ld+json'` or `'speculationrules'`. */
	kind: 'ld+json' | 'speculationrules';
	/** Top-level `@type`, or null when missing / unparseable. */
	type: string | null;
	/** Byte length of the original `raw` JSON text. Always present so callers can size-check. */
	rawByteSize: number;
	/** Parse error message preserved from beholder; null when the entry parsed cleanly. */
	parseError: string | null;
	/** Original JSON text. Only present when slim=false. */
	raw?: string;
	/** Parsed JSON value. Only present when slim=false. */
	parsed?: unknown;
}

/**
 * One raw signal within `PageTechnologyEntry.signals` — the "why was this
 * detected" evidence behind one technology's combined `confidence`.
 */
export interface TechnologySignalEntry {
	signalType:
		| 'wappalyzer'
		| 'meta-generator'
		| 'html-marker'
		| 'url-pattern'
		| 'scoped-attr'
		| 'weak-marker'
		| 'js-license-comment';
	/** Matched fragment or raw value, or `null`. */
	evidence: string | null;
	/** This signal's confidence in isolation, 0-100. */
	weight: number;
}

/**
 * One technology entry returned by `getPageTechnologies(url)` — the
 * confidence-combined roll-up plus every signal that contributed to it.
 */
export interface PageTechnologyEntry {
	technology: string;
	category: string | null;
	version: string | null;
	/** `combineTechnologyConfidence`'s noisy-OR result, 0-100. */
	confidence: number;
	/** Count of distinct `signalType`s that contributed to `confidence`. */
	signalCount: number;
	/** Every raw signal detected for this technology, in insertion order. */
	signals: readonly TechnologySignalEntry[];
}

/**
 * A heading entry within `PageMainContents.headings`.
 */
export interface MainContentHeadingEntry {
	/** Heading text after whitespace removal, or `null` when empty. */
	text: string | null;
	/** Heading level (1-6). */
	level: 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * An image entry within `PageMainContents.images`.
 */
export interface MainContentImageEntry {
	/** Resolved absolute `src` URL. */
	src: string;
	/** `alt` attribute value (may be an empty string). */
	alt: string;
}

/**
 * A table entry within `PageMainContents.tables`.
 */
export interface MainContentTableEntry {
	/** Number of `<tr>` elements. */
	rows: number;
	/** Number of `th`/`td` cells in the first row. */
	cols: number;
	/** Whether the table contains a `<thead>`. */
	hasHeader: boolean;
	/** Whether the table contains a `<tfoot>`. */
	hasFooter: boolean;
	/** Whether any cell uses `colspan` or `rowspan`. */
	hasMergedCell: boolean;
}

/**
 * A button-like element entry within `PageMainContents.buttons`.
 */
export interface MainContentButtonEntry {
	/** Element tag name (e.g. `'BUTTON'`, `'A'`, `'DIV'`). */
	nodeName: string;
	/** `role` attribute, or `null` when absent. */
	role: string | null;
	/** `type` for `<button>` / `<input>`, otherwise `null`. */
	type: string | null;
	/** Label text after whitespace removal, or `null` when empty. */
	text: string | null;
	/** `true` when `disabled` or `aria-disabled="true"`. */
	disabled: boolean;
}

/**
 * An iframe entry within `PageMainContents.iframes`.
 */
export interface MainContentIframeEntry {
	/** Resolved absolute `src` URL. */
	src: string;
	/** `title` attribute, or `null` when absent. */
	title: string | null;
	/** Raw `width` attribute string, or `null` when absent. */
	width: string | null;
	/** Raw `height` attribute string, or `null` when absent. */
	height: string | null;
}

/**
 * A video entry within `PageMainContents.videos`.
 */
export interface MainContentVideoEntry {
	/** Resolved media URL. */
	src: string;
	/** Resolved `poster` URL, or `null` when unset. */
	poster: string | null;
	/** IDL `width` in pixels. */
	width: number;
	/** IDL `height` in pixels. */
	height: number;
}

/**
 * An audio entry within `PageMainContents.audios`.
 */
export interface MainContentAudioEntry {
	/** Resolved media URL. */
	src: string;
}

/**
 * A canvas entry within `PageMainContents.canvases`.
 */
export interface MainContentCanvasEntry {
	/** IDL bitmap width. */
	width: number;
	/** IDL bitmap height. */
	height: number;
}

/**
 * A Web Component (custom element) entry within
 * `PageMainContents.customElements`. Unlike its eight siblings, captured by
 * nitpicker itself rather than derived from beholder's `MainContentsData`.
 */
export interface MainContentCustomElementEntry {
	/** Element `nodeName` (e.g. `'MY-WIDGET'`). */
	nodeName: string;
	/** Element `id`, or `null`. */
	elementId: string | null;
	/** Element CSS classes. */
	classList: string[];
}

/**
 * Full drill-down for a page's detected main-content region, returned by
 * `getPageMainContents(url)`. Bundles all nine `page_main_content_*` child
 * tables plus the detected element's identity and the page's scroll-height
 * measurements into one call — mirroring `getPageTechnologies` /
 * `getPageJsonLd`'s grain, but as a single combined object since the nine
 * arrays describe one
 * conceptual "main content" rather than independent detections.
 * @example
 * const mc = await getPageMainContents(accessor, 'https://example.com/');
 * if (mc) {
 *   console.log(mc.wordCount, mc.headings.length, mc.main?.selector);
 * }
 */
export interface PageMainContents {
	/** Identity of the detected main-content element, or `null` when none was found. */
	main: {
		/** Element tag name (e.g. `'MAIN'`). */
		nodeName: string;
		/** Element `id`, or `null`. */
		id: string | null;
		/** Element CSS classes. */
		classList: string[];
		/** `role` attribute, or `null`. */
		role: string | null;
		/** Diagnostic tag+id+class selector. */
		selector: string;
	} | null;
	/** Character count of the main region's text content. */
	wordCount: number;
	/** Character count of `document.body`'s text content. */
	bodyWordCount: number;
	/** `document.body.scrollHeight` at desktop-compact and mobile-small presets. */
	scrollHeight: {
		/** Height at the desktop-compact preset, or `null` if unmeasured. */
		desktop: number | null;
		/** Height at the mobile-small preset, or `null` if unmeasured. */
		mobile: number | null;
	};
	/** `<img>` element scan outcome at desktop-compact and mobile-small presets. */
	imageScan: {
		/** Outcome at the desktop-compact preset, or `null` when not attempted. */
		desktop: ImageScanOutcome | null;
		/** Outcome at the mobile-small preset, or `null` when not attempted. */
		mobile: ImageScanOutcome | null;
	};
	/** Headings within the main region, in DOM order. */
	headings: MainContentHeadingEntry[];
	/** Images within the main region, in DOM order. */
	images: MainContentImageEntry[];
	/** Tables within the main region, in DOM order. */
	tables: MainContentTableEntry[];
	/** Button-like elements within the main region, in DOM order. */
	buttons: MainContentButtonEntry[];
	/** Iframes within the main region, in DOM order. */
	iframes: MainContentIframeEntry[];
	/** Videos within the main region, in DOM order. */
	videos: MainContentVideoEntry[];
	/** Audios within the main region, in DOM order. */
	audios: MainContentAudioEntry[];
	/** Canvases within the main region, in DOM order. */
	canvases: MainContentCanvasEntry[];
	/** Web Components (custom elements) within the main region, in DOM order. */
	customElements: MainContentCustomElementEntry[];
}

/**
 * One overview entry returned by `getPageJsonLdOverview(url)` — the
 * lightweight sibling of `getPageJsonLd`. Lets LLMs see "50 entries totalling
 * 2.5MB" before requesting the full payload.
 */
export interface PageJsonLdOverviewEntry {
	/** `'ld+json'` or `'speculationrules'`. */
	kind: 'ld+json' | 'speculationrules';
	/** Top-level `@type`, or null. */
	type: string | null;
	/** Byte length of the `raw` JSON text. */
	rawByteSize: number;
	/** Parse error (null when parsed cleanly). */
	parseError: string | null;
}

/**
 * Result of `getTechnologyInventory()` — one row per detected technology
 * across the whole archive.
 */
export interface TechnologyInventoryEntry {
	technology: string;
	/** First non-null category among the technology's `page_technologies` rows, or `null`. */
	category: string | null;
	/** Number of distinct pages where the technology was detected. */
	pageCount: number;
	/** Mean `confidence` across the technology's `page_technologies` rows, 0-100. */
	avgConfidence: number;
}

/**
 * Filter options for `listPagesByTechnology(technology, …)`.
 */
export interface ListPagesByTechnologyOptions {
	technology: string;
	/** Minimum `page_technologies.confidence` (0-100). Omit for any. */
	minConfidence?: number;
	/** Restrict to pages where this specific signal type fired. Omit for any. */
	signalType?: TechnologySignalEntry['signalType'];
	/** Maximum number of results. */
	limit?: number;
	/** Number of results to skip. */
	offset?: number;
}

/**
 * Filter options for `listPagesByJsonLdType(type, …)`.
 */
export interface ListPagesByJsonLdTypeOptions {
	/** Top-level `@type` value to filter by. */
	type: string;
	/** Maximum number of results. */
	limit?: number;
	/** Number of results to skip. */
	offset?: number;
}

/**
 * Result of `countPagesByTechnology` / `countPagesByJsonLdType` — the lightweight
 * count-only sibling to the corresponding `list_pages_by_*` queries.
 */
export interface PageCountResult {
	/** Number of distinct pages matching the filter. */
	pageCount: number;
}

/**
 * An outgoing link found on a page.
 */
export interface OutboundLink {
	/** The destination URL. */
	url: string;
	/** The anchor text content. */
	textContent: string | null;
	/** HTTP status of the destination. */
	status: number | null;
	/** Whether the link is external. */
	isExternal: boolean;
}

/**
 * Options for {@link import('./list-inbound-links.js').listInboundLinks}.
 */
export interface ListInboundLinksOptions {
	/**
	 * The exact URL of the page whose inbound links to list. A redirect
	 * source or URL-normalization alias resolves to its canonical page's
	 * inbound links, the same resolution `getPageDetail` applies.
	 */
	url: string;
	/**
	 * Maximum number of results to return. Defaults to 100. Pass `0` to skip
	 * the row window entirely and return only `total` with empty `items` —
	 * the shape a caller that only needs a count (e.g. Page Detail's
	 * referrer count) should request.
	 */
	limit?: number;
	/**
	 * Opaque keyset cursor from a previous {@link InboundLinkList}'s
	 * `nextCursor`/`prevCursor`. Mutually exclusive with `offset` — when both
	 * are supplied, `cursor` wins. Omit for the first page.
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward). Ignored when `cursor` is omitted.
	 */
	direction?: 'next' | 'prev';
	/**
	 * Row offset for page-number jumps (MPA pagination). Mutually exclusive
	 * with `cursor`.
	 */
	offset?: number;
}

/**
 * One inbound link — a distinct referrer page linking to the target, with
 * its first-observed anchor text and the number of anchors on that referrer
 * pointing here (see `anchor_edges`'s first-wins dedup — this is the same
 * grain: one row per referrer, not per anchor).
 */
export interface InboundLinkEntry {
	/** The URL of the referring page. */
	url: string;
	/** The first-observed anchor text content, or `null` if it carried none. */
	textContent: string | null;
	/** Number of anchors on the referrer page pointing to the target. */
	count: number;
}

/**
 * Result of {@link import('./list-inbound-links.js').listInboundLinks} — a
 * bounded, cursor-paginated window of pages linking to a target page.
 */
export interface InboundLinkList {
	/** The target page's URL, as supplied in the request. */
	url: string;
	/** Inbound link entries in this window, bounded to at most `limit`. */
	items: InboundLinkEntry[];
	/** Total distinct referrer pages linking to the target — independent of `items`' window length. */
	total: number;
	/** Current limit. */
	limit: number;
	/** Current offset. */
	offset: number;
	/**
	 * Opaque cursor to fetch the next page in the current sort order, or
	 * `null` when this is the last page.
	 */
	nextCursor: string | null;
	/**
	 * Opaque cursor to fetch the preceding page, or `null` when this is
	 * already the first page.
	 */
	prevCursor: string | null;
}

/**
 * Filter options for listing links.
 *
 * There is no `'orphaned'` type: orphan detection lives in
 * {@link import('./list-isolated-pages.js').listIsolatedPages} (singleton inventory-* pages) and
 * {@link import('./list-isolated-clusters.js').listIsolatedClusters} (cluster-shaped orphans). The
 * `'broken'` / `'external'` types report links where the anchor's resolved
 * final destination matches the criterion — redirect-source rows are
 * walked through `pages.redirectDestId` to the canonical destination before
 * the broken/external judgment is applied, so a 301 hop never counts as a
 * broken link on its own.
 */
export interface ListLinksOptions {
	/**
	 * Filter type for links: `broken`, `external`, or `all` (no type
	 * restriction). Defaults to `all`.
	 */
	type?: 'broken' | 'external' | 'all';
	/** Maximum number of results. */
	limit?: number;
	/** Number of results to skip. */
	offset?: number;
	/**
	 * Include anchors whose literal destination is a redirect-source row, in
	 * addition to the default canonical-destination view. Default `false`.
	 */
	includeRedirectSources?: boolean;
	/** URL pattern to search source or destination URLs. */
	urlPattern?: string;
	/** SQL LIKE pattern restricted to the source page URL. */
	sourceUrlPattern?: string;
	/** SQL LIKE pattern restricted to the (redirect-resolved) destination URL. */
	destUrlPattern?: string;
	/** Filter by destination HTTP status. */
	status?: number;
	/** Field to sort results by. */
	sortBy?: 'sourceUrl' | 'destUrl' | 'status' | 'isExternal' | 'textContent';
	/** Sort direction. */
	sortOrder?: SortOrder;
	/**
	 * Called with human-readable status lines while a URL-typed sort (`destUrl`
	 * always, `sourceUrl` when explicitly requested) lazily builds the URL
	 * natural-sort TEMP table on a cold connection (issue #294) — see
	 * `ensureUrlSortTempTable`. Omit for silent (the default; e.g. when
	 * sorting by `status`/`isExternal`/`textContent`, which never routes
	 * through the TEMP table).
	 */
	onSortProgress?: (message: string) => void;
}

/**
 * A link entry in link analysis results.
 */
export interface LinkEntry {
	/** The source page URL. */
	sourceUrl: string;
	/** The destination URL. */
	destUrl: string;
	/** HTTP status of the destination. */
	status: number | null;
	/** Whether the link is external. */
	isExternal: boolean;
	/** The anchor text. */
	textContent: string | null;
}

/**
 * Result of link analysis.
 */
export interface LinkAnalysisResult {
	/** The link entries. */
	items: LinkEntry[];
	/** Total count of matching links. */
	total: number;
}

/**
 * Filter/sort/pagination options for {@link listViewerBrokenLinks} — the
 * `viewer_anchor_facts` read-model fast path for broken-link listing.
 *
 * `includeRedirectSources` is deliberately absent: `viewer_anchor_facts`
 * only ever stores the canonical (redirect-resolved) destination, so callers
 * with that flag set must use `listLinks` instead (see
 * `register-links-route.ts`).
 */
export interface ListViewerBrokenLinksOptions {
	/** Filter by destination HTTP status, or any of several (OR). Broken links are always `404`, so this is effectively a no-op unless set to a non-`404` value (which then matches nothing). */
	status?: number | number[];
	/**
	 * SQL LIKE pattern matched against the source URL OR the destination URL
	 * (`ListLinksOptions`'s semantics). No single index can satisfy an OR
	 * across two columns, but none is needed: both `source_url_ref_id` and
	 * `dest_url_ref_id` join 1:1 to `viewer_url_refs`, and the OR'd LIKE over
	 * those two joins scans only the narrow read-model tables — far cheaper
	 * than the live `anchor_edges`+`content_items` multi-join chain it used
	 * to force (see `applyBrokenLinksFilters`).
	 */
	urlPattern?: string;
	/** Field to sort results by. Defaults to `'sourceUrl'`. */
	sortBy?: 'sourceUrl' | 'destUrl' | 'status' | 'isExternal';
	/** Sort direction. Defaults to `'asc'`. */
	sortOrder?: SortOrder;
	/** Maximum number of results to return. Defaults to 100. */
	limit?: number;
	/**
	 * Opaque keyset cursor from a previous {@link CursorPaginatedLinkList}'s
	 * `nextCursor`/`prevCursor`. Mutually exclusive with `offset` — when both
	 * are supplied, `cursor` wins. Omit for the first page.
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward). Ignored when `cursor` is omitted.
	 */
	direction?: 'next' | 'prev';
	/**
	 * Row offset for page-number jumps (MPA pagination). Mutually exclusive
	 * with `cursor`.
	 */
	offset?: number;
}

/**
 * Paginated result wrapper for {@link listViewerBrokenLinks} —
 * {@link LinkAnalysisResult} plus keyset cursors for virtual-scroll
 * continuation.
 */
export interface CursorPaginatedLinkList extends LinkAnalysisResult {
	/**
	 * Opaque cursor to fetch the next page in the current sort order, or
	 * `null` when this is the last page.
	 */
	nextCursor: string | null;
	/**
	 * Opaque cursor to fetch the previous page in the current sort order, or
	 * `null` when this is already the first page.
	 */
	prevCursor: string | null;
}

/**
 * Filter/sort/pagination options for {@link import('./list-external-links.js').listExternalLinks}.
 *
 * Unlike {@link ListLinksOptions}, there is no `includeRedirectSources` flag
 * here: this listing's whole premise is "one row per canonical destination",
 * so exposing literal (unresolved) redirect-source destinations would
 * contradict the dedup itself.
 */
export interface ListExternalLinksOptions {
	/**
	 * URL pattern to filter the destination URL (SQL LIKE). There is no
	 * source-URL matching — a row is one destination, not one anchor, so
	 * there is no single "source" to match against. This is a deliberate
	 * behavior change from {@link import('./list-links.js').listLinks}'s `type: 'external'` mode, which
	 * matched source OR destination: the External Links view no longer has a
	 * source-URL column to filter on, so matching only the destination is the
	 * correct semantics for this shape, not an oversight.
	 */
	urlPattern?: string;
	/** Filter by destination HTTP status. */
	status?: number;
	/** Field to sort results by. */
	sortBy?: 'destUrl' | 'status' | 'referrerCount';
	/** Sort direction. */
	sortOrder?: SortOrder;
	/** Maximum number of results. */
	limit?: number;
	/** Number of results to skip. */
	offset?: number;
	/**
	 * Called with human-readable status lines while a `'url'`-typed sort
	 * lazily builds the URL natural-sort TEMP table on a cold connection
	 * (issue #294) — see `ensureUrlSortTempTable`. Omit for silent (the
	 * default; e.g. when the read model already covers URL order and this
	 * never runs).
	 */
	onSortProgress?: (message: string) => void;
}

/**
 * Filter/sort/pagination options for {@link import('./list-viewer-external-links.js').listViewerExternalLinks}
 * — the read-model fast-path counterpart of {@link ListExternalLinksOptions}.
 * A separate interface (rather than widening `ListExternalLinksOptions.status`
 * itself) because the live `listExternalLinks` this type would otherwise
 * still be shared with filters via a `whereRaw(... = ?, [options.status])`
 * single-value bind, which an array would silently break.
 */
export interface ListViewerExternalLinksOptions extends Omit<
	ListExternalLinksOptions,
	'status'
> {
	/** Filter by destination HTTP status, or any of several (OR). */
	status?: number | number[];
}

/**
 * One unique external destination, deduplicated by canonical (redirect-
 * resolved) target across every anchor that leads to it.
 */
export interface ExternalLinkEntry {
	/** The canonical (redirect-resolved) destination URL. */
	destUrl: string;
	/** HTTP status of the canonical destination. */
	status: number | null;
	/**
	 * Count of distinct internal pages linking to this destination. Counts
	 * pages, not anchor tags — two `<a>` tags on the same page pointing at
	 * the same destination count once.
	 */
	referrerCount: number;
}

/**
 * Paginated result for {@link import('./list-external-links.js').listExternalLinks}.
 */
export interface PaginatedExternalLinkList {
	/** External destination entries. */
	items: ExternalLinkEntry[];
	/** Total matching destinations (distinct count, not anchor count). */
	total: number;
	/** Current offset. */
	offset: number;
	/** Page size used. */
	limit: number;
}

/**
 * Filter options for listing resources.
 */
export interface ListResourcesOptions {
	/** URL pattern to filter resource URLs. */
	urlPattern?: string;
	/** Filter by HTTP status. */
	status?: number;
	/** Filter by content type prefix (e.g., "text/css", "application/javascript"). */
	contentType?: string;
	/**
	 * Filter by Content-Type category (e.g. `font`, `css`, `javascript`),
	 * classified by the same rules as the pages list. ANDed with `contentType`.
	 */
	contentTypeCategory?: ContentTypeCategory;
	/** Filter by external (true) or internal (false) resources. */
	isExternal?: boolean;
	/** Field to sort results by. */
	sortBy?:
		| 'url'
		| 'status'
		| 'statusText'
		| 'contentType'
		| 'contentLength'
		| 'isExternal'
		| 'referrerCount'
		| 'compress'
		| 'cdn';
	/** Sort direction. */
	sortOrder?: SortOrder;
	/** Maximum number of results. */
	limit?: number;
	/** Number of results to skip. */
	offset?: number;
}

/**
 * A resource entry with metadata.
 */
export interface ResourceEntry {
	/**
	 * The resource URL, or `null` when the resource's identity is a large
	 * `data:` URI routed to `blob_refs` instead of `url_refs` (mirrors
	 * `image_items`' src/blob convention).
	 */
	url: string | null;
	/** HTTP status code. */
	status: number | null;
	/** HTTP status text. */
	statusText: string | null;
	/** Content type. */
	contentType: string | null;
	/** Content length in bytes. */
	contentLength: number | null;
	/** Whether the resource is external. */
	isExternal: boolean;
	/** Number of pages referencing this resource. */
	referrerCount: number;
	/** Compression type (e.g., "gzip", "br"). */
	compress: string | null;
	/** CDN provider. */
	cdn: string | null;
}

/**
 * Paginated result for resource listing.
 */
export interface PaginatedResourceList {
	/** Resource entries. */
	items: ResourceEntry[];
	/** Total matching resources. */
	total: number;
	/** Current offset. */
	offset: number;
	/** Current limit. */
	limit: number;
}

/**
 * Filter and pagination options for {@link import('./list-viewer-resources.js').listViewerResources}
 * — the `viewer_resources` read-model-backed counterpart of
 * {@link ListResourcesOptions}, covering its full filter/sort surface.
 */
export interface ListViewerResourcesOptions {
	/** Filter by external (true) or internal (false) resources, or both (OR — equivalent to no filter). */
	isExternal?: boolean | boolean[];
	/** Filter by exact HTTP status code, or any of several (OR). */
	status?: number | number[];
	/**
	 * SQL LIKE pattern to match resource URLs against — a plain LIKE scan of
	 * the inlined `url_sort_key` (which holds the URL verbatim), the same
	 * shape as `ListViewerMismatchesOptions.urlPattern`.
	 */
	urlPattern?: string;
	/**
	 * Raw MIME-type prefix (e.g. `text/css`) — a prefix LIKE against the
	 * inlined `content_type_raw` column, matching live `listResources`'s
	 * `ctr.raw LIKE '<prefix>%'` semantics exactly.
	 */
	contentType?: string;
	/** Field to sort results by. Defaults to `'url'`. */
	sortBy?:
		| 'url'
		| 'status'
		| 'statusText'
		| 'contentType'
		| 'contentLength'
		| 'isExternal'
		| 'referrerCount'
		| 'compress'
		| 'cdn';
	/** Sort direction. Defaults to `'asc'`. */
	sortOrder?: SortOrder;
	/** Maximum number of results to return. Defaults to 100. */
	limit?: number;
	/**
	 * Opaque keyset cursor from a previous {@link CursorPaginatedResourceList}'s
	 * `nextCursor`/`prevCursor`. Mutually exclusive with `offset` — when both
	 * are supplied, `cursor` wins. Omit for the first page.
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward). Ignored when `cursor` is omitted.
	 */
	direction?: 'next' | 'prev';
	/**
	 * Row offset for page-number jumps (MPA pagination). Mutually exclusive
	 * with `cursor`.
	 */
	offset?: number;
}

/**
 * Paginated result wrapper for {@link import('./list-viewer-resources.js').listViewerResources}
 * — {@link PaginatedResourceList} plus keyset cursors for virtual-scroll
 * continuation.
 */
export interface CursorPaginatedResourceList extends PaginatedResourceList {
	/**
	 * Opaque cursor to fetch the next page in the current sort order, or
	 * `null` when this is the last page.
	 */
	nextCursor: string | null;
	/**
	 * Opaque cursor to fetch the preceding page, or `null` when this is
	 * already the first page.
	 */
	prevCursor: string | null;
}

/**
 * Options for {@link import('./get-resource-referrers.js').getResourceReferrers}.
 */
export interface GetResourceReferrersOptions {
	/** The exact URL of the resource to look up. */
	resourceUrl: string;
	/** Maximum number of referencing pages to return. Defaults to 100. */
	limit?: number;
	/**
	 * Opaque cursor from a previous result's `nextCursor`. Forward-only
	 * (there is no `prevCursor`): the referrer detail list has no "jump to
	 * page N" or "scroll up" requirement, unlike the MPA-paginated list
	 * views.
	 */
	cursor?: string;
}

/**
 * Result of {@link import('./get-resource-referrers.js').getResourceReferrers} —
 * a bounded, cursor-paginated window of pages referencing a resource.
 */
export interface ResourceReferrerResult {
	/** The resource URL. */
	resourceUrl: string;
	/** The page URLs referencing this resource in this window, bounded to at most `limit`. */
	pageUrls: string[];
	/**
	 * Total number of referencing pages — a `COUNT(*)` scoped to this
	 * resource's `resourceId` (index-covered, always cheap regardless of
	 * archive size), independent of `pageUrls`' window length.
	 */
	total: number;
	/** Opaque cursor to fetch the next window, or `null` when this is the last one. */
	nextCursor: string | null;
}

/**
 * Filter options for listing images.
 */
export interface ListImagesOptions {
	/**
	 * Tri-state filter on alt-text presence: `true` restricts to images
	 * missing alt text, `false` restricts to images that have it, `undefined`
	 * applies no filter — matching `ListResourcesOptions.isExternal`'s
	 * `!= null` convention rather than treating `false` as a no-op.
	 */
	missingAlt?: boolean;
	/**
	 * Tri-state filter on explicit width/height presence — see
	 * {@link ListImagesOptions.missingAlt} for the `true`/`false`/`undefined`
	 * convention.
	 */
	missingDimensions?: boolean;
	/** Filter to images with naturalWidth or naturalHeight exceeding this threshold. */
	oversizedThreshold?: number;
	/** URL pattern to filter source URLs. */
	urlPattern?: string;
	/** Field to sort results by. */
	sortBy?:
		| 'pageUrl'
		| 'src'
		| 'alt'
		| 'width'
		| 'height'
		| 'naturalWidth'
		| 'naturalHeight'
		| 'isLazy';
	/** Sort direction. */
	sortOrder?: SortOrder;
	/** Maximum number of results. */
	limit?: number;
	/** Number of results to skip. */
	offset?: number;
	/**
	 * Opaque keyset cursor from a previous {@link CursorPaginatedImageList}'s
	 * `nextCursor`/`prevCursor`, forwarded to `getImagesFastPath`'s
	 * `viewer_images` fast path when applicable. Mutually exclusive with
	 * `offset` — when both are supplied, `cursor` wins. Ignored by the live
	 * `listImages` path (offset-only). Omit for the first page.
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward). Ignored when `cursor` is omitted or the live
	 * path is used.
	 */
	direction?: 'next' | 'prev';
}

/**
 * An image entry with metadata.
 */
export interface ImageEntry {
	/** The page URL containing this image. */
	pageUrl: string;
	/** The src attribute. */
	src: string | null;
	/**
	 * The actual loaded source URL after `srcset`/`sizes`/`picture` resolution
	 * — distinct from {@link src}, the author-written attribute. `null` when
	 * the browser never resolved a current source (e.g. the image never
	 * loaded).
	 */
	currentSrc: string | null;
	/** The alt attribute. */
	alt: string | null;
	/** Rendered width. */
	width: number;
	/** Rendered height. */
	height: number;
	/** Intrinsic width. */
	naturalWidth: number;
	/** Intrinsic height. */
	naturalHeight: number;
	/** Whether the image uses lazy loading. */
	isLazy: boolean;
	/**
	 * The image's DOM position within the page (e.g. `body > main > img`),
	 * derived from the crawled `<img>`'s `outerHTML` at populate time — see
	 * `image_items.dom_path_text_id`'s DDL comment. Replaces the legacy
	 * `images.sourceCode` (full serialized `outerHTML`), which the 0.13
	 * schema deliberately dropped.
	 */
	domPath: string | null;
}

/**
 * Paginated result for image listing.
 */
export interface PaginatedImageList {
	/** Image entries. */
	items: ImageEntry[];
	/** Total matching images. */
	total: number;
	/** Current offset. */
	offset: number;
	/** Current limit. */
	limit: number;
}

/**
 * Filter and pagination options for {@link import('./list-viewer-images.js').listViewerImages}
 * — the `viewer_images` read-model-backed counterpart of {@link ListImagesOptions}.
 *
 * Deliberately narrower than {@link ListImagesOptions}: `urlPattern` (LIKE-based
 * against `images.src`, a large text column the read model never duplicates)
 * is excluded, and `sortBy` drops `src`/`alt` for the same reason — callers
 * that need either fall back to `listImages` instead.
 */
export interface ListViewerImagesOptions {
	/** Filter to images missing (true) or having (false) alt attribute, or both (OR — equivalent to no filter). */
	missingAlt?: boolean | boolean[];
	/** Filter to images missing (true) or having (false) explicit width/height attributes, or both (OR — equivalent to no filter). */
	missingDimensions?: boolean | boolean[];
	/** Filter to images with naturalWidth or naturalHeight exceeding this threshold. */
	oversizedThreshold?: number;
	/** Field to sort results by. Defaults to `'pageUrl'`. */
	sortBy?: 'pageUrl' | 'width' | 'height' | 'naturalWidth' | 'naturalHeight' | 'isLazy';
	/** Sort direction. Defaults to `'asc'`. */
	sortOrder?: SortOrder;
	/** Maximum number of results to return. Defaults to 100. */
	limit?: number;
	/**
	 * Opaque keyset cursor from a previous {@link CursorPaginatedImageList}'s
	 * `nextCursor`/`prevCursor`. Mutually exclusive with `offset` — when both
	 * are supplied, `cursor` wins. Omit for the first page.
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward). Ignored when `cursor` is omitted.
	 */
	direction?: 'next' | 'prev';
	/**
	 * Row offset for page-number jumps (MPA pagination). Mutually exclusive
	 * with `cursor`.
	 */
	offset?: number;
}

/**
 * Paginated result wrapper for {@link import('./list-viewer-images.js').listViewerImages}
 * — {@link PaginatedImageList} plus keyset cursors for virtual-scroll
 * continuation.
 */
export interface CursorPaginatedImageList extends PaginatedImageList {
	/**
	 * Opaque cursor to fetch the next page in the current sort order, or
	 * `null` when this is the last page.
	 */
	nextCursor: string | null;
	/**
	 * Opaque cursor to fetch the preceding page, or `null` when this is
	 * already the first page.
	 */
	prevCursor: string | null;
}

/**
 * A page with duplicate title or description.
 */
export interface DuplicateEntry {
	/** The field that is duplicated. */
	field: 'title' | 'description';
	/** The duplicated value. */
	value: string;
	/** URLs sharing this value. */
	urls: string[];
	/** Number of pages with this duplicate value. */
	count: number;
}

/**
 * A group of pages whose masked `<body>` content hashes identically —
 * see {@link import('./find-duplicate-bodies.js').findDuplicateBodies}.
 */
export interface DuplicateBodyEntry {
	/** SHA-256 hash of the masked body content, as a 64-char hex string. */
	bodyHash: string;
	/** URLs sharing this body hash. */
	urls: string[];
	/** Number of pages with this body hash. */
	count: number;
}

/**
 * One same-`body_hash` cluster, filtered and enriched for the "is this a
 * same-cluster trap" question (issue #208) — the curated counterpart of
 * {@link import('./find-duplicate-bodies.js').findDuplicateBodies}'s raw,
 * unfiltered group list. See
 * {@link import('./list-duplicate-body-clusters.js').listDuplicateBodyClusters}.
 */
export interface DuplicateBodyClusterEntry {
	/** The shared `body_hash`, as a 64-char hex string — reused as-is rather than defining a new hash (issue #208's proposal to define a separate "signature" was dropped; `body_hash` already is one). */
	signature: string;
	/** Total number of pages in this cluster. */
	count: number;
	/**
	 * Fraction (0–1, over the full `count`) of member pages whose non-null
	 * `og:url` points somewhere other than the page itself — a
	 * pager/query-parameter trap's `og:url` typically still points at the
	 * parent listing rather than the (fake) paginated URL, so a high ratio
	 * here is a trap indicator. A page with no `og:url` at all contributes to
	 * the denominator (`count`) but not the numerator, since the ratio
	 * expresses "share of the whole cluster", not "share of pages that have
	 * an og:url".
	 */
	ogUrlMismatchRatio: number;
	/** Up to the caller's `samplePagesLimit` member URLs (not the full member list — see `count` for the true size). */
	samplePages: string[];
	/**
	 * Top-N first-path-segment directories across the cluster's FULL member
	 * set (not just `samplePages`) — see `computeDirectoryDistribution` for
	 * why this is a frequency distribution rather than a single deepest
	 * common prefix, and why a plain single `parentPath` (as issue #208
	 * originally proposed) would collapse a multi-section trap to the site
	 * root.
	 */
	commonDirectories: DirectoryDistributionEntry[];
}

/**
 * Options for {@link import('./list-duplicate-body-clusters.js').listDuplicateBodyClusters}.
 */
export interface ListDuplicateBodyClustersOptions {
	/** Minimum cluster size to include. Defaults to 10 (issue #208's proposed N). */
	minCount?: number;
	/** Maximum number of clusters to return. Defaults to 50. */
	limit?: number;
	/** Number of clusters (in ranked order) to skip before `limit` is applied. Defaults to 0. */
	offset?: number;
	/** Maximum number of sample URLs per cluster. Defaults to 20. */
	samplePagesLimit?: number;
}

/** Which metadata comparison a mismatch entry / filter refers to. */
export type MismatchType = 'canonical' | 'og:title' | 'og:description';

/**
 * A metadata mismatch found on a page.
 */
export interface MismatchEntry {
	/** The page URL. */
	url: string;
	/** The type of mismatch. */
	type: MismatchType;
	/** The actual page value. */
	actual: string | null;
	/** The expected or compared value. */
	expected: string | null;
}

/**
 * One duplicate-metadata group from `viewer_duplicate_groups`, with an
 * inline page-URL sample from `viewer_duplicate_group_pages` — the
 * `viewer_duplicate_groups`/`viewer_duplicate_group_pages` read-model
 * counterpart of {@link DuplicateEntry} (issue #115). Unlike `DuplicateEntry`
 * (whose `urls` is always the group's COMPLETE member list, capped only by
 * `findDuplicates`'s overall group `limit`), `pages` here is always a
 * bounded head sample — full pagination through every member page goes
 * through `/api/duplicates/:groupId/pages` instead of growing this array.
 */
export interface ViewerDuplicateGroupEntry {
	/**
	 * Sequential id assigned by `computeDuplicateGroupRows` at read-model
	 * build time — see `viewer_duplicate_groups.group_id`'s table docs for
	 * why this is a JS-assigned surrogate rather than a derived value.
	 */
	groupId: number;
	/** The field that is duplicated. */
	field: 'title' | 'description';
	/** The duplicated value shared by every member page. */
	value: string;
	/**
	 * Total number of pages sharing this value — may exceed `pages.length`
	 * when the group has more members than `pagesLimit` requested.
	 */
	count: number;
	/**
	 * First `pagesLimit` member URLs, in `viewer_duplicate_group_pages`
	 * order. Fetch the remaining member URLs via
	 * `listViewerDuplicateGroupPages`/`/api/duplicates/:groupId/pages` when
	 * `count > pages.length`.
	 */
	pages: string[];
}

/**
 * Filter and pagination options for `listViewerDuplicateGroups` — the
 * `viewer_duplicate_groups`/`viewer_duplicate_group_pages` read-model
 * counterpart of `findDuplicates`.
 */
export interface ListViewerDuplicateGroupsOptions {
	/** Which metadata field's duplicate groups to list. Required — `viewer_duplicate_groups` rows for both fields are interleaved by `group_id`, not separable without a filter. */
	field: 'title' | 'description';
	/**
	 * Inline URL sample size per group, read from
	 * `viewer_duplicate_group_pages`. Defaults to 20.
	 */
	pagesLimit?: number;
	/** Maximum number of groups to return. */
	limit?: number;
	/**
	 * Opaque keyset cursor from a previous
	 * {@link CursorPaginatedDuplicateGroupList}'s `nextCursor`/`prevCursor`.
	 * Mutually exclusive with `offset` — when both are supplied, `cursor`
	 * wins. Omit for the first page.
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward). Ignored when `cursor` is omitted.
	 */
	direction?: 'next' | 'prev';
	/**
	 * Row offset for page-number jumps (MPA pagination). Mutually exclusive
	 * with `cursor`.
	 */
	offset?: number;
}

/**
 * Paginated result for `listViewerDuplicateGroups` — `viewer_duplicate_groups`
 * ordered by `count_desc_key` (most-duplicated group first), plus keyset
 * cursors for virtual-scroll continuation.
 */
export interface CursorPaginatedDuplicateGroupList {
	/** Duplicate-group entries. */
	items: ViewerDuplicateGroupEntry[];
	/** Total matching groups (for the requested `field`). */
	total: number;
	/** Current limit. */
	limit: number;
	/** Current offset. */
	offset: number;
	/**
	 * Opaque cursor to fetch the next page in the current sort order, or
	 * `null` when this is the last page.
	 */
	nextCursor: string | null;
	/**
	 * Opaque cursor to fetch the preceding page, or `null` when this is
	 * already the first page.
	 */
	prevCursor: string | null;
}

/**
 * Options for `listViewerDuplicateGroupPages` — pages through one group's
 * COMPLETE member-page list from `viewer_duplicate_group_pages`, the
 * endpoint `ViewerDuplicateGroupEntry.pages`'s inline sample defers to once
 * `count > pages.length`.
 */
export interface ListViewerDuplicateGroupPagesOptions {
	/** The `viewer_duplicate_groups.group_id` whose member pages to list. */
	groupId: number;
	/** Maximum number of member-page URLs to return. */
	limit?: number;
	/**
	 * Opaque keyset cursor from a previous
	 * {@link CursorPaginatedDuplicateGroupPageList}'s
	 * `nextCursor`/`prevCursor`. Mutually exclusive with `offset` — when
	 * both are supplied, `cursor` wins. Omit for the first page.
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward). Ignored when `cursor` is omitted.
	 */
	direction?: 'next' | 'prev';
	/**
	 * Row offset for page-number jumps (MPA pagination). Mutually exclusive
	 * with `cursor`.
	 */
	offset?: number;
}

/**
 * Paginated result for `listViewerDuplicateGroupPages` — member-page URLs
 * from one `viewer_duplicate_groups` row's `viewer_duplicate_group_pages`,
 * ordered by `url_sort_key`, plus keyset cursors for virtual-scroll
 * continuation.
 */
export interface CursorPaginatedDuplicateGroupPageList {
	/** Member-page URLs, `url_sort_key` order. */
	items: string[];
	/** Total member pages in this group. */
	total: number;
	/** Current limit. */
	limit: number;
	/** Current offset. */
	offset: number;
	/**
	 * Opaque cursor to fetch the next page in the current sort order, or
	 * `null` when this is the last page.
	 */
	nextCursor: string | null;
	/**
	 * Opaque cursor to fetch the preceding page, or `null` when this is
	 * already the first page.
	 */
	prevCursor: string | null;
}

/**
 * Filter and pagination options for `listViewerMismatches` — the
 * `viewer_mismatches` read-model counterpart of
 * {@link FindMismatchesOptions}. Omits `sortBy`: `viewer_mismatches` only
 * indexes `(type, url_sort_key, mismatch_id)` (see `vm_type_url`'s docs), so
 * a request for `sortBy: 'actual' | 'expected'` is expected to fall back to
 * the live `findMismatches` path before reaching this function — mirroring
 * `ListViewerHeaderChecksOptions`'s own narrower `sortBy` surface relative to
 * `CheckHeadersOptions`.
 */
export interface ListViewerMismatchesOptions {
	/**
	 * Which mismatch comparison(s) to list, OR'd together. `undefined` or an
	 * empty array means "every type".
	 */
	type?: MismatchType | MismatchType[];
	/**
	 * SQL LIKE pattern to match page URLs against (e.g. `%blog%`). A plain
	 * LIKE scan of `viewer_mismatches.url_sort_key`, which inlines the exact
	 * page URL verbatim (see `compute-mismatch-rows.ts`) — no join or
	 * equivalence arms needed, unlike `ListViewerPagesOptions.urlPattern`:
	 * a mismatch row is about the page's own metadata, so `findMismatches`'s
	 * live `urlPattern` never resolved redirect/alias equivalents either and
	 * parity holds with the direct-column match alone.
	 */
	urlPattern?: string;
	/**
	 * Field to sort results by. Unset = plain BINARY URL order
	 * (`url_sort_key`); explicit `'url'` = natural numeric-aware URL order
	 * (`natural_url_rank`) — the same unset-vs-explicit split
	 * `findMismatches` (live) has always had, preserved here so both orders
	 * stay reachable on the fast path (see `MismatchesEffectiveSortBy`).
	 */
	sortBy?: 'url' | 'actual' | 'expected';
	/** Sort direction. Defaults to `'asc'`. */
	sortOrder?: SortOrder;
	/** Maximum number of results to return. */
	limit?: number;
	/**
	 * Opaque keyset cursor from a previous {@link CursorPaginatedMismatchList}'s
	 * `nextCursor`/`prevCursor`. Mutually exclusive with `offset` — when both
	 * are supplied, `cursor` wins. Omit for the first page.
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward). Ignored when `cursor` is omitted.
	 */
	direction?: 'next' | 'prev';
	/**
	 * Row offset for page-number jumps (MPA pagination). Mutually exclusive
	 * with `cursor`.
	 */
	offset?: number;
}

/**
 * Paginated result for `listViewerMismatches` — `viewer_mismatches` rows for
 * one `type`, ordered by `url_sort_key`, plus keyset cursors for
 * virtual-scroll continuation.
 */
export interface CursorPaginatedMismatchList {
	/** Mismatch entries. */
	items: MismatchEntry[];
	/** Total matching rows (for the requested `type`). */
	total: number;
	/** Current limit. */
	limit: number;
	/** Current offset. */
	offset: number;
	/**
	 * Opaque cursor to fetch the next page in the current sort order, or
	 * `null` when this is the last page.
	 */
	nextCursor: string | null;
	/**
	 * Opaque cursor to fetch the preceding page, or `null` when this is
	 * already the first page.
	 */
	prevCursor: string | null;
}

/**
 * `FindMismatchesOptions` (from `find-mismatches.ts`) plus fast-path cursor
 * fields — the full surface `getMismatchesFastPath` accepts, mirroring
 * `CheckHeadersOptions`'s own cursor/direction additions over its live
 * base shape.
 */
export interface FindMismatchesFastPathOptions extends FindMismatchesOptions {
	/**
	 * Opaque keyset cursor from a previous {@link CursorPaginatedMismatchList}'s
	 * `nextCursor`/`prevCursor`, forwarded to `getMismatchesFastPath`'s
	 * `viewer_mismatches` fast path when applicable. Mutually exclusive with
	 * `offset` — when both are supplied, `cursor` wins. Ignored by the live
	 * `findMismatches` path (offset-only). Omit for the first page.
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward). Ignored when `cursor` is omitted or the live
	 * path is used.
	 */
	direction?: 'next' | 'prev';
}

/**
 * Options for `getDuplicatesFastPath` — a fast-path-only surface with no
 * direct `FindMismatchesFastPathOptions`-style live counterpart:
 * `findDuplicates` takes `field`/`limit` as positional arguments, not an
 * options object, so this shape is defined fresh here rather than extended
 * from an existing live options type.
 */
export interface GetDuplicatesFastPathOptions {
	/**
	 * Which metadata field's duplicate groups to list. Defaults to `'title'`
	 * — the same default `findDuplicates` itself uses.
	 */
	field?: 'title' | 'description';
	/** Maximum number of duplicate groups to return. */
	limit?: number;
	/** Inline URL sample size per group. Defaults to 20. */
	pagesLimit?: number;
	/**
	 * Opaque keyset cursor from a previous
	 * {@link CursorPaginatedDuplicateGroupList}'s `nextCursor`/`prevCursor`.
	 * Ignored by the live `findDuplicates` path (it has no cursor to offer).
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward). Ignored when `cursor` is omitted or the live
	 * path is used.
	 */
	direction?: 'next' | 'prev';
	/** Row offset for page-number jumps. Ignored by the live path. */
	offset?: number;
}

/**
 * Options for `getImagesFastPath` — {@link ListImagesOptions} with
 * `missingAlt`/`missingDimensions` widened to accept an array (OR across
 * several values), matching the fast-path-only widening every other
 * `listViewer*` filter type applies over its live counterpart. The live
 * `listImages` path this function falls back to has no OR concept, so an
 * array collapses to its first element (`resolveLiveFilterValue`) before
 * reaching it.
 */
export interface GetImagesFastPathOptions extends Omit<
	ListImagesOptions,
	'missingAlt' | 'missingDimensions'
> {
	/** Filter to images missing (true) or having (false) alt attribute, or both (OR — equivalent to no filter). */
	missingAlt?: boolean | boolean[];
	/** Filter to images missing (true) or having (false) explicit width/height attributes, or both (OR — equivalent to no filter). */
	missingDimensions?: boolean | boolean[];
}

/**
 * Presence flags for the four security-related HTTP response headers tracked
 * by {@link import('./check-headers.js').checkHeaders} / `listPages`, computed in SQL via
 * `headerPresenceExpression`.
 */
export interface HeaderPresence {
	/** Whether Content-Security-Policy header is present. */
	hasCSP: boolean;
	/** Whether X-Frame-Options header is present. */
	hasXFrameOptions: boolean;
	/** Whether X-Content-Type-Options header is present. */
	hasXContentTypeOptions: boolean;
	/** Whether Strict-Transport-Security header is present. */
	hasHSTS: boolean;
}

/**
 * Security header check result for a page.
 */
export interface HeaderCheckEntry {
	/** The page URL. */
	url: string;
	/** Whether Content-Security-Policy header is present. */
	hasCSP: boolean;
	/** Whether X-Frame-Options header is present. */
	hasXFrameOptions: boolean;
	/** Whether X-Content-Type-Options header is present. */
	hasXContentTypeOptions: boolean;
	/** Whether Strict-Transport-Security header is present. */
	hasHSTS: boolean;
}

/**
 * Paginated result for header checks.
 */
export interface PaginatedHeaderCheckList {
	/** Header check entries. */
	items: HeaderCheckEntry[];
	/** Total matching pages. */
	total: number;
	/** Current offset. */
	offset: number;
	/** Current limit. */
	limit: number;
}

/** The four {@link HeaderPresence} keys, as a type — see `HEADER_PRESENCE_KEYS` for the runtime array. */
export type HeaderPresenceKey = keyof HeaderPresence;

/**
 * Filter and pagination options for {@link import('./check-headers.js').checkHeaders}.
 */
export interface CheckHeadersOptions {
	/** Maximum number of results to return. Defaults to 100. */
	limit?: number;
	/** Number of results to skip. Defaults to 0. */
	offset?: number;
	/** Filter to pages missing at least one tracked security header. */
	missingOnly?: boolean;
	/** Filter by Content-Security-Policy header presence. */
	hasCSP?: boolean;
	/** Filter by X-Frame-Options header presence. */
	hasXFrameOptions?: boolean;
	/** Filter by X-Content-Type-Options header presence. */
	hasXContentTypeOptions?: boolean;
	/** Filter by Strict-Transport-Security header presence. */
	hasHSTS?: boolean;
	/** Field to sort results by. Defaults to `'url'`. */
	sortBy?: 'url' | HeaderPresenceKey;
	/** Sort direction. Defaults to `'asc'`. */
	sortOrder?: SortOrder;
	/**
	 * Opaque keyset cursor from a previous {@link CursorPaginatedHeaderCheckList}'s
	 * `nextCursor`/`prevCursor`, forwarded to `getHeaderChecksFastPath`'s
	 * `viewer_header_checks` fast path when applicable. Mutually exclusive
	 * with `offset` — when both are supplied, `cursor` wins. Ignored by the
	 * live `checkHeaders` path (offset-only). Omit for the first page.
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward). Ignored when `cursor` is omitted or the live
	 * path is used.
	 */
	direction?: 'next' | 'prev';
}

/**
 * Filter and pagination options for
 * {@link import('./list-viewer-header-checks.js').listViewerHeaderChecks} —
 * the `viewer_header_checks` read-model counterpart of
 * {@link CheckHeadersOptions}.
 */
export interface ListViewerHeaderChecksOptions {
	/** Filter to pages missing at least one tracked security header. */
	missingOnly?: boolean;
	/** Filter by Content-Security-Policy header presence. */
	hasCSP?: boolean;
	/** Filter by X-Frame-Options header presence. */
	hasXFrameOptions?: boolean;
	/** Filter by X-Content-Type-Options header presence. */
	hasXContentTypeOptions?: boolean;
	/** Filter by Strict-Transport-Security header presence. */
	hasHSTS?: boolean;
	/**
	 * Field to sort results by. Unset = plain BINARY URL order
	 * (`url_sort_key`); explicit `'url'` = natural numeric-aware URL order
	 * (`natural_url_rank`) — the same unset-vs-explicit split `checkHeaders`
	 * (live) has always had, preserved here so both orders stay reachable on
	 * the fast path (see `HeaderChecksEffectiveSortBy`). The four
	 * {@link HeaderPresenceKey} values sort on their boolean columns.
	 */
	sortBy?: 'url' | HeaderPresenceKey;
	/** Sort direction. Defaults to `'asc'`. */
	sortOrder?: SortOrder;
	/** Maximum number of results to return. Defaults to 100. */
	limit?: number;
	/**
	 * Opaque keyset cursor from a previous {@link CursorPaginatedHeaderCheckList}'s
	 * `nextCursor`/`prevCursor`. Mutually exclusive with `offset` — when both
	 * are supplied, `cursor` wins. Omit for the first page.
	 */
	cursor?: string;
	/**
	 * Direction to walk from `cursor`: `'next'` (forward, default) or
	 * `'prev'` (backward). Ignored when `cursor` is omitted.
	 */
	direction?: 'next' | 'prev';
	/**
	 * Row offset for page-number jumps (MPA pagination). Mutually exclusive
	 * with `cursor`.
	 */
	offset?: number;
}

/**
 * Paginated result wrapper for
 * {@link import('./list-viewer-header-checks.js').listViewerHeaderChecks} —
 * {@link PaginatedHeaderCheckList} plus keyset cursors for virtual-scroll
 * continuation.
 */
export interface CursorPaginatedHeaderCheckList extends PaginatedHeaderCheckList {
	/**
	 * Opaque cursor to fetch the next page in the current sort order, or
	 * `null` when this is the last page.
	 */
	nextCursor: string | null;
	/**
	 * Opaque cursor to fetch the preceding page, or `null` when this is
	 * already the first page.
	 */
	prevCursor: string | null;
}

/**
 * A node in the internal-page link graph (one internal HTML page).
 */
export interface GraphNode {
	/** The page URL (also the node identifier). */
	url: string;
	/** HTTP status code. */
	status: number | null;
	/** Number of incoming internal links (used for node sizing). */
	inDegree: number;
	/** Provenance label — see {@link PageSource}. Used by the graph view to color nodes by ingestion channel. */
	source: PageSource;
}

/**
 * A directed edge in the link graph (a link from one internal page to another).
 */
export interface GraphEdge {
	/** Source page URL. */
	source: string;
	/** Destination page URL. */
	target: string;
}

/**
 * The internal-page link graph: nodes (internal HTML pages) and the directed
 * edges between them. External pages, non-HTML pages, redirects, and
 * self-links are excluded.
 */
export interface LinkGraph {
	/** The internal HTML page nodes (capped to the top in-degree nodes when `limit` is set). */
	nodes: GraphNode[];
	/** Distinct directed links between the included nodes. */
	edges: GraphEdge[];
	/** Whether nodes were truncated to `limit` (more internal pages exist than returned). */
	truncated: boolean;
}

/**
 * Options for `getLinkGraph`.
 */
export interface GetLinkGraphOptions {
	/**
	 * Maximum number of nodes to return, keeping the highest in-degree pages
	 * (equal in-degrees in node-row order). Omit for all internal pages. A
	 * fraction is cut down, and a limit of 0 or less keeps no nodes (and still
	 * reports `truncated` when there are pages).
	 */
	limit?: number;
}

/**
 * One `anchor_edges` row as `scanAnchorEdges` hands it over: the page that
 * links and the page it links to, by `content_items.id`.
 * @example
 * const row: AnchorEdgeRow = { pageId: 12, hrefId: 40 };
 */
export interface AnchorEdgeRow {
	/** `anchor_edges.page_id`: the page the anchor is on. */
	pageId: number;
	/** `anchor_edges.href_page_id`: the page the anchor points at. */
	hrefId: number;
}

/**
 * A growable list of edges between nodes, each held as a pair of `u32` node
 * indexes (8 bytes an edge). Created by `createEdgeBuffer`.
 * @example
 * const edges = createEdgeBuffer();
 * edges.add(0, 3);
 * edges.each((from, to) => console.log(from, to)); // 0 3
 */
export interface EdgeBuffer {
	/**
	 * Appends an edge. Not named `push`, and `each` below not `forEach`: lint
	 * rules written for arrays rewrite calls to those names (merging
	 * consecutive `push` calls, turning `forEach` into a `for...of` over
	 * `entries()`), which breaks a method that takes two numbers.
	 */
	add(from: number, to: number): void;
	/** How many edges the buffer holds. */
	readonly size: number;
	/** Calls `callback` with every edge, in the order they were added. */
	each(callback: (from: number, to: number) => void): void;
}

/**
 * Options for `scanAnchorEdges`.
 * @example
 * const options: ScanAnchorEdgesOptions = {
 * 	knex: accessor.getKnex(),
 * 	onChunk: (rows) => console.log(rows.length),
 * };
 */
export interface ScanAnchorEdgesOptions {
	/** The archive's knex instance. */
	knex: Knex;
	/**
	 * Called with each chunk of edges, in `(page_id, href_page_id)` order, never
	 * empty. The next chunk is read once the returned promise (if any) settles.
	 */
	onChunk: (rows: readonly AnchorEdgeRow[]) => void | Promise<void>;
	/** Rows read per chunk. Defaults to 100,000. */
	chunkSize?: number;
}

/**
 * One failure record before aggregation, shared by the error-reader helpers
 * (`readPageErrors` / `readCrawlErrors` / `readErrorLog`) and by
 * `getErrorKinds` / `resolveFailedPageMessages` consumers.
 *
 * The cause is intentionally NOT recorded here — classification is performed
 * on read by `classifyErrorKind` so the same archive yields the same groups
 * regardless of when it was crawled.
 */
export interface ErrorRecord {
	/** URL the failure is about, or `null` when unknown / process-level. */
	url: string | null;
	/** Raw message used to classify the cause. */
	message: string;
	/**
	 * Epoch ms the failure was recorded, or `null` when the source carries no
	 * timestamp (`error.log`'s plain-text lines). Used by `getErrorKinds` to
	 * decide {@link FailureAttribution} against recorded `network_outages`
	 * windows.
	 */
	createdAt: number | null;
}

/**
 * Options for {@link import('./get-error-kinds.js').getErrorKinds}.
 */
export interface GetErrorKindsOptions {
	/** Exact host to filter to — used by the detail pane's host×kind lookup. */
	host?: string;
	/** Exact kind to filter to — the list's kind column filter, or half of the detail pane's lookup key. */
	kind?: ErrorKind;
	/** Exact {@link FailureAttribution} to filter to — the list's attribution column filter. */
	attribution?: FailureAttribution;
	/** Field to sort results by. */
	sortBy?: 'host' | 'kind' | 'count';
	/** Sort direction. Defaults to `desc` when sorting by `count`, `asc` otherwise. */
	sortOrder?: SortOrder;
	/** Maximum rows to return. Omit to return every matching row (the CLI's whole-archive contract). */
	limit?: number;
	/** Rows to skip from the start. Defaults to 0. */
	offset?: number;
}

/**
 * Options for {@link import('./get-viewer-error-kinds.js').getViewerErrorKinds}
 * — the read-model fast-path counterpart of {@link GetErrorKindsOptions}. A
 * separate interface (rather than widening `GetErrorKindsOptions.kind`/
 * `.attribution` themselves) because that type is also consumed by the
 * live `getErrorKinds` (still equality-filtered) and by the CLI's
 * `dispatch-query.ts`/MCP server — widening it there would let an array
 * silently reach code that only compares a scalar.
 */
export interface GetViewerErrorKindsOptions extends Omit<
	GetErrorKindsOptions,
	'kind' | 'attribution'
> {
	/** Exact kind(s) to filter to, OR'd together — the list's kind column filter, or half of the detail pane's lookup key. */
	kind?: ErrorKind | ErrorKind[];
	/** Exact {@link FailureAttribution} value(s) to filter to, OR'd together — the list's attribution column filter. */
	attribution?: FailureAttribution | FailureAttribution[];
}

/**
 * One host×kind row — every distinct (host, kind) pair present in the
 * archive's failure records gets exactly one row.
 */
export interface ErrorKindEntry {
	/** Hostname extracted from the failing URL, or `(unknown)` / `(invalid)` sentinels. */
	host: string;
	/** The classified cause shared by every failure in this row. */
	kind: ErrorKind;
	/**
	 * See {@link FailureAttribution}. A given (host, kind) pair can appear as
	 * two rows — one `'site'`, one `'network'` — when some of its failure
	 * records fall inside a recorded `network_outages` window and some do
	 * not.
	 */
	attribution: FailureAttribution;
	/** Total failure records for this host×kind×attribution triple. */
	count: number;
	/** Up to a capped number of representative failing URLs for this pair (see `getErrorKinds`). */
	sampleUrls: string[];
	/** Failure records for this pair beyond the `sampleUrls` cap; `0` means none were dropped. */
	overflowedCount: number;
}

/**
 * Archive-wide totals accompanying {@link ErrorKindsResult.items} — computed
 * before the `host`/`kind` filters are applied, so the summary line above the
 * list stays stable while the user filters.
 */
export interface ErrorKindFacets {
	/** Total failure records across the whole archive, ignoring `host`/`kind` filters. */
	totalRecords: number;
	/**
	 * Where the error-channel (DNS/connection/TLS) records came from:
	 * `crawl_errors` for archives crawled after structured capture landed,
	 * `error.log` for older archives parsed on read, or `none` when neither
	 * yielded rows. `page_errors` (scrape-path) is always merged in regardless.
	 */
	channelSource: 'crawl_errors' | 'error.log' | 'none';
}

/** Result of {@link import('./get-error-kinds.js').getErrorKinds}. */
export interface ErrorKindsResult {
	/** Matching host×kind rows for the requested page. */
	items: ErrorKindEntry[];
	/** Total matching rows before `limit`/`offset` slicing (drives the list's pagination). */
	total: number;
	/** Archive-wide totals, unaffected by `host`/`kind` filters. */
	facets: ErrorKindFacets;
}

/**
 * Sub-progress snapshot reported while {@link buildViewerReadModel} runs
 * whichever phase most recently started (see the `onPhase` callback and
 * {@link ViewerReadModelBuildPhase}). Originally scoped to the `viewer_pages`
 * insert only (issue #112: 400k pages take minutes, a build must not look
 * hung) — issue #294 reused the same shape for every other phase with a
 * natural N/M count, and the unit therefore varies by phase: inserted rows
 * (`buildingPages`, `buildingDirectoryTree`, `buildingTechnologySummary`,
 * `buildingIsolatedComponents`, `buildingHeaderChecks`), backfilled pages
 * (the three backfill phases), completed computations (`computingSummary`,
 * always out of 3), keyset-cursor ids scanned up to / max id
 * (`loadingPageRows`, `loadingTechnologyRows`, `buildingAnchorFacts`,
 * `buildingGraph`, `buildingResources`, `buildingResourceGroups`,
 * `buildingImages`, `buildingDuplicateGroups`), completed scan passes (`buildingMismatches`,
 * always out of 6), and indexes created (`creatingIndexes`). The field names stayed put across that reuse to
 * avoid a breaking type change; treat them as "units done" / "units total"
 * for whichever phase is current, not literally `viewer_pages` rows unless
 * that's the phase in progress.
 */
export interface ViewerReadModelBuildProgress {
	/** Units completed so far for the current phase, including this update. */
	insertedRows: number;
	/** Total units the current phase will process, known upfront. */
	totalRows: number;
}

/**
 * A named step within {@link buildViewerReadModel}'s single build pass, in
 * the order they run (issue #294) — without `onPhase`, a multi-minute
 * stretch in any step is indistinguishable from a hang. Almost every phase
 * also reports sub-progress via `onProgress` (see
 * {@link ViewerReadModelBuildProgress} for the per-phase unit); the
 * exceptions are `committing`/`checkpointing` (a single transaction
 * COMMIT and a single `wal_checkpoint` PRAGMA — one synchronous statement
 * each, no countable unit, but long enough on a large archive to need their
 * own labels; the libsql binding does not expose SQLite's progress-handler
 * hook, so intra-statement progress is not implementable). `loadingPageRows`
 * additionally begins with a short numberless stretch (table drop/create,
 * the `viewer_url_refs` INSERT, and — on a `fromList` archive only —
 * `computeFromListAllowedPageIds`'s chunked root lookups; all single
 * statements or `roots.length`-proportional, the same order of magnitude)
 * before its id-scan numbers start.
 */
export type ViewerReadModelBuildPhase =
	| 'backfillingBodyHash'
	| 'backfillingAliasOfId'
	| 'backfillingDedupeCapEventId'
	| 'computingSummary'
	| 'loadingPageRows'
	| 'loadingTechnologyRows'
	| 'buildingPages'
	| 'buildingDirectoryTree'
	| 'buildingTechnologySummary'
	| 'buildingIsolatedComponents'
	| 'buildingAnchorFacts'
	| 'buildingGraph'
	| 'buildingResources'
	| 'buildingResourceGroups'
	| 'buildingImages'
	| 'buildingHeaderChecks'
	| 'buildingDuplicateGroups'
	| 'buildingMismatches'
	| 'creatingIndexes'
	| 'committing'
	| 'checkpointing';

/**
 * Options for {@link buildViewerReadModel} and {@link ensureViewerReadModel}.
 */
export interface BuildViewerReadModelOptions {
	/**
	 * Called with sub-progress for whichever phase most recently started —
	 * see {@link ViewerReadModelBuildProgress} for the per-phase unit. Omit
	 * to build silently (the default for callers that don't need progress,
	 * e.g. tests).
	 * @param progress - The current sub-progress.
	 */
	onProgress?: (progress: ViewerReadModelBuildProgress) => void;
	/**
	 * Called once at the start of each named phase, in the fixed order
	 * {@link ViewerReadModelBuildPhase} lists them — see that type's docs for
	 * why this exists alongside `onProgress`. Omit for a silent build (the
	 * default).
	 * @param phase - The phase that is starting.
	 */
	onPhase?: (phase: ViewerReadModelBuildPhase) => void;
}

/**
 * One flat node in a directory tree, as returned by {@link getDirectoryTree}
 * and {@link listDirectoryChildren}. `parentNodeId` is the only structural
 * link — callers reconstruct the nested UI tree client-side from this flat
 * list, since neither endpoint recurses server-side.
 *
 * The tree covers only pages the crawl took on as targets: every count column
 * excludes both `status = 404` rows (no page exists behind a 404 URL) and
 * `isExternal` rows (URLs known only as link targets — for a scope of
 * `example.com/path/to/` that includes same-host subpaths like
 * `example.com/others/`). Such a row is neither counted nor attached as a
 * membership, and a directory whose pages are all excluded has no node at all.
 * The excluded pages remain reachable through the Pages view's `status` and
 * `isExternal` filters.
 *
 * `isExternal` is not a URL-path test, so a node's `path` may legitimately sit
 * outside the scope path: an out-of-scope URL that an in-scope request
 * redirects to (a soft-404 error page, typically) is recorded as internal and
 * gets its own node. The build-time rules live in `buildDirectoryTreeRows`.
 *
 * Because of that, a root node's `descendantPageCount` is NOT comparable to
 * {@link SummaryResult}'s `totalPages`, which counts external pages too.
 * Do not present the two as the same number.
 */
export interface DirectoryTreeNode {
	/** This node's unique id — stable across `getDirectoryTree`/`listDirectoryChildren` calls. */
	nodeId: number;
	/** The parent directory's `nodeId`, or `null` for a host's root node. */
	parentNodeId: number | null;
	/** This node's own path segment (e.g. `"2024"` for `/blog/2024/`), or `''` for a host's root node. */
	name: string;
	/** This node's full path from the root (e.g. `/blog/2024/`, or `/` for a root node). */
	path: string;
	/** This node's depth — a host's root node is `0`, incrementing by 1 per path segment. */
	depth: number;
	/** Count of immediate child directory nodes (not pages) under this node. */
	directChildDirCount: number;
	/** Count of pages attached directly to this node. */
	directPageCount: number;
	/**
	 * `directChildDirCount + directPageCount`. The two addends are
	 * precomputed at read-model build time; the sum itself is a trivial O(1)
	 * SQL addition over those two already-fetched columns at query time —
	 * never a `COUNT`/`GROUP BY` scan over `viewer_directory_nodes` or
	 * `viewer_directory_pages`.
	 */
	childCount: number;
	/** Total pages in this node's entire subtree, including its own `directPageCount`. */
	descendantPageCount: number;
	/**
	 * Subset of `descendantPageCount` that is internal (in-scope) — every page
	 * in the subtree, since out-of-scope pages never enter the tree. Equal to
	 * `descendantPageCount`.
	 */
	internalDescendantPageCount: number;
	/**
	 * Subset of `descendantPageCount` that is external (out-of-scope) — always
	 * `0`, since out-of-scope pages are excluded from the tree entirely.
	 * Retained so this shape stays stable.
	 */
	externalDescendantPageCount: number;
	/**
	 * Subset of `directPageCount` classified as the `html` category by
	 * `classifyContentType` — images, PDFs, and other non-HTML resources
	 * crawled directly under this node count toward `directPageCount` but
	 * not here.
	 */
	directHtmlPageCount: number;
	/**
	 * Subset of `descendantPageCount` classified as `html`, including this
	 * node's own `directHtmlPageCount`. Use this (not `descendantPageCount`)
	 * when showing "how many pages" a subtree has, since "pages" implies
	 * HTML documents, not every crawled resource type.
	 */
	descendantHtmlPageCount: number;
	/**
	 * `true` iff `directChildDirCount > 0` — whether this node has child
	 * directories to expand via `listDirectoryChildren`/
	 * `/api/directory-tree/children`. Deliberately excludes `directPageCount`
	 * — direct pages surface via the separate `/api/directory-tree/pages`
	 * panel, not as additional expandable tree rows.
	 */
	hasChildren: boolean;
}

/** One host's worth of initial (depth ≤ 3) directory-tree nodes — see {@link getDirectoryTree}. */
export interface DirectoryTreeRoot {
	/** The host (hostname:port) this tree belongs to. */
	rootKey: string;
	/** This root's flat, depth ≤ 3 node list, ordered by path. */
	nodes: DirectoryTreeNode[];
}

/** Options for {@link listDirectoryChildren}. */
export interface ListDirectoryChildrenOptions {
	/** The parent node whose direct child directories to list. */
	nodeId: number;
	/** Defensive cap on returned rows. Defaults to 1000 — not a pagination contract, a directory realistically never has more child directories than this. */
	limit?: number;
}

/** One directory-tree page-list entry, joined against `viewer_pages` for display — see {@link listDirectoryPages}. */
export interface DirectoryPageListItem {
	/** The page's id. */
	pageId: number;
	/** The page's absolute URL. */
	url: string;
	/** The page's `<title>` text, or `null` when absent. */
	title: string | null;
	/** HTTP status code, or `null` for not-yet-classified/errored rows. */
	status: number | null;
	/** The page's {@link ContentTypeCategory}. */
	contentCategory: string;
}

/** Options for {@link listDirectoryPages}. */
export interface ListDirectoryPagesOptions {
	/** The directory node whose direct pages to list (never its descendants). */
	nodeId: number;
	/**
	 * Opaque cursor from a previous {@link CursorPaginatedDirectoryPageList}'s
	 * `nextCursor`. Omit for the first page.
	 */
	cursor?: string;
	/** Maximum number of results to return. Defaults to 100. */
	limit?: number;
}

/**
 * Cursor-paginated result of {@link listDirectoryPages}. Forward-only (no
 * `prevCursor`) — unlike {@link CursorPaginatedPageList}, this endpoint has
 * no virtual-scroll-upward requirement to support.
 */
export interface CursorPaginatedDirectoryPageList {
	/** The page-list items for this page. */
	items: DirectoryPageListItem[];
	/** Opaque cursor to fetch the next page, or `null` when this is the last page. */
	nextCursor: string | null;
}

/**
 * One entry of a {@link import('./compute-directory-distribution.js').computeDirectoryDistribution}
 * result — a first-path-segment directory and how many of the input pages
 * fall under it.
 */
export interface DirectoryDistributionEntry {
	/** The directory URL (`<scheme>//<host>/<first-segment>/`, or `<scheme>//<host>/` for the root). */
	directory: string;
	/** Number of input pages whose path falls under `directory`. */
	pageCount: number;
}

/**
 * One `page_templates.template_key` group's summary — see
 * {@link import('./list-page-template-clusters.js').listPageTemplateClusters}.
 *
 * `templateKey` itself is an opaque page-cluster blocking key
 * (e.g. `["css:166e4235afcb8b15","cluster:0"]`) — the `css:` hash cannot be
 * reversed to a filename, and a `path:` segment reflects only the shallow
 * blocking depth, not this cluster's actual member set after cross-block
 * merging. `commonDirectories` / `commonStylesheetUrls` are computed fresh
 * from this cluster's actual member pages instead of parsed out of the key,
 * which is what makes them a meaningful, human-readable substitute for it.
 */
export interface TemplateClusterSummary {
	/** The raw `page_templates.template_key` value for this cluster. */
	templateKey: string;
	/**
	 * The cluster's human-facing label. Stored (`provisional: false`) when
	 * the classification wrote `page_template_labels`; otherwise computed on
	 * read with the same numbering rules but no previous run to inherit from
	 * (`provisional: true`) — such a label is not guaranteed to survive the
	 * next classification of the archive, which is what stores one. `null` only when
	 * the archive is classified but this cluster has no stored label while
	 * others do (a partially written table; not expected in practice).
	 */
	label: TemplateClusterLabel | null;
	/** Number of pages classified under `templateKey`. */
	pageCount: number;
	/**
	 * The top-N first-path-segment directories by member-page count — see
	 * {@link import('./compute-directory-distribution.js').computeDirectoryDistribution}
	 * for why this is a frequency distribution rather than a single deepest
	 * common prefix (a large cluster's pages routinely span more than one
	 * top-level section, and a single shared-prefix directory collapses that
	 * down to the site root, hiding the sectional pattern entirely).
	 */
	commonDirectories: DirectoryDistributionEntry[];
	/**
	 * Stylesheet URLs referenced by every member page — see
	 * {@link import('./compute-css-intersection.js').computeCssIntersection}
	 * for why this is a simplified approximation of the cluster's actual
	 * `css:<hash>` basis, not an exact reconstruction of it.
	 */
	commonStylesheetUrls: string[];
	/**
	 * Deduplicated filenames derived from `commonStylesheetUrls` — see
	 * {@link import('./compute-stylesheet-file-names.js').computeStylesheetFileNames}.
	 * Precomputed server-side rather than in the viewer frontend because the
	 * underlying URL parser depends on a Node-only module the browser build
	 * cannot use (see that function's own JSDoc).
	 */
	commonStylesheetFileNames: string[];
	/**
	 * page-cluster's cluster-selection evidence for this
	 * `templateKey`, summarized for API transport — see
	 * {@link import('./summarize-template-cluster-reason.js').summarizeTemplateClusterReason}.
	 * `null` (not omitted) means "no reason available for this cluster",
	 * which covers three distinct cases the caller cannot tell apart from
	 * this field alone: a pre-cluster-reason archive (no
	 * `page_template_clusters` table), a read-only connection that skips
	 * schema self-heal, or a cluster page-cluster classified but
	 * did not emit a reason for (the classification
	 * carries no reason in that case).
	 */
	reason: TemplateClusterReasonSummary | null;
}

/** A {@link TemplateLabel} as served to the template clusters view — see {@link TemplateClusterSummary.label}. */
export interface TemplateClusterLabel extends TemplateLabel {
	/** `true` when computed on read for an archive classified before labels were stored. */
	provisional: boolean;
}

/**
 * One landmark type's commonality across a cluster's member pages,
 * summarized from `TemplateClusterReason.landmarks` for API transport.
 */
export interface TemplateClusterLandmarkSummary {
	/** Which landmark type this row describes. */
	type: TemplateClusterLandmarkType;
	presenceRate: number;
	chromeRate: number;
	memberCountWithInstance: number;
	/** First `shellTokenCount` tokens only — see `shellTokenCount` for the full count. */
	shellTokens: string[];
	/** Total number of shell tokens found, independent of how many `shellTokens` carries. */
	shellTokenCount: number;
}

/**
 * API-transport summary of one cluster's page-cluster
 * cluster-selection evidence — see
 * {@link import('./summarize-template-cluster-reason.js').summarizeTemplateClusterReason}
 * for why this is a trimmed view of the verbatim
 * `page_template_clusters.reason_json` payload rather than the payload
 * itself.
 */
export interface TemplateClusterReasonSummary {
	/**
	 * The member count page-cluster used to derive this reason.
	 * **Not the same as `TemplateClusterSummary.pageCount`** — for a cluster
	 * of a block the classifier clustered from a sample (its similarity table
	 * exceeded the memory budget, or the blocks clustered whole would hold
	 * too many pages), this counts the sampled members, not the cluster's
	 * true page count. Never display this as a page count.
	 */
	clusteredMemberCount: number;
	blocking: TemplateClusterBlockingEvidence[];
	/**
	 * The `kind:'css'` entries in `blocking`, combined into one set and
	 * deduplicated — see `compute-css-intersection.ts`'s own JSDoc for how
	 * this differs from `TemplateClusterSummary.commonStylesheetUrls`.
	 */
	distinctiveStylesheetUrls: string[];
	/** Filenames derived from `distinctiveStylesheetUrls`. */
	distinctiveStylesheetFileNames: string[];
	/** First `structuralCoreTokenCount` tokens only. */
	structuralCoreTokens: string[];
	structuralCoreTokenCount: number;
	/** Stable order: header, footer, nav, aside, form, search. */
	landmarks: TemplateClusterLandmarkSummary[];
	siblingClusterKeys: string[];
}

/**
 * Result of {@link import('./list-page-template-clusters.js').listPageTemplateClusters}.
 */
export interface TemplateClusterListResult {
	/**
	 * Whether template classification has ever been run on this
	 * archive. `false` covers both "no `page_templates` table" (an archive
	 * created before classification existed) and "table exists but has zero
	 * rows" (a fresh archive always provisions the table via
	 * `createTemplateTables`, whether or not it was ever classified, e.g.
	 * crawled with `--skip-templates`) — table
	 * presence alone cannot tell those apart, and the viewer must not
	 * confuse either with "ran, and found zero clusters" (a case that
	 * cannot otherwise occur: any row in `page_templates` belongs to some
	 * cluster).
	 */
	hasClassification: boolean;
	/** Empty when `hasClassification` is `false`. */
	clusters: TemplateClusterSummary[];
}

/**
 * One distinct console message / page error, aggregated across every page
 * it occurred on — see
 * {@link import('./list-console-logs.js').listConsoleLogs}.
 */
export interface ConsoleLogSummaryEntry {
	/** `console_log_items.id`. */
	consoleLogId: number;
	/** The console message type, or `'pageerror'` for an uncaught exception. */
	type: string;
	/** The message text, or the error's `message` for `pageerror` entries. */
	text: string;
	/** Source file URL the message was logged from, or `null` if unavailable. */
	locationUrl: string | null;
	/** Source line number, or `null` if unavailable. */
	locationLine: number | null;
	/** Distinct pages this message occurred on. */
	pageCount: number;
	/** Total occurrences across every page (a page may log the same message more than once). */
	totalCount: number;
}

/**
 * Options for {@link import('./list-console-logs.js').listConsoleLogs}.
 */
export interface ListConsoleLogsOptions {
	/** Filter to one or more console message types (or `'pageerror'`), OR'd together. */
	type?: string | string[];
	/** Field to sort results by. Defaults to `'totalCount'`. */
	sortBy?: 'totalCount' | 'pageCount' | 'text' | 'type';
	/** Sort direction. Defaults to `'desc'`. */
	sortOrder?: SortOrder;
	/** Maximum number of results. Defaults to 100. */
	limit?: number;
	/** Number of results to skip. Defaults to 0. */
	offset?: number;
}

/**
 * One page occurrence of a console message / page error — see
 * {@link import('./get-page-console-logs.js').getPageConsoleLogs}.
 */
export interface PageConsoleLogEntry {
	/** The console message type, or `'pageerror'` for an uncaught exception. */
	type: string;
	/** The message text, or the error's `message` for `pageerror` entries. */
	text: string;
	/**
	 * Arguments passed to the console call, decoded from `json_refs`, or
	 * `null` when there were no arguments or the payload could not be
	 * decoded.
	 */
	args: unknown[] | null;
	/** Source file URL the message was logged from, or `null` if unavailable. */
	locationUrl: string | null;
	/** Source line number, or `null` if unavailable. */
	locationLine: number | null;
	/** Source column number, or `null` if unavailable. */
	locationColumn: number | null;
	/** Stack trace text, present only for `pageerror` entries. */
	stack: string | null;
	/** Epoch ms this occurrence was captured. */
	ts: number;
}

/**
 * One input URL's match result against the archive, from
 * {@link import('./match-url-list.js').matchUrlList}.
 *
 * Diagnostic shape, not the Page List row shape (`PageListStreamRow`): reads
 * `content_items`/`url_refs` directly rather than `viewer_pages`, so it
 * covers external URLs, non-HTML resources, and skipped pages the Page List
 * row set excludes — the point of `query match-urls` is answering "is this
 * URL in the archive at all, and in what state", not "is it in the report".
 */
export interface UrlMatchResult {
	/** The input URL exactly as given (not normalized). */
	url: string;
	/** The normalized form matched against the archive, or `null` when `url` could not be normalized (unparseable, or a non-HTTP scheme). */
	normalizedUrl: string | null;
	/** Whether a `content_items` row matched `normalizedUrl`. */
	found: boolean;
	/** `content_items.id`, or `null` when `found` is `false`. */
	pageId: number | null;
	/** HTTP status code, or `null` when unknown/not found. */
	status: number | null;
	/** HTTP status text, or `null` when unknown/not found. */
	statusText: string | null;
	/** Raw `Content-Type` response header value, or `null`. */
	contentType: string | null;
	/** The page's `<title>` text, or `null` when absent/never rendered/not found. */
	title: string | null;
	/** Whether the matched row is external, or `null` when not found. */
	isExternal: boolean | null;
	/**
	 * `content_items.is_target`: whether the row was scraped as a crawl target,
	 * or `null` when not found. An internal row with `false` is one whose
	 * metadata alone was fetched, that was only imported by an inventory, or
	 * that was merely discovered (`status` may be `null`); it is left out of
	 * the Page List, Summary and `report --urls` (unless it is a redirect
	 * source — see `redirectDestUrl`). External and skipped rows are also
	 * `false`; an external row is in the Page List only when it was fetched
	 * (`content_items.scraped`), whatever this value is.
	 */
	isTarget: boolean | null;
	/** Whether the matched row was intentionally skipped, or `null` when not found. */
	isSkipped: boolean | null;
	/** `content_items.skip_reason`, or `null` when not skipped / not found. */
	skipReason: string | null;
	/** Epoch ms of the first successful crawl, or `null` when never scraped/not found. */
	firstCrawledAt: number | null;
	/** Epoch ms of the most recent crawl, or `null` when never scraped/not found. */
	lastCrawledAt: number | null;
	/**
	 * The final redirect destination's URL, pre-flattened at write time (see
	 * `content_items.redirect_dest_id`'s docs in ARCHITECTURE.md) — `null`
	 * when the matched row is not a redirect source, or when not found.
	 */
	redirectDestUrl: string | null;
}

/**
 * One directory filter, parsed by
 * {@link import('./parse-page-directory-prefix.js').parsePageDirectoryPrefix}
 * from either spelling a caller may supply (full URL or pathname only).
 * Matched against `viewer_pages.hostname` / `path_sort_key` by the report
 * readers and against `url_refs.url` by `listPages` and the HTML searches.
 */
export interface PageDirectoryPrefix {
	/**
	 * The host the filter is scoped to (lowercased by WHATWG URL parsing,
	 * port excluded), or `null` for a pathname-only filter, which matches
	 * the path on every host in the archive.
	 */
	hostname: string | null;
	/**
	 * The pathname prefix, normalised to a leading slash, collapsed repeated
	 * slashes and no trailing slash (`/blog`), or `''` for a filter that
	 * names a host (or the site root) without narrowing the path.
	 */
	pathname: string;
}

/**
 * Options for {@link import('./search-html.js').searchHtml}.
 */
export interface SearchHtmlOptions extends HtmlSnapshotPageFilters {
	/**
	 * Search pattern: a plain string is matched as a literal substring;
	 * `/source/flags` is a regular expression in the syntax of Rust's `regex`
	 * crate (no backreferences or look-around; matching time linear in the
	 * document). The match unit is a Unicode scalar value, `\d` `\w` `\s`
	 * `\b` follow Unicode, `.` stops at `\r` and `\n`. Flags `i` `m` `s` take
	 * effect, `g` and `u` are always on, `d` `v` `y` are rejected. A pattern
	 * that matches the empty string is rejected. See `compileSearchPattern`.
	 */
	pattern: string;
	/**
	 * Take `pattern` as plain text even when it has the `/…/flags` form, so a
	 * literal such as `/static/images/` can be searched (default `false`).
	 */
	literal?: boolean;
	/** Maximum number of matching pages to return (default 100; `0` returns only counts). */
	limit?: number;
	/** Number of matching pages to skip (default 0). */
	offset?: number;
	/**
	 * Snippet window size in Unicode scalar values, a non-negative integer up to
	 * 4,294,967,295 (default 160; `0` gives an empty snippet). Anything else is a `RangeError`.
	 */
	snippetLength?: number;
	/**
	 * Called after each scanned chunk with a human-readable status line
	 * (`Scanning HTML snapshots: <done> / <total>`). Omit for silent.
	 */
	onProgress?: (message: string) => void;
	/**
	 * Stops the scan when it aborts: the call rejects with the signal's reason,
	 * and the native search stops at its next snapshot. Omit to run to the end.
	 */
	signal?: AbortSignal;
}

/** One page whose stored HTML snapshot matched a {@link SearchHtmlOptions.pattern}. */
export interface SearchHtmlItem {
	/** The page URL. */
	url: string;
	/** Number of non-overlapping occurrences of the pattern in the page's HTML. */
	matchCount: number;
	/** Whitespace-collapsed window around the first occurrence. */
	snippet: string;
}

/** Result of {@link import('./search-html.js').searchHtml}. */
export interface SearchHtmlResult {
	/** Matching pages in page-id order, sliced by `offset` / `limit`. */
	items: SearchHtmlItem[];
	/** Total number of matching pages (before `offset` / `limit`). */
	total: number;
	/** Applied offset. */
	offset: number;
	/** Applied limit. */
	limit: number;
	/** Number of distinct HTML snapshots that were decompressed and scanned. */
	scannedSnapshots: number;
	/** Number of in-scope pages that have a stored HTML snapshot. */
	candidatePages: number;
}

/**
 * Options for {@link import('./match-selector/match-selector.js').matchSelector}.
 */
export interface MatchSelectorOptions extends HtmlSnapshotPageFilters {
	/**
	 * CSS selector list to look for in the stored HTML. Limited to the
	 * grammar a single pass over the markup can evaluate exactly (compound
	 * selectors, descendant / child combinators, `:first-child`,
	 * `:nth-child()`, `:first-of-type`, `:nth-of-type()`, `:not(compound)`).
	 */
	selector: string;
	/** Maximum number of matching pages to return (default 100; `0` returns only counts). */
	limit?: number;
	/** Number of matching pages to skip (default 0). */
	offset?: number;
	/**
	 * Called after each scanned chunk with a human-readable status line
	 * (`Scanning HTML snapshots: <done> / <total>`). Omit for silent.
	 */
	onProgress?: (message: string) => void;
	/**
	 * Stops the scan when it aborts: the call rejects with the signal's reason,
	 * and the native judging stops at its next snapshot. Omit to run to the end.
	 */
	signal?: AbortSignal;
}

/** One page whose stored HTML snapshot contains an element matching the selector. */
export interface MatchSelectorItem {
	/** The page id (`content_items.id`). */
	pageId: number;
	/** The page URL. */
	url: string;
}

/** Result of {@link import('./match-selector/match-selector.js').matchSelector}. */
export interface MatchSelectorResult {
	/** The selector as given. */
	selector: string;
	/** Matching pages in page-id order, sliced by `offset` / `limit`. */
	items: MatchSelectorItem[];
	/** Total number of matching pages (before `offset` / `limit`). */
	total: number;
	/** Applied offset. */
	offset: number;
	/** Applied limit. */
	limit: number;
	/** Number of distinct HTML snapshots that were decompressed and examined. */
	scannedSnapshots: number;
	/** Number of in-scope pages that have a stored HTML snapshot. */
	candidatePages: number;
	/** Snapshots the ordered-literal prefilter rejected without reading their elements. */
	prefilteredSnapshots: number;
	/** Snapshots that needed the open-element stack. */
	tokenizedSnapshots: number;
	/** Distinct snapshots that contain a matching element. */
	matchedSnapshots: number;
}

/**
 * Options for {@link import('./list-pages-by-resource.js').listPagesByResource}.
 * At least one of `urlPattern` / `contentTypeCategory` is required.
 */
export interface ListPagesByResourceOptions {
	/** SQL LIKE pattern matched against the resource URL. */
	urlPattern?: string;
	/** Restrict to resources of this Content-Type category (e.g. `font`). */
	contentTypeCategory?: ContentTypeCategory;
	/** Restrict to external (true) or internal (false) resources. */
	isExternal?: boolean;
	/** Restrict to resources with this HTTP status. */
	status?: number;
	/** Maximum number of pages (default 100). */
	limit?: number;
	/** Number of pages to skip (default 0). */
	offset?: number;
	/** Maximum matched resource URLs sampled per page (default 20). */
	resourcesLimit?: number;
}

/** One page that loads at least one resource matching the filter. */
export interface PageByResourceItem {
	/** The page URL. */
	url: string;
	/** Number of distinct matching resources the page references. */
	matchedResourceCount: number;
	/** Sample of matching resource URLs, capped by `resourcesLimit`. */
	matchedResources: string[];
}

/** Result of {@link import('./list-pages-by-resource.js').listPagesByResource}. */
export interface PagesByResourceResult {
	/** Pages ordered by page id. */
	items: PageByResourceItem[];
	/** Total number of pages with at least one matching resource. */
	total: number;
	/** Applied offset. */
	offset: number;
	/** Applied limit. */
	limit: number;
}

/** Options for {@link import('./get-resource-host-inventory.js').getResourceHostInventory}. */
export interface GetResourceHostInventoryOptions {
	/** Restrict to external (true) or internal (false) resources. */
	isExternal?: boolean;
	/** Sort field (default `resourceCount`). */
	sortBy?: 'resourceCount' | 'pageCount' | 'host';
	/** Sort direction (default `desc` for counts, `asc` for host). */
	sortOrder?: SortOrder;
	/** Maximum number of hosts (default 100). */
	limit?: number;
	/** Number of hosts to skip (default 0). */
	offset?: number;
}

/** One origin (host + port) that served sub-resources. */
export interface ResourceHostEntry {
	/** Resource host name. */
	host: string;
	/** Port, or `null` when the URL uses the scheme default. */
	port: number | null;
	/** Whether the resources are external to the crawl scope. */
	isExternal: boolean;
	/** Number of distinct resources served by this host. */
	resourceCount: number;
	/** Number of distinct pages referencing at least one of them. */
	pageCount: number;
	/** Resource count per Content-Type category (zero categories omitted). */
	categories: Partial<Record<ContentTypeCategory, number>>;
}

/** Result of {@link import('./get-resource-host-inventory.js').getResourceHostInventory}. */
export interface ResourceHostInventory {
	/** Hosts, sorted and sliced. */
	items: ResourceHostEntry[];
	/** Total number of hosts. */
	total: number;
	/** Applied offset. */
	offset: number;
	/** Applied limit. */
	limit: number;
}
