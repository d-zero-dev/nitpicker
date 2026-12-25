import type { Knex } from 'knex';

/**
 * Marks the viewer read model as not built, so that its readers go back to the
 * crawl data until the read model is built again.
 *
 * The read model (the `viewer_*` tables) holds aggregates of the crawl data,
 * and its readers decide whether to use it only by the schema version recorded
 * in `viewer_read_model_meta`. A session that is going to change the crawl data
 * has to remove that record first. Otherwise the viewer, `query`, and the MCP
 * server keep answering from the aggregates of the previous crawl.
 *
 * Only the record is removed. Dropping the `viewer_*` tables too would delete
 * millions of rows on a large archive, and libsql runs a statement
 * synchronously, so the display and the Ctrl+C handler would stop until it
 * finished. Nothing reads the leftover rows without the record, and the next
 * build drops the tables anyway.
 *
 * `@nitpicker/query` owns the read model, but it depends on this package. That
 * is why the table name is written here instead of being imported.
 * @param knex - Knex query builder connected to the archive DB. Must be writable.
 * @example
 * ```ts
 * await invalidateViewerReadModel(knex);
 * // Every `isViewerReadModelCurrent(accessor)` on this DB is now false.
 * ```
 */
export async function invalidateViewerReadModel(knex: Knex): Promise<void> {
	const hasTable = await knex.schema.hasTable('viewer_read_model_meta');
	if (!hasTable) {
		return;
	}
	await knex('viewer_read_model_meta').del();
}
