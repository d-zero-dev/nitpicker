/**
 * @module @nitpicker/query
 *
 * Archive lifecycle management and query functions for .nitpicker files.
 * Provides SQL-level filtering and aggregation for performance with
 * large datasets (10,000+ pages, 500,000+ records).
 */

export { applyEqualityOrInFilter } from './apply-equality-or-in-filter.js';
export { ArchiveManager } from './archive-manager.js';
export type { OpenResult } from './archive-manager.js';
export { backfillAliasOfId } from './viewer-read-model/backfill-alias-of-id.js';
export { backfillBodyHashFromHtmlBlobs } from './viewer-read-model/backfill-body-hash-from-html-blobs.js';
export { backfillDedupeCapEventId } from './viewer-read-model/backfill-dedupe-cap-event-id.js';
export { buildRedirectFromUrlsByDestId } from './report-export/build-redirect-from-urls-by-dest-id.js';
export { buildViewerReadModel } from './viewer-read-model/build-viewer-read-model.js';
export { buildViewerReadModelInWorker } from './viewer-read-model/worker/build-viewer-read-model-in-worker.js';
export { checkHeaders } from './check-headers.js';
export { classifyErrorKind } from '@nitpicker/archive/error-kind/classify-error-kind';
export { computeDirectoryDistribution } from './compute-directory-distribution.js';
export { computeIsolatedClusters } from './compute-isolated-clusters.js';
export { computeStylesheetFileNames } from './compute-stylesheet-file-names.js';
export { classifyContentType, CONTENT_TYPE_CATEGORIES } from './classify-content-type.js';
export { CONTENT_TYPE_RULES } from './content-type-rules.js';
export type {
	ContentTypeRule,
	MimeMatcher,
} from '@nitpicker/archive/populate-ref-tables/types';
export {
	IMAGE_SCAN_OUTCOMES,
	imageScanCodeToOutcome,
	imageScanOutcomeToCode,
} from './image-scan-outcome.js';
export { countDuplicateGroups } from './count-duplicate-groups.js';
export { countPagesByJsonLdType } from './count-pages-by-jsonld-type.js';
export { countPagesByTechnology } from './count-pages-by-technology.js';
export { countPageListHostnames } from './report-export/count-page-list-hostnames.js';
export { countPageListRows } from './report-export/count-page-list-rows.js';
export type {
	PageListRowFilterOptions,
	StreamPageListRowsOptions,
} from './report-export/types.js';
export { countViewerPagesTotal } from './count-viewer-pages-total.js';
export { dropViewerReadModel } from './viewer-read-model/drop-viewer-read-model.js';
export { ensureViewerReadModel } from './viewer-read-model/ensure-viewer-read-model.js';
export { ensureViewerReadModelInWorker } from './viewer-read-model/ensure-viewer-read-model-in-worker.js';
export { runViewerReadModelBackfillsInWorker } from './viewer-read-model/worker/run-viewer-read-model-backfills-in-worker.js';
export { findDuplicateBodies } from './find-duplicate-bodies.js';
export { findDuplicates } from './find-duplicates.js';
export { findMismatches } from './find-mismatches.js';
export { findUnmatchedPageListUrls } from './report-export/find-unmatched-page-list-urls.js';
export { getDirectoryTree } from './get-directory-tree.js';
export { getErrorKinds } from './get-error-kinds.js';
export { getDuplicatesFastPath } from './get-duplicates-fast-path.js';
export { getErrorKindsFastPath } from './get-error-kinds-fast-path.js';
export { getHeaderChecksFastPath } from './get-header-checks-fast-path.js';
export { getImagesFastPath } from './get-images-fast-path.js';
export { getInboundReferrerUrlsByPageIds } from './report-export/get-inbound-referrer-urls-by-page-ids.js';
export type { InboundReferrerDetail } from './report-export/types.js';
export { getOutboundLinkFactsByPageIds } from './report-export/get-outbound-link-facts-by-page-ids.js';
export type { OutboundLinkFacts } from './report-export/types.js';
export { getResourceFileCountsByPageIds } from './report-export/get-resource-file-counts-by-page-ids.js';
export type { ResourceFileCounts } from './report-export/types.js';
export { getResourceReferrerUrlsByResourceIds } from './report-export/get-resource-referrer-urls-by-resource-ids.js';
export { isImagesFastPathSortBy } from './is-images-fast-path-sort-by.js';
export { getIsolatedClusterFastPath } from './get-isolated-cluster-fast-path.js';
export { getIsolatedCluster } from './get-isolated-cluster.js';
export { getLinkGraphFastPath } from './get-link-graph-fast-path.js';
export { getLinkGraph } from './get-link-graph.js';
export { getMismatchesFastPath } from './get-mismatches-fast-path.js';
export { getPageConsoleLogs } from './get-page-console-logs.js';
export { getPageDetail } from './get-page-detail.js';
export { getPageHtml } from './get-page-html.js';
export { getPageJsonLd } from './get-page-jsonld.js';
export { getPageJsonLdOverview } from './get-page-jsonld-overview.js';
export { getPageMainContents } from './get-page-main-contents.js';
export { getPageTechnologies } from './get-page-technologies.js';
export { getResourceHostInventory } from './get-resource-host-inventory.js';
export { getResourceReferrers } from './get-resource-referrers.js';
export { getSummary } from './get-summary.js';
export { getSummaryFastPath } from './get-summary-fast-path.js';
export { getTechnologyInventory } from './get-technology-inventory.js';
export { getTechnologyInventoryFastPath } from './get-technology-inventory-fast-path.js';
export { getViewerTechnologyInventory } from './get-viewer-technology-inventory.js';
export { getViewerErrorKinds } from './get-viewer-error-kinds.js';
export { getViewerIsolatedCluster } from './get-viewer-isolated-cluster.js';
export { getViewerIsolatedComponentSize } from './get-viewer-isolated-component-size.js';
export { getViewerLinkGraph } from './get-viewer-link-graph.js';
export { getViewerReadModelVersion } from './viewer-read-model/get-viewer-read-model-version.js';
export { VIEWER_READ_MODEL_SCHEMA_VERSION } from './viewer-read-model/viewer-read-model-schema-version.js';
export { getViewerSummary } from './get-viewer-summary.js';
export { hasViewerReadModel } from './viewer-read-model/has-viewer-read-model.js';
export { isViewerReadModelCurrent } from './viewer-read-model/is-viewer-read-model-current.js';
export { listConsoleLogs } from './list-console-logs.js';
export { listDedupeCapEvents } from './list-dedupe-cap-events.js';
export { listDirectoryChildren } from './list-directory-children.js';
export { listDirectoryPages } from './list-directory-pages.js';
export { listDuplicateBodyClusters } from './list-duplicate-body-clusters.js';
export { listExternalLinks } from './list-external-links.js';
export { listImages } from './list-images.js';
export { listInboundLinks } from './list-inbound-links.js';
export { listIsolatedClustersFastPath } from './list-isolated-clusters-fast-path.js';
export { listIsolatedClusters } from './list-isolated-clusters.js';
export { listIsolatedPagesFastPath } from './list-isolated-pages-fast-path.js';
export { listIsolatedPages } from './list-isolated-pages.js';
export { listLinks } from './list-links.js';
export { listNetworkOutages } from './list-network-outages.js';
export { listPages } from './list-pages.js';
export { listPageTemplateClusters } from './list-page-template-clusters.js';
export { listPagesByJsonLdType } from './list-pages-by-jsonld-type.js';
export { listPagesByResource } from './list-pages-by-resource.js';
export { listPagesByTechnology } from './list-pages-by-technology.js';
export { listReconcileRuns } from './list-reconcile-runs.js';
export { listResources } from './list-resources.js';
export { listUnusedResources } from './list-unused-resources.js';
export { listViewerBrokenLinks } from './list-viewer-broken-links.js';
export { listViewerDuplicateGroupPages } from './list-viewer-duplicate-group-pages.js';
export { listViewerDuplicateGroups } from './list-viewer-duplicate-groups.js';
export { listViewerExternalLinks } from './list-viewer-external-links.js';
export { listViewerHeaderChecks } from './list-viewer-header-checks.js';
export { listViewerImages } from './list-viewer-images.js';
export { listViewerIsolatedClusters } from './list-viewer-isolated-clusters.js';
export { listViewerIsolatedPages } from './list-viewer-isolated-pages.js';
export { listViewerMismatches } from './list-viewer-mismatches.js';
export { listViewerPages } from './list-viewer-pages.js';
export { listViewerResources } from './list-viewer-resources.js';
export { listViewerUnusedResources } from './list-viewer-unused-resources.js';
export { matchesAnyFilterValue } from './matches-any-filter-value.js';
export { matchUrlList } from './match-url-list.js';
export type { UrlMatchResult } from './types.js';
export { normalizeArchiveUrl } from './normalize-archive-url.js';
export { parsePageDirectoryPrefix } from './parse-page-directory-prefix.js';
export { prepareUrlSortTempTable } from './url-sort-temp-table.js';
export { requireViewerReadModel } from './require-viewer-read-model.js';
export { resolveErrorKindsSort } from './resolve-error-kinds-sort.js';
export { resolveAndValidatePageListUrlFilter } from './report-export/resolve-and-validate-page-list-url-filter.js';
export { resolvePageIdsByUrls } from './report-export/resolve-page-ids-by-urls.js';
export { resolvePageListUrlFilter } from './report-export/resolve-page-list-url-filter.js';
export type { ResolvedPageListUrlFilter } from './report-export/resolve-page-list-url-filter.js';
export { resolveLiveFilterValue } from './resolve-live-filter-value.js';
export type { ResolvedErrorKindsSort } from './resolve-error-kinds-sort.js';
export { searchHtml } from './search-html.js';
export { compileSelector } from './match-selector/compile-selector.js';
export { matchSelector } from './match-selector/match-selector.js';
export { SUPPORTED_SELECTOR_GRAMMAR } from './match-selector/supported-selector-grammar.js';
export { UnsupportedSelectorError } from './match-selector/unsupported-selector-error.js';
export { sortArrayItems } from './sort-array-items.js';
export { SQLITE_IN_CHUNK } from './sqlite-in-chunk.js';
export { streamAllContentItems } from './report-export/stream-all-content-items.js';
export type { ContentItemStreamRow } from './report-export/types.js';
export { streamPageListRows } from './report-export/stream-page-list-rows.js';
export type { PageListStreamRow } from './report-export/types.js';
export { streamAllImages } from './report-export/stream-all-images.js';
export type { ImageStreamRow } from './report-export/types.js';
export { streamResourceGroups } from './report-export/stream-resource-groups.js';
export type { ResourceGroupStreamRow } from './report-export/types.js';
export { streamAllResourcesRaw } from './report-export/stream-all-resources-raw.js';
export type { ResourceStreamRow } from './report-export/types.js';
export { streamAnchorFactEdges } from './report-export/stream-anchor-fact-edges.js';
export type { AnchorFactEdgeStreamRow } from './report-export/types.js';
export { streamResourceReferrerEdges } from './report-export/stream-resource-referrer-edges.js';
export type { ResourceReferrerEdgeStreamRow } from './report-export/types.js';
export { warnUnmatchedPageListUrls } from './report-export/warn-unmatched-page-list-urls.js';
export * from './types.js';
