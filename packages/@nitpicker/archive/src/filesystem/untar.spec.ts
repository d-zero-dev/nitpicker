import {
	writeFileSync,
	readFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	rmSync,
	statSync,
	truncateSync,
	utimesSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { create, WriteEntry } from 'tar';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { tar } from './tar.js';
import { untar } from './untar.js';

describe('untar', () => {
	const testDir = path.join(tmpdir(), 'nitpicker-test-untar');
	const srcDir = path.join(testDir, 'source');
	const extractDir = path.join(testDir, 'extract');

	beforeEach(() => {
		mkdirSync(srcDir, { recursive: true });
		mkdirSync(extractDir, { recursive: true });
	});

	afterEach(() => {
		rmSync(testDir, { recursive: true, force: true });
	});

	it('extracts specific files from tar archive', async () => {
		writeFileSync(path.join(srcDir, 'a.txt'), 'aaa');
		writeFileSync(path.join(srcDir, 'b.txt'), 'bbb');
		const tarPath = path.join(testDir, 'archive.tar');
		await tar(srcDir, tarPath);

		await untar(tarPath, { cwd: extractDir, fileList: ['source/a.txt'] });
		expect(existsSync(path.join(extractDir, 'source', 'a.txt'))).toBe(true);
		expect(readFileSync(path.join(extractDir, 'source', 'a.txt'), 'utf8')).toBe('aaa');
	});

	it('reports byte progress against the archive total when onProgress is given', async () => {
		writeFileSync(path.join(srcDir, 'a.txt'), 'a'.repeat(100_000));
		const tarPath = path.join(testDir, 'archive.tar');
		await tar(srcDir, tarPath);

		const calls: [number, number][] = [];
		await untar(tarPath, {
			cwd: extractDir,
			onProgress: (readBytes, totalBytes) => {
				calls.push([readBytes, totalBytes]);
			},
		});

		expect(calls.length).toBeGreaterThan(0);
		const tarSize = calls[0]![1];
		expect(tarSize).toBeGreaterThan(100_000);
		for (const [readBytes, totalBytes] of calls) {
			expect(totalBytes).toBe(tarSize);
			expect(readBytes).toBeGreaterThan(0);
			expect(readBytes).toBeLessThanOrEqual(tarSize);
		}
		// Monotonic: byte counts never go backwards.
		for (let i = 1; i < calls.length; i++) {
			expect(calls[i]![0]).toBeGreaterThanOrEqual(calls[i - 1]![0]);
		}
		// The final callback accounts for the whole archive being consumed.
		expect(calls.at(-1)![0]).toBe(tarSize);
		// And the extraction itself still completed.
		expect(existsSync(path.join(extractDir, 'source', 'a.txt'))).toBe(true);
	});

	it('reports the whole archive in the last call when tar stops before the last chunk', async () => {
		// The archive ends with two null blocks, and tar stops at the first one.
		// This size puts the second one into a chunk (64 KiB) of its own.
		const tarPath = path.join(testDir, 'archive.tar');
		writeFileSync(path.join(srcDir, 'a.txt'), '');
		await tar(srcDir, tarPath);
		const contentSize = 64 * 1024 + 512 - statSync(tarPath).size;
		writeFileSync(path.join(srcDir, 'a.txt'), 'a'.repeat(contentSize));
		await tar(srcDir, tarPath);
		const tarSize = statSync(tarPath).size;
		expect(tarSize).toBe(64 * 1024 + 512);

		const calls: [number, number][] = [];
		await untar(tarPath, {
			cwd: extractDir,
			onProgress: (readBytes, totalBytes) => {
				calls.push([readBytes, totalBytes]);
			},
		});

		expect(calls).toEqual([
			[64 * 1024, tarSize],
			[tarSize, tarSize],
		]);
		expect(statSync(path.join(extractDir, 'source', 'a.txt')).size).toBe(contentSize);
	});

	it('rejects when the archive is cut off, with and without onProgress', async () => {
		writeFileSync(path.join(srcDir, 'a.txt'), 'a'.repeat(100_000));
		const tarPath = path.join(testDir, 'archive.tar');
		await tar(srcDir, tarPath);
		truncateSync(tarPath, 50_000);

		await expect(untar(tarPath, { cwd: extractDir })).rejects.toThrow('TAR_BAD_ARCHIVE');
		await expect(
			untar(tarPath, {
				cwd: extractDir,
				onProgress: () => {
					// no-op: only the rejection matters here
				},
			}),
		).rejects.toThrow('TAR_BAD_ARCHIVE');
	});

	it('rejects when a file cannot be written, with and without onProgress', async () => {
		writeFileSync(path.join(srcDir, 'db.sqlite'), 'data');
		const tarPath = path.join(testDir, 'archive.tar');
		await tar(srcDir, tarPath);
		// A directory that is not empty takes the place of the file, so that writing
		// this one file fails, as it does on a full disk.
		const blockedPath = path.join(extractDir, 'source', 'db.sqlite');
		mkdirSync(blockedPath, { recursive: true });
		writeFileSync(path.join(blockedPath, 'keep.txt'), 'keep');
		utimesSync(blockedPath, new Date(0), new Date(0));

		const failure = {
			message: expect.stringContaining('source/db.sqlite'),
			cause: { code: 'ENOTEMPTY' },
		};
		await expect(untar(tarPath, { cwd: extractDir })).rejects.toMatchObject(failure);
		await expect(
			untar(tarPath, {
				cwd: extractDir,
				onProgress: () => {
					// no-op: only the rejection matters here
				},
			}),
		).rejects.toMatchObject(failure);
	});

	it('extracts the other files when one cannot be written, and says why it could not', async () => {
		for (const name of ['a.txt', 'b.txt', 'c.txt']) {
			writeFileSync(path.join(srcDir, name), name);
		}
		const tarPath = path.join(testDir, 'archive.tar');
		await tar(srcDir, tarPath);
		const blockedPath = path.join(extractDir, 'source', 'a.txt');
		mkdirSync(blockedPath, { recursive: true });
		writeFileSync(path.join(blockedPath, 'keep.txt'), 'keep');
		utimesSync(blockedPath, new Date(0), new Date(0));

		await expect(untar(tarPath, { cwd: extractDir })).rejects.toThrow(
			/^Could not extract source\/a\.txt from .*ENOTEMPTY/,
		);

		expect(readFileSync(path.join(extractDir, 'source', 'b.txt'), 'utf8')).toBe('b.txt');
		expect(readFileSync(path.join(extractDir, 'source', 'c.txt'), 'utf8')).toBe('c.txt');
	});

	it('does not give the files to the owner in the archive, which can be refused, when it runs as root', async () => {
		const tarPath = path.join(testDir, 'archive.tar');
		const entry = new WriteEntry({ path: 'db.sqlite', uid: 12_345, gid: 12_345 }, 'data');
		await create({ file: tarPath }, [entry]);
		// This process is not really root, so that a change of the owner fails, as
		// it does for root on a network drive.
		const getuid = vi.spyOn(process, 'getuid').mockReturnValue(0);

		try {
			await untar(tarPath, { cwd: extractDir });
		} finally {
			getuid.mockRestore();
		}

		expect(readFileSync(path.join(extractDir, 'db.sqlite'), 'utf8')).toBe('data');
	});

	it('skips a symbolic link that leaves cwd through another link', async () => {
		const tarPath = path.join(testDir, 'archive.tar');
		await create({ file: tarPath }, [
			new WriteEntry({ path: 'source/sub/up', type: 'SymbolicLink', linkpath: '..' }),
			new WriteEntry({
				path: 'source/escape',
				type: 'SymbolicLink',
				linkpath: 'sub/up/../..',
			}),
		]);

		await untar(tarPath, { cwd: extractDir });

		expect(readdirSync(path.join(extractDir, 'source'))).toEqual(['sub']);
	});

	it('skips a file below a symbolic link, which could be outside of cwd', async () => {
		const tarPath = path.join(testDir, 'archive.tar');
		await create({ file: tarPath }, [
			new WriteEntry({ path: 'source/sub/a.txt' }, 'a'),
			new WriteEntry({ path: 'source/link', type: 'SymbolicLink', linkpath: 'sub' }),
			new WriteEntry({ path: 'source/link/b.txt' }, 'b'),
		]);

		await untar(tarPath, { cwd: extractDir });

		expect(readdirSync(path.join(extractDir, 'source', 'sub'))).toEqual(['a.txt']);
	});

	it('rejects (without hanging) when the source stream errors mid-read', async () => {
		// `createReadStream` on a directory opens successfully but fails with
		// EISDIR on the first read, giving a real, deterministic source-side
		// stream error without corrupting a real tar file — exercises the
		// `source.on('error', ...) -> destroyableSink.destroy()` path.
		await expect(
			untar(srcDir, {
				cwd: extractDir,
				onProgress: () => {
					// no-op: only the rejection matters here
				},
			}),
		).rejects.toThrow();
	});
});
