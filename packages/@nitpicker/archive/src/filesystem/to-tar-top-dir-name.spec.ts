import { describe, expect, it } from 'vitest';

import { toTarTopDirName } from './to-tar-top-dir-name.js';

describe('toTarTopDirName', () => {
	it.each([
		['/work/site.nitpicker', 'site'],
		['/work/www.example.com-20260101120000.nitpicker', 'www.example.com-20260101120000'],
		['/work/@site.nitpicker', '@site'],
		['/work/.nitpicker', '.nitpicker'],
	])('names the directory after the file: %s', (filePath, expected) => {
		expect(toTarTopDirName(filePath)).toBe(expected);
	});

	it.each([
		'/work/..nitpicker',
		'/work/...nitpicker',
		'/work/._site.nitpicker',
		'/work/a:b.nitpicker',
		'/work/C: site.nitpicker',
		'/work/\\site.nitpicker',
	])('replaces a name that an archive cannot be opened with: %s', (filePath) => {
		expect(toTarTopDirName(filePath)).toBe('archive');
	});
});
