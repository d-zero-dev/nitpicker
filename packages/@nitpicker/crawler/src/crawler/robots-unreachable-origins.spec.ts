import { afterEach, describe, expect, it } from 'vitest';

import { robotsUnreachableOrigins } from './robots-unreachable-origins.js';

describe('robotsUnreachableOrigins', () => {
	afterEach(() => {
		robotsUnreachableOrigins.clear();
	});

	it('counts an origin once however many URLs hit it', () => {
		robotsUnreachableOrigins.set('https://example.com', 'HTTP 503');
		robotsUnreachableOrigins.set('https://example.com', 'HTTP 503');
		robotsUnreachableOrigins.set('https://other.example', 'timeout');

		expect([...robotsUnreachableOrigins]).toEqual([
			['https://example.com', 'HTTP 503'],
			['https://other.example', 'timeout'],
		]);
	});
});
