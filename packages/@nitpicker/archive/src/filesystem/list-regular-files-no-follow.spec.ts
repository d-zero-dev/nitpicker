import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { listRegularFilesNoFollow } from './list-regular-files-no-follow.js';

let base: string;

beforeEach(async () => {
	base = await fs.mkdtemp(path.join(os.tmpdir(), 'nitpicker-list-regular-files-test-'));
});

afterEach(async () => {
	vi.restoreAllMocks();
	await fs.rm(base, { recursive: true, force: true });
});

describe('listRegularFilesNoFollow', () => {
	it('returns an empty array for an empty directory', async () => {
		await expect(listRegularFilesNoFollow(base)).resolves.toEqual([]);
	});

	it('lists regular files at every depth as absolute paths', async () => {
		await fs.mkdir(path.join(base, 'a', 'b'), { recursive: true });
		await fs.writeFile(path.join(base, 'top.txt'), '1');
		await fs.writeFile(path.join(base, 'a', 'mid.txt'), '2');
		await fs.writeFile(path.join(base, 'a', 'b', 'deep.txt'), '3');

		const files = await listRegularFilesNoFollow(base);
		expect(files.toSorted()).toEqual(
			[
				path.join(base, 'a', 'b', 'deep.txt'),
				path.join(base, 'a', 'mid.txt'),
				path.join(base, 'top.txt'),
			].toSorted(),
		);
	});

	it('does not list directories themselves', async () => {
		await fs.mkdir(path.join(base, 'empty-dir'));
		await expect(listRegularFilesNoFollow(base)).resolves.toEqual([]);
	});

	it('neither lists nor descends into a symbolic link to a directory', async () => {
		const target = await fs.mkdtemp(path.join(os.tmpdir(), 'nitpicker-link-target-'));
		try {
			await fs.writeFile(path.join(target, 'outside.txt'), 'x');
			await fs.writeFile(path.join(base, 'inside.txt'), 'y');
			await fs.symlink(target, path.join(base, 'linked'), 'dir');

			await expect(listRegularFilesNoFollow(base)).resolves.toEqual([
				path.join(base, 'inside.txt'),
			]);
		} finally {
			await fs.rm(target, { recursive: true, force: true });
		}
	});

	it('does not list a symbolic link to a file', async () => {
		await fs.writeFile(path.join(base, 'real.txt'), 'y');
		await fs.symlink(path.join(base, 'real.txt'), path.join(base, 'alias.txt'));

		await expect(listRegularFilesNoFollow(base)).resolves.toEqual([
			path.join(base, 'real.txt'),
		]);
	});

	it('skips a dangling symbolic link without throwing', async () => {
		await fs.symlink(path.join(base, 'missing'), path.join(base, 'dangling'));
		await expect(listRegularFilesNoFollow(base)).resolves.toEqual([]);
	});

	it('does not list a special file such as a FIFO', async () => {
		execFileSync('mkfifo', [path.join(base, 'pipe')]);
		await fs.writeFile(path.join(base, 'real.txt'), 'y');

		await expect(listRegularFilesNoFollow(base)).resolves.toEqual([
			path.join(base, 'real.txt'),
		]);
	});

	it('neither lists nor descends into a directory link below the top level', async () => {
		const target = await fs.mkdtemp(path.join(os.tmpdir(), 'nitpicker-link-target-'));
		try {
			await fs.writeFile(path.join(target, 'outside.txt'), 'x');
			await fs.mkdir(path.join(base, 'a'));
			await fs.writeFile(path.join(base, 'a', 'inside.txt'), 'y');
			await fs.symlink(target, path.join(base, 'a', 'linked'), 'dir');

			await expect(listRegularFilesNoFollow(base)).resolves.toEqual([
				path.join(base, 'a', 'inside.txt'),
			]);
		} finally {
			await fs.rm(target, { recursive: true, force: true });
		}
	});

	it('never asks fs.readdir to recurse, whose link handling varies by Node release', async () => {
		await fs.mkdir(path.join(base, 'a'));
		await fs.writeFile(path.join(base, 'a', 'file.txt'), 'y');
		const readdirSpy = vi.spyOn(fs, 'readdir');

		await listRegularFilesNoFollow(base);

		expect(readdirSpy).toHaveBeenCalled();
		expect(readdirSpy).not.toHaveBeenCalledWith(
			expect.anything(),
			expect.objectContaining({ recursive: true }),
		);
	});

	it('rejects with ENOENT when the directory does not exist', async () => {
		await expect(
			listRegularFilesNoFollow(path.join(base, 'missing')),
		).rejects.toMatchObject({ code: 'ENOENT' });
	});
});
