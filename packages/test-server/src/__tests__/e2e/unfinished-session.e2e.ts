import type { ChildProcess } from 'node:child_process';

import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import Archive from '@nitpicker/archive/archive';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { TEST_SERVER_PORT } from './test-server-port.js';

/** Absolute path to the built CLI entry point. */
const CLI_BIN = path.resolve(
	import.meta.dirname,
	'../../../../@nitpicker/cli/bin/nitpicker.js',
);

/** Upper bound for one CLI run; a page takes several seconds to scrape. */
const PROCESS_EXIT_TIMEOUT = 120_000;

/** Upper bound for the first page of an interrupted crawl to be stored. */
const PAGE_STORED_TIMEOUT = 90_000;

/** The top page of a section that has three pages. */
const BLOG_URL = `http://localhost:${TEST_SERVER_PORT}/scope/blog/`;

/** The top page of a section that has two pages. */
const ADMIN_URL = `http://localhost:${TEST_SERVER_PORT}/scope/admin/`;

const QUIET_FLAGS = ['--silent', '--no-image', '--no-fetch-external'];

/** Outcome of a CLI run. */
interface ExitResult {
	code: number | null;
	stdout: string;
	stderr: string;
}

/** A started CLI process. */
interface SpawnedCli {
	child: ChildProcess;
	/** Settles once the process exits (rejects after {@link PROCESS_EXIT_TIMEOUT}). */
	exited: Promise<ExitResult>;
}

/** Every CLI this suite started, so that `afterEach` can kill any still running. */
const spawnedChildren: ChildProcess[] = [];

/**
 * Starts the built CLI.
 * @param args - CLI arguments (after the binary path).
 * @param cwd - Working directory for the spawned process.
 * @returns The child process and a promise for how it exits.
 */
function spawnCli(args: string[], cwd: string): SpawnedCli {
	const child = spawn(process.execPath, [CLI_BIN, ...args], {
		cwd,
		stdio: ['ignore', 'pipe', 'pipe'],
	});
	spawnedChildren.push(child);
	let stdout = '';
	let stderr = '';
	child.stdout?.on('data', (chunk: Buffer) => {
		stdout += chunk.toString();
	});
	child.stderr?.on('data', (chunk: Buffer) => {
		stderr += chunk.toString();
	});
	const exited = new Promise<ExitResult>((resolve, reject) => {
		const timer = setTimeout(() => {
			child.kill('SIGKILL');
			reject(
				new Error(
					`CLI did not exit within ${PROCESS_EXIT_TIMEOUT}ms\n--- stdout ---\n${stdout}\n--- stderr ---\n${stderr}`,
				),
			);
		}, PROCESS_EXIT_TIMEOUT);
		child.once('exit', (code) => {
			clearTimeout(timer);
			resolve({ code, stdout, stderr });
		});
		child.once('error', (error) => {
			clearTimeout(timer);
			reject(error);
		});
	});
	return { child, exited };
}

/**
 * Resolves once a page is stored in the working directory of a running crawl.
 *
 * Errors while the directory is still being created (no `db.sqlite` yet, a busy
 * database) are expected and polled through; the last one is attached as the
 * cause if the deadline passes.
 * @param stubDir - The working directory of the crawl.
 * @param url - The URL of the page.
 */
async function waitForStoredPage(stubDir: string, url: string): Promise<void> {
	const deadline = Date.now() + PAGE_STORED_TIMEOUT;
	let lastError: unknown = null;
	while (Date.now() < deadline) {
		try {
			const accessor = await Archive.connect(stubDir);
			try {
				const pages = await accessor.getPages('page');
				if (pages.some((page) => page.url.href === url)) {
					return;
				}
			} finally {
				await accessor.close();
			}
		} catch (error) {
			lastError = error;
		}
		await new Promise((resolve) => setTimeout(resolve, 200));
	}
	throw new Error(`${url} was not stored within ${PAGE_STORED_TIMEOUT}ms`, {
		cause: lastError,
	});
}

/**
 * What stays when a crawl cannot write its archive, and what the next command
 * does with it. Covered end to end because the pieces are in three packages: the
 * working directory in `@nitpicker/archive`, the record of the output path in
 * `@nitpicker/crawler`, and the messages in `@nitpicker/cli`.
 */
