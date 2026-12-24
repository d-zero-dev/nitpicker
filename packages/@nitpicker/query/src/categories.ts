/**
 * @module @nitpicker/query/categories
 *
 * Browser-safe sub-export. Re-exports only symbols whose modules have ZERO
 * Node-only runtime dependencies — no `knex`, and from `@nitpicker/archive`
 * only the Content-Type rule table and classifier, which are pure. The
 * viewer's Vite bundle imports from this path instead of the main
 * `@nitpicker/query` entry, which would otherwise drag the entire Node-only
 * query runtime into the browser bundle.
 *
 * Keep this list minimal — anything that needs the SQL backends belongs in
 * the main entry, not here.
 */

export { CONTENT_TYPE_CATEGORIES, classifyContentType } from './classify-content-type.js';
export type { ContentTypeCategory, ContentTypeCount } from './types.js';
export {
	IMAGE_SCAN_OUTCOMES,
	imageScanCodeToOutcome,
	imageScanOutcomeToCode,
} from './image-scan-outcome.js';
export type { ImageScanOutcome } from './types.js';
