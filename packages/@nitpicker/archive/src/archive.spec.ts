import type { Config } from './types.js';

import {
	existsSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	statSync,
	symlinkSync,
	truncateSync,
	writeFileSync,
} from 'node:fs';
import fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { tryParseUrl as parseUrl } from '@d-zero/shared/parse-url';
import { create } from 'tar';
import {
	afterAll,
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from 'vitest';

import Archive from './archive.js';
import { Database } from './database.js';
import { remove } from './filesystem/remove.js';

const __filename = new URL(import.meta.url).pathname;
const __dirname = path.dirname(__filename);
const workingDir = path.resolve(__dirname, '__mock__');

/**
 * Builds minimal page data for `Archive.setPage` in tests.
 * @param pathname - The URL pathname of the page.
 * @param html - The HTML snapshot content of the page.
 * @returns Page data accepted by `Archive.setPage`.
 */
function makePageData(pathname: string, html: string) {
	return {
		url: parseUrl(`http://localhost${pathname}`)!,
		redirectPaths: [] as string[],
		isExternal: false,
		status: 200,
		statusText: 'OK',
		contentLength: html.length,
		contentType: 'text/html',
		responseHeaders: {},
		meta: { title: 'Test Page' },
		anchorList: [] as never[],
		imageList: [] as never[],
		html,
		isSkipped: false,
		isTarget: true,
	};
}

describe('setPage', () => {
	const archiveFilePath = path.resolve(workingDir, 'set-page-test.nitpicker');

	afterAll(async () => {
		await remove(archiveFilePath).catch(() => {});
	});

	it('Stores the HTML body as a BLOB readable through getHtmlOfPage', async () => {
		const filePath = path.resolve(workingDir, 'setpage-readback.nitpicker');
		const archive = await Archive.create({ filePath, cwd: workingDir });
		try {
			const html = '<html><body>readback</body></html>';
			const pageId = await archive.setPage(makePageData('/readback', html));
			await expect(archive.getHtmlOfPage(pageId)).resolves.toBe(html);
		} finally {
			await archive.close();
			await remove(filePath).catch(() => {});
		}
	});

	it('Re-scraping the same page does not duplicate outgoing anchors', async () => {
		// Integration boundary: the de-dup logic lives in Database.updatePage, but
		// the production caller is Archive.setPage. This proves the wrapper does
		// not bypass the replace-on-re-scrape contract.
		const filePath = path.resolve(workingDir, 'setpage-rescrape-test.nitpicker');
		const archive = await Archive.create({ filePath, cwd: workingDir });
		const pageData = {
			url: parseUrl('http://localhost/setpage-rescrape')!,
			redirectPaths: [] as string[],
			isExternal: false,
			status: 200,
			statusText: 'OK',
			contentLength: 100,
			contentType: 'text/html',
			responseHeaders: {},
			meta: { title: 'Re-scrape via setPage' },
			anchorList: [
				{ href: parseUrl('http://localhost/a')!, textContent: 'A', isExternal: false },
				{ href: parseUrl('http://localhost/b')!, textContent: 'B', isExternal: false },
			],
			imageList: [] as never[],
			html: '<html></html>',
			isSkipped: false,
			isTarget: true,
		};

		try {
			const pageId = await archive.setPage(pageData);
			await archive.setPage(pageData);

			const anchors = await archive.getAnchorsOnPage(pageId);
			expect(anchors).toHaveLength(2);
		} finally {
			await archive.close();
			await remove(filePath).catch(() => {});
		}
	});

	it('forwards recursive through to is_metadata_only on a discovered anchor', async () => {
		// Integration boundary for the `recursive` parameter added to
		// `Archive.setPage`: the actual anchor → `is_metadata_only`
		// computation lives in `replaceAnchorEdges`, but the production caller
		// is `Archive.setPage`. This proves the wrapper's new parameter
		// actually reaches it, not just `Database.updatePage` directly
		// (already covered in `database.spec.ts`).
		const filePath = path.resolve(workingDir, 'setpage-recursive-wiring-test.nitpicker');
		const archive = await Archive.create({ filePath, cwd: workingDir });
		const pageData = {
			url: parseUrl('http://localhost/parent')!,
			redirectPaths: [] as string[],
			isExternal: false,
			status: 200,
			statusText: 'OK',
			contentLength: 100,
			contentType: 'text/html',
			responseHeaders: {},
			meta: { title: 'Non-recursive parent' },
			anchorList: [
				{ href: parseUrl('http://localhost/child')!, textContent: '', isExternal: false },
			],
			imageList: [] as never[],
			html: '<html></html>',
			isSkipped: false,
			isTarget: true,
		};

		try {
			await archive.setPage(pageData, undefined, undefined, false);

			const knex = archive.getKnex();
			const [child] = await knex('content_items')
				.join('url_refs', 'content_items.url_id', 'url_refs.id')
				.select('content_items.is_metadata_only as isMetadataOnly')
				.where('url_refs.url', 'http://localhost/child');
			expect(child?.isMetadataOnly).toBe(1);
		} finally {
			await archive.close();
			await remove(filePath).catch(() => {});
		}
	});

	it('Non-HTML (PDF) setPage does not insert a page_html_ref row', async () => {
		// A PDF with isTarget=1 must not leave an empty body record. With BLOB
		// storage that means "no page_html_ref row for non-HTML responses": the
		// writer must skip the body INSERT when `html.length === 0`.
		const filePath = path.resolve(workingDir, 'setpage-pdf-test.nitpicker');
		const archive = await Archive.create({ filePath, cwd: workingDir });
		const pageData = {
			url: parseUrl('http://localhost/document.pdf')!,
			redirectPaths: [] as string[],
			isExternal: false,
			status: 200,
			statusText: 'OK',
			contentLength: 1024,
			contentType: 'application/pdf',
			responseHeaders: {},
			meta: { title: '' },
			anchorList: [] as never[],
			imageList: [] as never[],
			html: '',
			isSkipped: false,
			isTarget: true,
		};

		try {
			const pageId = await archive.setPage(pageData);
			const knex = archive.getKnex();
			const refRows = await knex('page_html_ref').where('page_id', pageId);
			expect(refRows).toHaveLength(0);
			await expect(archive.getHtmlOfPage(pageId)).resolves.toBeNull();
		} finally {
			await archive.close();
			await remove(filePath).catch(() => {});
		}
	});
});

describe('write: archive layout', () => {
	const archiveFilePath = path.resolve(workingDir, 'write-layout-test.nitpicker');

	afterAll(async () => {
		await remove(archiveFilePath).catch(() => {});
	});

	it('Reopened archive returns the stored HTML body (BLOB survives tar round-trip)', async () => {
		const html = '<html><body>roundtrip</body></html>';
		const archive = await Archive.create({
			filePath: archiveFilePath,
			cwd: workingDir,
		});
		const pageId = await archive.setPage(makePageData('/roundtrip', html));
		await archive.close();

		const reopened = await Archive.open({
			filePath: archiveFilePath,
			cwd: workingDir,
		});
		try {
			await expect(reopened.getHtmlOfPage(pageId)).resolves.toBe(html);
		} finally {
			await reopened.close();
		}
	});

	it('reports each write step in order via onStep', async () => {
		const stepFilePath = path.resolve(workingDir, 'write-on-step-test.nitpicker');
		const archive = await Archive.create({ filePath: stepFilePath, cwd: workingDir });
		await archive.setPage(makePageData('/on-step', '<html></html>'));

		const steps: string[] = [];
		try {
			await archive.write({ onStep: (step) => steps.push(step) });
		} finally {
			await remove(stepFilePath).catch(() => {});
		}

		expect(steps).toEqual(['checkpoint', 'rename', 'tar', 'remove']);
	});

	it('reports tar byte progress via onTarProgress', async () => {
		const progressFilePath = path.resolve(
			workingDir,
			'write-on-tar-progress-test.nitpicker',
		);
		const archive = await Archive.create({ filePath: progressFilePath, cwd: workingDir });
		await archive.setPage(
			makePageData('/on-tar-progress', `<html>${'x'.repeat(500_000)}</html>`),
		);

		const calls: [number, number][] = [];
		try {
			await archive.write({
				onTarProgress: (writtenBytes, totalBytes) => {
					calls.push([writtenBytes, totalBytes]);
				},
			});
		} finally {
			await remove(progressFilePath).catch(() => {});
		}

		expect(calls.length).toBeGreaterThan(0);
		const totalBytes = calls[0]![1];
		expect(totalBytes).toBeGreaterThan(0);
		expect(calls.at(-1)!).toEqual([totalBytes, totalBytes]);
	});

	it('write() scrubs info.createdCwd before packaging', async () => {
		const scrubFilePath = path.resolve(
			workingDir,
			'write-scrub-created-cwd-test.nitpicker',
		);
		const archive = await Archive.create({ filePath: scrubFilePath, cwd: workingDir });
		await archive.setConfig({
			version: '0.13.0',
			name: 'scrub-test',
			baseUrl: 'https://example.com',
			roots: ['https://example.com'],
			recursive: true,
			interval: 0,
			image: false,
			fetchExternal: false,
			parallels: 1,
			excludes: [],
			excludeKeywords: [],
			excludeUrls: [],
			maxExcludedDepth: 0,
			retry: 0,
			fromList: false,
			disableQueries: false,
			userAgent: 'x',
			ignoreRobots: false,
			createdCwd: '/home/someone/private-project',
		});

		try {
			await archive.close();
			const reopened = await Archive.open({ filePath: scrubFilePath, cwd: workingDir });
			try {
				const reopenedConfig = await reopened.getConfig();
				expect(reopenedConfig.createdCwd).toBeNull();
			} finally {
				await reopened.close();
			}
		} finally {
			await remove(scrubFilePath).catch(() => {});
		}
	});
});

describe('Archive.resume: output path', () => {
	const dir = path.resolve(workingDir, 'resume-output-path-suite');

	beforeAll(() => {
		mkdirSync(dir, { recursive: true });
	});

	afterAll(() => {
		rmSync(dir, { recursive: true, force: true });
	});

	it('reconstructs the output path from info.createdCwd, not this invocation’s cwd', async () => {
		const elsewhere = path.resolve(dir, 'elsewhere');
		mkdirSync(elsewhere, { recursive: true });
		const archiveFilePath = path.resolve(elsewhere, 'created-cwd-test.nitpicker');
		const archive = await Archive.create({ filePath: archiveFilePath, cwd: elsewhere });
		await archive.setConfig({
			version: '0.13.0',
			name: 'created-cwd-test',
			baseUrl: 'https://example.com',
			roots: ['https://example.com'],
			recursive: true,
			interval: 0,
			image: false,
			fetchExternal: false,
			parallels: 1,
			excludes: [],
			excludeKeywords: [],
			excludeUrls: [],
			maxExcludedDepth: 0,
			retry: 0,
			fromList: false,
			disableQueries: false,
			userAgent: 'x',
			ignoreRobots: false,
			createdCwd: elsewhere,
		});
		const tmpDir = archive.tmpDir;
		await archive.releaseHandle();

		// Resume from a DIFFERENT cwd than `elsewhere` — the output path must
		// still land in `elsewhere`, not here.
		const resumed = await Archive.resume(tmpDir);
		try {
			expect(resumed.filePath).toBe(archiveFilePath);
		} finally {
			await resumed.releaseHandle();
			rmSync(tmpDir, { recursive: true, force: true });
		}
	});

	it('falls back to process.cwd() when the stub predates info.createdCwd', async () => {
		const archiveFilePath = path.resolve(dir, 'no-created-cwd-test.nitpicker');
		const archive = await Archive.create({ filePath: archiveFilePath, cwd: dir });
		// A stub whose `info` row predates this column (`createdCwd` omitted
		// entirely, not just `null`) — the DEFAULT-less column reads back as
		// `null`, same as an explicit `null`.
		await archive.setConfig({
			version: '0.13.0',
			name: path.basename(archiveFilePath, '.nitpicker'),
			baseUrl: 'https://example.com',
			roots: ['https://example.com'],
			recursive: true,
			interval: 0,
			image: false,
			fetchExternal: false,
			parallels: 1,
			excludes: [],
			excludeKeywords: [],
			excludeUrls: [],
			maxExcludedDepth: 0,
			retry: 0,
			fromList: false,
			disableQueries: false,
			userAgent: 'x',
			ignoreRobots: false,
		});
		const tmpDir = archive.tmpDir;
		await archive.releaseHandle();

		const resumed = await Archive.resume(tmpDir);
		try {
			expect(resumed.filePath).toBe(
				path.resolve(process.cwd(), path.basename(archiveFilePath)),
			);
		} finally {
			await resumed.releaseHandle();
			rmSync(tmpDir, { recursive: true, force: true });
		}
	});
});

describe('close: recovery-write progress', () => {
	it("calls onRecoveryStart before write()'s own onStep/onTarProgress when the file does not exist yet", async () => {
		const recoveryFilePath = path.resolve(workingDir, 'close-recovery-test.nitpicker');
		const archive = await Archive.create({ filePath: recoveryFilePath, cwd: workingDir });
		await archive.setPage(makePageData('/close-recovery', '<html></html>'));

		const calls: string[] = [];
		try {
			// No explicit write() beforehand: the file genuinely doesn't
			// exist yet, so close() must take the recovery-write branch.
			await archive.close({
				onRecoveryStart: () => calls.push('recoveryStart'),
				onStep: (step) => calls.push(step),
				onTarProgress: () => calls.push('tarProgress'),
			});
		} finally {
			await remove(recoveryFilePath).catch(() => {});
		}

		expect(calls[0]).toBe('recoveryStart');
		const steps = calls.filter((call) => call !== 'tarProgress');
		expect(steps).toEqual(['recoveryStart', 'checkpoint', 'rename', 'tar', 'remove']);
		expect(calls).toContain('tarProgress');
	});

	it('does not call onRecoveryStart when the archive was already written', async () => {
		const writtenFilePath = path.resolve(workingDir, 'close-no-recovery-test.nitpicker');
		const archive = await Archive.create({ filePath: writtenFilePath, cwd: workingDir });
		await archive.setPage(makePageData('/close-no-recovery', '<html></html>'));
		await archive.write();

		const calls: string[] = [];
		try {
			await archive.close({ onRecoveryStart: () => calls.push('recoveryStart') });
		} finally {
			await remove(writtenFilePath).catch(() => {});
		}

		expect(calls).toEqual([]);
	});
});

describe('open: rename-safe', () => {
	const original = path.resolve(workingDir, 'rename-original.nitpicker');
	const renamed = path.resolve(workingDir, 'rename-after.nitpicker');

	afterAll(async () => {
		await remove(original).catch(() => {});
		await remove(renamed).catch(() => {});
	});

	it('Opens an archive whose `.nitpicker` file has been renamed after creation', async () => {
		// Reproduces the user-reported breakage: a `.nitpicker` is created
		// with one basename, then renamed by the user (`mv original.nitpicker
		// renamed.nitpicker`). The inner tar layout still names its top-level
		// directory after the original basename, so any code path that
		// reconstructs the inner-dir name from the outer file basename would
		// fail to find `db.sqlite` and throw.
		const html = '<html><body>renamed-archive</body></html>';
		const archive = await Archive.create({ filePath: original, cwd: workingDir });
		const pageId = await archive.setPage(makePageData('/renamed', html));
		await archive.close();

		await fs.rename(original, renamed);

		const reopened = await Archive.open({ filePath: renamed, cwd: workingDir });
		try {
			await expect(reopened.getHtmlOfPage(pageId)).resolves.toBe(html);
		} finally {
			await reopened.close();
		}
	});
});

describe('connect: readOnly option', () => {
	// `releaseHandle()` deliberately leaves `tmpDir` on disk (that's the
	// point — simulating an already-extracted tar-cache dir a second
	// connection attaches to), so each test uses its own archive path and
	// rm's its own tmpDir directly; unlike the other describe blocks here,
	// `archive.close()`/`write()` never run to do that cleanup implicitly.
	const tmpDirs: string[] = [];

	afterAll(() => {
		for (const tmpDir of tmpDirs) {
			rmSync(tmpDir, { recursive: true, force: true });
		}
	});

	it('defaults to a read-only accessor that rejects writes', async () => {
		const archiveFilePath = path.resolve(
			workingDir,
			'connect-readonly-default.nitpicker',
		);
		const archive = await Archive.create({ filePath: archiveFilePath, cwd: workingDir });
		const tmpDir = archive.tmpDir;
		tmpDirs.push(tmpDir);
		await archive.releaseHandle();

		const accessor = await Archive.connect(tmpDir);
		try {
			expect(accessor.readOnly).toBe(true);
		} finally {
			await accessor.close();
		}
	});

	it('opens a writable accessor against the same tmpDir when readOnly: false', async () => {
		// Simulates the explicit `nitpicker viewer-build` command: a second
		// connection to a tmpDir that another (read-only) accessor already
		// has open, used to build the viewer read model without touching the
		// caller's live/interrupted crawl tmpDir (which must never take this
		// path).
		const archiveFilePath = path.resolve(
			workingDir,
			'connect-readonly-writable.nitpicker',
		);
		const archive = await Archive.create({ filePath: archiveFilePath, cwd: workingDir });
		const tmpDir = archive.tmpDir;
		tmpDirs.push(tmpDir);
		await archive.setPage(makePageData('/writable-connect', '<html></html>'));
		await archive.releaseHandle();

		const writable = await Archive.connect(tmpDir, { readOnly: false });
		try {
			expect(writable.readOnly).toBe(false);
			await expect(
				writable.getKnex()('url_refs').insert({ url: 'https://example.com/extra' }),
			).resolves.toBeDefined();
		} finally {
			await writable.close();
		}
	});
});

describe('write: append', () => {
	const archiveFilePath = path.resolve(workingDir, 'append-merge-test.nitpicker');

	afterAll(async () => {
		await remove(archiveFilePath).catch(() => {});
	});

	it('Append run preserves the existing snapshot and stores the new one', async () => {
		const html1 = '<html><body>original page</body></html>';
		const html2 = '<html><body>appended page</body></html>';

		// 1st pass: ordinary crawl → write.
		const first = await Archive.create({
			filePath: archiveFilePath,
			cwd: workingDir,
		});
		const pageId1 = await first.setPage(makePageData('/original', html1));
		await first.close();

		// 2nd pass: append (open existing archive, add a new page, write).
		// `close()` auto-writes only when the .nitpicker does NOT yet exist;
		// for append the archive already exists, so the write() must be
		// invoked explicitly to persist the new BLOBs back to the tar.
		const second = await Archive.open({
			filePath: archiveFilePath,
			cwd: workingDir,
		});
		const pageId2 = await second.setPage(makePageData('/appended', html2));
		await second.write();
		await second.close();

		// Reopen and verify both bodies remain accessible.
		const reopened = await Archive.open({
			filePath: archiveFilePath,
			cwd: workingDir,
		});
		try {
			await expect(reopened.getHtmlOfPage(pageId1)).resolves.toBe(html1);
			await expect(reopened.getHtmlOfPage(pageId2)).resolves.toBe(html2);
		} finally {
			await reopened.close();
		}
	});
});

describe('getScrapedHtmlPageCount', () => {
	const archiveFilePath = path.resolve(workingDir, 'html-page-count-test.nitpicker');

	afterAll(async () => {
		await remove(archiveFilePath).catch(() => {});
	});

	it('Database.getScrapedHtmlPageCount に passthrough して同じ件数を返す', async () => {
		const archive = await Archive.create({
			filePath: archiveFilePath,
			cwd: workingDir,
		});

		try {
			await archive.setPage(makePageData('/html-page', '<html></html>'));

			const count = await archive.getScrapedHtmlPageCount();

			expect(count).toBe(1);
		} finally {
			await archive.close();
		}
	});
});

describe('addPageError', () => {
	const archiveFilePath = path.resolve(workingDir, 'add-page-error-test.nitpicker');
	const tmpDirPattern = path.resolve(
		workingDir,
		Archive.TMP_DIR_PREFIX + 'add-page-error-test',
	);

	afterAll(async () => {
		await remove(tmpDirPattern).catch(() => {});
		await remove(archiveFilePath).catch(() => {});
	});

	it('persists a page_errors row even before setPage runs', async () => {
		const archive = await Archive.create({
			filePath: archiveFilePath,
			cwd: workingDir,
		});
		try {
			await archive.addPageError(
				'http://localhost/viewport-failure',
				'retryExhausted',
				'📷 mobile-small: skipped — Attempted to use detached Frame',
			);

			// Verify via a separate Database connection to the working tmp dir
			// (mirrors the setPage tests above — Archive does not expose its
			// internal Database publicly).
			const dbPath = path.resolve(tmpDirPattern, Archive.SQLITE_DB_FILE_NAME);
			const db = await Database.connect({
				filename: dbPath,
			});
			try {
				const rows = await db.getKnex().from('page_errors').select('phase', 'message');
				expect(rows).toEqual([
					{
						phase: 'retryExhausted',
						message: '📷 mobile-small: skipped — Attempted to use detached Frame',
					},
				]);
			} finally {
				await db.destroy();
			}
		} finally {
			await archive.close();
		}
	});
});

/**
 * `releaseHandle` is the safe exit hatch for callers who created an
 * `Archive` to populate fixture state and now need to drop the writer's
 * SQLite handle and advisory lock **without** finalising the archive
 * (no `write()`, no `tmpDir` removal). Fixture scripts (
 * `viewer/e2e/generate-stub-fixture.mjs`) and the stub-mode test
 * fixtures rely on this so they can leave an interrupted-crawl state on
 * disk for downstream consumers to read.
 */
describe('Archive.releaseHandle', () => {
	const dir = path.resolve(workingDir, 'release-handle-suite');
	const archiveFilePath = path.resolve(dir, 'release-handle-test.nitpicker');
	const tmpDirPath = path.resolve(dir, `${Archive.TMP_DIR_PREFIX}release-handle-test`);
	const lockPath = `${tmpDirPath}.lock`;

	beforeAll(() => {
		mkdirSync(dir, { recursive: true });
	});

	afterAll(() => {
		rmSync(dir, { recursive: true, force: true });
	});

	it('tmpDir を残し、.nitpicker を作らず、lock を解放する（3つの保証を同時に満たす）', async () => {
		const archive = await Archive.create({ filePath: archiveFilePath, cwd: dir });
		// Pre-conditions: lock acquired, tmpDir present, no .nitpicker yet.
		expect(existsSync(lockPath)).toBe(true);
		expect(existsSync(archive.tmpDir)).toBe(true);
		expect(existsSync(archiveFilePath)).toBe(false);

		await archive.releaseHandle();

		// Post-conditions — the three guarantees:
		expect(existsSync(archive.tmpDir)).toBe(true); // tmpDir preserved
		expect(existsSync(archiveFilePath)).toBe(false); // no .nitpicker produced
		expect(existsSync(lockPath)).toBe(false); // lock released

		rmSync(archive.tmpDir, { recursive: true, force: true });
	});

	it('複数回呼んでも idempotent（共有 close promise が同じ結果を返す）', async () => {
		const archive = await Archive.create({ filePath: archiveFilePath, cwd: dir });
		try {
			await archive.releaseHandle();
			await expect(archive.releaseHandle()).resolves.toBeUndefined();
			await expect(archive.releaseHandle()).resolves.toBeUndefined();
			// Still no .nitpicker after multiple releases.
			expect(existsSync(archiveFilePath)).toBe(false);
		} finally {
			rmSync(archive.tmpDir, { recursive: true, force: true });
		}
	});

	it('releaseHandle が先に呼ばれた場合、後続の close() は no-op で .nitpicker を作らない（相互排他）', async () => {
		const archive = await Archive.create({ filePath: archiveFilePath, cwd: dir });
		try {
			await archive.releaseHandle();
			// close() should now be a no-op via the shared `#closeOnce` —
			// the destructive prologue (write/remove) must NOT re-run.
			await expect(archive.close()).resolves.toBeUndefined();
			expect(existsSync(archiveFilePath)).toBe(false);
			expect(existsSync(archive.tmpDir)).toBe(true);
		} finally {
			rmSync(archive.tmpDir, { recursive: true, force: true });
		}
	});

	it('close が先に呼ばれた場合、後続の releaseHandle() は no-op（相互排他の逆方向）', async () => {
		const archive = await Archive.create({ filePath: archiveFilePath, cwd: dir });
		const tmpDir = archive.tmpDir;
		await archive.close();
		// close() finalised the archive normally → .nitpicker exists, tmpDir gone.
		expect(existsSync(archiveFilePath)).toBe(true);
		expect(existsSync(tmpDir)).toBe(false);
		// A trailing releaseHandle from a signal handler must not throw or
		// double-release.
		await expect(archive.releaseHandle()).resolves.toBeUndefined();
		rmSync(archiveFilePath, { force: true });
	});
});

describe('viewer read model of an archive opened for a re-crawl', () => {
	const dir = path.resolve(workingDir, 'invalidate-viewer-read-model-suite');

	beforeAll(() => {
		mkdirSync(dir, { recursive: true });
	});

	afterAll(() => {
		rmSync(dir, { recursive: true, force: true });
	});

	/**
	 * Creates an archive that carries the build record of a viewer read model.
	 * @param name - File name without the extension.
	 * @returns The open archive and the path it is written to on `close()`.
	 */
	async function createArchiveWithReadModel(name: string) {
		const filePath = path.resolve(dir, `${name}.nitpicker`);
		const archive = await Archive.create({ filePath, cwd: dir });
		// Behavior change: `Archive.resume` takes the output file name from the working directory. It only rejects a directory without a name here.
		// `Archive.resume` reads the output file name from here.
		await archive.setConfig({
			version: '0.13.0',
			name,
			baseUrl: 'https://example.com',
			roots: ['https://example.com'],
			recursive: true,
			interval: 0,
			image: false,
			fetchExternal: false,
			parallels: 1,
			excludes: [],
			excludeKeywords: [],
			excludeUrls: [],
			maxExcludedDepth: 0,
			retry: 0,
			fromList: false,
			disableQueries: false,
			userAgent: 'x',
			ignoreRobots: false,
		});
		await archive.getKnex().schema.createTable('viewer_read_model_meta', (t) => {
			t.integer('id').primary();
			t.integer('schema_version').notNullable();
		});
		await archive.getKnex()('viewer_read_model_meta').insert({
			id: 1,
			schema_version: 35,
		});
		return { archive, filePath };
	}

	/**
	 * Reads the build records left in an open archive.
	 * @param archive - The archive to read.
	 * @returns Every row of `viewer_read_model_meta`.
	 */
	async function readBuildRecords(archive: Archive) {
		return await archive.getKnex()('viewer_read_model_meta').select('*');
	}

	it('Archive.open keeps the read model by default', async () => {
		const { archive, filePath } = await createArchiveWithReadModel('open-default');
		await archive.close();

		const reopened = await Archive.open({ filePath, cwd: dir });
		try {
			expect(await readBuildRecords(reopened)).toEqual([{ id: 1, schema_version: 35 }]);
		} finally {
			await reopened.close();
		}
	});

	it('Archive.open with invalidateViewerReadModel invalidates the opened copy, not the file', async () => {
		const { archive, filePath } = await createArchiveWithReadModel('open-invalidate');
		await archive.close();

		const forRecrawl = await Archive.open({
			filePath,
			cwd: dir,
			invalidateViewerReadModel: true,
		});
		try {
			expect(await readBuildRecords(forRecrawl)).toEqual([]);
		} finally {
			await forRecrawl.close();
		}

		const reopened = await Archive.open({ filePath, cwd: dir });
		try {
			expect(await readBuildRecords(reopened)).toEqual([{ id: 1, schema_version: 35 }]);
		} finally {
			await reopened.close();
		}
	});

	it('Archive.resume always invalidates the read model', async () => {
		const { archive } = await createArchiveWithReadModel('resume');
		const tmpDir = archive.tmpDir;
		await archive.releaseHandle();

		const resumed = await Archive.resume(tmpDir);
		try {
			expect(await readBuildRecords(resumed)).toEqual([]);
		} finally {
			await resumed.releaseHandle();
		}
	});
});

/**
 * The files around the archive belong to the user. `write()` and `open()` work
 * in the working directory (`._nitpicker-<name>`) and its lock only, and the
 * working directory is deleted only when its data is in the archive.
 */
describe('files around the archive', () => {
	let dir: string;
	let filePath: string;
	let stubPath: string;

	beforeEach(async () => {
		dir = await fs.realpath(await fs.mkdtemp(path.join(tmpdir(), 'nitpicker-archive-')));
		filePath = path.join(dir, 'site.nitpicker');
		stubPath = path.join(dir, `${Archive.TMP_DIR_PREFIX}site`);
	});

	afterEach(() => {
		rmSync(dir, { recursive: true, force: true });
	});

	/**
	 * Creates an archive that holds one page and the settings that
	 * `Archive.resume` reads. Nothing is written to `options.filePath` yet.
	 * @param options - The options of `Archive.create`.
	 * @param options.filePath - The path of the archive.
	 * @param options.cwd - The directory that gets the working directory.
	 * @param pathname - The path of the page.
	 * @returns The archive, ready for `write()`.
	 */
	async function createWithPage(
		options: { filePath: string; cwd: string },
		pathname: string,
	): Promise<Archive> {
		const archive = await Archive.create(options);
		const config: Config = {
			version: '0.13.0',
			name: path.basename(options.filePath, '.nitpicker'),
			baseUrl: 'http://localhost',
			roots: ['http://localhost'],
			recursive: true,
			interval: 0,
			image: false,
			fetchExternal: false,
			parallels: 1,
			excludes: [],
			excludeKeywords: [],
			excludeUrls: [],
			retry: 0,
			fromList: false,
			disableQueries: false,
			userAgent: 'x',
			ignoreRobots: false,
			createdCwd: options.cwd,
		};
		await archive.setConfig(config);
		await archive.setPage(makePageData(pathname, '<html></html>'));
		return archive;
	}

	/**
	 * Writes an archive that holds one page.
	 * @param options - See {@link createWithPage}.
	 * @param pathname - The path of the page.
	 */
	async function writeWithPage(
		options: Parameters<typeof createWithPage>[0],
		pathname: string,
	): Promise<void> {
		const archive = await createWithPage(options, pathname);
		await archive.close();
	}

	/**
	 * Leaves a working directory that holds one page, as an interrupted session
	 * does.
	 * @param options - See {@link createWithPage}.
	 * @param pathname - The path of the page.
	 */
	async function interruptWithPage(
		options: Parameters<typeof createWithPage>[0],
		pathname: string,
	): Promise<void> {
		const archive = await createWithPage(options, pathname);
		await archive.releaseHandle();
	}

	/**
	 * Opens an archive in a directory of its own and reads the pages.
	 * @param archivePath - The path of the archive.
	 * @returns The URL of each page.
	 */
	async function readPageUrls(archivePath: string): Promise<string[]> {
		const cwd = await fs.mkdtemp(path.join(dir, 'read-'));
		const archive = await Archive.open({ filePath: archivePath, cwd });
		try {
			const pages = await archive.getPages();
			return pages.map((page) => page.url.href);
		} finally {
			await archive.close();
			rmSync(cwd, { recursive: true });
		}
	}

	it('write() keeps a directory that has the name of the archive', async () => {
		mkdirSync(path.join(dir, 'site'));
		writeFileSync(path.join(dir, 'site', 'notes.txt'), 'mine');

		const archive = await createWithPage({ filePath, cwd: dir }, '/page');
		await archive.write();
		await archive.close();

		expect(readdirSync(dir).toSorted()).toEqual(['site', 'site.nitpicker']);
		expect(readFileSync(path.join(dir, 'site', 'notes.txt'), 'utf8')).toBe('mine');
		expect(await readPageUrls(filePath)).toEqual(['http://localhost/page']);
	});

	it('write() keeps the current directory when the archive has the name of that directory', async () => {
		const cwd = path.join(dir, 'work');
		mkdirSync(cwd);
		writeFileSync(path.join(cwd, 'notes.txt'), 'mine');
		const siblingPath = path.join(dir, 'work.nitpicker');

		const archive = await createWithPage({ filePath: siblingPath, cwd }, '/page');
		await archive.write();
		await archive.close();

		expect(readdirSync(cwd)).toEqual(['notes.txt']);
		expect(await readPageUrls(siblingPath)).toEqual(['http://localhost/page']);
	});

	it('open() keeps a directory that has the name of the archive, and does not read from it', async () => {
		await writeWithPage({ filePath, cwd: dir }, '/page');
		mkdirSync(path.join(dir, 'site'));
		writeFileSync(path.join(dir, 'site', 'db.sqlite'), 'mine');

		const archive = await Archive.open({ filePath, cwd: dir });
		try {
			expect(await archive.getPages()).toHaveLength(1);
		} finally {
			await archive.close();
		}

		expect(readdirSync(dir).toSorted()).toEqual(['site', 'site.nitpicker']);
		expect(readFileSync(path.join(dir, 'site', 'db.sqlite'), 'utf8')).toBe('mine');
	});

	it('open() leaves nothing behind when the archive is cut off', async () => {
		await writeWithPage({ filePath, cwd: dir }, '/page');
		truncateSync(filePath, Math.floor(statSync(filePath).size / 2));

		await expect(Archive.open({ filePath, cwd: dir })).rejects.toThrow('TAR_BAD_ARCHIVE');

		expect(readdirSync(dir)).toEqual(['site.nitpicker']);
	});

	it('open() extracts inside the lock directory, which is deleted with everything that a killed process leaves in it', async () => {
		await writeWithPage({ filePath, cwd: dir }, '/page');
		const seen = new Set<string>();

		const archive = await Archive.open({
			filePath,
			cwd: dir,
			onExtractProgress: () => {
				for (const name of readdirSync(dir)) seen.add(name);
			},
		});
		await archive.close();

		expect([...seen].toSorted()).toEqual(['._nitpicker-site.lock', 'site.nitpicker']);
	});

	it.each([
		{ openPluginData: true, extracted: true },
		{ openPluginData: false, extracted: false },
	])(
		'open({ openPluginData: $openPluginData }) decides whether files other than db.sqlite are extracted',
		async ({ openPluginData, extracted }) => {
			const written = await createWithPage({ filePath, cwd: dir }, '/page');
			writeFileSync(path.join(written.tmpDir, 'extra.txt'), 'extra');
			await written.close();

			const archive = await Archive.open({ filePath, cwd: dir, openPluginData });
			try {
				expect(existsSync(path.join(archive.tmpDir, 'extra.txt'))).toBe(extracted);
			} finally {
				await archive.close();
			}
		},
	);

	it.each([true, false])(
		'open() rejects an archive without db.sqlite (openPluginData: %s)',
		async (openPluginData) => {
			mkdirSync(path.join(dir, 'source', 'site'), { recursive: true });
			writeFileSync(path.join(dir, 'source', 'site', 'notes.txt'), 'not a database');
			await create({ file: filePath, cwd: path.join(dir, 'source') }, ['site']);

			await expect(Archive.open({ filePath, cwd: dir, openPluginData })).rejects.toThrow(
				`No db.sqlite in the archive: ${filePath}`,
			);

			expect(readdirSync(dir).toSorted()).toEqual(['site.nitpicker', 'source']);
		},
	);

	it('open() leaves nothing behind when the database cannot be used, so that the next try fails for the same reason', async () => {
		mkdirSync(path.join(dir, 'source', 'site'), { recursive: true });
		writeFileSync(
			path.join(dir, 'source', 'site', 'db.sqlite'),
			'not a database'.repeat(100),
		);
		await create({ file: filePath, cwd: path.join(dir, 'source') }, ['site']);

		await expect(Archive.open({ filePath, cwd: dir })).rejects.toThrow(/not a database/);
		expect(readdirSync(dir).toSorted()).toEqual(['site.nitpicker', 'source']);
		await expect(Archive.open({ filePath, cwd: dir })).rejects.toThrow(/not a database/);
	});

	it.each([
		{
			name: 'create()',
			start: (options: { filePath: string; cwd: string }) => Archive.create(options),
		},
		{
			name: 'open()',
			start: (options: { filePath: string; cwd: string }) => Archive.open(options),
		},
	])(
		'$name rejects while the data of an unfinished session is there',
		async ({ start }) => {
			await writeWithPage({ filePath, cwd: dir }, '/written');
			await interruptWithPage({ filePath, cwd: dir }, '/interrupted');

			await expect(start({ filePath, cwd: dir })).rejects.toThrow(
				`The data of an unfinished session is in ${stubPath}`,
			);

			expect(readdirSync(dir).toSorted()).toEqual(['._nitpicker-site', 'site.nitpicker']);
			const stub = await Archive.connect(stubPath);
			try {
				const pages = await stub.getPages();
				expect(pages.map((page) => page.url.href)).toEqual([
					'http://localhost/interrupted',
				]);
			} finally {
				await stub.close();
			}
		},
	);

	it('keeps the data when write() fails partway, so that the session can be resumed', async () => {
		// A directory at the path of the archive makes the last step fail while
		// the path exists, as an archive that is cut off by a full disk does.
		mkdirSync(filePath);
		const archive = await createWithPage({ filePath, cwd: dir }, '/page');

		expect(archive.isWriteIncomplete).toBe(false);
		await expect(archive.write()).rejects.toMatchObject({ code: 'EISDIR' });
		expect(archive.isWriteIncomplete).toBe(true);
		await archive.close();

		expect(readdirSync(dir).toSorted()).toEqual(['._nitpicker-site', 'site.nitpicker']);
		rmSync(filePath, { recursive: true });
		const resumed = await Archive.resume(stubPath);
		expect(resumed.filePath).toBe(filePath);
		await resumed.write();
		await resumed.close();
		expect(readdirSync(dir)).toEqual(['site.nitpicker']);
		expect(await readPageUrls(filePath)).toEqual(['http://localhost/page']);
	});

	it.each(['checkpoint', 'rename', 'tar'] as const)(
		'keeps the data and the path of the archive when write() fails at the step %s',
		async (failingStep) => {
			const outPath = path.join(dir, 'out', 'site.nitpicker');
			mkdirSync(path.dirname(outPath));
			await writeWithPage({ filePath: outPath, cwd: dir }, '/page');
			const archive = await Archive.open({
				filePath: outPath,
				cwd: dir,
				openPluginData: true,
			});

			await expect(
				archive.write({
					onStep: (step) => {
						if (step === failingStep) throw new Error(`fails at ${step}`);
					},
				}),
			).rejects.toThrow(`fails at ${failingStep}`);

			expect(archive.isWriteIncomplete).toBe(true);
			await archive.close();
			const resumed = await Archive.resume(stubPath);
			try {
				expect(resumed.filePath).toBe(outPath);
			} finally {
				await resumed.releaseHandle();
			}
		},
	);

	it('an update that fails partway leaves every page in the working directory, and the resumed session writes them', async () => {
		await writeWithPage({ filePath, cwd: dir }, '/page');
		const archive = await Archive.open({ filePath, cwd: dir, openPluginData: true });
		await archive.setPage(makePageData('/added', '<html></html>'));

		await expect(
			archive.write({
				onTarProgress: () => {
					throw new Error('disk is full');
				},
			}),
		).rejects.toThrow('disk is full');
		await archive.close();

		// What the earlier session wrote is gone, so only the working directory has it.
		expect(statSync(filePath).size).toBe(0);
		const resumed = await Archive.resume(stubPath);
		await resumed.write();
		await resumed.close();
		expect(readdirSync(dir)).toEqual(['site.nitpicker']);
		expect(await readPageUrls(filePath)).toEqual([
			'http://localhost/page',
			'http://localhost/added',
		]);
	});

	it('write() rejects with the reason of the failure when the directory of the archive cannot be recorded either', async () => {
		mkdirSync(filePath);
		const archive = await createWithPage({ filePath, cwd: dir }, '/page');
		const updateConfig = vi
			.spyOn(Database.prototype, 'updateConfig')
			.mockResolvedValueOnce()
			.mockRejectedValueOnce(new Error('database or disk is full'));

		try {
			await expect(archive.write()).rejects.toMatchObject({ code: 'EISDIR' });
			expect(updateConfig).toHaveBeenCalledTimes(2);
		} finally {
			updateConfig.mockRestore();
			await archive.close({ discard: true });
		}
	});

	it('isWriteIncomplete is false when only the deletion of the working directory fails', async () => {
		const archive = await createWithPage({ filePath, cwd: dir }, '/page');

		await expect(
			archive.write({
				onStep: (step) => {
					if (step === 'remove') throw new Error('cannot delete');
				},
			}),
		).rejects.toThrow('cannot delete');

		expect(archive.isWriteIncomplete).toBe(false);
		await archive.close();
		expect(readdirSync(dir)).toEqual(['site.nitpicker']);
	});

	it('resume() writes to the path of the write() that failed', async () => {
		const outPath = path.join(dir, 'out', 'site.nitpicker');
		mkdirSync(outPath, { recursive: true });
		const archive = await createWithPage({ filePath: outPath, cwd: dir }, '/page');
		await expect(archive.write()).rejects.toMatchObject({ code: 'EISDIR' });
		await archive.close();
		rmSync(outPath, { recursive: true });

		const resumed = await Archive.resume(stubPath);
		expect(resumed.filePath).toBe(outPath);
		await resumed.write();
		await resumed.close();

		expect(readdirSync(dir)).toEqual(['out']);
		expect(await readPageUrls(outPath)).toEqual(['http://localhost/page']);
	});

	it('resume() writes to the copy that the session opened, and keeps the original', async () => {
		await writeWithPage({ filePath, cwd: dir }, '/page');
		const original = readFileSync(filePath);
		const copyPath = path.join(dir, 'copy.nitpicker');
		await fs.copyFile(filePath, copyPath);
		const archive = await Archive.open({
			filePath: copyPath,
			cwd: dir,
			openPluginData: true,
		});
		await archive.setPage(makePageData('/added', '<html></html>'));
		await archive.releaseHandle();

		const resumed = await Archive.resume(path.join(dir, `${Archive.TMP_DIR_PREFIX}copy`));
		expect(resumed.filePath).toBe(copyPath);
		await resumed.write();
		await resumed.close();

		expect(readFileSync(filePath).equals(original)).toBe(true);
		expect(await readPageUrls(copyPath)).toEqual([
			'http://localhost/page',
			'http://localhost/added',
		]);
	});

	it('resume() writes to the archive that an interrupted session opened to change it', async () => {
		const outPath = path.join(dir, 'out', 'site.nitpicker');
		mkdirSync(path.dirname(outPath));
		await writeWithPage({ filePath: outPath, cwd: dir }, '/page');
		const archive = await Archive.open({
			filePath: outPath,
			cwd: dir,
			openPluginData: true,
		});
		await archive.releaseHandle();

		const resumed = await Archive.resume(stubPath);
		try {
			expect(resumed.filePath).toBe(outPath);
		} finally {
			await resumed.releaseHandle();
		}
	});

	it.each(['@site.nitpicker', '._site.nitpicker', '..nitpicker', 'a:b.nitpicker'])(
		'resume() writes to the same path for an archive that has the name %s',
		async (name) => {
			const namedPath = path.join(dir, name);
			const archive = await createWithPage({ filePath: namedPath, cwd: dir }, '/page');
			await archive.releaseHandle();

			const resumed = await Archive.resume(archive.tmpDir);
			try {
				expect(resumed.filePath).toBe(namedPath);
			} finally {
				await resumed.releaseHandle();
			}
		},
	);

	it('open() records the absolute path of the directory when the path of the archive is relative', async () => {
		await writeWithPage({ filePath, cwd: dir }, '/page');

		const archive = await Archive.open({
			filePath: path.relative(process.cwd(), filePath),
			cwd: dir,
			openPluginData: true,
		});
		try {
			expect(await archive.getCreatedCwd()).toBe(dir);
		} finally {
			await archive.close();
		}
	});

	it('resume() rejects a directory that has no session, and keeps its files', async () => {
		mkdirSync(stubPath);
		writeFileSync(path.join(stubPath, 'notes.txt'), 'mine');

		await expect(Archive.resume(stubPath)).rejects.toThrow('No name');

		expect(readFileSync(path.join(stubPath, 'notes.txt'), 'utf8')).toBe('mine');
		expect(existsSync(filePath)).toBe(false);
	});

	it('close() keeps the data of a resumed session that has not been written', async () => {
		await writeWithPage({ filePath, cwd: dir }, '/written');
		await interruptWithPage({ filePath, cwd: dir }, '/interrupted');

		const resumed = await Archive.resume(stubPath);
		expect(resumed.isWriteIncomplete).toBe(true);
		await resumed.close();

		expect(readdirSync(dir).toSorted()).toEqual(['._nitpicker-site', 'site.nitpicker']);
	});

	it.each(['', '/', '/.'])(
		'resume() accepts the path of the working directory with %j at the end',
		async (suffix) => {
			await interruptWithPage({ filePath, cwd: dir }, '/page');

			const resumed = await Archive.resume(`${stubPath}${suffix}`);
			try {
				expect(resumed.filePath).toBe(filePath);
				expect(resumed.tmpDir).toBe(stubPath);
				// The lock is next to the directory. Inside, it would not stop another
				// process, and it would get into the archive.
				expect(readdirSync(dir).toSorted()).toEqual([
					'._nitpicker-site',
					'._nitpicker-site.lock',
				]);
			} finally {
				await resumed.releaseHandle();
			}
		},
	);

	it('close() writes the archive that write() could not create', async () => {
		const lateDir = path.join(dir, 'late');
		const latePath = path.join(lateDir, 'site.nitpicker');
		const archive = await createWithPage({ filePath: latePath, cwd: dir }, '/page');

		await expect(archive.write()).rejects.toMatchObject({ code: 'ENOENT' });
		expect(existsSync(stubPath)).toBe(true);
		mkdirSync(lateDir);
		await archive.close();

		expect(readdirSync(dir)).toEqual(['late']);
		expect(await readPageUrls(latePath)).toEqual(['http://localhost/page']);
	});

	it('close() keeps the data, reports the failure and releases the lock when it cannot write the archive either', async () => {
		const latePath = path.join(dir, 'late', 'site.nitpicker');
		const archive = await createWithPage({ filePath: latePath, cwd: dir }, '/page');

		await expect(archive.close()).rejects.toMatchObject({ code: 'ENOENT' });

		expect(readdirSync(dir)).toEqual(['._nitpicker-site']);
		mkdirSync(path.dirname(latePath));
		const resumed = await Archive.resume(stubPath);
		expect(resumed.filePath).toBe(latePath);
		await resumed.write();
		await resumed.close();
		expect(readdirSync(dir)).toEqual(['late']);
	});

	it('close({ discard: true }) deletes the data of a write() that failed', async () => {
		mkdirSync(filePath);
		const archive = await createWithPage({ filePath, cwd: dir }, '/page');
		await expect(archive.write()).rejects.toMatchObject({ code: 'EISDIR' });

		await archive.close({ discard: true });

		expect(readdirSync(dir)).toEqual(['site.nitpicker']);
		expect(archive.isWriteIncomplete).toBe(false);
	});

	it('close({ discard: true }) does not write the archive', async () => {
		const archive = await createWithPage({ filePath, cwd: dir }, '/page');

		await archive.close({ discard: true });

		expect(readdirSync(dir)).toEqual([]);
	});

	it('does not damage the archive when write() is called again', async () => {
		const archive = await createWithPage({ filePath, cwd: dir }, '/page');
		await archive.write();
		const written = readFileSync(filePath);

		await expect(archive.write()).rejects.toThrow(`${stubPath} is gone`);
		expect(archive.isWriteIncomplete).toBe(false);
		await archive.close();

		expect(readFileSync(filePath).equals(written)).toBe(true);
		expect(readdirSync(dir)).toEqual(['site.nitpicker']);
	});

	it.each([
		'.nitpicker',
		'@site.nitpicker',
		'._site.nitpicker',
		'..nitpicker',
		'a:b.nitpicker',
		'\\site.nitpicker',
		'サイト.nitpicker',
		`${'long'.repeat(40)}.nitpicker`,
	])('writes and opens an archive that has the name %s', async (name) => {
		const namedPath = path.join(dir, name);
		await writeWithPage({ filePath: namedPath, cwd: dir }, '/page');

		expect(readdirSync(dir)).toEqual([name]);
		expect(await readPageUrls(namedPath)).toEqual(['http://localhost/page']);
	});

	it('writes the data when the working directory is reached through a symbolic link', async () => {
		const realDir = path.join(dir, 'other-disk');
		mkdirSync(realDir);
		await interruptWithPage({ filePath, cwd: realDir }, '/page');
		symlinkSync(path.join(realDir, path.basename(stubPath)), stubPath, 'dir');

		const resumed = await Archive.resume(stubPath);
		await resumed.write();
		await resumed.close();

		expect(await readPageUrls(resumed.filePath)).toEqual(['http://localhost/page']);
	});

	it('renamedDir is the working directory', async () => {
		const archive = await createWithPage({ filePath, cwd: dir }, '/page');
		try {
			expect(archive.renamedDir).toBe(archive.tmpDir);
		} finally {
			await archive.releaseHandle();
		}
	});
});
