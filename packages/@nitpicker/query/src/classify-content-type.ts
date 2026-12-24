import type { ContentTypeCategory } from './types.js';

import { CONTENT_TYPE_RULES } from './content-type-rules.js';

// Owned by the archive package, which runs it when it stores a Content-Type;
// re-exported so that query consumers don't reach across packages for it.
export { classifyContentType } from '@nitpicker/archive/populate-ref-tables/classify-content-type';

/**
 * Ordered list of every {@link ContentTypeCategory}. Useful for iterating
 * categories in stable display order or producing typed lookups.
 *
 * Derives from the central {@link CONTENT_TYPE_RULES} table, then appends
 * the two fall-through buckets (`'other'`, `'unknown'`) that live outside
 * the rule table.
 */
export const CONTENT_TYPE_CATEGORIES: readonly ContentTypeCategory[] = [
	...CONTENT_TYPE_RULES.map((r) => r.category),
	'other',
	'unknown',
] as const;
