import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';

import { extract } from 'tar';

/**
 * Extracts files from a TAR archive.
 *
 * Only files newer than existing files in the target directory are extracted
 * (uses the `newer` option). Optionally restricts extraction to a specific
 * working directory and/or a subset of files.
 *
 * When `onProgress` is given, the tar is read through a manual
 * `createReadStream` pipe instead of tar's own `file` mode so the consumed
 * byte count can be observed — a `.nitpicker` tar is dominated by the single
 * giant `db.sqlite` entry (15 GB+ on large crawls), so per-entry callbacks
 * would fire once and report nothing for minutes. Byte
 * granularity is the read-stream chunk size (~64 KB); callers wanting
 * coarser updates (e.g. one per percent) throttle in their own callback.
 * @param tarFilePath - The path to the TAR archive to extract.
 * @param options - Optional extraction settings.
 * @param options.cwd - The working directory to extract files into.
 *   If omitted, the current working directory is used.
 * @param options.fileList - An array of specific file paths within the archive
 *   to extract. If omitted, all files in the archive are extracted.
 * @param options.onProgress - Called as archive bytes are consumed, with the
 *   bytes read so far and the archive's total size; the last call reports the
 *   whole archive. Omit for the original silent, tar-managed-file extraction.
 * @returns A promise that resolves when extraction is complete.
 * @throws {Error} If the archive cannot be read, is cut off, or has no valid
 *   header. The entries before that point are already extracted.
 */
export async function untar(
	tarFilePath: string,
	options?: {
		/** The working directory to extract files into. */
		cwd?: string;
		/** An array of specific file paths within the archive to extract. */
		fileList?: string[];
		/** Byte-level progress callback — see the function docs. */
		onProgress?: (readBytes: number, totalBytes: number) => void;
	},
) {
	const { cwd, fileList, onProgress } = options ?? {};
	const extractOptions = {
		newer: true,
		cwd,
		preservePaths: false,
		noMtime: true,
	};
	if (!onProgress) {
		await extract({ ...extractOptions, file: tarFilePath }, fileList);
		return;
	}

	const { size: totalBytes } = await stat(tarFilePath);
	let readBytes = 0;
	const input = (async function* () {
		for await (const chunk of createReadStream(tarFilePath)) {
			readBytes += chunk.length;
			onProgress(readBytes, totalBytes);
			yield chunk;
		}
	})();
	await extract({ ...extractOptions, input }, fileList);
	// tar stops reading at the end-of-archive marker, which can leave the last
	// blocks of the file unread.
	if (readBytes < totalBytes) {
		onProgress(totalBytes, totalBytes);
	}
}
