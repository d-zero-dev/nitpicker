/**
 * Formats the lines shown when a crawl has finished and its archive could not be
 * written: the reason, the directory that has the crawled data, and the command
 * that writes the archive from it.
 *
 * Show it after `Archive.close()`, which can still write the archive and delete the
 * directory, when the file did not exist.
 *
 * The row of the failed task is cut at the width of the terminal, and `--silent`
 * shows no row, so the reason is included here as well.
 *
 * The command gets one of the starting pages again. Without the `--header` options
 * of the crawl, a site that needs them answers with an error page, and that page
 * would replace the crawled one. The values are not stored, so the text asks for
 * them.
 * @param params - What failed, and where the data is.
 * @param params.filePath - The path of the archive.
 * @param params.stubPath - The working directory of the archive.
 * @param params.reason - The message of the error.
 * @returns The lines, ready for `console.error`.
 * @example
 * ```ts
 * formatIncompleteWriteNotice({
 * 	filePath: '/work/site.nitpicker',
 * 	stubPath: '/work/._nitpicker-site',
 * 	reason: 'ENOSPC: no space left on device, write',
 * });
 * // Error: Could not write /work/site.nitpicker: ENOSPC: no space left on device, write
 * // Do not delete /work/._nitpicker-site: it has the only copy of the data until the archive is written.
 * // To write the archive, run this command, with the same --header options as this crawl, if any:
 * //   npx @nitpicker/cli crawl --resume "/work/._nitpicker-site"
 * ```
 */
export function formatIncompleteWriteNotice(params: {
	filePath: string;
	stubPath: string;
	reason: string;
}): string {
	const { filePath, stubPath, reason } = params;
	return [
		`Error: Could not write ${filePath}: ${reason}`,
		`Do not delete ${stubPath}: it has the only copy of the data until the archive is written.`,
		'To write the archive, run this command, with the same --header options as this crawl, if any:',
		`  npx @nitpicker/cli crawl --resume "${stubPath}"`,
	].join('\n');
}
