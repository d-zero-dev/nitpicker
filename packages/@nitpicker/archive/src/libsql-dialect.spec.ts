import type { Knex } from 'knex';

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import knex from 'knex';
import libsql from 'libsql';
import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';

import { LibsqlDialect } from './libsql-dialect.js';

describe('LibsqlDialect', () => {
	it('Knex の better-sqlite3 dialect の driverName を継承する', () => {
		const db = knex({
			client: LibsqlDialect,
			connection: { filename: ':memory:' },
			useNullAsDefault: true,
		});
		expect(db.client.driverName).toBe('better-sqlite3');
		return db.destroy();
	});

	it('_driver() が libsql コンストラクタを返す', () => {
		const db = knex({
			client: LibsqlDialect,
			connection: { filename: ':memory:' },
			useNullAsDefault: true,
		});
		expect(db.client._driver()).toBe(libsql);
		return db.destroy();
	});

	it('libsql バイナリで実 SQL を実行できる', async () => {
		const db = knex({
			client: LibsqlDialect,
			connection: { filename: ':memory:' },
			useNullAsDefault: true,
		});
		await db.schema.createTable('t', (t) => {
			t.increments('id');
			t.string('name');
		});
		await db('t').insert({ name: 'a' });
		const rows = await db('t').select('*');
		expect(rows).toEqual([{ id: 1, name: 'a' }]);
		await db.destroy();
	});

	it('libsql の接続は inTransaction を公開し、BEGIN と COMMIT で切り替わる', () => {
		const connection = new libsql(':memory:');
		try {
			expect(connection.inTransaction).toBe(false);
			connection.prepare('BEGIN').run();
			expect(connection.inTransaction).toBe(true);
			connection.prepare('COMMIT').run();
			expect(connection.inTransaction).toBe(false);
		} finally {
			connection.close();
		}
	});
});

