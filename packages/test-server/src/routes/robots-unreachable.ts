import type { PortRef } from '../server.js';
import type { Hono } from 'hono';

/** How `/robots.txt` answers a host: `down` is 503 (unreachable), `disallow` blocks the E2E's `blocked` paths. */
type RobotsMode = 'down' | 'disallow';

/** Per-host mode; `*` applies to every host without its own entry. Absent means 404 (no robots.txt). */
const modes = new Map<string, RobotsMode>();

const DISALLOW_BODY =
	'User-agent: *\nDisallow: /robots-unreachable/blocked\nDisallow: /robots-unreachable/external-target\n';

/**
 * Registers `/robots.txt`, its switches and the pages the robots E2Es crawl.
 *
 * `/robots.txt` answers 404 — the same "no robots.txt" every other E2E sees
 * (the test server has none) — until a control route changes the mode of the
 * requesting host (`localhost` is the crawl scope, `127.0.0.1` is the external
 * origin; both reach this one server):
 *
 * - `/robots-unreachable/control/down[?host=H]` → 503 for H (default: every host)
 * - `/robots-unreachable/control/disallow[?host=H]` → a `Disallow` for the
 *   `blocked` / `external-target` paths
 * - `/robots-unreachable/control/up` → back to 404 for every host
 *
 * The state is module-level so an E2E can flip it over HTTP between a baseline
 * crawl and a `--retry-failed`, like `flaky.ts`. The E2E config runs one worker
 * (`maxWorkers: 1`), so no other test crawls while it is changed; the test that
 * flips it must reset it in `afterAll`.
 * @param app - The Hono application instance to register routes on.
 * @param portRef - Holder for the server's actual listening port, used to
 *   build the "external" (127.0.0.1) URL below.
 */
export function robotsUnreachableRoutes(app: Hono, portRef: PortRef) {
	for (const mode of ['down', 'disallow'] as const) {
		app.get(`/robots-unreachable/control/${mode}`, (c) => {
			modes.set(c.req.query('host') ?? '*', mode);
			return c.text(mode);
		});
	}

	app.get('/robots-unreachable/control/up', (c) => {
		modes.clear();
		return c.text('up');
	});

	app.get('/robots.txt', (c) => {
		const host = (c.req.header('host') ?? '').replace(/:\d+$/, '');
		const mode = modes.get(host) ?? modes.get('*');
		if (mode === 'down') {
			return c.text('Service Unavailable', 503);
		}
		if (mode === 'disallow') {
			return c.text(DISALLOW_BODY);
		}
		return c.notFound();
	});

	app.get('/robots-unreachable/', (c) =>
		c.html(
			'<!doctype html><html lang="en"><head><title>Robots Unreachable Top</title></head><body>' +
				'<a href="/robots-unreachable/child">Child</a>' +
				'</body></html>',
		),
	);

	app.get('/robots-unreachable/child', (c) =>
		c.html(
			'<!doctype html><html lang="en"><head><title>Robots Unreachable Child</title></head><body><p>child</p></body></html>',
		),
	);

	app.get('/robots-unreachable/external/', (c) =>
		c.html(
			'<!doctype html><html lang="en"><head><title>Robots External Top</title></head><body>' +
				`<a href="http://127.0.0.1:${portRef.port}/robots-unreachable/external-target">External</a>` +
				'<a href="/robots-unreachable/blocked">Blocked</a>' +
				'</body></html>',
		),
	);

	app.get('/robots-unreachable/external-target', (c) =>
		c.html(
			'<!doctype html><html lang="en"><head><title>Robots External Target</title></head><body><p>external</p></body></html>',
		),
	);

	app.get('/robots-unreachable/blocked', (c) =>
		c.html(
			'<!doctype html><html lang="en"><head><title>Robots Blocked</title></head><body><p>blocked</p></body></html>',
		),
	);
}
