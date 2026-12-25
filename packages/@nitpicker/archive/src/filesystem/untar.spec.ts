import {
	writeFileSync,
	readFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	rmSync,
	statSync,
	truncateSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { create, WriteEntry } from 'tar';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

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
