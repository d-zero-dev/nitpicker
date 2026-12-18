import type { RobotsFetchErrorClass } from './types.js';

import { classifyErrorKind } from '@nitpicker/archive/error-kind/classify-error-kind';

/**
 * Classifies a robots.txt request error as "there are no rules to obey" or
 * "a server exists but could not be consulted".
 *
 * RFC 9309 §2.3.1 makes an unreachable robots.txt a full disallow. Two causes
 * are the exception and read as no robots.txt (everything allowed):
 *
 * - there is no server whose rules could apply — a name that does not resolve
 *   (`dns`) or a port that refuses connections (`connection-refused`) — so the
 *   page fetch proceeds and records the link as broken instead of as "skipped";
 * - the redirect chain is too long (`redirect-loop`) — §2.3.1.2 treats a
 *   robots.txt redirected more than 5 times as unavailable.
 *
 * Everything else — timeouts, resets, TLS failures, a transient resolver
 * failure (`dns-transient`), header overflow, unrecognised errors — stays
 * unreachable, erring on the side of not crawling what the site may have
 * forbidden.
 * @param message - The request error's message.
 * @returns `'absent'` or `'unreachable'`.
 * @example
 * classifyRobotsFetchError('getaddrinfo ENOTFOUND gone.example'); // 'absent'
 * classifyRobotsFetchError('socket hang up'); // 'unreachable'
 */
export function classifyRobotsFetchError(message: string): RobotsFetchErrorClass {
	const kind = classifyErrorKind(message);
	return kind === 'dns' || kind === 'connection-refused' || kind === 'redirect-loop'
		? 'absent'
		: 'unreachable';
}
