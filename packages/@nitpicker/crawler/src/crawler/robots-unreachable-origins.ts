/**
 * Session-scoped record of origins whose robots.txt could not be fetched, so
 * their URLs were skipped as a full disallow, mapped to the cause (e.g.
 * `HTTP 503`). `RobotsChecker` sets an origin every time it returns an
 * `unreachable` verdict; the orchestrator reads it at crawl shutdown to emit
 * the `[robots]` notice, then clears it for the next session (same
 * lifecycle — and the same limitations — as `networkOutageSummaryCounter`:
 * one module-level instance is shared by concurrent crawls in a process, and a
 * session that throws before shutdown leaves its entries behind; the CLI runs
 * one crawl per process).
 *
 * A plain `Map` exported as a const so every importer shares one reference.
 * @example
 * robotsUnreachableOrigins.set('https://example.com', 'HTTP 503');
 */
export const robotsUnreachableOrigins = new Map<string, string>();
