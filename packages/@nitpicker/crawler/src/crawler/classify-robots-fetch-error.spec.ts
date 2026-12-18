import { describe, expect, it } from 'vitest';

import { classifyRobotsFetchError } from './classify-robots-fetch-error.js';

describe('classifyRobotsFetchError', () => {
	it.each([
		['getaddrinfo ENOTFOUND missing.example'],
		['connect ECONNREFUSED 127.0.0.1:443'],
		['Maximum number of redirects exceeded'],
	])('reads "%s" as absent (no rules to obey)', (message) => {
		expect(classifyRobotsFetchError(message)).toBe('absent');
	});

	it.each([
		['getaddrinfo EAI_AGAIN example.com'],
		['connect ETIMEDOUT 203.0.113.1:443'],
		['socket hang up'],
		['Parse Error: Header overflow'],
		['connect ENETUNREACH 203.0.113.1:443'],
		['unable to verify the first certificate'],
		['something unrecognised'],
		[''],
	])('reads "%s" as unreachable (a server that cannot be consulted)', (message) => {
		expect(classifyRobotsFetchError(message)).toBe('unreachable');
	});
});
