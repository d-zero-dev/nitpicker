import { describe, expect, it } from 'vitest';

import { validateUrls } from './validate-urls.js';

describe('validateUrls', () => {
	it('accepts a list in which every entry is a valid URL', () => {
		expect(() => {
			validateUrls(['https://example.com/', 'https://example.com/about?lang=ja']);
		}).not.toThrow();
	});

	it('accepts an empty list', () => {
		expect(() => {
			validateUrls([]);
		}).not.toThrow();
	});

	it('names the first entry that is not a valid URL', () => {
		expect(() => {
			validateUrls(['https://example.com/', 'not-a-url', 'foo bar']);
		}).toThrow('Invalid URL: "not-a-url"');
	});
});
