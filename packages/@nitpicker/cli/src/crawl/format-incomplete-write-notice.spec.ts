import { describe, expect, it } from 'vitest';

import { formatIncompleteWriteNotice } from './format-incomplete-write-notice.js';

describe('formatIncompleteWriteNotice', () => {
	it('tells the reason, the directory that has the data, and the command that writes the archive', () => {
		const notice = formatIncompleteWriteNotice({
			filePath: '/work/my site.nitpicker',
			stubPath: '/work/._nitpicker-my site',
			reason: 'ENOSPC: no space left on device, write',
		});

		expect(notice.split('\n')).toEqual([
			'Error: Could not write /work/my site.nitpicker: ENOSPC: no space left on device, write',
			'Do not delete /work/._nitpicker-my site: it has the only copy of the data until the archive is written.',
			'To write the archive, run this command, with the same --header options as this crawl, if any:',
			'  npx @nitpicker/cli crawl --resume "/work/._nitpicker-my site"',
		]);
	});
});
