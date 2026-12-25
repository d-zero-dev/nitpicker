import path from 'node:path';

import { isSkippableTarTopDirName } from './is-skippable-tar-top-dir-name.js';

/** The name for an archive whose own name cannot be used. */
const FALLBACK_NAME = 'archive';

/**
 * Chooses the name of the top-level directory in a `.nitpicker` archive.
 *
 * It is the name of the file without the extension, so that extracting the
 * archive by hand gives a directory with a familiar name. Two kinds of names are
 * replaced, because the archive could not be opened again with them: a name that
 * {@link isSkippableTarTopDirName} skips (`._site.nitpicker`, `..nitpicker`), and
 * a name that starts like a path on Windows (`C:site.nitpicker`), of which tar
 * removes the start when it extracts the archive. Nothing depends on the name
 * itself, because the reader takes it from the archive.
 * @param filePath - The path of the archive file.
 * @returns The name of the top-level directory.
 * @example
 * ```ts
 * toTarTopDirName('/work/site.nitpicker'); // → 'site'
 * toTarTopDirName('/work/..nitpicker'); // → 'archive'
 * ```
 */
export function toTarTopDirName(filePath: string): string {
	const name = path.basename(filePath, path.extname(filePath));
	const hasWindowsRoot = path.win32.parse(name).root !== '';
	return isSkippableTarTopDirName(name) || hasWindowsRoot ? FALLBACK_NAME : name;
}
