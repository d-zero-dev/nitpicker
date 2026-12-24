import type { ArchiveLockHolder } from '@nitpicker/archive/peek-archive-lock';
import type { ArchiveManager, ArchiveMode } from '@nitpicker/query';

/**
 * Options for launching the Viewer server.
 */
export interface ViewerOptions {
	/** Absolute or relative path to a `.nitpicker` archive **or** a crawl stub directory to view. */
	filePath: string;
	/** Preferred port to listen on. Falls back to a free port if taken. Defaults to 4324. */
	port?: number;
	/** Hostname to bind to. Defaults to `localhost`. */
	host?: string;
	/** Whether to open the default browser automatically. Defaults to `true`. */
	open?: boolean;
	/**
	 * Called during a cold startup's untar step with bytes read so far and
	 * the archive's total size (issue #294: a large archive's first open can
	 * take tens of seconds with no other signal it isn't hung). This package
	 * stays UI-agnostic — the caller (the CLI's `viewer` command) owns
	 * turning this into a display.
	 */
	onExtractProgress?: (readBytes: number, totalBytes: number) => void;
}

/**
 * Runtime context holding the opened archive for the lifetime of the server.
 *
 * Holds the {@link ArchiveManager} and the issued archive ID rather than the
 * accessor directly, so routes resolve the accessor on demand via
 * `manager.get(archiveId)` without importing crawler-internal types.
 */
export interface ArchiveContext {
	/** The archive manager owning the opened archive. */
	manager: ArchiveManager;
	/** The archive ID issued by {@link ArchiveManager.open}. */
	archiveId: string;
	/** The resolved path of the opened archive (for display). */
	filePath: string;
	/** Whether the source is a finished `.nitpicker` file or a live crawl stub. */
	mode: ArchiveMode;
	/**
	 * Snapshot of the crawler-side lock at viewer startup, when the source
	 * was a stub directory. `null` for archive-file sources and for stub
	 * sources with no detectable crawler. The footer uses this to
	 * distinguish "Live crawl" from "Interrupted crawl stub".
	 */
	crawlerLockHolder: ArchiveLockHolder | null;
}

/**
 * Options for `createApp`.
 */
export interface CreateAppOptions {
	/** The archive context to serve data from. */
	context: ArchiveContext;
	/** Absolute path to the directory containing the built frontend assets. */
	publicDir: string;
}

/**
 * Response shape for `/api/pages/inbound-links` when the viewer read model
 * cannot serve the request — currently only reachable in stub mode (a crawl
 * in progress), where no current `viewer_anchor_facts` exists or can be built
 * (`buildViewerReadModel` refuses read-only accessors, and `viewer-build`
 * refuses stub directories).
 * A distinct `available: false` marker, rather than an empty
 * `{ items: [], total: 0 }`, so the frontend can tell "not computed yet"
 * apart from "genuinely zero inbound links" — the same distinction
 * `/api/directory-tree`'s read-model-only `[]` return blurs.
 */
export interface InboundLinksUnavailable {
	/** Always `false` — the discriminant frontend code checks for. */
	available: false;
}

/**
 * Response shape a read-model-backed list route returns when the read
 * model is missing/stale outside stub mode, instead of silently degrading
 * to its (often 10-50x slower on a large archive) live SQL fallback — see
 * `shouldRefuseStaleReadModel`'s docs for the three-way split this covers.
 * The frontend renders a "run `viewer-build`" guidance panel for this shape
 * instead of an empty table, the same way it already does for
 * {@link InboundLinksUnavailable} in stub mode.
 */
export interface ReadModelUnavailable {
	/** Always `false` — the discriminant frontend code checks for. */
	available: false;
	/** Always `'read-model-required'` — reserved for future unavailability reasons. */
	reason: 'read-model-required';
}
