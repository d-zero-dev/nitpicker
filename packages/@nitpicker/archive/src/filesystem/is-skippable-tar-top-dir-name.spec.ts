import { describe, expect, it } from 'vitest';

import { isSkippableTarTopDirName } from './is-skippable-tar-top-dir-name.js';

describe('isSkippableTarTopDirName', () => {
	it.each(['._site', 'PaxHeaders.0', '@PaxHeader', '.', '..', ''])(
		'returns true for %j',
		(name) => {
			expect(isSkippableTarTopDirName(name)).toBe(true);
		},
	);

	it.each(['site', '.site', '@site', 'www.example.com-20260101120000', '日本語'])(
		'returns false for %j',
		(name) => {
			expect(isSkippableTarTopDirName(name)).toBe(false);
		},
	);
});
