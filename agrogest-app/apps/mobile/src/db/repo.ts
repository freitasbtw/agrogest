import type { SQLiteDatabase } from 'expo-sqlite';

import type { ActivityItem } from '@/domain/activity';
import type { Entry, Farm, Invite, Lot, Membership, Operation, Pasture, User } from '@/domain/types';

export interface Snapshot {
  users: User[];
  operations: Operation[];
  memberships: Membership[];
  farms: Farm[];
  pastures: Pasture[];
  lots: Lot[];
  entries: Entry[];
  invites: Invite[];
  /** Atividade vinda do servidor (vazia no protótipo local). */
  activity: ActivityItem[];
  settings: Record<string, string>;
}

/** Caller holds the cloud write transaction. Settings and the durable queue survive. */
export async function replaceCloudSnapshot(
  db: SQLiteDatabase,
  snapshot: Omit<Snapshot, 'settings' | 'pastures' | 'activity'> & { pastures?: Pasture[]; activity?: ActivityItem[] },
): Promise<void> {
  for (const table of ['activity', 'entries', 'invites', 'lots', 'pastures', 'farms', 'memberships', 'operations', 'users']) {
    await db.execAsync(`DELETE FROM ${table}`);
  }
  for (const user of snapshot.users) await insertUser(db, user);
  for (const operation of snapshot.operations) await insertOperation(db, operation);
  for (const membership of snapshot.memberships) await insertMembership(db, membership);
  for (const farm of snapshot.farms) await saveFarm(db, farm);
  for (const pasture of snapshot.pastures ?? []) await savePasture(db, pasture);
  for (const lot of snapshot.lots) await insertLot(db, lot);
  for (const entry of snapshot.entries) {
    await saveEntry(db, entry);
    if (entry.version) await setSetting(db, `entryVersion:${entry.id}`, String(entry.version));
  }
  for (const invite of snapshot.invites) await insertInvite(db, invite);
  for (const item of snapshot.activity ?? []) await saveActivity(db, item);
}

export async function saveActivity(db: SQLiteDatabase, a: ActivityItem): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO activity (id, operation_id, farm_id, actor_id, actor_name, kind, at, subject) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [a.id, a.operationId, a.farmId, a.actorId, a.actorName, a.kind, a.at, JSON.stringify(a.subject ?? {})],
  );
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
  const users = await db.getAllAsync<User>('SELECT id, name, email FROM users ORDER BY name');
  const operations = await db.getAllAsync<Operation>('SELECT id, name FROM operations ORDER BY name');
  const memberships = await db.getAllAsync<Membership>(
    'SELECT operation_id AS operationId, user_id AS userId, role, share_pct AS sharePct FROM memberships',
  );
  const farms = await db.getAllAsync<Omit<Farm, 'boundary'> & { boundary: string | null }>(
    'SELECT id, name, operation_id AS operationId, pasture_rent_cents AS pastureRentCents, city, boundary FROM farms ORDER BY name',
  );
  const pastures = await db.getAllAsync<Omit<Pasture, 'active' | 'legacy' | 'boundary'> & { active: number; legacy: number; boundary: string | null }>(
    `SELECT id, operation_id AS operationId, farm_id AS farmId, name, area_ha AS areaHa, forage, notes, active, legacy,
       created_at AS createdAt, boundary
     FROM pastures ORDER BY name`,
  );
  const lots = await db.getAllAsync<
    Omit<Lot, 'gtaNumbers' | 'invoiceNumbers' | 'location' | 'transfer'> & { gtaNumbers: string; invoiceNumbers: string; location: string | null; transfer: string }
  >(
    `SELECT id, code, operation_id AS operationId, farm_id AS farmId, management_group AS managementGroup,
       supplier, category, purchased_at AS purchasedAt, heads_purchased AS headsPurchased,
       entry_weight_kg AS entryWeightKg, purchase_cents AS purchaseCents,
       commission_cents AS commissionCents, freight_cents AS freightCents,
       gta_numbers AS gtaNumbers, invoice_numbers AS invoiceNumbers, location, transfer, pasture_id AS pastureId
     FROM lots ORDER BY code`,
  );
  const entryRows = await db.getAllAsync<EntryRow>('SELECT * FROM entries ORDER BY created_at DESC');
  const invites = await db.getAllAsync<Omit<Invite, 'context'> & { context: string | null }>(
    `SELECT id, operation_id AS operationId, name, contact, role, share_pct AS sharePct, created_at AS createdAt,
       created_by AS createdBy, context
     FROM invites ORDER BY created_at`,
  );
  const activity = await db.getAllAsync<Omit<ActivityItem, 'subject'> & { subject: string }>(
    `SELECT id, operation_id AS operationId, farm_id AS farmId, actor_id AS actorId, actor_name AS actorName, kind, at, subject
     FROM activity ORDER BY at DESC`,
  );
  const settingRows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  return {
    users,
    operations,
    memberships,
    farms: farms.map((farm) => ({ ...farm, boundary: farm.boundary ? JSON.parse(farm.boundary) : null })),
    pastures: pastures.map((p) => ({ ...p, active: p.active === 1, legacy: p.legacy === 1, boundary: p.boundary ? JSON.parse(p.boundary) : null })),
    lots: lots.map((lot) => ({
      ...lot,
      gtaNumbers: JSON.parse(lot.gtaNumbers),
      invoiceNumbers: JSON.parse(lot.invoiceNumbers),
      location: lot.location ? JSON.parse(lot.location) : null,
      transfer: JSON.parse(lot.transfer || '{}'),
    })),
    entries: entryRows.map(rowToEntry),
    invites: invites.map((i) => ({ ...i, context: i.context ? JSON.parse(i.context) : undefined })),
    activity: activity.map((a) => ({ ...a, subject: JSON.parse(a.subject || '{}') })),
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

export async function deleteSetting(db: SQLiteDatabase, key: string): Promise<void> {
  await db.runAsync('DELETE FROM settings WHERE key = ?', [key]);
}

export async function insertUser(db: SQLiteDatabase, u: User): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO users (id, name, email) VALUES (?, ?, ?)', [u.id, u.name, u.email]);
}

