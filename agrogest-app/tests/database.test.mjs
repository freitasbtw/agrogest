import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../apps/mobile/src/db/schema.ts';
import { insertLot, loadSnapshot, saveFarm, setFarmBoundary, setLotLocation } from '../apps/mobile/src/db/repo.ts';

// Real PostgreSQL execution in WASM. The Auth schema is a fixture, so these
// tests prove SQL authorization/invariants, not hosted GoTrue or network races.
let pg;
const alice = randomUUID(), bob = randomUUID(), employee = randomUUID(), outsider = randomUUID();
const farm = randomUUID(), operation = randomUUID(), lot = randomUUID();
const farmPayload = { id: farm, operationId: operation, name: 'Fazenda teste', city: null, pastureRentCents: 300 };

before(async () => {
  pg = await PGlite.create();
  await pg.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated, anon;
    grant execute on function auth.uid() to authenticated, anon;
  `);
  for (const [id, name] of [[alice, 'Alice'], [bob, 'Bob'], [employee, 'Campo'], [outsider, 'Outra pessoa']]) {
    await pg.query('insert into auth.users values($1,$2,now(),$3)', [id, `${id}@example.invalid`, JSON.stringify({ name })]);
  }
  const migrations = new URL('../supabase/migrations/', import.meta.url);
  for (const file of (await readdir(migrations)).filter(name => name.endsWith('.sql')).sort()) {
    await pg.exec(await readFile(new URL(file, migrations), 'utf8'));
  }
});
after(async () => { await pg?.close(); });

function sqliteAdapter(db) {
  return {
    getFirstAsync: async (sql) => db.prepare(sql).get(),
    getAllAsync: async (sql) => db.prepare(sql).all(),
    runAsync: async (sql, params) => db.prepare(sql).run(...params),
    execAsync: async (sql) => db.exec(sql),
    withTransactionAsync: async (work) => {
      db.exec('BEGIN');
      try { await work(); db.exec('COMMIT'); } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
  };
}

test('SQLite upgrade preserves existing v2 lots and creates the durable outbox', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec("create table settings(key text primary key,value text); insert into settings values('sentinel','keep'); create table farms(id text primary key); create table lots(id text primary key); insert into lots values('existing'); pragma user_version=2;");
  await migrate(sqliteAdapter(db));
  assert.equal(db.prepare("select value from settings where key='sentinel'").get().value, 'keep');
  assert.equal(db.prepare('pragma user_version').get().user_version, 5);
  assert.equal(db.prepare('select count(*) as n from cloud_outbox').get().n, 0);
  assert.deepEqual({ ...db.prepare('select * from lots').get() }, { id: 'existing', gta_numbers: '[]', invoice_numbers: '[]', location: null });
  await migrate(sqliteAdapter(db)); // Reopening a migrated database is safe.
  db.close();
});

test('SQLite v3 upgrade preserves pending commands and document numbers round-trip', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec("create table farms(id text primary key); create table lots(id text primary key); insert into lots values('existing'); create table cloud_outbox(id text,payload text); insert into cloud_outbox values('pending','keep'); pragma user_version=3;");
  await migrate(sqliteAdapter(db));
  assert.equal(db.prepare('select payload from cloud_outbox').get().payload, 'keep');
  assert.equal(db.prepare('select gta_numbers from lots').get().gta_numbers, '[]');
  db.close();

  const fresh = new DatabaseSync(':memory:');
  const adapter = sqliteAdapter(fresh);
  await migrate(adapter);
  const base = { id: 'documents', code: '001', operationId: 'operation', farmId: 'farm', managementGroup: 'Pasto', supplier: '', category: 'Bois', purchasedAt: '2026-10-18', headsPurchased: 10, entryWeightKg: 300, purchaseCents: 100, commissionCents: 0, freightCents: 0 };
  await insertLot(adapter, { ...base, gtaNumbers: ['000123/SP', '000124/SP'], invoiceNumbers: ['000045', '000046/2'] });
  await insertLot(adapter, { ...base, id: 'without-documents', code: '002' });
  const { lots } = await loadSnapshot(adapter);
  assert.deepEqual(lots[0].gtaNumbers, ['000123/SP', '000124/SP']);
  assert.deepEqual(lots[0].invoiceNumbers, ['000045', '000046/2']);
  assert.deepEqual(lots[1].gtaNumbers, []);
  assert.deepEqual(lots[1].invoiceNumbers, []);
  fresh.close();
});

test('SQLite v4 upgrade adds the farm boundary and lot location', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec("create table farms(id text primary key, name text, operation_id text, pasture_rent_cents integer, city text); insert into farms values('f','Fazenda','op',0,null); create table lots(id text primary key, gta_numbers text, invoice_numbers text); insert into lots values('l','[]','[]'); create table cloud_outbox(id text,payload text); insert into cloud_outbox values('pending','keep'); pragma user_version=4;");
  const adapter = sqliteAdapter(db);
  await migrate(adapter);
  assert.equal(db.prepare('pragma user_version').get().user_version, 5);
  assert.equal(db.prepare('select payload from cloud_outbox').get().payload, 'keep');
  const ring = [[-54.6, -20.45], [-54.59, -20.45], [-54.59, -20.44], [-54.6, -20.45]];
  await setFarmBoundary(adapter, 'f', ring);
  await setLotLocation(adapter, 'l', [-54.595, -20.447]);
  assert.deepEqual(JSON.parse(db.prepare('select boundary from farms').get().boundary), ring);
  assert.deepEqual(JSON.parse(db.prepare('select location from lots').get().location), [-54.595, -20.447]);
  await saveFarm(adapter, { id: 'f', name: 'Renomeada', operationId: 'op', pastureRentCents: 0, city: null, boundary: ring });
  assert.deepEqual(JSON.parse(db.prepare('select boundary from farms').get().boundary), ring);
  db.close();
});

async function asUser(user, query, params = []) {
  return pg.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [user ?? '']);
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    return tx.query(query, params);
  });
}
async function command(user, kind, payload, id = randomUUID()) {
  const result = await asUser(user, 'select public.agrogest_command($1,$2,$3) as result', [id, kind, JSON.stringify(payload)]);
  return result.rows[0].result;
}
async function workspace(user) {
  return (await asUser(user, 'select public.agrogest_workspace() as result')).rows[0].result;
}
async function invite(user, role) {
  const id = randomUUID();
  await command(alice, 'invite', { id, operationId: operation, name: 'Convidado', contact: `${user}@example.invalid`, role, sharePct: null });
  await command(user, 'accept_invite', { id });
}
function entryPayload(kind, payload, amountCents = null, id = randomUUID()) {
  return { id, operationId: operation, farmId: farm, submit: true, expectedVersion: null,
    entry: { kind, payload, amountCents, occurredAt: '2026-10-18', title: 'Registro de teste', authorId: outsider, status: 'aprovado' } };
}

test('AgroGest command API: isolation, replay, approvals and balances', async (t) => {
  await t.test('anonymous callers cannot read or write', async () => {
    await assert.rejects(workspace(null), /permission denied/);
    await assert.rejects(command(null, 'create_farm', farmPayload), /permission denied/);
  });
  await t.test('farm creation is atomic and idempotent', async () => {
    const id = randomUUID();
    await command(alice, 'create_farm', farmPayload, id);
    await command(alice, 'create_farm', farmPayload, id);
    assert.equal((await workspace(alice)).farms.length, 1);
    await assert.rejects(command(alice, 'create_farm', { ...farmPayload, name: 'Outro nome' }, id), /reutilizado/);
    assert.equal((await workspace(bob)).farms.length, 0);
    await assert.rejects(command(bob, 'update_farm', farmPayload), /Sem acesso/);
  });
  await t.test('lot scope and integer cents are validated', async () => {
    const data = { id: lot, operationId: operation, farmId: farm, code: '001', managementGroup: 'Pasto', supplier: 'Origem',
      category: 'Bois', purchasedAt: '2026-10-01', headsPurchased: 10, entryWeightKg: 300,
      purchaseCents: 100000, commissionCents: 100, freightCents: 100 };
    await assert.rejects(command(alice, 'create_lot', { ...data, purchaseCents: 1.5 }), /centavos/);
    await assert.rejects(command(alice, 'create_lot', { ...data, farmId: randomUUID() }), /fora da operação/);
    await command(alice, 'create_lot', data);
    const documents = { ...data, id: randomUUID(), code: '002', gtaNumbers: ['000123/SP', '000124/SP'], invoiceNumbers: ['000045', '000046/2'] };
    await command(alice, 'create_lot', documents);
    const saved = (await workspace(alice)).lots.find(item => item.id === documents.id);
    assert.deepEqual(saved.gtaNumbers, documents.gtaNumbers);
    assert.deepEqual(saved.invoiceNumbers, documents.invoiceNumbers);
    for (const invalid of [{ gtaNumbers: '123' }, { invoiceNumbers: [123] }, { gtaNumbers: [''] }, { invoiceNumbers: Array(101).fill('1') }]) {
      await assert.rejects(command(alice, 'create_lot', { ...data, id: randomUUID(), code: 'invalid', ...invalid }), /lots_(gta|invoice)_numbers_valid/);
    }
  });
  await t.test('solo operational entries are confirmed only by the server', async () => {
    const payload = entryPayload('pesagem', { lotId: lot, method: 'medido', avgWeightKg: 310, headsWeighed: 10, notes: '' });
    const entry = await command(alice, 'save_entry', payload);
    assert.equal(entry.authorId, alice);
    assert.equal(entry.decidedBy, 'sistema');
    assert.equal(entry.status, 'aprovado');
    assert.equal(entry.version, 1);
  });
  await t.test('an invitation can only be accepted by its verified email owner', async () => {
    const id = randomUUID();
    await command(alice, 'invite', { id, operationId: operation, name: 'Bob', contact: `${bob}@example.invalid`, role: 'socio', sharePct: null });
    await assert.rejects(command(outsider, 'accept_invite', { id }), /indisponível/);
    assert.equal((await workspace(bob)).invites.length, 1);
    await command(bob, 'accept_invite', { id });
    assert.equal((await workspace(bob)).farms[0].id, farm);
    await invite(employee, 'funcionario');
  });
  await t.test('employees cannot extract purchase costs or become partners', async () => {
    const data = await workspace(employee);
    assert.equal(data.lots[0].purchaseCents, 0);
    assert.equal(data.farms[0].pastureRentCents, 0);
    await assert.rejects(asUser(employee, 'select * from private.lots'), /permission denied/);
    await assert.rejects(command(employee, 'invite', { id: randomUUID(), operationId: operation }), /exige um sócio/);
    await assert.rejects(asUser(employee, "update private.memberships set role='socio'"), /permission denied/);
  });
  await t.test('installments and allocations must close exactly, another partner approves', async () => {
    const data = entryPayload('despesa', { category: 'Insumos', description: 'Custo', supplier: '', document: '',
      installments: [{ dueDate: '2026-11-18', cents: 101 }], criterion: 'cabeca', allocations: [{ lotId: lot, cents: 101, basis: 10 }] }, 101);
    await assert.rejects(command(alice, 'save_entry', { ...data, entry: { ...data.entry, amountCents: 100 } }), /parcelas/);
    const entry = await command(alice, 'save_entry', data);
    assert.equal(entry.status, 'aguardando_aprovacao');
    assert.equal((await workspace(employee)).entries.some((e) => e.id === data.id), false);
    const decision = { id: data.id, operationId: operation, expectedVersion: 1, decision: 'aprovar', note: 'Conferido' };
    await assert.rejects(command(alice, 'decide_entry', decision), /outra pessoa/);
    await assert.rejects(command(employee, 'decide_entry', decision), /outra pessoa/);
    await assert.rejects(command(bob, 'decide_entry', { ...decision, expectedVersion: 0 }), /mudou/);
    const id = randomUUID();
    const approved = await command(bob, 'decide_entry', decision, id);
    assert.equal(approved.status, 'aprovado');
    assert.equal(approved.decidedBy, bob);
    assert.equal((await command(bob, 'decide_entry', decision, id)).version, 2);
    await assert.rejects(command(alice, 'save_entry', { ...data, expectedVersion: 2 }), /já foi enviado/);
  });
  await t.test('two deliveries cannot reserve more heads than available', async () => {
    const first = entryPayload('mortalidade', { lotId: lot, heads: 8, cause: 'Teste', notes: '' });
    const second = entryPayload('mortalidade', { lotId: lot, heads: 8, cause: 'Teste', notes: '' });
    assert.equal((await command(alice, 'save_entry', first)).status, 'aguardando_aprovacao');
    assert.equal((await command(bob, 'save_entry', second)).status, 'conflito');
    const approved = await command(bob, 'decide_entry', { id: first.id, operationId: operation, expectedVersion: 1, decision: 'aprovar', note: '' });
    assert.equal(approved.status, 'aprovado');
    await assert.rejects(command(alice, 'discard_entry', { id: first.id, operationId: operation }), /rascunho/);
  });
  await t.test('employees receive sale quantities for accurate herd balances without financial data', async () => {
    const data = entryPayload('venda', { lotId: lot, heads: 1, carcassKg: 150, buyer: 'Comprador', pricePerArrobaCents: 30000, deductionsCents: 100 }, 300000);
    const sale = await command(alice, 'save_entry', data);
    assert.equal(sale.status, 'aguardando_aprovacao');
    await command(bob, 'decide_entry', { id: data.id, operationId: operation, expectedVersion: 1, decision: 'aprovar', note: 'Valor 300000' });
    const redacted = (await workspace(employee)).entries.find((entry) => entry.id === data.id);
    assert.equal(redacted.payload.heads, 1);
    assert.equal(redacted.payload.pricePerArrobaCents, 0);
    assert.equal(redacted.amountCents, 0);
    assert.equal(redacted.history.some((item) => item.note), false);
    await assert.rejects(command(alice, 'save_entry', { ...entryPayload('venda', data.entry.payload, 1) }), /peso e preço/);
  });
  await t.test('partners edit lot root data without breaking balances or history', async () => {
    const previous = (await workspace(alice)).lots.find((item) => item.id === lot);
    const edit = { ...previous, previous, code: '001A', supplier: 'Novo fornecedor', headsPurchased: 12, purchasedAt: '2026-09-30',
      purchaseCents: 120000, gtaNumbers: ['000999/MS'], invoiceNumbers: [] };
    await assert.rejects(command(employee, 'update_lot', edit), /exige um sócio/);
    await assert.rejects(command(alice, 'update_lot', { ...edit, previous: { ...previous, supplier: 'Outro' } }), /mudou em outro aparelho/);
    // 8 deaths and 1 sale are already approved for this lot.
    await assert.rejects(command(alice, 'update_lot', { ...edit, headsPurchased: 8 }), /9 cabeças/);
    await assert.rejects(command(alice, 'update_lot', { ...edit, purchasedAt: '2026-10-19' }), /primeiro lançamento/);
    await assert.rejects(command(alice, 'update_lot', { ...edit, code: '002' }), /lots_operation_code_idx/);
    await assert.rejects(command(alice, 'update_lot', { ...edit, gtaNumbers: [''] }), /lots_gta_numbers_valid/);
    await assert.rejects(command(alice, 'update_lot', { ...edit, operationId: randomUUID() }), /Sem acesso/);
    const id = randomUUID();
    const saved = await command(alice, 'update_lot', edit, id);
    assert.equal(saved.code, '001A');
    assert.equal(saved.farmId, farm);
    assert.equal(saved.previous, undefined);
    assert.deepEqual(await command(alice, 'update_lot', edit, id), saved);
    const partner = (await workspace(alice)).lots.find((item) => item.id === lot);
    assert.deepEqual({ heads: partner.headsPurchased, gta: partner.gtaNumbers, cents: partner.purchaseCents }, { heads: 12, gta: ['000999/MS'], cents: 120000 });
    assert.equal((await workspace(employee)).lots.find((item) => item.id === lot).purchaseCents, 0);
    await assert.rejects(command(alice, 'update_lot', edit), /mudou em outro aparelho/);
  });
  await t.test('farm boundary and lot pins: roles, validation, conflicts and projection', async () => {
    const ring = [[-54.6, -20.45], [-54.59, -20.45], [-54.59, -20.44], [-54.6, -20.44], [-54.6, -20.45]];
    const draw = { id: farm, operationId: operation, boundary: ring, previous: null };
    await assert.rejects(command(employee, 'update_farm_boundary', draw), /exige um sócio/);
    await assert.rejects(command(alice, 'update_farm_boundary', { ...draw, boundary: ring.slice(0, 3) }), /Área inválida/);
    await assert.rejects(command(alice, 'update_farm_boundary', { ...draw, boundary: [...ring.slice(0, 4), [0, 0]] }), /Área inválida/);
    await assert.rejects(command(alice, 'update_farm_boundary', { ...draw, boundary: ring.map(([x]) => [x, 95]) }), /Área inválida/);
    await assert.rejects(command(alice, 'update_farm_boundary', { id: farm, operationId: operation, boundary: ring }), /Área inválida/);
    const id = randomUUID();
    await command(alice, 'update_farm_boundary', draw, id);
    assert.deepEqual(await command(alice, 'update_farm_boundary', draw, id), { id: farm, boundary: ring });
    await assert.rejects(command(alice, 'update_farm_boundary', draw), /mudou em outro aparelho/);
    assert.deepEqual((await workspace(employee)).farms[0].boundary, ring);
    assert.equal((await workspace(employee)).farms[0].pastureRentCents, 0);

    const pin = { id: lot, operationId: operation, location: [-54.595, -20.447] };
    await assert.rejects(command(alice, 'place_lot', { ...pin, location: [200, 0] }), /Posição inválida/);
    await assert.rejects(command(alice, 'place_lot', { id: lot, operationId: operation }), /Posição inválida/);
    await assert.rejects(command(outsider, 'place_lot', pin), /Sem acesso/);
    await command(employee, 'place_lot', pin);
    assert.deepEqual((await workspace(alice)).lots.find((item) => item.id === lot).location, pin.location);
    // Editing the lot keeps its pin; removing the pin keeps the lot.
    const current = (await workspace(alice)).lots.find((item) => item.id === lot);
    await command(alice, 'update_lot', { ...current, previous: current, supplier: 'Com pino' });
    assert.deepEqual((await workspace(alice)).lots.find((item) => item.id === lot).location, pin.location);
    await command(alice, 'place_lot', { ...pin, location: null });
    assert.equal((await workspace(alice)).lots.find((item) => item.id === lot).location, undefined);
    await command(alice, 'update_farm_boundary', { ...draw, boundary: null, previous: ring });
    assert.equal((await workspace(alice)).farms[0].boundary, null);
  });
  await t.test('unrelated accounts still have no access after sharing and approvals', async () => {
    const data = await workspace(outsider);
    assert.equal(data.operations.length, 0);
    assert.equal(data.entries.length, 0);
    assert.equal(data.lots.length, 0);
  });
  await t.test('a revoked partner immediately loses server reads and commands', async () => {
    await pg.query('delete from private.memberships where operation_id=$1 and user_id=$2', [operation, bob]);
    assert.equal((await workspace(bob)).farms.length, 0);
    await assert.rejects(command(bob, 'create_lot', { id: randomUUID(), operationId: operation, farmId: farm }), /Sem acesso/);
  });
});
