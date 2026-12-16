import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Recursively list the regular files under a directory without following
 * symbolic links.
 *
 * Why not `fs.readdir(dir, { recursive: true })`: whether Node's recursive
 * readdir descends into a symbolic link that points to a directory depends
 * on the Node release (Node 26.13.1 and 24.22.3 descend, 24.21.0 does not).
 * Where it descends, it yields the link target's children as if they lived
 * under `dir`, so callers that total sizes or mtimes count files outside
 * `dir`. This walks one level at a time instead, so the result does not
 * depend on the Node release. Recheck against
 * https://nodejs.org/api/fs.html#fspromisesreaddirpath-options before
 * switching back to the `recursive` option.
 *
 * A symbolic link found while walking (to a file, a directory or nothing) is
 * neither entered nor listed, and neither are special files such as FIFOs.
 * `dirPath` itself is read as given: if it is a symbolic link to a
 * directory, its target's contents are walked.
 * @param dirPath - Absolute path to the directory to walk.
 * @returns Absolute paths of the regular files, in no guaranteed order.
 *   Rejects with the `fs.readdir` error (e.g. `ENOENT`) if a directory
 *   cannot be read.
 * @example
 * ```ts
 * const files = await listRegularFilesNoFollow('/tmp/nitpicker/cache/entry');
 * ```
 */
export async function listRegularFilesNoFollow(dirPath: string): Promise<string[]> {
	const files: string[] = [];
	await collectRegularFiles(dirPath, files);
	return files;
}

/**
 * Append the regular files under `dirPath` to `files`, descending into
 * subdirectories but never into symbolic links.
 * @param dirPath - Absolute path to the directory to read.
 * @param files - Accumulator the absolute file paths are pushed onto.
 */
async function collectRegularFiles(dirPath: string, files: string[]): Promise<void> {
	const children = await fs.readdir(dirPath, { withFileTypes: true });
	for (const child of children) {
		const childPath = path.join(dirPath, child.name);
		if (child.isDirectory()) {
			await collectRegularFiles(childPath, files);
		} else if (child.isFile()) {
			files.push(childPath);
		}
	}
}
