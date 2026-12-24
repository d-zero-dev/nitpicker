import type { Knex } from 'knex';

import knex from 'knex';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { LibsqlDialect } from '../../libsql-dialect.js';

import { invalidateViewerReadModel } from './invalidate-viewer-read-model.js';

describe('invalidateViewerReadModel', () => {
	let db: Knex;

	beforeEach(() => {
		db = knex({
			client: LibsqlDialect,
			connection: { filename: ':memory:' },
			useNullAsDefault: true,
		});
	});

	afterEach(async () => {
		await db.destroy();
	});

	it('does nothing when the archive has no read model', async () => {
		await expect(invalidateViewerReadModel(db)).resolves.toBeUndefined();

		expect(await db.schema.hasTable('viewer_read_model_meta')).toBe(false);
	});

	it('removes the build record and leaves the rows of the other viewer tables', async () => {
		await db.schema.createTable('viewer_read_model_meta', (t) => {
			t.integer('id').primary();
			t.integer('schema_version').notNullable();
		});
		await db('viewer_read_model_meta').insert({ id: 1, schema_version: 35 });
		await db.schema.createTable('viewer_pages', (t) => {
			t.integer('page_id').primary();
		});
		await db('viewer_pages').insert({ page_id: 1 });

		await invalidateViewerReadModel(db);

		expect(await db('viewer_read_model_meta').select('*')).toEqual([]);
		expect(await db('viewer_pages').select('*')).toEqual([{ page_id: 1 }]);
	});

	it('can run again on a read model that is already invalid', async () => {
		await db.schema.createTable('viewer_read_model_meta', (t) => {
			t.integer('id').primary();
			t.integer('schema_version').notNullable();
		});

		await expect(invalidateViewerReadModel(db)).resolves.toBeUndefined();

		expect(await db('viewer_read_model_meta').select('*')).toEqual([]);
	});
});
