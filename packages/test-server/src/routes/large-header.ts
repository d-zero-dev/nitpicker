import type { PortRef } from '../server.js';
import type { Hono } from 'hono';

/** Larger than Node.js's 16KB default response-header limit, far below the crawler's. */
const LARGE_HEADER_BYTES = 20_000;

/**
 * Registers routes whose responses carry headers larger than Node.js's 16KB
 * default (a real-world example: YouTube watch pages), for verifying the
 * crawler still records the actual status instead of a header-overflow failure.
 *
 * The internal target is JSON, not HTML: when the HEAD pre-flight fails for an
 * HTML-looking internal URL the crawler falls back to the browser, which would
 * render the page and hide the regression.
 * @param app - The Hono application instance to register routes on.
 * @param portRef - Holder for the server's actual listening port, used to
 *   build the self-referencing "external" (127.0.0.1) URL below.
 */
export function largeHeaderRoutes(app: Hono, portRef: PortRef) {
	app.get('/large-header/', (c) =>
		c.html(
			'<!doctype html><html lang="en"><head><title>Large Header Top</title></head><body>' +
				'<a href="/large-header/internal.json">Internal</a>' +
				`<a href="http://127.0.0.1:${portRef.port}/large-header/external">External</a>` +
				'</body></html>',
		),
	);

	app.get('/large-header/internal.json', (c) => {
		c.header('X-Padding', 'x'.repeat(LARGE_HEADER_BYTES));
		return c.json({ largeHeader: true });
	});

	app.get('/large-header/external', (c) => {
		c.header('X-Padding', 'x'.repeat(LARGE_HEADER_BYTES));
		return c.html(
			'<!doctype html><html lang="en"><head><title>Large Header external</title></head><body><p>external</p></body></html>',
		);
	});
}
