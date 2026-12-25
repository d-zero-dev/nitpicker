/**
 * Whether a name at the top level of a tar archive cannot be the directory that
 * holds the data.
 *
 * Tar programs add directories of their own next to the data: an AppleDouble
 * sidecar (`._foo`, from the macOS tar) and the directory of a PAX header
 * (`PaxHeaders.NNN` / `@PaxHeader`). `.` and `..` do not name a directory of the
 * archive at all; `..` even leaves the directory that the archive is extracted
 * into.
 *
 * The reader skips these names and the writer never uses them, so that every
 * archive that is written can be opened again.
 * @param name - The first segment of the path of an entry.
 * @returns `true` if the reader skips the name.
 * @example
 * ```ts
 * isSkippableTarTopDirName('._site'); // → true
 * isSkippableTarTopDirName('site'); // → false
 * ```
 */
export function isSkippableTarTopDirName(name: string): boolean {
	return (
		name === '' ||
		name === '.' ||
		name === '..' ||
		name.startsWith('._') ||
		name.startsWith('PaxHeaders') ||
		name.startsWith('@PaxHeader')
	);
}
