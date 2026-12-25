import {
	existsSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	statSync,
	truncateSync,
	writeFileSync,
} from 'node:fs';
import fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { tar } from './tar.js';
import { withExtractedArchive } from './with-extracted-archive.js';

describe('withExtractedArchive', () => {
	const testDir = path.join(
		tmpdir(),
		`nitpicker-test-with-extracted-archive-${process.pid}`,
	);
	const archivePath = path.join(testDir, 'renamed.nitpicker');
	const stagingDir = path.join(testDir, 'staging');

	beforeEach(async () => {
		const sourceDir = path.join(testDir, 'site');
		mkdirSync(sourceDir, { recursive: true });
		writeFileSync(path.join(sourceDir, 'db.sqlite'), 'database'.repeat(1000));
		writeFileSync(path.join(sourceDir, 'error.log'), 'log');
		await tar(sourceDir, archivePath);
		rmSync(sourceDir, { recursive: true });
	});

	afterEach(() => {
		rmSync(testDir, { recursive: true, force: true });
	});

	it('passes the extracted top-level directory, and removes the staging directory afterwards', async () => {
		let extracted: string[] = [];

		await withExtractedArchive({ archivePath, stagingDir }, (extractedDir) => {
			expect(extractedDir).toBe(path.join(stagingDir, 'site'));
			extracted = readdirSync(extractedDir).toSorted();
		});

		expect(extracted).toEqual(['db.sqlite', 'error.log']);
		expect(readdirSync(testDir)).toEqual(['renamed.nitpicker']);
	});

	it('extracts only the files of fileNames, and reports the progress', async () => {
		let extracted: string[] = [];
		const calls: [number, number][] = [];

		await withExtractedArchive(
			{
				archivePath,
				stagingDir,
				fileNames: ['db.sqlite'],
				onProgress: (readBytes, totalBytes) => {
					calls.push([readBytes, totalBytes]);
				},
			},
			(extractedDir) => {
				extracted = readdirSync(extractedDir);
			},
		);

		expect(extracted).toEqual(['db.sqlite']);
		const { size } = statSync(archivePath);
		expect(calls.at(-1)).toEqual([size, size]);
	});

	it('does not reuse a file that an interrupted extraction left behind', async () => {
		// The file is newer than the entry, so tar alone would keep it.
		const leftover = path.join(stagingDir, 'site', 'db.sqlite');
		mkdirSync(path.dirname(leftover), { recursive: true });
		writeFileSync(leftover, 'cut off');

		let content = '';
		await withExtractedArchive({ archivePath, stagingDir }, (extractedDir) => {
			content = readFileSync(path.join(extractedDir, 'db.sqlite'), 'utf8');
		});

		expect(content).toBe('database'.repeat(1000));
	});

	it('removes the staging directory, and calls nothing, when the archive is cut off', async () => {
		truncateSync(archivePath, 4096);
		let called = false;

		await expect(
			withExtractedArchive({ archivePath, stagingDir }, () => {
				called = true;
			}),
		).rejects.toThrow('TAR_BAD_ARCHIVE');

		expect(called).toBe(false);
		expect(existsSync(stagingDir)).toBe(false);
	});

	it('removes the staging directory, and passes the error on, when the callback fails', async () => {
		await expect(
			withExtractedArchive({ archivePath, stagingDir }, () => {
				throw new Error('no room at the destination');
			}),
		).rejects.toThrow('no room at the destination');

		expect(existsSync(stagingDir)).toBe(false);
	});

	it('passes the error of the callback on when the staging directory cannot be removed either', async () => {
		const rm = vi.spyOn(fs, 'rm');

		try {
			await expect(
				withExtractedArchive({ archivePath, stagingDir }, () => {
					rm.mockRejectedValue(new Error('cannot delete'));
					throw new Error('no room at the destination');
				}),
			).rejects.toThrow('no room at the destination');
		} finally {
			rm.mockRestore();
		}
	});
});
