import { describe, expect, it } from 'vitest';

import { createUnreachableRobots } from './create-unreachable-robots.js';

describe('createUnreachableRobots', () => {
	it('disallows every URL for every user-agent', () => {
		const robots = createUnreachableRobots('HTTP 503');
		expect(robots.isAllowed('https://example.com/', 'Nitpicker')).toBe(false);
		expect(robots.isDisallowed('https://example.com/a/b', '*')).toBe(true);
	});

	it('is marked unreachable with its reason and carries no crawl delay or sitemaps', () => {
		const robots = createUnreachableRobots('timeout');
		expect(robots.unreachable).toBe(true);
		expect(robots.unreachableReason).toBe('timeout');
		expect(robots.getCrawlDelay('Nitpicker')).toBeUndefined();
		expect(robots.getSitemaps()).toEqual([]);
	});
});
