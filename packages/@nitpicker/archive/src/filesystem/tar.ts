import { lstat, open, realpath, stat } from 'node:fs/promises';
import path from 'node:path';

import { create } from 'tar';

import { listRegularFilesNoFollow } from './list-regular-files-no-follow.js';

/**
 * Creates an uncompressed TAR archive from a directory.
 *
 * The archive preserves the relative directory structure. Its only top-level
 * entry is the directory itself: under its own name if `source` is a path, or
 * under `topDirName` if `source` is an object. With `topDirName`, the directory
 * does not have to be moved to get another name in the archive. Only tests pass a
 * path, for an archive of a directory as it is.
 *
 * tar's own `file` mode is not used. Its per-entry callbacks would report
 * nothing for minutes, because a `.nitpicker` tar is dominated by the single
 * giant `db.sqlite` entry (15 GB+ on large crawls), and it does not close the
 * file when it fails. `totalBytes` is an estimate (the sum of the
 * sizes of the regular files under the directory, without following
 * symbolic links — tar stores a link as a link, and stores a `source` path
 * that is itself a link as that link alone, estimated as 0; tar adds per-entry
 * headers and padding on top), so `writtenBytes` is clamped to it and a
 * final `(totalBytes, totalBytes)` call marks completion.
 * @param source - The absolute path of the directory to archive, or that path
 *   with the name that the directory gets in the archive. In the second form, a
 *   `dir` that is a symbolic link is followed.
 * @param outputPath - The file path where the TAR archive will be written.
 * @param onProgress - Called as archive bytes are written, with the bytes
 *   written so far (clamped to the estimate) and the estimated total.
 * @returns A promise that resolves when the TAR archive has been created.
 * @throws {Error} If a file cannot be read, disappears before it is archived, or
 *   the archive cannot be written. `outputPath` is an empty file if the writing
 *   had started. Otherwise it is not touched, for example when `source` is an
 *   object and its `dir` does not exist.
 * @example
 * ```ts
 * await tar(
 *   { dir: '/tmp/work/._nitpicker-site', topDirName: 'site' },
 *   '/tmp/site.nitpicker',
 *   (written, total) => {
 *     console.log(`${written} / ${total} bytes`);
 *   },
 * );
 * ```
 */
export async function tar(
	source: string | { dir: string; topDirName: string },
	outputPath: string,
	onProgress?: (writtenBytes: number, totalBytes: number) => void,
) {
	const isPath = typeof source === 'string';
	// tar would store a link as the link alone, so the data behind it would be
	// missing. This also fails before `outputPath` is opened, which empties it.
	const dir = isPath ? source : await realpath(source.dir);
	const baseDir = isPath ? path.dirname(dir) : dir;
	// `prefix` replaces this `.`. The name itself cannot be used as a path here,
	// because tar reads a path that starts with `@` as an archive to add.
	const targetDir = path.relative(baseDir, dir) || '.';
	const options = {
		gzip: false,
		cwd: baseDir,
		prefix: isPath ? undefined : source.topDirName,
		preservePaths: false,
		// By default tar only warns about a path that does not exist and leaves it
		// out. Callers delete `dir` afterwards, so a gap has to fail instead.
		strict: true,
	};

	let totalBytes = 0;
	if (onProgress) {
		// tar stores a symbolic-link `dir` as the link alone, so there is nothing to
		// estimate; walking it would count the target's files tar never writes.
		const dirStat = await lstat(dir);
		if (!dirStat.isSymbolicLink()) {
			for (const filePath of await listRegularFilesNoFollow(dir)) {
				const { size } = await stat(filePath);
				totalBytes += size;
			}
		}
	}

	const output = await open(outputPath, 'w');
	try {
		let writtenBytes = 0;
		for await (const chunk of create(options, [targetDir])) {
			await output.appendFile(chunk);
			writtenBytes += chunk.length;
			onProgress?.(Math.min(writtenBytes, totalBytes), totalBytes);
		}
	} catch (error) {
		// A part of an archive is of no use, and when the disk is full, it takes the
		// space that the caller needs to keep the data in `dir`.
		await output.truncate().catch(() => {});
		throw error;
	} finally {
		await output.close();
	}
	onProgress?.(totalBytes, totalBytes);
}
