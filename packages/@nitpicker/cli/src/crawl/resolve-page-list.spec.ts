import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { resolvePageList } from './resolve-page-list.js';

let dir: string;

beforeEach(async () => {
	dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nitpicker-resolve-page-list-'));
});

afterEach(async () => {
	await fs.rm(dir, { recursive: true, force: true });
});

describe('resolvePageList', () => {
	it('returns undefined when neither --list nor --list-file is given', async () => {
		expect(await resolvePageList({ args: ['https://example.com/'] })).toBeUndefined();
		expect(
			await resolvePageList({ args: ['https://example.com/'], list: [] }),
		).toBeUndefined();
	});

	it('returns the --list URLs followed by the positional URLs', async () => {
		expect(
			await resolvePageList({
				args: ['https://example.com/arg'],
				list: ['https://example.com/a', 'https://example.com/b'],
			}),
		).toEqual([
			'https://example.com/a',
			'https://example.com/b',
			'https://example.com/arg',
		]);
	});

	it('returns the URLs written in the --list-file, without blank lines and comments', async () => {
		const listFile = path.join(dir, 'urls.txt');
		await fs.writeFile(
			listFile,
			'# pages\nhttps://example.com/a\n\nhttps://example.com/b\n',
		);

		expect(await resolvePageList({ args: [], listFile })).toEqual([
			'https://example.com/a',
			'https://example.com/b',
		]);
	});

	it('resolves a relative --list-file from the current directory', async () => {
		const listFile = path.join(dir, 'urls.txt');
		await fs.writeFile(listFile, 'https://example.com/a\n');

		expect(
			await resolvePageList({
				args: [],
				listFile: path.relative(process.cwd(), listFile),
			}),
		).toEqual(['https://example.com/a']);
	});

	it('reads only the file when --list-file is combined with --list or positional URLs', async () => {
		const listFile = path.join(dir, 'urls.txt');
		await fs.writeFile(listFile, 'https://example.com/from-file\n');

		expect(
			await resolvePageList({
				args: ['https://example.com/arg'],
				list: ['https://example.com/list'],
				listFile,
			}),
		).toEqual(['https://example.com/from-file']);
	});

	it('rejects a --list-file that contains no URLs', async () => {
		const listFile = path.join(dir, 'empty.txt');
		await fs.writeFile(listFile, '# nothing here\n');

		await expect(resolvePageList({ args: [], listFile })).rejects.toThrow(
			`No URLs found in list file: ${listFile}`,
		);
	});

	it('rejects an invalid URL from any of the sources', async () => {
		const listFile = path.join(dir, 'urls.txt');
		await fs.writeFile(listFile, 'https://example.com/\nnot-a-url\n');

		await expect(resolvePageList({ args: [], listFile })).rejects.toThrow(
			'Invalid URL: "not-a-url"',
		);
		await expect(resolvePageList({ args: [], list: ['bad-url'] })).rejects.toThrow(
			'Invalid URL: "bad-url"',
		);
		await expect(
			resolvePageList({ args: ['bad-arg'], list: ['https://example.com/'] }),
		).rejects.toThrow('Invalid URL: "bad-arg"');
	});
});
