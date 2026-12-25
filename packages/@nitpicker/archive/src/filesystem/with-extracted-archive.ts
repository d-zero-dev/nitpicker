import fs from 'node:fs/promises';
import path from 'node:path';

import { peekTarTopDir } from './peek-tar-top-dir.js';
import { untar } from './untar.js';

/**
 * Extracts a `.nitpicker` archive into a directory that is used for nothing
 * else, and passes the extracted data to a callback.
 *
 * The callback moves what it needs to its final place. It is called only when
 * the extraction is complete, so an archive that is cut off, or a disk that is
 * full, changes nothing at that place. `stagingDir` is deleted in every case.
 *
 * Do not extract next to the user's files instead: the name of the top-level
 * directory comes from the archive, and a directory with that name can already
 * be there.
 * @param options - What to extract, and where.
 * @param options.archivePath - The path of the archive.
 * @param options.stagingDir - The directory to extract into. Its content is
 *   deleted first. It must be on the same disk as the final place, so that
 *   moving the data is fast.
 * @param options.fileNames - The files to extract, relative to the top-level
 *   directory. If omitted, all files are extracted. A file that is not in the
 *   archive is not an error here.
 * @param options.onProgress - See {@link untar}.
 * @param callback - Receives the path of the extracted top-level directory.
 * @returns A promise that resolves when the callback is done and `stagingDir`
 *   is deleted.
 * @throws {Error} If the archive cannot be read, a file cannot be written, or
 *   the callback throws.
 * @example
 * ```ts
 * await withExtractedArchive(
 * 	{ archivePath: '/work/site.nitpicker', stagingDir: '/work/staging' },
 * 	async (extractedDir) => {
 * 		await rename(extractedDir, '/work/data');
 * 	},
 * );
 * ```
 */
export async function withExtractedArchive(
	options: {
		/** The path of the archive. */
		archivePath: string;
		/** The directory to extract into. */
		stagingDir: string;
		/** The files to extract, relative to the top-level directory. */
		fileNames?: readonly string[];
		/** Byte-level progress callback. */
		onProgress?: (readBytes: number, totalBytes: number) => void;
	},
	callback: (extractedDir: string) => Promise<void> | void,
): Promise<void> {
	const { archivePath, stagingDir, fileNames, onProgress } = options;
	// `untar` keeps a file that is newer than the one in the archive, such as the
	// rest of an extraction that was interrupted.
	await fs.rm(stagingDir, { recursive: true, force: true });
	await fs.mkdir(stagingDir, { recursive: true });
	try {
		const topDirName = await peekTarTopDir(archivePath);
		await untar(archivePath, {
			cwd: stagingDir,
			fileList: fileNames?.map((fileName) => `${topDirName}/${fileName}`),
			onProgress,
		});
		await callback(path.join(stagingDir, topDirName));
	} finally {
		// A failure here must not hide the error of the extraction. What stays is
		// deleted by the next extraction into the same directory.
		await fs.rm(stagingDir, { recursive: true, force: true }).catch(() => {});
	}
}
