import { describe, expect, it } from 'vitest';

import { formatRobotsUnreachableNotice } from './format-robots-unreachable-notice.js';

describe('formatRobotsUnreachableNotice', () => {
	it('lists the origins with their cause and points at the ways out', () => {
		expect(
			formatRobotsUnreachableNotice([
				['https://a.example', 'HTTP 503'],
				['https://b.example', 'timeout'],
			]),
		).toBe(
			'[robots] robots.txt unreachable for 2 origin(s), their URLs were skipped (retry with --retry-failed or --recrawl, or pass --ignore-robots): https://a.example (HTTP 503), https://b.example (timeout)',
		);
	});

	it('truncates a long list to the first 5 origins', () => {
		const origins = Array.from(
			{ length: 8 },
			(_, i) => [`https://o${i}.example`, 'HTTP 500'] as const,
		);

		expect(formatRobotsUnreachableNotice(origins)).toBe(
			'[robots] robots.txt unreachable for 8 origin(s), their URLs were skipped (retry with --retry-failed or --recrawl, or pass --ignore-robots): https://o0.example (HTTP 500), https://o1.example (HTTP 500), https://o2.example (HTTP 500), https://o3.example (HTTP 500), https://o4.example (HTTP 500), +3 more',
		);
	});
});
