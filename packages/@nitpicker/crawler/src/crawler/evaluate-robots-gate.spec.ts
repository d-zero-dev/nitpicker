import type { RobotsChecker } from './robots-checker.js';
import type { ExURL } from '@d-zero/shared/parse-url';

import { describe, expect, it, vi } from 'vitest';

import { evaluateRobotsGate } from './evaluate-robots-gate.js';

const url = { href: 'https://example.com/a' } as ExURL;

/**
 * Builds a checker stub answering one verdict.
 * @param verdict - The verdict `check` returns.
 * @returns The stub and its `check` spy.
 */
function stubChecker(verdict: 'allowed' | 'disallowed' | 'unreachable') {
	const check = vi.fn(() => Promise.resolve(verdict));
	return { checker: { check } as unknown as RobotsChecker, check };
}

describe('evaluateRobotsGate', () => {
	it('lets an allowed URL proceed', async () => {
		const { checker } = stubChecker('allowed');

		expect(
			await evaluateRobotsGate({ checker, url, isExternal: false, fetchExternal: true }),
		).toBe('proceed');
	});

	it('blocks a URL disallowed by a rule', async () => {
		const { checker } = stubChecker('disallowed');

		expect(
			await evaluateRobotsGate({ checker, url, isExternal: false, fetchExternal: true }),
		).toBe('blocked');
	});

	it('reports an unreachable robots.txt apart from a rule', async () => {
		const { checker } = stubChecker('unreachable');

		expect(
			await evaluateRobotsGate({ checker, url, isExternal: false, fetchExternal: true }),
		).toBe('unreachable');
	});

	it('applies to an external URL when external URLs are fetched', async () => {
		const { checker } = stubChecker('unreachable');

		expect(
			await evaluateRobotsGate({ checker, url, isExternal: true, fetchExternal: true }),
		).toBe('unreachable');
	});

	it('does not consult robots.txt for an external URL that will not be fetched', async () => {
		const { checker, check } = stubChecker('disallowed');

		expect(
			await evaluateRobotsGate({ checker, url, isExternal: true, fetchExternal: false }),
		).toBe('proceed');
		expect(check).not.toHaveBeenCalled();
	});

	it('still applies to an in-scope URL when external URLs are not fetched', async () => {
		const { checker } = stubChecker('disallowed');

		expect(
			await evaluateRobotsGate({ checker, url, isExternal: false, fetchExternal: false }),
		).toBe('blocked');
	});
});
