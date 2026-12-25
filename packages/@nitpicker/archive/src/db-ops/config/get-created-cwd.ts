import type { Config } from '../../types.js';
import type { Knex } from 'knex';

/**
 * Retrieves the directory of the archive, recorded when this stub's crawl
 * session was created, so {@link import('../../archive.js').default.resume} can
 * reconstruct the completed archive's output path independent of the
 * directory `crawl --resume` happens to be invoked from.
 * @param knex - Knex query builder connected to the archive DB.
 * @returns The recorded directory, or `null` for a stub that has no record. See
 *   `createdCwd` in {@link Config}.
 */
export async function getCreatedCwd(knex: Knex): Promise<string | null> {
	const [row] = await knex.select('createdCwd').from<Config>('info');
	return row?.createdCwd ?? null;
}
