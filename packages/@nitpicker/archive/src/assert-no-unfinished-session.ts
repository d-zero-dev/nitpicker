import { exists } from './filesystem/exists.js';

/**
 * Stops a session from using a working directory that has the data of an earlier
 * session.
 *
 * The directory stays when a crawl is interrupted, and when its archive cannot be
 * written. A new session would mix that data into its own archive, or delete it
 * to extract an archive in its place. Only the user knows whether the data is
 * still needed. The message warns before it tells to delete the directory: an
 * archive that could not be written is empty, even if it had data before.
 * @param tmpDir - The working directory that the new session is going to use.
 * @throws {Error} If the directory exists.
 * @example
 * ```ts
 * const releaseLock = await acquireArchiveLock(tmpDir);
 * try {
 * 	assertNoUnfinishedSession(tmpDir);
 * 	// ... fill tmpDir ...
 * } catch (error) {
 * 	await releaseLock();
 * 	throw error;
 * }
 * ```
 */
export function assertNoUnfinishedSession(tmpDir: string): void {
	if (!exists(tmpDir)) {
		return;
	}
	throw new Error(
		`The data of an unfinished session is in ${tmpDir}. ` +
			`To continue that session, run \`npx @nitpicker/cli crawl --resume "${tmpDir}"\`. ` +
			'To start a new session, delete that directory, but only if you do not need the data: ' +
			'if the archive could not be written, this is the only copy.',
	);
}
