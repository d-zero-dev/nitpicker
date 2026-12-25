import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { assertNoUnfinishedSession } from './assert-no-unfinished-session.js';

describe('assertNoUnfinishedSession', () => {
	let dir: string;

	beforeEach(() => {
		dir = mkdtempSync(path.join(tmpdir(), 'nitpicker-unfinished-'));
	});

	afterEach(() => {
		rmSync(dir, { recursive: true, force: true });
	});

	it('accepts a working directory that does not exist', () => {
		expect(() => {
			assertNoUnfinishedSession(path.join(dir, '._nitpicker-site'));
		}).not.toThrow();
	});

	it('rejects a working directory that exists, and tells how to continue or start over', () => {
		const tmpDir = path.join(dir, '._nitpicker-my site');
		mkdirSync(tmpDir);

		expect(() => {
			assertNoUnfinishedSession(tmpDir);
		}).toThrow(
			`The data of an unfinished session is in ${tmpDir}. To continue that session, run \`npx @nitpicker/cli crawl --resume "${tmpDir}"\`. To start a new session, delete that directory, but only if you do not need the data: if the archive could not be written, this is the only copy.`,
		);
	});
});
