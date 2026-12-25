import { createWriteStream } from 'node:fs';
import { lstat, stat } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';

import { create } from 'tar';

import { listRegularFilesNoFollow } from './list-regular-files-no-follow.js';

/**
 * Creates an uncompressed TAR archive from a directory.
 *
 * The archive preserves the relative directory structure.
 * The `dir` parameter is resolved relative to its parent directory
 * so only the target directory name appears in the archive.
 *
 * When `onProgress` is given, the tar is produced through a manual stream
 * pipe instead of tar's own `file` mode so the written byte count can be
 * observed — a `.nitpicker` tar is dominated by the single giant `db.sqlite`
 * entry (15 GB+ on large crawls), so per-entry callbacks would fire once and
 * report nothing for minutes. `totalBytes` is an estimate (the sum of the
 * sizes of the regular files under the directory, without following
 * symbolic links — tar stores a link as a link, and stores a `dir` that is
 * itself a link as that link alone, estimated as 0; tar adds per-entry
 * headers and padding on top), so `writtenBytes` is clamped to it and a
 * final `(totalBytes, totalBytes)` call marks completion.
 * @param dir - The absolute path of the directory to archive.
 * @param outputPath - The file path where the TAR archive will be written.
 * @param onProgress - Called as archive bytes are written, with the bytes
 *   written so far (clamped to the estimate) and the estimated total. Omit
 *   to let tar write the file itself, without progress callbacks.
 * @returns A promise that resolves when the TAR archive has been created.
 * @throws {Error} If a file cannot be read, or disappears before it is archived.
 *   The incomplete archive stays at `outputPath`.
 * @example
 * ```ts
 * await tar('/tmp/work/site', '/tmp/site.nitpicker', (written, total) => {
 *   console.log(`${written} / ${total} bytes`);
 * });
 * ```
 */
export async function tar(
	dir: string,
	outputPath: string,
	onProgress?: (writtenBytes: number, totalBytes: number) => void,
) {
	const baseDir = path.dirname(dir);
	const targetDir = path.relative(baseDir, dir);
	const options = {
		gzip: false,
		cwd: baseDir,
		preservePaths: false,
		// By default tar only warns about a path that does not exist and leaves it
		// out. Callers delete `dir` afterwards, so a gap has to fail instead.
		strict: true,
	};
	if (!onProgress) {
		await create({ ...options, file: outputPath }, [targetDir]);
		return;
	}

	let totalBytes = 0;
	// tar stores a symbolic-link `dir` as the link alone, so there is nothing to
	// estimate; walking it would count the target's files tar never writes.
	const dirStat = await lstat(dir);
	if (!dirStat.isSymbolicLink()) {
		for (const filePath of await listRegularFilesNoFollow(dir)) {
			const { size } = await stat(filePath);
			totalBytes += size;
		}
	}

	const archive = create(options, [targetDir]);
	await pipeline(async function* () {
		let writtenBytes = 0;
		for await (const chunk of archive) {
			writtenBytes += chunk.length;
			onProgress(Math.min(writtenBytes, totalBytes), totalBytes);
			yield chunk;
		}
	}, createWriteStream(outputPath));
	onProgress(totalBytes, totalBytes);
}