export async function insertOperation(db: SQLiteDatabase, o: Operation): Promise<void> {
  await db.runAsync('INSERT INTO operations (id, name) VALUES (?, ?)', [o.id, o.name]);
}

export async function insertMembership(db: SQLiteDatabase, m: Membership): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO memberships (operation_id, user_id, role, share_pct) VALUES (?, ?, ?, ?)', [
    m.operationId,
    m.userId,
    m.role,
    m.sharePct,
  ]);
}

export async function saveFarm(db: SQLiteDatabase, f: Farm): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO farms (id, name, operation_id, pasture_rent_cents, city, boundary) VALUES (?, ?, ?, ?, ?, ?)',
    [f.id, f.name, f.operationId, f.pastureRentCents, f.city, f.boundary ? JSON.stringify(f.boundary) : null],
  );
}

export async function setFarmBoundary(db: SQLiteDatabase, farmId: string, boundary: Farm['boundary']): Promise<void> {
  await db.runAsync('UPDATE farms SET boundary = ? WHERE id = ?', [boundary ? JSON.stringify(boundary) : null, farmId]);
}

export async function setLotLocation(db: SQLiteDatabase, lotId: string, location: Lot['location']): Promise<void> {
  await db.runAsync('UPDATE lots SET location = ? WHERE id = ?', [location ? JSON.stringify(location) : null, lotId]);
}

/** Cadastro e edição de pasto. Não há exclusão: pastos com histórico só são inativados. */
export async function savePasture(db: SQLiteDatabase, p: Pasture): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO pastures (id, operation_id, farm_id, name, area_ha, forage, notes, active, legacy, created_at, boundary)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [p.id, p.operationId, p.farmId, p.name, p.areaHa, p.forage, p.notes, p.active ? 1 : 0, p.legacy ? 1 : 0, p.createdAt,
      p.boundary ? JSON.stringify(p.boundary) : null],
  );
}

/** Só para pasto nunca usado (ver `pastureInUse`). */
export async function deletePasture(db: SQLiteDatabase, pastureId: string): Promise<void> {
  await db.runAsync('DELETE FROM pastures WHERE id = ?', [pastureId]);
}

export async function setPastureBoundary(db: SQLiteDatabase, pastureId: string, boundary: Pasture['boundary']): Promise<void> {
  await db.runAsync('UPDATE pastures SET boundary = ? WHERE id = ?', [boundary ? JSON.stringify(boundary) : null, pastureId]);
}

export async function insertLot(db: SQLiteDatabase, l: Lot): Promise<void> {
  await db.runAsync(
    `INSERT INTO lots (id, code, operation_id, farm_id, management_group, supplier, category, purchased_at,
       heads_purchased, entry_weight_kg, purchase_cents, commission_cents, freight_cents, gta_numbers, invoice_numbers, location, transfer, pasture_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      l.id,
      l.code,
      l.operationId,
      l.farmId,
      l.managementGroup,
      l.supplier,
      l.category,
      l.purchasedAt,
      l.headsPurchased,
      l.entryWeightKg,
      l.purchaseCents,
      l.commissionCents,
      l.freightCents,
      JSON.stringify(l.gtaNumbers ?? []),
      JSON.stringify(l.invoiceNumbers ?? []),
      l.location ? JSON.stringify(l.location) : null,
      JSON.stringify(l.transfer ?? {}),
      l.pastureId ?? null,
    ],
  );
}

/** Corrige os dados de raiz do lote. Fazenda e operação não mudam: os lançamentos dependem delas. */
export async function updateLot(db: SQLiteDatabase, l: Lot): Promise<void> {
  await db.runAsync(
    `UPDATE lots SET code = ?, management_group = ?, pasture_id = ?, supplier = ?, category = ?, purchased_at = ?, heads_purchased = ?,
       entry_weight_kg = ?, purchase_cents = ?, commission_cents = ?, freight_cents = ?, gta_numbers = ?, invoice_numbers = ?
     WHERE id = ?`,
    [
      l.code,
      l.managementGroup,
      l.pastureId ?? null,
      l.supplier,
      l.category,
      l.purchasedAt,
      l.headsPurchased,
      l.entryWeightKg,
      l.purchaseCents,
      l.commissionCents,
      l.freightCents,
      JSON.stringify(l.gtaNumbers ?? []),
      JSON.stringify(l.invoiceNumbers ?? []),
      l.id,
    ],
  );
}

export async function insertInvite(db: SQLiteDatabase, i: Invite): Promise<void> {
  await db.runAsync(
    `INSERT INTO invites (id, operation_id, name, contact, role, share_pct, created_at, created_by, context)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [i.id, i.operationId, i.name, i.contact, i.role, i.sharePct, i.createdAt, i.createdBy, i.context ? JSON.stringify(i.context) : null],
  );
}

export async function deleteInvite(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM invites WHERE id = ?', [id]);
}

/** Server-confirmed movement metadata; no purchase/history rows are overwritten. */
export async function setLotTransfer(db: SQLiteDatabase, id: string, transfer: Lot['transfer']): Promise<void> {
  await db.runAsync('UPDATE lots SET transfer = ?, location = NULL WHERE id = ?', [JSON.stringify(transfer ?? {}), id]);
}
