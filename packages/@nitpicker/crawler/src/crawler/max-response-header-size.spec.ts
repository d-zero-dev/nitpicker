import http from 'node:http';

import { describe, expect, it } from 'vitest';

import { MAX_RESPONSE_HEADER_SIZE } from './max-response-header-size.js';

describe('MAX_RESPONSE_HEADER_SIZE', () => {
	it('is larger than the Node.js default that rejects large headers', () => {
		expect(MAX_RESPONSE_HEADER_SIZE).toBeGreaterThan(http.maxHeaderSize);
	});
});
