import { existsSync } from 'node:fs';
import path from 'node:path';

import { resolveOutputPath } from '@nitpicker/crawler';

/**
 * Resolves and validates the `-o/--output` path for `concat`/`split`.
 *
 * Reuses {@link resolveOutputPath} (the exact same normalisation
 * `crawl --output`/`pipeline` apply: relative → absolute, `.nitpicker`
 * appended if missing, parent directory must exist) and adds two
 * refusals specific to a command that CREATES a brand-new archive rather
 * than resuming/appending an existing one — `concat`/`split` never
 * overwrite:
 *
 * - The resolved path must not already exist (a stale `.nitpicker` file).
 * - The `._nitpicker-<basename>` tmpDir that `Archive.create` is going to
 *   make in `cwd`, not next to the output, must not already exist (a stale
 *   stub from an unrelated interrupted session). `Archive.create` rejects it
 *   too, but only after every source has been extracted.
 *
 * A directory with the output's extension-less name (`merged/` for
 * `-o merged`) is not refused: nothing writes to it.
 * @param output - The raw `-o/--output` flag value.
 * @param cwd - Working directory relative paths are resolved against, and where
 *   the tmpDir is going to be.
 * @returns The resolved absolute output path.
 * @throws {Error} On any of the checks above, with an operator-facing message.
 * @example
 * ```ts
 * const outputPath = validateTransferOutputPath('merged', process.cwd());
 * ```
 */
export function validateTransferOutputPath(output: string, cwd: string): string {
	const resolved = resolveOutputPath(output, cwd);

	if (existsSync(resolved)) {
		throw new Error(`Output already exists: ${resolved}`);
	}

	const basename = path.basename(resolved, path.extname(resolved));
	const tmpDir = path.resolve(cwd, `._nitpicker-${basename}`);
	if (existsSync(tmpDir)) {
		throw new Error(
			`A stale working directory already exists: ${tmpDir} — remove it or choose a different output path.`,
		);
	}

	return resolved;
}