describe('LibsqlDialect の ROLLBACK 取り扱い', () => {
	interface FakeQuery {
		sql?: string;
		response?: unknown;
		context?: unknown;
	}

	/**
	 * `prepare()`を呼び出すと例外を投げる、偽の接続を作成する。SQLが実際に実行されたかどうかを
	 * 確認するために使用する。
	 * @param extra - 接続に追加するプロパティ（`inTransaction`など）
	 */
	function createFakeConnection(extra: Record<string, unknown>) {
		const prepared: string[] = [];
		return {
			prepared,
			connection: {
				...extra,
				prepare(sql: string) {
					prepared.push(sql);
					throw new Error(`prepared: ${sql}`);
				},
			},
		};
	}

	/**
	 * `Knex.Client`の型宣言にない`_query`を、偽の接続に対して呼び出す。
	 *
	 * `transacting`は、knexがトランザクション用に作成したクライアント（`makeTxClient`）でだけ
	 * `true`になる内部フィールドである。ここでは、直接書き換えて切り替える。実際の
	 * トランザクションでもこの値になることは、下の、実際のファイルを使用するテストで検証する。
	 * @param connection - 偽の接続（`undefined`を渡すと、接続がない状態を再現する）
	 * @param query - 実行するクエリ
	 * @param transacting - トランザクション用のクライアントとして呼び出すかどうか
	 */
	function runQuery(
		connection: unknown,
		query: FakeQuery,
		transacting = true,
	): Promise<FakeQuery> {
		const client = unitDb.client as unknown as {
			transacting?: boolean;
			_query(connection: unknown, query: FakeQuery): Promise<FakeQuery>;
		};
		client.transacting = transacting;
		return client._query(connection, query);
	}

	let unitDb: Knex;

	beforeAll(() => {
		unitDb = knex({
			client: LibsqlDialect,
			connection: { filename: ':memory:' },
			useNullAsDefault: true,
		});
	});

	afterAll(async () => {
		await unitDb.destroy();
	});

	it('トランザクション用でないクライアントの ROLLBACK は inTransaction が false でも実行する', async () => {
		const { prepared, connection } = createFakeConnection({ inTransaction: false });
		await expect(runQuery(connection, { sql: 'ROLLBACK' }, false)).rejects.toThrow(
			'prepared: ROLLBACK',
		);
		expect(prepared).toEqual(['ROLLBACK']);
	});

	it('トランザクションが SQLite に終了済み（inTransaction が false）の ROLLBACK は実行せず成功する', async () => {
		const { prepared, connection } = createFakeConnection({ inTransaction: false });
		const result = await runQuery(connection, { sql: 'ROLLBACK' });
		expect(prepared).toEqual([]);
		expect(result.response).toEqual({ changes: 0, lastInsertRowid: 0 });
		expect(result.context).toEqual({ lastID: 0, changes: 0 });
	});

	it('ROLLBACK TO SAVEPOINT も inTransaction が false なら実行せず成功する', async () => {
		const { prepared, connection } = createFakeConnection({ inTransaction: false });
		const result = await runQuery(connection, { sql: 'ROLLBACK TO SAVEPOINT trx1' });
		expect(prepared).toEqual([]);
		expect(result.response).toEqual({ changes: 0, lastInsertRowid: 0 });
		expect(result.context).toEqual({ lastID: 0, changes: 0 });
	});

	it('小文字の rollback も同じ扱いにする（knex 本体の判定と同じ大文字小文字無視）', async () => {
		const { prepared, connection } = createFakeConnection({ inTransaction: false });
		await runQuery(connection, { sql: 'rollback' });
		expect(prepared).toEqual([]);
	});

	it('先頭に空白のある ROLLBACK は knex 本体の判定と同じく対象にせず、実行する', async () => {
		const { prepared, connection } = createFakeConnection({ inTransaction: false });
		await expect(runQuery(connection, { sql: ' ROLLBACK' })).rejects.toThrow(
			'prepared:  ROLLBACK',
		);
		expect(prepared).toEqual([' ROLLBACK']);
	});

	it('トランザクション中（inTransaction が true）の ROLLBACK は実行する', async () => {
		const { prepared, connection } = createFakeConnection({ inTransaction: true });
		await expect(runQuery(connection, { sql: 'ROLLBACK' })).rejects.toThrow(
			'prepared: ROLLBACK',
		);
		expect(prepared).toEqual(['ROLLBACK']);
	});

	it('inTransaction を持たない接続の ROLLBACK は実行する', async () => {
		const { prepared, connection } = createFakeConnection({});
		await expect(runQuery(connection, { sql: 'ROLLBACK' })).rejects.toThrow(
			'prepared: ROLLBACK',
		);
		expect(prepared).toEqual(['ROLLBACK']);
	});

	it.each(['BEGIN;', 'SELECT 1', 'COMMIT;'])(
		'inTransaction が false でも ROLLBACK 以外（%s）は実行する',
		async (sql) => {
			const { prepared, connection } = createFakeConnection({ inTransaction: false });
			await expect(runQuery(connection, { sql })).rejects.toThrow(`prepared: ${sql}`);
			expect(prepared).toEqual([sql]);
		},
	);

	it.each(['ROLLBACK;', 'ROLLBACK TO SAVEPOINT trx2;', 'ROLLBACK TO trx2'])(
		'inTransaction が false なら %s も実行せず成功する',
		async (sql) => {
			const { prepared, connection } = createFakeConnection({ inTransaction: false });
			await runQuery(connection, { sql });
			expect(prepared).toEqual([]);
		},
	);

	it('接続が無いときは No connection provided を返す', async () => {
		await expect(runQuery(undefined, { sql: 'ROLLBACK' })).rejects.toThrow(
			'No connection provided',
		);
	});

	it.each([{ sql: '' }, {}])(
		'SQL が空のときは The query is empty を返す（%o）',
		async (query) => {
			const { prepared, connection } = createFakeConnection({ inTransaction: false });
			await expect(runQuery(connection, query)).rejects.toThrow('The query is empty');
			expect(prepared).toEqual([]);
		},
	);

	// Behavior change: このdescribeの名前は、COMMITだけを対象にしていた以前の動作を指す。現在は、自動ロールバックの後の文をすべて拒否する。
	describe('自動ロールバックされた接続での COMMIT', () => {
		/**
		 * `INSERT`を実行すると、トランザクションが終了し（`inTransaction`が`false`になり）、
		 * 例外を投げる、偽の接続を作成する。SQLiteが自動ロールバックした接続を再現する。
		 * それ以外の文は、`prepared: <SQL>`というエラーで失敗する。
		 * @param options - 偽の接続の動作
		 * @param options.error - トランザクションが終了するときに投げる例外（既定は`SQLITE_FULL`）
		 * @param options.succeedingCommits - 最初の何回の`COMMIT`を成功させるか
		 */
		function createRolledBackConnection(
			options: { error?: Error; succeedingCommits?: number } = {},
		) {
			const original =
				options.error ??
				Object.assign(new Error('database or disk is full'), { code: 'SQLITE_FULL' });
			let succeedingCommits = options.succeedingCommits ?? 0;
			const connection = {
				inTransaction: true,
				prepare(sql: string) {
					if (sql.startsWith('INSERT')) {
						connection.inTransaction = false;
						throw original;
					}
					if (sql.startsWith('COMMIT') && succeedingCommits-- > 0) {
						return { reader: false, run: () => ({ changes: 0, lastInsertRowid: 0 }) };
					}
					throw new Error(`prepared: ${sql}`);
				},
			};
			return { connection, original };
		}

		// Behavior change: この名前の「差し替え」は、COMMITやRELEASEが失敗した後に、そのエラーを置き換えていた以前の動作を指す。現在は、実行せずに拒否する（エラーの形は同じ）。
		it.each([
			'COMMIT;',
			'END',
			'end transaction',
			'RELEASE SAVEPOINT trx2;',
			'RELEASE trx2',
		])(
			'トランザクション用クライアントで失敗したあとの %s は、元の例外を cause に付けて差し替える',
			async (sql) => {
				const { connection, original } = createRolledBackConnection();
				await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(
					original,
				);

				const error = await runQuery(connection, { sql }).catch(
					(error_: unknown) => error_,
				);

				expect(error).toMatchObject({ code: 'SQLITE_FULL' });
				expect((error as Error).cause).toBe(original);
			},
		);

		// Behavior change: この名前の「差し替え」は、COMMITやRELEASEが失敗した後に、そのエラーを置き換えていた以前の動作を指す。現在は、実行せずに拒否する（エラーの形は同じ）。
		it('最も外側の COMMIT を差し替えたあとは記録を残さず、次の COMMIT は元のまま失敗する', async () => {
			const { connection, original } = createRolledBackConnection();
			await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(original);
			await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toMatchObject({
				cause: original,
			});

			await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toThrow(
				'prepared: COMMIT;',
			);
		});

		it('最も外側の ROLLBACK を省いたあとは記録を残さない', async () => {
			const { connection, original } = createRolledBackConnection();
			await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(original);
			await runQuery(connection, { sql: 'ROLLBACK' });

			await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toThrow(
				'prepared: COMMIT;',
			);
		});

		it.each(['ROLLBACK TO SAVEPOINT trx2', 'ROLLBACK TO trx2'])(
			'入れ子の %s を省いても記録は残り、外側の COMMIT で使われる',
			async (sql) => {
				const { connection, original } = createRolledBackConnection();
				await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(
					original,
				);
				await runQuery(connection, { sql });

				await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toMatchObject({
					cause: original,
				});
			},
		);

		// Behavior change: この名前の「差し替え」は、COMMITやRELEASEが失敗した後に、そのエラーを置き換えていた以前の動作を指す。現在は、実行せずに拒否する（エラーの形は同じ）。
		it('入れ子の RELEASE SAVEPOINT を差し替えても記録は残り、外側の COMMIT でも使われる', async () => {
			const { connection, original } = createRolledBackConnection();
			await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(original);
			await expect(
				runQuery(connection, { sql: 'RELEASE SAVEPOINT trx2;' }),
			).rejects.toMatchObject({ cause: original });

			await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toMatchObject({
				cause: original,
			});
		});

		it('生きているトランザクションの中で COMMIT が別の理由で失敗したときは、記録があっても元の例外のまま届く', async () => {
			const { connection, original } = createRolledBackConnection();
			await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(original);
			// 入れ子のトランザクションが、SAVEPOINTで新しいトランザクションを開始した状態
			connection.inTransaction = true;

			await expect(
				runQuery(connection, { sql: 'RELEASE SAVEPOINT trx2;' }),
			).rejects.toThrow('prepared: RELEASE SAVEPOINT trx2;');
		});

		it('自動ロールバックが重なったときは、外側の書き込みを捨てた最初の原因を残す', async () => {
			const first = Object.assign(new Error('database or disk is full'), {
				code: 'SQLITE_FULL',
			});
			const second = Object.assign(new Error('disk I/O error'), { code: 'SQLITE_IOERR' });
			const errors = [first, second];
			const connection = {
				inTransaction: true,
				prepare(sql: string) {
					if (sql.startsWith('INSERT')) {
						connection.inTransaction = false;
						throw errors.shift();
					}
					throw new Error(`prepared: ${sql}`);
				},
			};
			await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(first);
			// 入れ子のトランザクションが、SAVEPOINTで新しいトランザクションを開始し、それも自動ロールバックされる
			connection.inTransaction = true;
			await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(second);

			await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toMatchObject({
				code: 'SQLITE_FULL',
				cause: first,
			});
		});

		it('原因の例外が code を持たないときは、code を付けずに cause だけ付ける', async () => {
			const { connection, original } = createRolledBackConnection({
				error: new Error('unknown failure'),
			});
			await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(original);

			const error = (await runQuery(connection, { sql: 'COMMIT;' }).catch(
				(error_: unknown) => error_,
			)) as Error;

			expect(error.cause).toBe(original);
			expect(error).not.toHaveProperty('code');
			expect(error.message).toContain('after an earlier error.');
		});

		it('inTransaction を持たない接続の失敗は記録しない', async () => {
			const original = new Error('boom');
			const connection = {
				prepare() {
					throw original;
				},
			};
			await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(original);

			await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toBe(original);
		});

		it('最も外側の COMMIT が自分で失敗してトランザクションを失っても、次の COMMIT は元のまま失敗する', async () => {
			const original = Object.assign(new Error('database or disk is full'), {
				code: 'SQLITE_FULL',
			});
			const connection = {
				inTransaction: true,
				prepare() {
					connection.inTransaction = false;
					throw original;
				},
			};
			await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toBe(original);

			await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toBe(original);
		});

		it('成功した最も外側の COMMIT のあとは記録を残さない', async () => {
			const { connection, original } = createRolledBackConnection({
				succeedingCommits: 1,
			});
			await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(original);
			// 入れ子のトランザクションが、SAVEPOINTで新しいトランザクションを開始した状態
			connection.inTransaction = true;
			await runQuery(connection, { sql: 'COMMIT;' });

			await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toThrow(
				'prepared: COMMIT;',
			);
		});

		it('BEGIN で新しいトランザクションを始めたら、前の記録を捨てる', async () => {
			const { connection, original } = createRolledBackConnection();
			await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(original);
			connection.inTransaction = true;
			await expect(runQuery(connection, { sql: 'BEGIN;' })).rejects.toThrow(
				'prepared: BEGIN;',
			);

			await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toThrow(
				'prepared: COMMIT;',
			);
		});

		describe('自動ロールバックを記録した接続での続きの文', () => {
			it.each([
				'INSERT INTO t',
				'SELECT 1',
				'SAVEPOINT trx2',
				'UPDATE t SET v = 1',
				'COMMIT;',
				'END',
				'end transaction',
				'RELEASE SAVEPOINT trx2;',
				'RELEASE trx2',
			])(
				'自動ロールバックを記録した接続では、続く %s を実行せず、元の例外を cause に付けて失敗させる',
				async (sql) => {
					const { connection, original } = createRolledBackConnection();
					await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(
						original,
					);
					const prepared: string[] = [];
					const originalPrepare = connection.prepare;
					connection.prepare = (sql_: string) => {
						prepared.push(sql_);
						return originalPrepare(sql_);
					};

					const error = await runQuery(connection, { sql }).catch(
						(error_: unknown) => error_,
					);

					expect(error).toMatchObject({ code: 'SQLITE_FULL' });
					expect((error as Error).cause).toBe(original);
					expect(prepared).toEqual([]);
				},
			);

			it('続く文を失敗させても記録は残り、外側の COMMIT でも使われる', async () => {
				const { connection, original } = createRolledBackConnection();
				await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(
					original,
				);
				await expect(
					runQuery(connection, { sql: 'SAVEPOINT trx2' }),
				).rejects.toMatchObject({
					cause: original,
				});

				await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toMatchObject({
					cause: original,
				});
			});

			it('拒否した最も外側の END のあとは記録を残さず、次の文は実行する', async () => {
				const { connection, original } = createRolledBackConnection();
				await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(
					original,
				);
				await expect(runQuery(connection, { sql: 'END' })).rejects.toMatchObject({
					cause: original,
				});

				await expect(runQuery(connection, { sql: 'SELECT 1' })).rejects.toThrow(
					'prepared: SELECT 1',
				);
			});

			it('記録があり inTransaction が false の接続でも BEGIN は実行し、記録を捨てる', async () => {
				const { connection, original } = createRolledBackConnection();
				await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(
					original,
				);

				await expect(runQuery(connection, { sql: 'BEGIN;' })).rejects.toThrow(
					'prepared: BEGIN;',
				);
				await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toThrow(
					'prepared: COMMIT;',
				);
			});

			it('成功した最も外側の COMMIT のあとは、トランザクションの外になっても次の文を実行する', async () => {
				const { connection, original } = createRolledBackConnection({
					succeedingCommits: 1,
				});
				await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(
					original,
				);
				// 入れ子のトランザクションが、SAVEPOINTで新しいトランザクションを開始した状態
				connection.inTransaction = true;
				await runQuery(connection, { sql: 'COMMIT;' });
				connection.inTransaction = false;

				await expect(runQuery(connection, { sql: 'SELECT 1' })).rejects.toThrow(
					'prepared: SELECT 1',
				);
			});

			it('拒否した SAVEPOINT のあとの ROLLBACK TO SAVEPOINT は、実行せず成功として返す', async () => {
				const { connection, original } = createRolledBackConnection();
				await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(
					original,
				);
				await expect(
					runQuery(connection, { sql: 'SAVEPOINT trx2' }),
				).rejects.toMatchObject({
					cause: original,
				});

				const result = await runQuery(connection, { sql: 'ROLLBACK TO SAVEPOINT trx2' });

				expect(result.response).toEqual({ changes: 0, lastInsertRowid: 0 });
				await expect(runQuery(connection, { sql: 'COMMIT;' })).rejects.toMatchObject({
					cause: original,
				});
			});

			it('トランザクション用でないクライアントの文は、記録があっても実行する', async () => {
				const { connection, original } = createRolledBackConnection();
				await expect(runQuery(connection, { sql: 'INSERT INTO t' })).rejects.toBe(
					original,
				);

				await expect(runQuery(connection, { sql: 'SELECT 1' }, false)).rejects.toThrow(
					'prepared: SELECT 1',
				);
			});
		});

		it('トランザクション用でないクライアントの失敗は記録せず、COMMIT は元のまま失敗する', async () => {
			const { connection, original } = createRolledBackConnection();
			await expect(runQuery(connection, { sql: 'INSERT INTO t' }, false)).rejects.toBe(
				original,
			);

			await expect(runQuery(connection, { sql: 'COMMIT;' }, false)).rejects.toThrow(
				'prepared: COMMIT;',
			);
		});
	});

	describe('実ファイル DB のトランザクション', () => {
		let dir: string;
		let db: Knex | undefined;

		beforeEach(async () => {
			dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nitpicker-libsql-dialect-'));
		});

		afterEach(async () => {
			await db?.destroy();
			db = undefined;
			await fs.rm(dir, { recursive: true, force: true });
		});

		/**
		 * `t`テーブルのあるデータベースを、ファイルに作成して開く。接続プールの接続を1つにして
		 * （SQLiteのdialectの既定値）、PRAGMAとトランザクションが同じ接続を使用するようにする。
		 */
		async function openDb(): Promise<Knex> {
			db = knex({
				client: LibsqlDialect,
				connection: { filename: path.join(dir, 'test.sqlite') },
				useNullAsDefault: true,
				pool: { min: 1, max: 1 },
			});
			await db.raw('CREATE TABLE t (id INTEGER PRIMARY KEY, v TEXT)');
			return db;
		}

		/**
		 * ページキャッシュを小さくし、ファイルサイズの上限を下げて、トランザクションの途中で
		 * `SQLITE_FULL`が発生するようにする。このエラーが発生すると、SQLiteはトランザクション全体を
		 * 自動でロールバックすることがある（https://www.sqlite.org/lang_transaction.html の
		 * "Response To Errors Within A Transaction"）。ロールバックするかどうかは、SQLiteの実装で
		 * 決まる。そのため、下のテストでは、実際にロールバックされたこと（`inTransaction`がfalseで、
		 * ROLLBACKをSQLiteに送っていないこと）も検証する。ロールバックしないバージョンでは、
		 * そのアサーションが失敗するので、前提が変わったことに気づける。
		 * @param target - 対象のデータベース
		 */
		async function limitStorage(target: Knex): Promise<void> {
			await target.raw('PRAGMA cache_size = 10');
			await target.raw('PRAGMA max_page_count = 200');
		}

		/**
		 * 接続の`prepare`を置き換えて、SQLiteに実際に渡したSQLを記録する。
		 * @param target - 対象のデータベース
		 */
		async function trackExecuted(target: Knex) {
			const connection = await target.client.acquireConnection();
			const executed: string[] = [];
			const originalPrepare = connection.prepare.bind(connection);
			/**
			 * 渡されたSQLを記録してから、元の`prepare`を呼び出す。
			 * @param sql - 準備するSQL文
			 */
			connection.prepare = (sql: string) => {
				executed.push(sql);
				return originalPrepare(sql);
			};
			target.client.releaseConnection(connection);
			return { connection, executed };
		}

		/**
		 * 1行500文字のINSERTを大量に発行して、ファイルサイズの上限に到達させる。
		 * @param trx - INSERTを発行するトランザクション
		 */
		async function insertUntilFull(trx: Knex.Transaction): Promise<void> {
			for (let i = 0; i < 5000; i++) {
				await trx.raw('INSERT INTO t (v) VALUES (?)', ['x'.repeat(500)]);
			}
		}

		it('SQLITE_FULL で自動ロールバックされても、呼び出し側に元の例外が届く', async () => {
			const target = await openDb();
			const queryErrors: { code?: string; message: string }[] = [];
			target.on('query-error', (error: { code?: string; message: string }) => {
				queryErrors.push(error);
			});
			await limitStorage(target);
			const { connection, executed } = await trackExecuted(target);

			const run = target.transaction(insertUntilFull);

			await expect(run).rejects.toMatchObject({
				code: 'SQLITE_FULL',
				message: expect.stringContaining('database or disk is full'),
			});
			expect(queryErrors.map((error) => error.code)).toEqual(['SQLITE_FULL']);
			// INSERTが記録されているので、SQLの記録は動作している。そのうえで、
			// ROLLBACKがSQLiteに送られていないことを検証する。
			expect(executed.length).toBeGreaterThan(0);
			expect(executed.filter((sql) => /^ROLLBACK\b/i.test(sql))).toEqual([]);
			// 自動でロールバックされ、接続にトランザクションが残らない
			expect(connection.inTransaction).toBe(false);
			expect(await target('t').count({ count: '*' })).toEqual([{ count: 0 }]);
		});

		it('ネストしたトランザクションの内側で自動ロールバックされても、元の例外が外側にも届く', async () => {
			const target = await openDb();
			const queryErrors: { code?: string; message: string }[] = [];
			target.on('query-error', (error: { code?: string; message: string }) => {
				queryErrors.push(error);
			});
			await limitStorage(target);
			const { connection, executed } = await trackExecuted(target);

			const run = target.transaction(async (outer) => {
				await outer.raw("INSERT INTO t (v) VALUES ('outer')");
				await outer.transaction(insertUntilFull);
			});

			await expect(run).rejects.toMatchObject({ code: 'SQLITE_FULL' });
			expect(queryErrors.map((error) => error.code)).toEqual(['SQLITE_FULL']);
			expect(executed.filter((sql) => /^ROLLBACK\b/i.test(sql))).toEqual([]);
			expect(connection.inTransaction).toBe(false);
			expect(await target('t').count({ count: '*' })).toEqual([{ count: 0 }]);
		});

		it('自動ロールバックされない失敗では ROLLBACK を発行し、元の例外が届く', async () => {
			const target = await openDb();
			const { executed } = await trackExecuted(target);

			const run = target.transaction(async (trx) => {
				await trx.raw("INSERT INTO t (v) VALUES ('a')");
				throw new Error('original failure');
			});

			await expect(run).rejects.toThrow('original failure');
			expect(executed).toContain('ROLLBACK');
			expect(await target('t').count({ count: '*' })).toEqual([{ count: 0 }]);
		});

		describe('自動ロールバックのあとの確定', () => {
			/**
			 * コミットに失敗した`db.transaction()`の例外を取り出す。
			 * @param run - `db.transaction()`が返すPromise
			 */
			async function rejection(
				run: PromiseLike<unknown>,
			): Promise<Error & { code?: string }> {
				const error = await Promise.resolve(run).then(
					() => {},
					(error_: unknown) => error_,
				);
				expect(error).toBeInstanceOf(Error);
				return error as Error & { code?: string };
			}

			/**
			 * COMMITとRELEASE SAVEPOINTが、`SQLITE_CONSTRAINT`で失敗するようにする。`child`に、
			 * 対応する親のない行を挿入すると、コミットするときに遅延外部キー制約に違反する。
			 * トランザクションが終了しないまま、自動ロールバックとは別の理由で失敗する例である。
			 * @param target - 対象のデータベース
			 */
			async function createDeferredForeignKey(target: Knex): Promise<void> {
				await target.raw('PRAGMA foreign_keys = ON');
				await target.raw('CREATE TABLE parent (id INTEGER PRIMARY KEY)');
				await target.raw(
					'CREATE TABLE child (id INTEGER PRIMARY KEY, p INTEGER REFERENCES parent(id) DEFERRABLE INITIALLY DEFERRED)',
				);
			}

			it('コールバックの中で捕捉して続けると、COMMIT の失敗に元の例外が cause で付く', async () => {
				const target = await openDb();
				await limitStorage(target);
				let caught: unknown;

				const error = await rejection(
					target.transaction(async (trx) => {
						try {
							await insertUntilFull(trx);
						} catch (error_) {
							caught = error_;
						}
					}),
				);

				expect(caught).toMatchObject({ code: 'SQLITE_FULL' });
				expect(error.cause).toBe(caught);
				expect(error.code).toBe('SQLITE_FULL');
				expect(error.message).toContain('rolled the transaction back');
				// knexが元の例外に追加するSQLの全文（バインドした値を含む）は、置き換えた例外には含めない
				expect(error.message).not.toContain('xxxx');
				expect(await target('t').count({ count: '*' })).toEqual([{ count: 0 }]);
			});

			it('ネストした内側のコールバックで捕捉して続けると、RELEASE SAVEPOINT の失敗に元の例外が cause で付く', async () => {
				const target = await openDb();
				await limitStorage(target);
				let caught: unknown;

				const error = await rejection(
					target.transaction(async (outer) => {
						await outer.raw("INSERT INTO t (v) VALUES ('outer')");
						await outer.transaction(async (inner) => {
							try {
								await insertUntilFull(inner);
							} catch (error_) {
								caught = error_;
							}
						});
					}),
				);

				expect(caught).toMatchObject({ code: 'SQLITE_FULL' });
				expect(error.cause).toBe(caught);
				expect(error.code).toBe('SQLITE_FULL');
				expect(await target('t').count({ count: '*' })).toEqual([{ count: 0 }]);
			});

			it('内側の reject を外側が捕捉して続けると、外側の COMMIT の失敗に元の例外が cause で付く', async () => {
				const target = await openDb();
				await limitStorage(target);
				let caught: unknown;

				const error = await rejection(
					target.transaction(async (outer) => {
						await outer.raw("INSERT INTO t (v) VALUES ('outer')");
						try {
							await outer.transaction(insertUntilFull);
						} catch (error_) {
							caught = error_;
						}
					}),
				);

				expect(caught).toMatchObject({ code: 'SQLITE_FULL' });
				expect(error.cause).toBe(caught);
				expect(error.code).toBe('SQLITE_FULL');
				expect(await target('t').count({ count: '*' })).toEqual([{ count: 0 }]);
			});

			// Behavior change: この名前の状況（内側のSAVEPOINTが新しいトランザクションを開始する）は、もう発生しない。現在は、SAVEPOINTが拒否され、その例外が外側に届く。
			it('自動ロールバックのあとに内側のトランザクションが SAVEPOINT で新しく始まっても、外側の COMMIT の失敗に元の例外が cause で付く', async () => {
				const target = await openDb();
				await limitStorage(target);
				let caught: unknown;

				const error = await rejection(
					target.transaction(async (outer) => {
						try {
							await insertUntilFull(outer);
						} catch (error_) {
							caught = error_;
						}
						await outer.transaction(async (inner) => {
							await inner.raw("INSERT INTO t (v) VALUES ('inner')");
						});
					}),
				);

				expect(caught).toMatchObject({ code: 'SQLITE_FULL' });
				expect(error.cause).toBe(caught);
				expect(error.code).toBe('SQLITE_FULL');
			});

			// Behavior change: この名前の「差し替え」は、COMMITやRELEASEが失敗した後に、そのエラーを置き換えていた以前の動作を指す。現在は、実行せずに拒否する（エラーの形は同じ）。
			it('入れ子の RELEASE SAVEPOINT の差し替えのあとも、外側の COMMIT の失敗に元の例外が cause で付く', async () => {
				const target = await openDb();
				await limitStorage(target);
				const { executed } = await trackExecuted(target);
				let caught: unknown;
				let innerError: unknown;

				const error = await rejection(
					target.transaction(async (outer) => {
						try {
							await outer.transaction(async (inner) => {
								try {
									await insertUntilFull(inner);
								} catch (error_) {
									caught = error_;
								}
							});
						} catch (error_) {
							innerError = error_;
						}
					}),
				);

				expect(caught).toMatchObject({ code: 'SQLITE_FULL' });
				// Behavior change: 自動ロールバックの後のRELEASEは、SQLiteに送られない
				expect(executed.some((sql) => /^RELEASE\b/i.test(sql))).toBe(false);
				// expect(executed.some((sql) => /^RELEASE\b/i.test(sql))).toBe(true); // previous
				expect((innerError as Error).cause).toBe(caught);
				expect(error.cause).toBe(caught);
			});

			// Behavior change: この名前の「その例外」（コミットの失敗を表すSQLITE_CONSTRAINT）は、もう届かない。現在は、内側のSAVEPOINTが拒否され、自動ロールバックの原因が届く。
			it('自動ロールバックのあとに、生きているトランザクションが別の理由で確定に失敗したら、その例外が届く', async () => {
				const target = await openDb();
				await createDeferredForeignKey(target);
				await limitStorage(target);

				const error = await rejection(
					target.transaction(async (outer) => {
						try {
							await insertUntilFull(outer);
						} catch {
							// 自動ロールバックの後も処理を続ける
						}
						await outer.transaction(async (inner) => {
							await inner.raw('INSERT INTO child (p) VALUES (999)');
						});
					}),
				);

				// Behavior change: 内側のSAVEPOINTが実行されず、コミットまで進まないので、自動ロールバックの原因のcodeが届く
				expect(error.code).toBe('SQLITE_FULL');
				// expect(error.code).toContain('SQLITE_CONSTRAINT'); // previous
				// Behavior change: 内側のSAVEPOINTが実行されないので、元の例外がcauseに設定される
				expect(error.cause).toMatchObject({ code: 'SQLITE_FULL' });
				// expect(error.cause).toBeUndefined(); // previous
			});

			it('自動ロールバックの原因は、同じ接続の次のトランザクションの、別の理由による COMMIT の失敗に付かない', async () => {
				const target = await openDb();
				await createDeferredForeignKey(target);
				await limitStorage(target);
				await rejection(
					target.transaction(async (trx) => {
						try {
							await insertUntilFull(trx);
						} catch {
							// 続けてCOMMITに進む
						}
					}),
				);

				const error = await rejection(
					target.transaction(async (trx) => {
						await trx.raw('INSERT INTO child (p) VALUES (999)');
					}),
				);

				expect(error.code).toContain('SQLITE_CONSTRAINT');
				expect(error.cause).toBeUndefined();
			});

			it('自動ロールバックの記録は、同じ接続の次のトランザクションに残らない', async () => {
				const target = await openDb();
				await limitStorage(target);
				await rejection(
					target.transaction(async (trx) => {
						try {
							await insertUntilFull(trx);
						} catch {
							// 続けてCOMMITに進む
						}
					}),
				);

				await target.transaction(async (trx) => {
					await trx.raw("INSERT INTO t (v) VALUES ('next')");
				});

				expect(await target('t').count({ count: '*' })).toEqual([{ count: 1 }]);
			});

			// Behavior change: この名前の「実行され、書き込まれる」は、以前の動作である。現在は、自動ロールバックの後の文は実行されず、書き込まれない。
			it('自動ロールバックのあとに成功した文はトランザクションの外で実行され、書き込まれる（現状の制約）', async () => {
				const target = await openDb();
				await limitStorage(target);

				const error = await rejection(
					target.transaction(async (trx) => {
						try {
							await insertUntilFull(trx);
						} catch {
							// 自動ロールバックの後も処理を続ける
						}
						await trx.raw("INSERT INTO t (v) VALUES ('after')");
					}),
				);

				expect(error.message).toContain('rolled the transaction back');
				// Behavior change: 自動ロールバックの後の文は実行されず、書き込まれない
				expect(await target('t').count({ count: '*' })).toEqual([{ count: 0 }]);
				// expect(await target('t').count({ count: '*' })).toEqual([{ count: 1 }]); // previous
			});

			it('自動ロールバックのあとに続けた文は実行されず、元の例外を cause に持つ例外で失敗し、何も書き込まれない', async () => {
				const target = await openDb();
				const queryErrors: { code?: string }[] = [];
				target.on('query-error', (error: { code?: string }) => {
					queryErrors.push(error);
				});
				await limitStorage(target);
				let caught: unknown;
				let afterError: unknown;

				const error = await rejection(
					target.transaction(async (trx) => {
						try {
							await insertUntilFull(trx);
						} catch (error_) {
							caught = error_;
						}
						try {
							await trx.raw("INSERT INTO t (v) VALUES ('after')");
						} catch (error_) {
							afterError = error_;
						}
					}),
				);

				expect(caught).toMatchObject({ code: 'SQLITE_FULL' });
				expect(afterError).toMatchObject({ code: 'SQLITE_FULL' });
				expect((afterError as Error).cause).toBe(caught);
				expect(error.cause).toBe(caught);
				// 元の失敗、拒否したINSERT、拒否したCOMMITのそれぞれで、query-errorイベントが発生する
				expect(queryErrors.map((error_) => error_.code)).toEqual([
					'SQLITE_FULL',
					'SQLITE_FULL',
					'SQLITE_FULL',
				]);
				expect(await target('t').count({ count: '*' })).toEqual([{ count: 0 }]);
			});

			it('自動ロールバックのあとに内側のトランザクションを捕捉して続けても、外側の COMMIT は成功しない', async () => {
				const target = await openDb();
				await limitStorage(target);
				const { connection, executed } = await trackExecuted(target);
				let caught: unknown;
				let innerError: unknown;

				const error = await rejection(
					target.transaction(async (outer) => {
						await outer.raw("INSERT INTO t (v) VALUES ('before')");
						try {
							await insertUntilFull(outer);
						} catch (error_) {
							caught = error_;
						}
						try {
							await outer.transaction(async (inner) => {
								await inner.raw("INSERT INTO t (v) VALUES ('inner')");
								throw new Error('inner failure');
							});
						} catch (error_) {
							innerError = error_;
						}
					}),
				);

				expect(caught).toMatchObject({ code: 'SQLITE_FULL' });
				expect((innerError as Error).cause).toBe(caught);
				expect(error.code).toBe('SQLITE_FULL');
				expect(error.cause).toBe(caught);
				expect(executed.filter((sql) => /^SAVEPOINT\b/i.test(sql))).toEqual([]);
				expect(connection.inTransaction).toBe(false);
				expect(await target('t').count({ count: '*' })).toEqual([{ count: 0 }]);
			});
		});
	});
});
