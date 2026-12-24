/**
 * Domain types for the 0.13 population step (issue #191). Every
 * shared interface / type alias lives here per CLAUDE.md's rule that types
 * are collected in a dedicated `types.ts`; implementation modules export
 * functions only.
 */

/**
 * Decomposed URL components that populate `url_refs.{scheme,host,port,path,
 * query_hash,fragment}`. All slots are populated in a single pass over the
 * `url` string so callers do not have to re-parse per column.
 */
export interface DecomposedUrl {
	/**
	 * URL scheme without the trailing colon (`https`, `http`, `mailto`, ...).
	 * `null` for URLs that fail `new URL(...)` parsing.
	 */
	scheme: string | null;
	/**
	 * Host lower-cased (`www.example.com`). `null` when the URL has no
	 * `authority` component (e.g. `mailto:`, `data:`, `javascript:`), and
	 * `null` on parse failure.
	 */
	host: string | null;
	/**
	 * TCP port when explicit in the URL; `null` when the URL uses the
	 * scheme default (WHATWG URL normalises default ports away — we do NOT
	 * synthesise a default here because two rows differing only by explicit
	 * vs implicit `:443` should hash to the same URL, and `url_refs.url` is
	 * the natural key, not this column).
	 */
	port: number | null;
	/**
	 * Path portion (`/foo/bar`). `null` when the URL has no path or the
	 * URL uses an opaque scheme whose "pathname" is really an in-band
	 * payload (`data:`, `blob:`, `javascript:`) — see
	 * {@link ./decompose-url.ts} for the opaque-scheme handling.
	 */
	path: string | null;
	/**
	 * 32-byte content hash of the raw query string exactly as it appears in
	 * the URL (`?a=1&b=2` — the leading `?` is stripped before hashing).
	 * `null` when the URL has no query string, when the query string is
	 * empty, or on parse failure.
	 *
	 * Storing the raw query would defeat dedup on tracker URLs whose
	 * per-request query keys blow up dictionary size; the hash retains the
	 * same-URL-⇒-same-row property without the payload.
	 */
	query_hash: Buffer | null;
	/**
	 * Fragment (`#section-2`) with the leading `#` stripped. `null` when
	 * the URL has no fragment or on parse failure.
	 */
	fragment: string | null;
}

/**
 * Successful decode of a `data:` URI: the raw payload bytes.
 */
export interface DecodedDataUri {
	/** Payload bytes after base64 or percent-decoding. */
	bytes: Buffer;
}

/**
 * One header entry after decomposition — flattened out of the parsed JSON
 * `Record<name, string | string[]>` so that:
 *
 * - Multiple values for the same name (e.g. two `Set-Cookie` lines) each
 *   get their own entry with a distinct `occurrence` ordinal starting at 1.
 * - `isVolatile` is pre-computed once per entry (rather than re-looked-up
 *   at hash time) so both `stableHash` and the `header_set_entries`
 *   inserts see identical classification.
 */
export interface HeaderEntry {
	/** Lower-cased header name; comparison and dedup keys always use this form. */
	name: string;
	/** Raw header value (each element of `string[]` inputs becomes one entry). */
	value: string;
	/**
	 * 1-based ordinal among entries sharing the same `name` within one
	 * response. Always `1` for single-value headers; ≥ 2 when a name
	 * repeats (e.g. multiple `Set-Cookie` lines).
	 */
	occurrence: number;
	/** Pre-computed volatility. */
	isVolatile: boolean;
}

/**
 * Result of decomposing one raw `responseHeaders` JSON string into the
 * shape required for `header_sets`, `header_set_entries`, and
 * `header_flags` inserts. `null` results from the decompose helper
 * indicate "no header set to insert" (null / `{}` / parse failure);
 * callers write `header_set_id = null` to the referring row.
 */
export interface DecomposedHeaderSet {
	/**
	 * 32-byte hash of the raw JSON string exactly as stored on the source
	 * row. Populates `header_sets.raw_json_hash` — a temporary column used
	 * by the 0.13 lookup to map an old `pages.responseHeaders` /
	 * `resources.responseHeaders` value back to its `header_sets.id`
	 * without any SQL function call.
	 */
	rawJsonHash: Buffer;
	/**
	 * 32-byte hash of the sorted `name=value` pairs of **all** entries
	 * (stable + volatile). Populates `header_sets.raw_hash` — a UNIQUE
	 * column so a JS-side upsert can dedup on identical decoded sets.
	 */
	rawHash: Buffer;
	/**
	 * 32-byte hash of the sorted `name=value` pairs of stable entries
	 * only. Populates `header_sets.stable_hash` — indexed so 0.13
	 * readers can answer "how many responses share this stable header
	 * profile" without scanning every entry.
	 */
	stableHash: Buffer;
	/**
	 * 32-byte hash of the sorted `name=value` pairs of volatile entries
	 * only, or `null` when the set has no volatile entries. Populates
	 * `header_sets.volatile_hash`.
	 */
	volatileHash: Buffer | null;
	/** Every decomposed entry, ordered by (name, occurrence). */
	entries: readonly HeaderEntry[];
	/** Total entry count — matches `header_sets.entry_count`. */
	entryCount: number;
	/**
	 * Number of stable entries — matches `header_sets.stable_entry_count`.
	 * `volatile_entry_count` is derived as `entry_count - stable_entry_count`
	 * and not stored separately.
	 */
	stableEntryCount: number;
}

