/**
 * Maximum size, in bytes, of the response headers the crawler's Node-side
 * HTTP requests (`follow-redirects`) accept: 256KB.
 *
 * Node.js defaults to 16KB and fails a larger response with
 * `HPE_HEADER_OVERFLOW` (`Parse Error: Header overflow`) — even though a
 * browser opens the same URL normally (Chromium's limit is on the order of
 * 256KB).
 * RFC 9110 §5.4 sets no limit; the limit is the receiver's decision
 * (https://www.rfc-editor.org/rfc/rfc9110#section-5.4). Left at the default,
 * a reachable page is recorded as a broken link, a JS file escapes the
 * technology scan, and a robots.txt cannot be fetched (its origin is then
 * skipped as unreachable).
 *
 * It is deliberately not unlimited, so a misbehaving server cannot make the
 * crawler buffer headers without bound. Headers above this limit still fail;
 * for robots.txt that means the origin is still treated as unreachable.
 * @example
 * ```ts
 * redirects.https.request({ ...options, maxHeaderSize: MAX_RESPONSE_HEADER_SIZE }, onResponse);
 * ```
 */
export const MAX_RESPONSE_HEADER_SIZE = 256 * 1024;
