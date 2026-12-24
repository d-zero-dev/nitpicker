import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import Archive from '@nitpicker/archive/archive';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { compareStrings } from './compare-strings.js';
import { TEST_SERVER_PORT } from './test-server-port.js';

/** Absolute path to the built CLI entry point. */
const CLI_BIN = path.resolve(
	import.meta.dirname,
	'../../../../@nitpicker/cli/bin/nitpicker.js',
);

/** Two of the three pages that `/recursive/` links to. */
const LISTED_URLS = [
	`http://localhost:${TEST_SERVER_PORT}/recursive/page-a`,
	`http://localhost:${TEST_SERVER_PORT}/recursive/page-b`,
];

/**
 * Runs `pipeline` with the built CLI to completion.
 * @param args - CLI arguments after `pipeline`.
 * @param cwd - Working directory of the process.
 * @returns Exit code and the captured stderr.
 */
function runPipeline(
	args: string[],
	cwd: string,
): Promise<{ readonly code: number | null; readonly stderr: string }> {
	return new Promise((resolve, reject) => {
		const child = spawn(process.execPath, [CLI_BIN, 'pipeline', ...args], {
			cwd,
			stdio: ['ignore', 'ignore', 'pipe'],
		});
		let stderr = '';
		child.stderr?.on('data', (chunk: Buffer) => {
			stderr += chunk.toString();
		});
		const timer = setTimeout(() => {
			child.kill('SIGKILL');
			reject(new Error(`CLI did not exit in time\n--- stderr ---\n${stderr}`));
		}, 90_000);
		child.once('exit', (code) => {
			clearTimeout(timer);
			resolve({ code, stderr });
		});
		child.once('error', (error) => {
			clearTimeout(timer);
			reject(error);
		});
	});
}

describe('pipeline with a page list (E2E)', () => {
	let cwd: string;

	beforeAll(async () => {
		cwd = path.join(os.tmpdir(), `nitpicker-e2e-pipeline-list-${crypto.randomUUID()}`);
		await fs.mkdir(cwd, { recursive: true });
	});

	afterAll(async () => {
		await fs.rm(cwd, { recursive: true, force: true }).catch(() => {});
	});

	it.each([
		{
			name: '--list-file',
			listArgs: ['--list-file', 'urls.txt'],
		},
		{
			name: '--list',
			listArgs: LISTED_URLS.flatMap((url) => ['--list', url]),
		},
	])(
		'$name crawls the listed pages only, without a positional URL',
		async ({ name, listArgs }) => {
			await fs.writeFile(path.join(cwd, 'urls.txt'), `${LISTED_URLS.join('\n')}\n`);
			const output = path.join(cwd, `${name.replace(/^-+/, '')}.nitpicker`);

			const run = await runPipeline(
				[
					...listArgs,
					'--output',
					output,
					'--silent',
					'--no-image',
					'--no-fetch-external',
					'--skip-templates',
				],
				cwd,
			);

			expect(run.code, `stderr:\n${run.stderr}`).toBe(0);
			const archive = await Archive.open({ filePath: output, cwd });
			try {
				const { fromList } = await archive.getConfig();
				expect(fromList).toBeTruthy();
				const pages = await archive.getPages('page');
				expect(pages.map((page) => page.url.href).toSorted(compareStrings)).toEqual(
					LISTED_URLS,
				);
			} finally {
				await archive.close();
			}
		},
		120_000,
	);
});
