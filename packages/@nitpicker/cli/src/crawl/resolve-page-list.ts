import type { PageListFlags } from './types.js';

import path from 'node:path';

import { readList } from '@d-zero/readtext/list';

import { validateUrls } from './validate-urls.js';

/**
 * Collects the pages that `--list-file` or `--list` asks for. `crawl` and
 * `pipeline` both use it, so the two commands accept the same lists.
 *
 * `--list-file` takes precedence: when it is given, `--list` and the
 * positional URLs are not read. With `--list`, the positional URLs are added
 * after the listed ones.
 * @param flags - The positional URLs and the two list flags.
 * @returns The URLs to crawl without following links, or `undefined` when
 *   neither flag is given (the positional URLs are then crawl roots).
 * @throws {Error} When the list file contains no URLs, or any URL is invalid.
 * @example
 * ```ts
 * await resolvePageList({ args: ['https://example.com/b'], list: ['https://example.com/a'] });
 * // => ['https://example.com/a', 'https://example.com/b']
 * await resolvePageList({ args: ['https://example.com/'] });
 * // => undefined
 * ```
 */
export async function resolvePageList(
	flags: PageListFlags,
): Promise<string[] | undefined> {
	if (flags.listFile) {
		const pageList = await readList(path.resolve(process.cwd(), flags.listFile));
		if (pageList.length === 0) {
			throw new Error(`No URLs found in list file: ${flags.listFile}`);
		}
		validateUrls(pageList);
		return pageList;
	}
	if (flags.list && flags.list.length > 0) {
		const pageList = [...flags.list, ...flags.args];
		validateUrls(pageList);
		return pageList;
	}
	return undefined;
}
