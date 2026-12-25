import {
	writeFileSync,
	existsSync,
	lstatSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	statSync,
	symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { list } from 'tar';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { tar } from './tar.js';
import { untar } from './untar.js';

/**
 * Lists what a tar archive holds, in the order of the archive.
 * @param tarPath - The path of the archive.
 * @returns The path, the type and the size of each entry.
 */
async function listEntries(tarPath: string): Promise<string[]> {
	const entries: string[] = [];
	await list({
		file: tarPath,
		onEntry: (entry) => {
			entries.push(`${entry.type} ${entry.path} ${entry.size}`);
		},
	});
	return entries;
}

describe('tar', () => {
	const testDir = path.join(tmpdir(), 'nitpicker-test-tar');
	const srcDir = path.join(testDir, 'source');
	const extractDir = path.join(testDir, 'extract');

	beforeEach(() => {
		mkdirSync(srcDir, { recursive: true });
		mkdirSync(extractDir, { recursive: true });
	});

	afterEach(() => {
		rmSync(testDir, { recursive: true, force: true });
	});

	it('creates and extracts a tar archive', async () => {
		writeFileSync(path.join(srcDir, 'test.txt'), 'hello tar');
		const tarPath = path.join(testDir, 'archive.tar');
		await tar(srcDir, tarPath);
		expect(existsSync(tarPath)).toBe(true);

		await untar(tarPath, { cwd: extractDir });
		expect(existsSync(path.join(extractDir, 'source', 'test.txt'))).toBe(true);
	});

	it('reports written-byte progress against the estimated total when onProgress is given', async () => {
		writeFileSync(path.join(srcDir, 'big.txt'), 'a'.repeat(100_000));
		const tarPath = path.join(testDir, 'archive.tar');

		const calls: [number, number][] = [];
		await tar(srcDir, tarPath, (writtenBytes, totalBytes) => {
			calls.push([writtenBytes, totalBytes]);
		});

		expect(calls.length).toBeGreaterThan(0);
		const totalBytes = calls[0]![1];
		expect(totalBytes).toBe(100_000);
		for (const [writtenBytes, total] of calls) {
			expect(total).toBe(totalBytes);
			expect(writtenBytes).toBeLessThanOrEqual(totalBytes);
		}
		// Monotonic: byte counts never go backwards.
		for (let i = 1; i < calls.length; i++) {
			expect(calls[i]![0]).toBeGreaterThanOrEqual(calls[i - 1]![0]);
		}
		// The final callback marks completion at exactly the estimated total.
		expect(calls.at(-1)![0]).toBe(totalBytes);

		// And the produced archive still round-trips.
		await untar(tarPath, { cwd: extractDir });
		expect(existsSync(path.join(extractDir, 'source', 'big.txt'))).toBe(true);
	});

	// Behavior change: there is no stream on the sink side. `tar` writes with a file handle, with and without `onProgress`.
	it('rejects (without hanging) when the sink stream errors mid-write', async () => {
		// A write target inside a non-existent parent directory fails to open
		// (ENOENT) on the sink side — a real, deterministic sink-side stream
		// error exercising the `sink.on('error', ...) -> source.destroy()`
		// path (only taken when `onProgress` is given, which forces the
		// manual-stream branch instead of tar's own `file` mode).
		writeFileSync(path.join(srcDir, 'test.txt'), 'hello tar');
		const badOutputPath = path.join(testDir, 'no-such-dir', 'archive.tar');

		await expect(
			tar(srcDir, badOutputPath, () => {
				// no-op: only the rejection matters here
			}),
		).rejects.toThrow();
	});

	it('rejects when the directory does not exist, with and without onProgress', async () => {
		const missingDir = path.join(testDir, 'no-such-dir');
		const tarPath = path.join(testDir, 'archive.tar');

		await expect(tar(missingDir, tarPath)).rejects.toMatchObject({ code: 'ENOENT' });
		await expect(
			tar(missingDir, tarPath, () => {
				// no-op: only the rejection matters here
			}),
		).rejects.toMatchObject({ code: 'ENOENT' });
	});

	it('rejects when files disappear while the directory is archived', async () => {
		// `Archive.write()` deletes the directory once this resolves, so an archive
		// that silently lacks a file would lose that file for good.
		const files = Array.from({ length: 200 }, (_, i) => path.join(srcDir, `${i}.txt`));
		for (const file of files) {
			writeFileSync(file, 'hello tar');
		}

		let removed = false;
		await expect(
			tar(srcDir, path.join(testDir, 'archive.tar'), () => {
				if (removed) return;
				removed = true;
				for (const file of files) {
					rmSync(file);
				}
			}),
		).rejects.toMatchObject({ code: 'ENOENT' });
	});

	it('does not count files behind a nested symbolic link in the estimated total', async () => {
		writeFileSync(path.join(srcDir, 'inside.txt'), 'a'.repeat(100));
		const outsideDir = path.join(testDir, 'outside');
		mkdirSync(outsideDir, { recursive: true });
		writeFileSync(path.join(outsideDir, 'outside.txt'), 'b'.repeat(5000));
		symlinkSync(outsideDir, path.join(srcDir, 'linked'), 'dir');
		const tarPath = path.join(testDir, 'archive.tar');

		const totals = new Set<number>();
		await tar(srcDir, tarPath, (_writtenBytes, totalBytes) => {
			totals.add(totalBytes);
		});

		expect([...totals]).toEqual([100]);

		// The estimate matches what tar writes: the link is stored as a link,
		// not as a copy of the files behind it.
		await untar(tarPath, { cwd: extractDir });
		const extractedLink = path.join(extractDir, 'source', 'linked');
		expect(lstatSync(extractedLink).isSymbolicLink()).toBe(true);
	});

	it('gives the top-level directory the name of topDirName, and leaves the directory where it is', async () => {
		const namedDir = path.join(testDir, 'named');
		for (const dir of [srcDir, namedDir]) {
			mkdirSync(path.join(dir, 'sub'), { recursive: true });
			writeFileSync(path.join(dir, 'db.sqlite'), 'a'.repeat(1000));
			writeFileSync(path.join(dir, 'sub', 'nested.txt'), 'nested');
		}
		const tarPath = path.join(testDir, 'archive.tar');
		const progressTarPath = path.join(testDir, 'archive-progress.tar');
		const expectedTarPath = path.join(testDir, 'expected.tar');
		await tar(namedDir, expectedTarPath);

		await tar({ dir: srcDir, topDirName: 'named' }, tarPath);
		await tar({ dir: srcDir, topDirName: 'named' }, progressTarPath, () => {
			// no-op: only the entries matter here
		});

		// The archive is the same as one of a directory that really has the name.
		const expected = await listEntries(expectedTarPath);
		expect(expected).toContain('File named/db.sqlite 1000');
		expect(await listEntries(tarPath)).toEqual(expected);
		expect(await listEntries(progressTarPath)).toEqual(expected);
		expect(readdirSync(srcDir).toSorted()).toEqual(['db.sqlite', 'sub']);
	});

	it('keeps an existing file at outputPath when the directory does not exist', async () => {
		const missingDir = path.join(testDir, 'no-such-dir');
		const tarPath = path.join(testDir, 'archive.tar');
		writeFileSync(tarPath, 'existing archive');

		await expect(
			tar({ dir: missingDir, topDirName: 'named' }, tarPath),
		).rejects.toMatchObject({ code: 'ENOENT' });

		expect(readFileSync(tarPath, 'utf8')).toBe('existing archive');
	});

	it('empties the output when it fails partway, so that the disk gets the space back', async () => {
		const files = Array.from({ length: 200 }, (_, i) => path.join(srcDir, `${i}.txt`));
		for (const file of files) {
			writeFileSync(file, 'hello tar');
		}
		const tarPath = path.join(testDir, 'archive.tar');

		let sizeOnFirstCall = 0;
		await expect(
			tar({ dir: srcDir, topDirName: 'named' }, tarPath, (writtenBytes) => {
				if (sizeOnFirstCall > 0) return;
				sizeOnFirstCall = writtenBytes;
				for (const file of files) {
					rmSync(file);
				}
			}),
		).rejects.toMatchObject({ code: 'ENOENT' });

		expect(sizeOnFirstCall).toBeGreaterThan(0);
		expect(statSync(tarPath).size).toBe(0);
	});

	it('archives the files behind a directory that is a symbolic link, when topDirName is given', async () => {
		writeFileSync(path.join(srcDir, 'inside.txt'), 'a'.repeat(100));
		const linkDir = path.join(testDir, 'link-to-source');
		symlinkSync(srcDir, linkDir, 'dir');
		const tarPath = path.join(testDir, 'archive.tar');

		const totals = new Set<number>();
		await tar(
			{ dir: linkDir, topDirName: 'named' },
			tarPath,
			(_writtenBytes, totalBytes) => {
				totals.add(totalBytes);
			},
		);

		expect([...totals]).toEqual([100]);
		expect(await listEntries(tarPath)).toEqual([
			'Directory named/ 0',
			'File named/inside.txt 100',
		]);
	});

	it('accepts a topDirName that starts with "@", which tar reads as an archive in a list of paths', async () => {
		writeFileSync(path.join(srcDir, 'test.txt'), 'hello tar');
		const tarPath = path.join(testDir, 'archive.tar');

		await tar({ dir: srcDir, topDirName: '@site' }, tarPath);

		expect(await listEntries(tarPath)).toEqual([
			'Directory @site/ 0',
			'File @site/test.txt 9',
		]);
	});

	it('estimates zero when the directory itself is a symbolic link, which tar stores as a link', async () => {
		writeFileSync(path.join(srcDir, 'inside.txt'), 'a'.repeat(100));
		const linkDir = path.join(testDir, 'link-to-source');
		symlinkSync(srcDir, linkDir, 'dir');
		const tarPath = path.join(testDir, 'archive.tar');

		const totals = new Set<number>();
		await tar(linkDir, tarPath, (_writtenBytes, totalBytes) => {
			totals.add(totalBytes);
		});

		expect([...totals]).toEqual([0]);
		await untar(tarPath, { cwd: extractDir });
		expect(lstatSync(path.join(extractDir, 'link-to-source')).isSymbolicLink()).toBe(
			true,
		);
	});
});
