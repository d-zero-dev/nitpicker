/**
 * `content_items.skip_reason` recorded for a page that was skipped because
 * its origin's robots.txt could not be fetched (5xx, timeout, response
 * error, header overflow). RFC 9309 §2.3.1 treats an unreachable robots.txt
 * as a full disallow, so the crawl skips the origin — but the cause is
 * transient, so `--retry-failed` and `--recrawl` reset rows carrying exactly
 * this reason (unlike `excluded` / `blocked by robots.txt`, which are
 * deliberate and stay skipped).
 *
 * Lives in `@nitpicker/archive` because the reset ops read it and the
 * crawler (which depends on this package) writes it.
 * @example
 * await archive.setSkippedPage(url, ROBOTS_TXT_UNREACHABLE_SKIP_REASON, false);
 */
export const ROBOTS_TXT_UNREACHABLE_SKIP_REASON = 'robots.txt unreachable';
