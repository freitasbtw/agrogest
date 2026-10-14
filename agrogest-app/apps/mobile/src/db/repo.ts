import type { SQLiteDatabase } from 'expo-sqlite';

import type { Entry, Farm, Lot, Membership, Operation, User } from '@/domain/types';

export interface Snapshot {
  users: User[];
  operations: Operation[];
  memberships: Membership[];
  farms: Farm[];
  lots: Lot[];
  entries: Entry[];
  settings: Record<string, string>;
}

interface EntryRow {
  id: string;
  kind: string;
  status: string;
  operation_id: string;
  farm_id: string;
  author_id: string;
  title: string;
  amount_cents: number | null;
  occurred_at: string;
  created_at: string;
  payload: string;
  decided_by: string | null;
  decided_at: string | null;
  decision_note: string | null;
  pending_decision: string | null;
  pending_decision_by: string | null;
  pending_decision_note: string | null;
  conflict_reason: string | null;
  history: string;
}

function rowToEntry(row: EntryRow): Entry {
  return {
    id: row.id,
    kind: row.kind,
    status: row.status,
    operationId: row.operation_id,
    farmId: row.farm_id,
    authorId: row.author_id,
    title: row.title,
    amountCents: row.amount_cents,
    occurredAt: row.occurred_at,
    createdAt: row.created_at,
    payload: JSON.parse(row.payload),
    decidedBy: row.decided_by,
    decidedAt: row.decided_at,
    decisionNote: row.decision_note,
    pendingDecision: row.pending_decision,
    pendingDecisionBy: row.pending_decision_by,
    pendingDecisionNote: row.pending_decision_note,
    conflictReason: row.conflict_reason,
    history: JSON.parse(row.history),
  } as Entry;
}

export async function loadSnapshot(db: SQLiteDatabase): Promise<Snapshot> {
  const users = await db.getAllAsync<User>('SELECT id, name FROM users ORDER BY name');
  const operations = await db.getAllAsync<Operation>('SELECT id, name FROM operations ORDER BY name');
  const memberships = await db.getAllAsync<Membership>(
    'SELECT operation_id AS operationId, user_id AS userId, role, share_pct AS sharePct FROM memberships',
  );
  const farms = await db.getAllAsync<Farm>(
    'SELECT id, name, operation_id AS operationId, pasture_rent_cents AS pastureRentCents FROM farms ORDER BY name',
  );
  const lots = await db.getAllAsync<Lot>(
    `SELECT id, code, operation_id AS operationId, farm_id AS farmId, management_group AS managementGroup,
       supplier, category, purchased_at AS purchasedAt, heads_purchased AS headsPurchased,
       entry_weight_kg AS entryWeightKg, purchase_cents AS purchaseCents,
       commission_cents AS commissionCents, freight_cents AS freightCents
     FROM lots ORDER BY code`,
  );
  const entryRows = await db.getAllAsync<EntryRow>('SELECT * FROM entries ORDER BY created_at DESC');
  const settingRows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  return {
    users,
    operations,
    memberships,
    farms,
    lots,
    entries: entryRows.map(rowToEntry),
    settings: Object.fromEntries(settingRows.map((r) => [r.key, r.value])),
  };
}

export async function saveEntry(db: SQLiteDatabase, e: Entry): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO entries (id, kind, status, operation_id, farm_id, author_id, title, amount_cents,
       occurred_at, created_at, payload, decided_by, decided_at, decision_note, pending_decision,
       pending_decision_by, pending_decision_note, conflict_reason, history)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      e.id,
      e.kind,
      e.status,
      e.operationId,
      e.farmId,
      e.authorId,
      e.title,
      e.amountCents,
      e.occurredAt,
      e.createdAt,
      JSON.stringify(e.payload),
      e.decidedBy,
      e.decidedAt,
      e.decisionNote,
      e.pendingDecision,
      e.pendingDecisionBy,
      e.pendingDecisionNote,
      e.conflictReason,
      JSON.stringify(e.history),
    ],
  );
}

export async function deleteEntry(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM entries WHERE id = ?', [id]);
}

export async function setSetting(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
}
