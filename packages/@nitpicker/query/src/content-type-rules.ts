import type { ContentTypeCategory } from './types.js';
import type {
	ContentTypeRule,
	MimeMatcher,
} from '@nitpicker/archive/populate-ref-tables/types';
import type { Knex } from 'knex';

import { CONTENT_TYPE_RULES } from '@nitpicker/archive/populate-ref-tables/content-type-rules';

// The table is owned by the archive package, which classifies with it when it
// stores a Content-Type; re-exported so that query consumers don't reach across
// packages for it.
export { CONTENT_TYPE_RULES } from '@nitpicker/archive/populate-ref-tables/content-type-rules';

/**
 * 0.13: content-type filters run against `content_type_refs.raw` (the
 * deduped MIME dictionary that replaces the legacy inline `pages.contentType`
 * / `resources.contentType` columns). Callers must have joined
 * `content_type_refs as ctr` before invoking any function in this module —
 * see `applyCategoryFilter`'s doc for the assumed JOIN shape.
 */
const CONTENT_TYPE_COLUMN = 'ctr.raw';

/**
 * Applies a {@link MimeMatcher} as a POSITIVE WHERE clause on a Knex query
 * over the `contentType` column.
 * @param qb - The Knex query builder.
 * @param matcher - The matcher to translate to SQL.
 * @returns The same builder, for chaining.
 */
function applyPositiveMatcher(
	qb: Knex.QueryBuilder,
	matcher: MimeMatcher,
): Knex.QueryBuilder {
	switch (matcher.kind) {
		case 'exact': {
			return qb.where(CONTENT_TYPE_COLUMN, matcher.value);
		}
		case 'prefix': {
			return qb.where(CONTENT_TYPE_COLUMN, 'like', `${matcher.value}%`);
		}
		case 'suffix': {
			return qb.where(CONTENT_TYPE_COLUMN, 'like', `%${matcher.value}`);
		}
	}
}

/**
 * As {@link applyPositiveMatcher} but emits an OR-branch instead of a
 * top-level WHERE — used when chaining multiple matchers of a single rule.
 * @param qb - The Knex query builder.
 * @param matcher - The matcher to translate to SQL.
 * @returns The same builder, for chaining.
 */
function applyPositiveMatcherOr(
	qb: Knex.QueryBuilder,
	matcher: MimeMatcher,
): Knex.QueryBuilder {
	switch (matcher.kind) {
		case 'exact': {
			return qb.orWhere(CONTENT_TYPE_COLUMN, matcher.value);
		}
		case 'prefix': {
			return qb.orWhere(CONTENT_TYPE_COLUMN, 'like', `${matcher.value}%`);
		}
		case 'suffix': {
			return qb.orWhere(CONTENT_TYPE_COLUMN, 'like', `%${matcher.value}`);
		}
	}
}

/**
 * Applies a {@link MimeMatcher} as a NEGATIVE WHERE clause — used to exclude
 * earlier-precedence rules so a category's SQL matcher mirrors the JS
 * classifier's first-match-wins behaviour.
 * @param qb - The Knex query builder.
 * @param matcher - The matcher to negate.
 * @returns The same builder, for chaining.
 */
function applyNegativeMatcher(
	qb: Knex.QueryBuilder,
	matcher: MimeMatcher,
): Knex.QueryBuilder {
	switch (matcher.kind) {
		case 'exact': {
			return qb.whereNot(CONTENT_TYPE_COLUMN, matcher.value);
		}
		case 'prefix': {
			return qb.where(CONTENT_TYPE_COLUMN, 'not like', `${matcher.value}%`);
		}
		case 'suffix': {
			return qb.where(CONTENT_TYPE_COLUMN, 'not like', `%${matcher.value}`);
		}
	}
}

/**
 * Applies the entire `(positive of rule) OR-group` clause as a sub-clause
 * on `qb`, so the OR-branches don't escape into AND-siblings.
 * @param qb - The outer Knex query builder.
 * @param rule - The rule whose matchers form the positive group.
 */
function applyRulePositive(qb: Knex.QueryBuilder, rule: ContentTypeRule): void {
	qb.where((sub) => {
		const [first, ...rest] = rule.matchers;
		if (!first) {
			return;
		}
		applyPositiveMatcher(sub, first);
		for (const m of rest) {
			applyPositiveMatcherOr(sub, m);
		}
	});
}

/**
 * Adds NOT-clauses that exclude every matcher of `rule` from the outer
 * query (AND-combined at the outer level). Used to subtract earlier-
 * precedence rules from the current category.
 * @param qb - The outer Knex query builder.
 * @param rule - The rule whose matchers should be negated.
 */
function applyRuleNegative(qb: Knex.QueryBuilder, rule: ContentTypeRule): void {
	for (const m of rule.matchers) {
		applyNegativeMatcher(qb, m);
	}
}

/**
 * Applies a category restriction to a Knex query, mirroring the JS
 * classifier's first-match-wins semantics. The clause is wrapped in its own
 * sub-clause so combining with other WHERE filters stays AND-only.
 *
 * - For named categories (html / pdf / image / ...), this writes
 *   `positive(category) AND NOT positive(earlier-rules)`.
 * - For `other`, this writes `contentType IS NOT NULL AND contentType <> ''
 *   AND NOT positive(any-rule)` — the residual that `classifyContentType`
 *   returns when nothing else fires.
 * - For `unknown`, this writes `contentType IS NULL OR contentType = ''` —
 *   matching the classifier's handling of empty / blank MIMEs even though
 *   the writer normally normalises them to NULL.
 * @param qb - The outer Knex query builder.
 * @param category - The category to restrict to.
 */
export function applyCategoryFilter(
	qb: Knex.QueryBuilder,
	category: ContentTypeCategory,
): void {
	if (category === 'unknown') {
		qb.where((sub) => {
			sub.whereNull(CONTENT_TYPE_COLUMN).orWhere(CONTENT_TYPE_COLUMN, '');
		});
		return;
	}
	if (category === 'other') {
		qb.whereNotNull(CONTENT_TYPE_COLUMN).whereNot(CONTENT_TYPE_COLUMN, '');
		for (const rule of CONTENT_TYPE_RULES) {
			applyRuleNegative(qb, rule);
		}
		return;
	}
	const targetIndex = CONTENT_TYPE_RULES.findIndex((r) => r.category === category);
	if (targetIndex === -1) {
		throw new Error(`Unknown ContentTypeCategory: ${String(category)}`);
	}
	const target = CONTENT_TYPE_RULES[targetIndex]!;
	applyRulePositive(qb, target);
	for (let i = 0; i < targetIndex; i++) {
		applyRuleNegative(qb, CONTENT_TYPE_RULES[i]!);
	}
}