/**
 * Shape written into `header_flags` for one `header_set_id`. `has_*`
 * columns are `INTEGER NOT NULL` (0/1) per the 0.13 DDL;
 * `cache_policy` is nullable and holds a compact summary of the
 * `Cache-Control` value (or `null` when absent).
 */
export interface HeaderFlagsRow {
	/** `1` when at least one entry's name equals `content-security-policy`. */
	has_csp: 0 | 1;
	/** `1` when at least one entry's name equals `x-frame-options`. */
	has_x_frame_options: 0 | 1;
	/** `1` when at least one entry's name equals `x-content-type-options`. */
	has_x_content_type_options: 0 | 1;
	/** `1` when at least one entry's name equals `strict-transport-security`. */
	has_hsts: 0 | 1;
	/** `1` when at least one entry's name equals `referrer-policy`. */
	has_referrer_policy: 0 | 1;
	/** `1` when at least one entry's name equals `permissions-policy`. */
	has_permissions_policy: 0 | 1;
	/** `1` when at least one entry's name equals `set-cookie`. */
	has_set_cookie: 0 | 1;
	/**
	 * The `cache-control` value, verbatim, when present; `null` when
	 * absent. Multi-value `Cache-Control` headers are joined with `, ` so
	 * the summary captures every directive without losing per-occurrence
	 * context.
	 */
	cache_policy: string | null;
}

/**
 * In-process caches shared by every header-table upsert against one
 * archive connection. The three id-maps resolve `header_name_refs.id` /
 * `header_value_refs.id` / `header_sets.id` without hitting the DB once
 * a value has been seen (or preloaded from existing rows).
 *
 * `setIdsProcessedThisRun` tracks the subset of `setIdByRawJsonHash` /
 * `setIdByRawHash` that the current process has already written
 * entries + flags for. A preloaded id from a prior run is present in the
 * id caches but NOT in this set — so the entries + flags inserts still
 * run once (safe under `INSERT OR IGNORE`) to repair any missing rows
 * left by a crashed writer. Once entries + flags for a given setId have
 * been written this run, the shortcut skips redundant no-op inserts.
 */
export interface HeaderTableCaches {
	/** `lower-cased name → header_name_refs.id`. */
	readonly nameIdCache: Map<string, number>;
	/** `hexHash|value → header_value_refs.id`. */
	readonly valueIdCache: Map<string, number>;
	/** `hex(raw_json_hash) → header_sets.id`. */
	readonly setIdByRawJsonHash: Map<string, number>;
	/** `hex(raw_hash) → header_sets.id`. */
	readonly setIdByRawHash: Map<string, number>;
	/** `header_sets.id` values already fully processed by this process. */
	readonly setIdsProcessedThisRun: Set<number>;
}

/**
 * Coarse-grained Content-Type category: the value stored in
 * `content_type_refs.category`, and the label that the viewer summary, the
 * page list and the resource list group and filter by. The raw MIME string
 * (after parameter stripping) is mapped to one of these labels by
 * `classifyContentType`.
 *
 * Owned by the archive package because the archive stores it, and
 * `@nitpicker/crawler`, which also classifies MIMEs, cannot depend on
 * `@nitpicker/query`. Query re-exports it for its own consumers.
 */
export type ContentTypeCategory =
	| 'html'
	| 'pdf'
	| 'csv'
	| 'word'
	| 'excel'
	| 'powerpoint'
	| 'image'
	| 'audio'
	| 'video'
	| 'font'
	| 'css'
	| 'javascript'
	| 'json'
	| 'xml'
	| 'archive'
	| 'text'
	| 'other'
	| 'unknown';

/**
 * One matcher for a Content-Type rule. Matchers are evaluated against the
 * normalized MIME (lower-cased, parameters stripped).
 *
 * - `exact` — the MIME equals `value`
 * - `prefix` — the MIME starts with `value` (typically a leading `image/` style)
 * - `suffix` — the MIME ends with `value` (used for the `+json` / `+xml`
 *   structured-syntax suffixes from RFC 6838 §4.2.8)
 */
export type MimeMatcher =
	| { readonly kind: 'exact'; readonly value: string }
	| { readonly kind: 'prefix'; readonly value: string }
	| { readonly kind: 'suffix'; readonly value: string };

/**
 * A single Content-Type classification rule. Each rule attaches a category
 * label to a list of MIME matchers; if ANY matcher in `matchers` succeeds
 * the MIME belongs to `category`.
 *
 * Rules are evaluated in array order; the FIRST rule whose matchers fire
 * wins (this is what makes `application/xhtml+xml` → `html` and not `xml`,
 * and `image/svg+xml` → `image` and not `xml`).
 */
export interface ContentTypeRule {
	/** The canonical category this rule produces. */
	readonly category: Exclude<ContentTypeCategory, 'other' | 'unknown'>;
	/** Matchers attached to this rule; ANY-match satisfies the rule. */
	readonly matchers: readonly MimeMatcher[];
}
