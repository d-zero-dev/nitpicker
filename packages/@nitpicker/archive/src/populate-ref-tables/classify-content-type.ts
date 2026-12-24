import type { ContentTypeCategory } from './types.js';

import { CONTENT_TYPE_RULES } from './content-type-rules.js';

/**
 * Classifies a raw HTTP `Content-Type` header value into one of the canonical
 * coarse-grained categories. The archive stores the result in
 * `content_type_refs.category`, and `@nitpicker/query` uses the same function
 * for the viewer summary, the read model and the resource hosts.
 *
 * The rule table in `content-type-rules.ts` is evaluated in declared order and
 * the first matching rule wins, so `application/xhtml+xml` → `html` and
 * `image/svg+xml` → `image` (not `xml`).
 *
 * `null` / empty / whitespace-only inputs map to `'unknown'`; MIMEs that
 * fail every rule map to `'other'`.
 * @param contentType - The raw `Content-Type` header value, or `null`.
 * @returns The canonical category label.
 * @example
 * classifyContentType('text/html; charset=utf-8'); // => 'html'
 * classifyContentType('image/svg+xml'); // => 'image'
 * classifyContentType(null); // => 'unknown'
 */
export function classifyContentType(contentType: string | null): ContentTypeCategory {
	if (contentType == null) {
		return 'unknown';
	}
	const semi = contentType.indexOf(';');
	const head = (semi === -1 ? contentType : contentType.slice(0, semi))
		.trim()
		.toLowerCase();
	if (head === '') {
		return 'unknown';
	}
	for (const rule of CONTENT_TYPE_RULES) {
		for (const matcher of rule.matchers) {
			switch (matcher.kind) {
				case 'exact': {
					if (head === matcher.value) {
						return rule.category;
					}
					break;
				}
				case 'prefix': {
					if (head.startsWith(matcher.value)) {
						return rule.category;
					}
					break;
				}
				case 'suffix': {
					if (head.endsWith(matcher.value)) {
						return rule.category;
					}
					break;
				}
			}
		}
	}
	return 'other';
}