describe('crawl that did not write its archive (e2e)', () => {
	/** The directory that the first command runs in. */
	let cwd: string;
	/** The directory that the archive is resumed from. */
	let otherDir: string;
	/** The working directory of an archive named `site`. */
	let stubDir: string;

	beforeEach(async () => {
		// The CLI prints real paths, and the temporary directory of macOS is a link.
		const root = await fs.realpath(
			await fs.mkdtemp(path.join(os.tmpdir(), 'nitpicker-e2e-unfinished-')),
		);
		cwd = path.join(root, 'work');
		otherDir = path.join(root, 'other');
		stubDir = path.join(cwd, `${Archive.TMP_DIR_PREFIX}site`);
		await fs.mkdir(cwd);
		await fs.mkdir(otherDir);
	});

	afterEach(async () => {
		// A failed assertion can leave a crawl running; stop it before removing
		// the directory it writes into.
		for (const child of spawnedChildren.splice(0)) {
			child.kill('SIGKILL');
		}
		await fs.rm(path.dirname(cwd), { recursive: true, force: true }).catch(() => {});
	});

	/**
	 * Counts the pages of an archive with the CLI.
	 * @param archivePath - The path of the archive.
	 * @returns The number of internal pages.
	 */
	async function countPages(archivePath: string): Promise<number> {
		const { code, stdout, stderr } = await spawnCli(
			['query', archivePath, 'summary'],
			otherDir,
		).exited;
		expect(code, stderr).toBe(0);
		return (JSON.parse(stdout) as { internalPages: number }).internalPages;
	}

	it('tells how to go on when the write fails, and the resumed crawl writes the archive to the same path from another directory', async () => {
		const archivePath = path.join(cwd, 'out', 'site.nitpicker');
		// A directory at the path of the archive makes the write fail.
		await fs.mkdir(archivePath, { recursive: true });

		const crawl = await spawnCli(
			['crawl', BLOG_URL, '-o', 'out/site', ...QUIET_FLAGS],
			cwd,
		).exited;

		expect(crawl.code).toBe(1);
		expect(crawl.stderr).toContain(`Could not write ${archivePath}: EISDIR`);
		expect(crawl.stderr).toContain(`crawl --resume "${stubDir}"`);

		await fs.rmdir(archivePath);
		const resumed = await spawnCli(['crawl', '--resume', stubDir, '--silent'], otherDir)
			.exited;

		expect(resumed.code, resumed.stderr).toBe(0);
		expect(await countPages(archivePath)).toBe(3);
		expect(await fs.readdir(cwd)).toEqual(['out']);
		expect(await fs.readdir(otherDir)).toEqual([]);
	}, 300_000);

	it('an interrupted --append is written to the archive that it opened, when it is resumed from another directory', async () => {
		const archivePath = path.join(cwd, 'out', 'site.nitpicker');
		await fs.mkdir(path.dirname(archivePath));
		const crawl = await spawnCli(
			['crawl', BLOG_URL, '-o', 'out/site', ...QUIET_FLAGS],
			cwd,
		).exited;
		expect(crawl.code, crawl.stderr).toBe(0);

		// The signal goes out after the first page of the section is stored, with the
		// second still to come.
		const append = spawnCli(
			[
				'crawl',
				'out/site.nitpicker',
				'--append',
				ADMIN_URL,
				...QUIET_FLAGS,
				'--parallels',
				'1',
				'--interval',
				'3000',
			],
			cwd,
		);
		await waitForStoredPage(stubDir, ADMIN_URL);
		append.child.kill('SIGINT');
		await append.exited;
		expect(await countPages(archivePath)).toBe(3);

		const resumed = await spawnCli(['crawl', '--resume', stubDir, '--silent'], otherDir)
			.exited;

		expect(resumed.code, resumed.stderr).toBe(0);
		expect(await countPages(archivePath)).toBe(5);
		expect(await fs.readdir(otherDir)).toEqual([]);
	}, 300_000);

	it('no command starts, and nothing changes, while the data of another session is there', async () => {
		const archivePath = path.join(cwd, 'site.nitpicker');
		const crawl = await spawnCli(
			['crawl', BLOG_URL, '--single', '-o', 'site', ...QUIET_FLAGS],
			cwd,
		).exited;
		expect(crawl.code, crawl.stderr).toBe(0);
		const interrupted = await Archive.open({ filePath: archivePath, cwd });
		await interrupted.releaseHandle();
		const written = await fs.readFile(archivePath);

		for (const args of [
			['crawl', BLOG_URL, '-o', 'site', '--silent'],
			['crawl', 'site.nitpicker', '--append', ADMIN_URL, '--silent'],
			['crawl', 'site.nitpicker', '--retry-failed', '--silent'],
			['viewer-build', 'site.nitpicker'],
		]) {
			const { code, stderr } = await spawnCli(args, cwd).exited;

			expect(code, args.join(' ')).toBe(1);
			expect(stderr).toContain(`The data of an unfinished session is in ${stubDir}`);
			const entries = await fs.readdir(cwd);
			expect(entries.toSorted()).toEqual(['._nitpicker-site', 'site.nitpicker']);
		}
		expect(written.equals(await fs.readFile(archivePath))).toBe(true);
	}, 300_000);
});

describe('files with the name of the archive (e2e)', () => {
	it('crawl -o <directory>/ keeps the files in the directory', async () => {
		const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'nitpicker-e2e-same-name-'));
		try {
			await fs.mkdir(path.join(cwd, 'archives'));
			await fs.writeFile(path.join(cwd, 'archives', 'notes.txt'), 'mine');

			const crawl = await spawnCli(
				['crawl', BLOG_URL, '--single', '-o', 'archives/', ...QUIET_FLAGS],
				cwd,
			).exited;

			expect(crawl.code, crawl.stderr).toBe(0);
			expect(await fs.readFile(path.join(cwd, 'archives', 'notes.txt'), 'utf8')).toBe(
				'mine',
			);
			const entries = await fs.readdir(cwd);
			expect(entries.toSorted()).toEqual(['archives', 'archives.nitpicker']);
		} finally {
			await fs.rm(cwd, { recursive: true, force: true });
		}
	}, 120_000);
});
