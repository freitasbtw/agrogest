import type { SQLiteDatabase } from 'expo-sqlite';

/** v2: conta local, convites e app começando vazio (os dados de exemplo são opcionais). */
const SCHEMA_VERSION = 7;

const TABLES = ['users', 'operations', 'memberships', 'farms', 'lots', 'entries', 'invites', 'settings'];

export async function migrate(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if ((row?.user_version ?? 0) >= SCHEMA_VERSION) return;

  if ((row?.user_version ?? 0) >= 2) {
    // Additive, atomic upgrades preserve lots and pending cloud commands.
    await db.withTransactionAsync(async () => {
      const version = row?.user_version ?? 0;
      if (version < 3) await db.execAsync(OUTBOX);
      if (version < 4) {
        await db.execAsync(`
          ALTER TABLE lots ADD COLUMN gta_numbers TEXT NOT NULL DEFAULT '[]';
          ALTER TABLE lots ADD COLUMN invoice_numbers TEXT NOT NULL DEFAULT '[]';
        `);
      }
      // v5: contorno da fazenda e posição do lote no mapa, em JSON.
      if (version < 5) await db.execAsync(`
        ALTER TABLE farms ADD COLUMN boundary TEXT;
        ALTER TABLE lots ADD COLUMN location TEXT;
      `);
      if (version < 6) await db.execAsync('ALTER TABLE invites ADD COLUMN context TEXT');
      await db.execAsync("ALTER TABLE lots ADD COLUMN transfer TEXT NOT NULL DEFAULT '{}'");
      await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
    });
    return;
  }

  // Protótipo: em vez de migrar a v1 (com dados fictícios), recomeça do zero.
  await db.execAsync(TABLES.map((t) => `DROP TABLE IF EXISTS ${t};`).join('\n'));
  await db.execAsync(`
    CREATE TABLE users (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, email TEXT);
    CREATE UNIQUE INDEX users_email ON users (email);
    CREATE TABLE operations (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL);
    CREATE TABLE memberships (
      operation_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL,
      share_pct REAL,
      PRIMARY KEY (operation_id, user_id)
    );
    CREATE TABLE farms (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      operation_id TEXT NOT NULL,
      pasture_rent_cents INTEGER NOT NULL,
      city TEXT,
      boundary TEXT
    );
    CREATE TABLE lots (
      id TEXT PRIMARY KEY NOT NULL,
      code TEXT NOT NULL,
      operation_id TEXT NOT NULL,
      farm_id TEXT NOT NULL,
      management_group TEXT NOT NULL,
      supplier TEXT NOT NULL,
      category TEXT NOT NULL,
      purchased_at TEXT NOT NULL,
      heads_purchased INTEGER NOT NULL,
      entry_weight_kg REAL NOT NULL,
      purchase_cents INTEGER NOT NULL,
      commission_cents INTEGER NOT NULL,
      freight_cents INTEGER NOT NULL,
      gta_numbers TEXT NOT NULL DEFAULT '[]',
      invoice_numbers TEXT NOT NULL DEFAULT '[]',
      location TEXT,
      transfer TEXT NOT NULL DEFAULT '{}'
    );
    CREATE TABLE entries (
      id TEXT PRIMARY KEY NOT NULL,
      kind TEXT NOT NULL,
      status TEXT NOT NULL,
      operation_id TEXT NOT NULL,
      farm_id TEXT NOT NULL,
      author_id TEXT NOT NULL,
      title TEXT NOT NULL,
      amount_cents INTEGER,
      occurred_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      payload TEXT NOT NULL,
      decided_by TEXT,
      decided_at TEXT,
      decision_note TEXT,
      pending_decision TEXT,
      pending_decision_by TEXT,
      pending_decision_note TEXT,
      conflict_reason TEXT,
      history TEXT NOT NULL
    );
    CREATE INDEX entries_status ON entries (status);
    CREATE TABLE invites (
      id TEXT PRIMARY KEY NOT NULL,
      operation_id TEXT NOT NULL,
      name TEXT NOT NULL,
      contact TEXT NOT NULL,
      role TEXT NOT NULL,
      share_pct REAL,
      created_at TEXT NOT NULL,
      created_by TEXT NOT NULL,
      context TEXT
    );
    CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  `);
  await db.execAsync(OUTBOX);
  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

const OUTBOX = `CREATE TABLE IF NOT EXISTS cloud_outbox (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL,
  error TEXT
);`;

/** Apaga tudo deste aparelho, inclusive a conta: volta para a tela de boas-vindas. */
export async function wipeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(TABLES.map((t) => `DELETE FROM ${t};`).join('\n'));
  await db.execAsync('DELETE FROM cloud_outbox;');
}
