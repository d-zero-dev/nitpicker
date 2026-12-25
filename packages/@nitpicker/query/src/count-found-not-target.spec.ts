import type { UrlMatchResult } from './types.js';

import { describe, expect, it } from 'vitest';

import { countFoundNotTarget } from './count-found-not-target.js';

const TARGET: UrlMatchResult = {
	url: 'https://example.com/target',
	normalizedUrl: 'https://example.com/target',
	found: true,
	pageId: 1,
	status: 200,
	statusText: 'OK',
	contentType: 'text/html',
	title: null,
	isExternal: false,
	isTarget: true,
	isSkipped: false,
	skipReason: null,
	firstCrawledAt: 1,
	lastCrawledAt: 2,
	redirectDestUrl: null,
};

describe('countFoundNotTarget', () => {
	it('counts an internal row that is not a crawl target', () => {
		expect(
			countFoundNotTarget([
				{ ...TARGET, isTarget: false },
				{ ...TARGET, isTarget: false, status: null },
			]),
		).toBe(2);
	});

	it('does not count a crawl target', () => {
		expect(countFoundNotTarget([TARGET])).toBe(0);
	});

	it('does not count an external row', () => {
		expect(countFoundNotTarget([{ ...TARGET, isExternal: true, isTarget: false }])).toBe(
			0,
		);
	});

	it('does not count a skipped row', () => {
		expect(countFoundNotTarget([{ ...TARGET, isSkipped: true, isTarget: false }])).toBe(
			0,
		);
	});

	it('does not count a redirect source', () => {
		expect(
			countFoundNotTarget([
				{
					...TARGET,
					isTarget: false,
					redirectDestUrl: 'https://example.com/target',
				},
			]),
		).toBe(0);
	});

	it('does not count a URL that was not found', () => {
		expect(
			countFoundNotTarget([
				{
					...TARGET,
					found: false,
					pageId: null,
					isExternal: null,
					isTarget: null,
					isSkipped: null,
				},
			]),
		).toBe(0);
	});

	it('does not count a not-found row even if its other fields look like a non-target internal row', () => {
		expect(countFoundNotTarget([{ ...TARGET, found: false, isTarget: false }])).toBe(0);
	});

	it('returns 0 for an empty list', () => {
		expect(countFoundNotTarget([])).toBe(0);
	});
});
