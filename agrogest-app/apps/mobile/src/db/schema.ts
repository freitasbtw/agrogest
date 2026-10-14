import type { SQLiteDatabase } from 'expo-sqlite';

import { seedDatabase } from './seed';

const SCHEMA_VERSION = 1;

export async function migrate(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if ((row?.user_version ?? 0) >= SCHEMA_VERSION) return;

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS operations (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS memberships (
      operation_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL,
      share_pct REAL,
      PRIMARY KEY (operation_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS farms (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      operation_id TEXT NOT NULL,
      pasture_rent_cents INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS lots (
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
      freight_cents INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS entries (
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
    CREATE INDEX IF NOT EXISTS entries_status ON entries (status);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  `);
  await seedDatabase(db);
  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

export async function resetDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    DELETE FROM users; DELETE FROM operations; DELETE FROM memberships; DELETE FROM farms;
    DELETE FROM lots; DELETE FROM entries; DELETE FROM settings;
  `);
  await seedDatabase(db);
}
