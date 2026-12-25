import type { ContentTypeRule } from './types.js';

/**
 * The ordered Content-Type rule table. Everything that classifies a MIME uses
 * it: `classifyContentType` (the category stored in
 * `content_type_refs.category`, and the categories the viewer and `query`
 * show) and `applyCategoryFilter` in `@nitpicker/query` (the SQL that filters
 * the page list and the resource list). A second copy would make the counts in
 * the summary disagree with the filtered lists.
 *
 * Order encodes precedence: earlier rules win over later rules on overlap, so
 * an `image/svg+xml` MIME is bucketed under `image` rather than `xml` — and
 * the SQL for `xml` excludes everything earlier in the list for the same
 * reason.
 *
 * The `other` category is the implicit fall-through (no rule matched); the
 * `unknown` category covers null / empty MIMEs and lives outside this table.
 *
 * `@nitpicker/query/categories` bundles this file and
 * `classify-content-type.ts` into the viewer's browser code, so neither may
 * import a module that needs Node.js.
 * @example
 * const image = CONTENT_TYPE_RULES.find((rule) => rule.category === 'image');
 * image?.matchers; // => [{ kind: 'prefix', value: 'image/' }]
 */
export const CONTENT_TYPE_RULES: readonly ContentTypeRule[] = [
	{
		category: 'html',
		matchers: [
			{ kind: 'exact', value: 'text/html' },
			{ kind: 'exact', value: 'application/xhtml+xml' },
		],
	},
	{
		category: 'pdf',
		matchers: [{ kind: 'exact', value: 'application/pdf' }],
	},
	/* csv ahead of `text` so `text/csv` doesn't get swept up by the
	   `prefix: text/` rule below. CSV + TSV share a category (user-
	   requested grouping). */
	{
		category: 'csv',
		matchers: [
			{ kind: 'exact', value: 'text/csv' },
			{ kind: 'exact', value: 'application/csv' },
			{ kind: 'exact', value: 'application/x-csv' },
			{ kind: 'exact', value: 'text/tab-separated-values' },
			{ kind: 'exact', value: 'text/tsv' },
		],
	},
	/* Microsoft Office: doc + docx merged into `word`, xls + xlsx into
	   `excel`, ppt + pptx into `powerpoint`. The .docx / .xlsx / .pptx
	   MIMEs are exact matches (long vendor strings), so they don't
	   collide with the `archive` rule's `application/octet-stream`.

	   Known ambiguity: legacy IE-friendly setups occasionally serve
	   `.csv` downloads with `application/vnd.ms-excel`. Those land
	   under `excel` here, not `csv` — by MIME there is no way to
	   tell them apart without inspecting the URL extension, which
	   the rule table deliberately avoids (MIME-only classification
	   keeps the JS classifier and the SQL matcher both pure on the
	   `contentType` column). Sites that need the .csv slice
	   separated can filter the Pages list by URL pattern. */
	{
		category: 'word',
		matchers: [
			{ kind: 'exact', value: 'application/msword' },
			{
				kind: 'exact',
				value: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
			},
		],
	},
	{
		category: 'excel',
		matchers: [
			{ kind: 'exact', value: 'application/vnd.ms-excel' },
			{
				kind: 'exact',
				value: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			},
		],
	},
	{
		category: 'powerpoint',
		matchers: [
			{ kind: 'exact', value: 'application/vnd.ms-powerpoint' },
			{
				kind: 'exact',
				value:
					'application/vnd.openxmlformats-officedocument.presentationml.presentation',
			},
		],
	},
	{
		category: 'image',
		matchers: [{ kind: 'prefix', value: 'image/' }],
	},
	{
		category: 'audio',
		matchers: [{ kind: 'prefix', value: 'audio/' }],
	},
	{
		category: 'video',
		matchers: [{ kind: 'prefix', value: 'video/' }],
	},
	{
		category: 'font',
		matchers: [
			{ kind: 'prefix', value: 'font/' },
			{ kind: 'prefix', value: 'application/font-' },
			{ kind: 'exact', value: 'application/vnd.ms-fontobject' },
		],
	},
	{
		category: 'css',
		matchers: [{ kind: 'exact', value: 'text/css' }],
	},
	{
		category: 'javascript',
		matchers: [
			{ kind: 'exact', value: 'text/javascript' },
			{ kind: 'exact', value: 'application/javascript' },
			{ kind: 'exact', value: 'application/x-javascript' },
			{ kind: 'exact', value: 'application/ecmascript' },
		],
	},
	/* json + yaml share a category (user-requested grouping). The yaml
	   exact MIMEs come ahead of the `+json` suffix branch because exact
	   wins over suffix anyway; `text/yaml` must appear before the later
	   `text` prefix rule so YAML isn't swept up as plain text. */
	{
		category: 'json',
		matchers: [
			{ kind: 'exact', value: 'application/json' },
			{ kind: 'exact', value: 'application/yaml' },
			{ kind: 'exact', value: 'application/x-yaml' },
			{ kind: 'exact', value: 'text/yaml' },
			{ kind: 'exact', value: 'text/x-yaml' },
			{ kind: 'suffix', value: '+json' },
			{ kind: 'suffix', value: '+yaml' },
		],
	},
	{
		category: 'xml',
		matchers: [
			{ kind: 'exact', value: 'application/xml' },
			{ kind: 'exact', value: 'text/xml' },
			{ kind: 'suffix', value: '+xml' },
		],
	},
	{
		category: 'archive',
		matchers: [
			{ kind: 'exact', value: 'application/zip' },
			{ kind: 'exact', value: 'application/gzip' },
			{ kind: 'exact', value: 'application/x-gzip' },
			{ kind: 'exact', value: 'application/x-tar' },
			{ kind: 'exact', value: 'application/x-7z-compressed' },
			{ kind: 'exact', value: 'application/x-rar-compressed' },
			{ kind: 'exact', value: 'application/octet-stream' },
		],
	},
	{
		category: 'text',
		matchers: [{ kind: 'prefix', value: 'text/' }],
	},
] as const;
