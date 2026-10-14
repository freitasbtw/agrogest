import { randomUUID } from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { ReduceMotionContext } from '@/components/ui/motion';
import * as repo from '@/db/repo';
import { wipeDatabase } from '@/db/schema';
import * as sample from '@/db/seed';
import { approvalBlockReason, eligibleApprovers, requiresApproval } from '@/domain/approval';
import { nowISO, todayISO } from '@/domain/dates';
import { summarizeLot, type LotSummary } from '@/domain/lot-metrics';
import type {
  Decision,
  Entry,
  EntryContent,
  Farm,
  Invite,
  Lot,
  MemberRole,
  Mode,
  Operation,
  User,
} from '@/domain/types';
import {
  decide as decideEntry,
  receive,
  submittedStatus,
  SYSTEM_USER,
  syncAll,
  type WorkflowContext,
} from '@/domain/workflow';
import { SAMPLE_EXTRACTION } from '@/services/nf-extraction';
import { usePalette } from '@/theme';

export type EntryInput = EntryContent & {
  operationId: string;
  farmId: string;
  title: string;
  amountCents: number | null;
  occurredAt: string;
};

export type FarmInput = Pick<Farm, 'name' | 'city' | 'pastureRentCents'>;
export type LotInput = Omit<Lot, 'id' | 'operationId'>;
export type InviteInput = Pick<Invite, 'operationId' | 'name' | 'contact' | 'role' | 'sharePct'>;

type EntryRef = Pick<Entry, 'authorId' | 'operationId' | 'kind'>;

export interface Person {
  user: User;
  role: MemberRole;
  sharePct: number | null;
}

/** Tela breve exibida ao trocar de fazenda, visão geral, pessoa ou conjunto de dados. */
export interface ContextTransition {
  id: number;
  kind: 'farm' | 'overview' | 'user' | 'data';
  eyebrow: string;
  title: string;
  subtitle: string;
}

const MASCULINE_PLACES = ['sítio', 'sitio', 'rancho', 'haras', 'retiro'];

function enteringPhrase(place: string): string {
  return MASCULINE_PLACES.includes(place.split(' ')[0].toLowerCase()) ? 'Entrando no' : 'Entrando na';
}

/** "gabriel.freitas" → "Gabriel Freitas": nome provisório quando a pessoa só informa o e-mail. */
function nameFromEmail(email: string): string {
  return email
    .split('@')[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function firstName(name: string): string {
  return name.trim().split(' ')[0] ?? '';
}

const SIGNED_OUT: User = { id: '', name: '', email: null };

interface AppContextValue {
  signedIn: boolean;
  /** Conta logada neste aparelho. */
  account: User | null;
  today: string;
  /** Pessoa em uso: a conta, ou outra pessoa simulada em "Ver como". */
  user: User;
  users: User[];
  mode: Mode;
  online: boolean;
  syncing: boolean;
  lastSyncAt: string | null;
  reduceMotion: boolean;
  hasSampleData: boolean;
  /** Fazendas das operações em que o usuário tem vínculo. */
  visibleFarms: Farm[];
  /** Fazenda escolhida no seletor de contexto; null = todas. */
  contextFarm: Farm | null;
  scopedFarms: Farm[];
  /** Lotes das fazendas no contexto atual. */
  lotSummaries: LotSummary[];
  /** Lançamentos de todas as operações visíveis. */
  visibleEntries: Entry[];
  /** Convites pendentes das operações do usuário. */
  invites: Invite[];
  counts: { unsent: number; intents: number; toApprove: number; conflicts: number; drafts: number };
  /** Fazenda sugerida nos formulários ('' quando ainda não há nenhuma). */
  defaultFarmId: string;
  userName: (id: string) => string;
  farm: (id: string) => Farm | undefined;
  operation: (id: string) => Operation | undefined;
  /** Legenda da fazenda: nome da sociedade, ou quem participa quando a operação é só dela. */
  farmCaption: (farm: Farm) => string;
  lotSummary: (lotId: string) => LotSummary | undefined;
  farmLotSummaries: (farmId: string) => LotSummary[];
  nextLotCode: () => string;
  entry: (id: string) => Entry | undefined;
  roleIn: (operationId: string, userId?: string) => MemberRole | null;
  membershipsOf: (userId: string) => { operation: Operation; role: MemberRole; sharePct: number | null }[];
  peopleIn: (operationId: string) => Person[];
  canSeeFinance: (operationId: string) => boolean;
  blockReason: (entry: EntryRef) => string | null;
  approversFor: (entry: EntryRef) => User[];
  /** Há outra pessoa que precisa aprovar? Sem ninguém, o lançamento entra direto. */
  needsApproval: (entry: EntryRef) => boolean;
  transition: ContextTransition | null;

  signUp: (input: { name: string; email: string }) => Promise<void>;
  signIn: (input: { email: string }) => Promise<void>;
  signOut: () => Promise<void>;
  setMode: (mode: Mode) => Promise<void>;
  switchUser: (userId: string) => Promise<void>;
  /** Troca de fazenda (ou visão geral, com null) mostrando a transição. */
  enterFarm: (farmId: string | null) => Promise<void>;
  createFarm: (input: FarmInput) => Promise<Farm>;
  updateFarm: (farmId: string, input: FarmInput) => Promise<void>;
  createLot: (input: LotInput) => Promise<Lot>;
  invitePerson: (input: InviteInput) => Promise<Invite>;
  cancelInvite: (inviteId: string) => Promise<void>;
  /** Protótipo: simula a pessoa aceitando o convite (vira vínculo e passa a aprovar). */
  acceptInvite: (inviteId: string) => Promise<void>;
  setOnline: (online: boolean) => Promise<void>;
  setReduceMotion: (value: boolean) => Promise<void>;
  sync: () => Promise<void>;
  saveEntry: (input: EntryInput, options: { submit: boolean; existingId?: string }) => Promise<Entry>;
  decide: (entryId: string, decision: Decision, note: string) => Promise<Entry>;
  discard: (entryId: string) => Promise<void>;
  loadSampleData: () => Promise<void>;
  removeSampleData: () => Promise<void>;
  /** Apaga tudo deste aparelho, inclusive a conta. */
  wipeDevice: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp precisa estar dentro de AppStateProvider');
  return value;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function AppStateProvider({ children, onReady }: { children: ReactNode; onReady?: () => void }) {
  const db = useSQLiteContext();
  const p = usePalette();
  const [snapshot, setSnapshot] = useState<repo.Snapshot | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [transition, setTransition] = useState<ContextTransition | null>(null);
  const systemReducedMotion = useReducedMotion();

  useEffect(() => {
    repo.loadSnapshot(db).then((loaded) => {
      setSnapshot(loaded);
      onReady?.();
    });
  }, [db, onReady]);

  if (!snapshot) {
    return <View style={[styles.loading, { backgroundColor: p.background }]} />;
  }

  const reload = async () => setSnapshot(await repo.loadSnapshot(db));
  const { users, operations, memberships, farms, lots, entries, invites, settings } = snapshot;
  const today = todayISO();
  const account = users.find((u) => u.id === settings.accountId) ?? null;
  const signedIn = account !== null;
  const user = (account && users.find((u) => u.id === settings.currentUserId)) ?? account ?? SIGNED_OUT;
  const online = settings.online !== '0';

  const visibleOperationIds = new Set(memberships.filter((m) => m.userId === user.id).map((m) => m.operationId));
  const visibleFarms = farms.filter((f) => visibleOperationIds.has(f.operationId));
  // Com uma fazenda só, "visão geral" não faz sentido: o contexto é ela.
  const contextFarm =
    visibleFarms.find((f) => f.id === settings.contextFarmId) ?? (visibleFarms.length === 1 ? visibleFarms[0] : null);
  const scopedFarms = contextFarm ? [contextFarm] : visibleFarms;
  const scopedFarmIds = new Set(scopedFarms.map((f) => f.id));
  const visibleEntries = entries.filter((e) => visibleOperationIds.has(e.operationId));

  const summarize = (lotId: string) => {
    const lot = lots.find((l) => l.id === lotId);
    if (!lot) return undefined;
    const rent = farms.find((f) => f.id === lot.farmId)?.pastureRentCents ?? 0;
    return summarizeLot(lot, entries, rent, today);
  };
  const lotSummaries = lots
    .filter((l) => scopedFarmIds.has(l.farmId))
    .map((l) => summarize(l.id))
    .filter((s): s is LotSummary => s !== undefined);

  const blockReason = (e: EntryRef) => approvalBlockReason(user.id, e, memberships);
  const roleIn = (operationId: string, userId = user.id) =>
    memberships.find((m) => m.operationId === operationId && m.userId === userId)?.role ?? null;
  const peopleIn = (operationId: string): Person[] =>
    memberships
      .filter((m) => m.operationId === operationId)
      .flatMap((m) => {
        const person = users.find((u) => u.id === m.userId);
        return person ? [{ user: person, role: m.role, sharePct: m.sharePct }] : [];
      });

  const counts = {
    unsent: visibleEntries.filter((e) => e.status === 'aguardando_envio').length,
    intents: visibleEntries.filter((e) => e.pendingDecision !== null).length,
    toApprove: visibleEntries.filter(
      (e) => e.status === 'aguardando_aprovacao' && !e.pendingDecision && blockReason(e) === null,
    ).length,
    conflicts: visibleEntries.filter((e) => e.status === 'conflito').length,
    drafts: visibleEntries.filter((e) => e.authorId === user.id && e.status === 'rascunho').length,
  };

  const workflowContext = (): WorkflowContext => ({
    lots,
    farms,
    memberships,
    entries,
    today,
    now: nowISO(),
  });

  const setSetting = async (key: string, value: string) => {
    await repo.setSetting(db, key, value);
    await reload();
  };

  /** Cobre a tela, aplica a troca por baixo e libera depois de um instante (sem flash). */
  const runTransition = async (info: Omit<ContextTransition, 'id'>, change: () => Promise<void>) => {
    const calm = systemReducedMotion || settings.reduceMotion === '1';
    setTransition({ ...info, id: Date.now() });
    await wait(calm ? 0 : 240);
    try {
      await change();
      await wait(calm ? 500 : 950);
    } finally {
      setTransition(null);
    }
  };

  const enterAccount = async (target: User, info: Pick<ContextTransition, 'eyebrow' | 'subtitle'>, create: boolean) => {
    await runTransition({ kind: 'user', title: firstName(target.name), ...info }, async () => {
      if (create) await repo.insertUser(db, target);
      await repo.setSetting(db, 'accountId', target.id);
      await repo.setSetting(db, 'currentUserId', target.id);
      await reload();
    });
  };

  const runSync = async () => {
    setSyncing(true);
    await wait(1200);
    const changed = syncAll(workflowContext(), () => SAMPLE_EXTRACTION);
    for (const entry of changed) await repo.saveEntry(db, entry);
    await repo.setSetting(db, 'lastSyncAt', nowISO());
    await reload();
    setSyncing(false);
  };

  const farmOperation = (farmId: string) => {
    const farm = farms.find((f) => f.id === farmId);
    if (!farm) throw new Error('Fazenda não encontrada.');
    return farm.operationId;
  };

  const value: AppContextValue = {
    signedIn,
    account,
    today,
    user,
    users,
    mode: (settings[`mode:${user.id}`] as Mode | undefined) ?? 'essencial',
    online,
    syncing,
    lastSyncAt: settings.lastSyncAt ?? null,
    reduceMotion: settings.reduceMotion === '1',
    hasSampleData: operations.some((o) => sample.SAMPLE_OPERATION_IDS.includes(o.id)),
    visibleFarms,
    contextFarm,
    scopedFarms,
    lotSummaries,
    visibleEntries,
    invites: invites.filter((i) => visibleOperationIds.has(i.operationId)),
    counts,
    defaultFarmId: contextFarm?.id ?? visibleFarms[0]?.id ?? '',
    userName: (id) => (id === SYSTEM_USER ? 'Sistema' : (users.find((u) => u.id === id)?.name ?? 'Desconhecido')),
    farm: (id) => farms.find((f) => f.id === id),
    operation: (id) => operations.find((o) => o.id === id),
    farmCaption: (farm) => {
      const operation = operations.find((o) => o.id === farm.operationId);
      if (operation && operation.name !== farm.name) return operation.name;
      const others = memberships.filter((m) => m.operationId === farm.operationId && m.userId !== user.id).length;
      const people = others === 0 ? 'Só você' : `Você e mais ${others}`;
      return farm.city ? `${people} · ${farm.city}` : people;
    },
    lotSummary: summarize,
    farmLotSummaries: (farmId) =>
      lots
        .filter((l) => l.farmId === farmId)
        .map((l) => summarize(l.id))
        .filter((s): s is LotSummary => s !== undefined),
    nextLotCode: () => {
      const numbers = lots
        .filter((l) => visibleOperationIds.has(l.operationId))
        .map((l) => Number.parseInt(l.code, 10))
        .filter(Number.isFinite);
      return String((numbers.length > 0 ? Math.max(...numbers) : 0) + 1).padStart(3, '0');
    },
    entry: (id) => entries.find((e) => e.id === id),
    roleIn,
    membershipsOf: (userId) =>
      memberships
        .filter((m) => m.userId === userId)
        .flatMap((m) => {
          const operation = operations.find((o) => o.id === m.operationId);
          return operation ? [{ operation, role: m.role, sharePct: m.sharePct }] : [];
        }),
    peopleIn,
    canSeeFinance: (operationId) => roleIn(operationId) === 'socio',
    blockReason,
    approversFor: (e) => eligibleApprovers(e, memberships, users),
    needsApproval: (e) => requiresApproval(e, memberships),
    transition,

    signUp: async ({ name, email }) => {
      const normalized = email.trim().toLowerCase();
      if (users.some((u) => u.email === normalized)) {
        throw new Error('Já existe uma conta com este e-mail neste aparelho. Use Entrar.');
      }
      await enterAccount(
        { id: randomUUID(), name: name.trim(), email: normalized },
        { eyebrow: 'Boas-vindas,', subtitle: 'Preparando seu espaço' },
        true,
      );
    },
    signIn: async ({ email }) => {
      const normalized = email.trim().toLowerCase();
      const existing = users.find((u) => u.email === normalized);
      // Login ainda não é real: um e-mail novo cria a conta local na hora.
      const target = existing ?? { id: randomUUID(), name: nameFromEmail(normalized), email: normalized };
      await enterAccount(target, { eyebrow: 'Entrando como', subtitle: '' }, !existing);
    },
    signOut: async () => {
      await runTransition({ kind: 'user', eyebrow: 'Até logo,', title: firstName(account?.name ?? ''), subtitle: '' }, async () => {
        await repo.deleteSetting(db, 'accountId');
        await repo.deleteSetting(db, 'currentUserId');
        await reload();
      });
    },
    setMode: (mode) => setSetting(`mode:${user.id}`, mode),
    switchUser: async (userId) => {
      const next = users.find((u) => u.id === userId);
      if (!next || userId === user.id) return;
      const roles = memberships.filter((m) => m.userId === userId);
      const opIds = new Set(roles.map((m) => m.operationId));
      await runTransition(
        {
          kind: 'user',
          eyebrow: userId === account?.id ? 'Voltando para' : 'Vendo como',
          title: next.name,
          subtitle: roles.some((m) => m.role === 'socio') ? 'Sócio' : 'Funcionário',
        },
        async () => {
          const stillVisible = farms.some((f) => f.id === settings.contextFarmId && opIds.has(f.operationId));
          if (!stillVisible) {
            const first = farms.find((f) => opIds.has(f.operationId));
            if (first) await repo.setSetting(db, 'contextFarmId', first.id);
          }
          await setSetting('currentUserId', userId);
        },
      );
    },
    enterFarm: async (farmId) => {
      if (farmId === (contextFarm?.id ?? null)) return;
      const target = farmId ? farms.find((f) => f.id === farmId) : undefined;
      const info: Omit<ContextTransition, 'id'> = target
        ? {
            kind: 'farm',
            eyebrow: enteringPhrase(target.name),
            title: target.name,
            subtitle: operations.find((o) => o.id === target.operationId)?.name ?? '',
          }
        : {
            kind: 'overview',
            eyebrow: 'Entrando na',
            title: 'Visão geral',
            subtitle: `${visibleFarms.length} fazendas`,
          };
      await runTransition(info, () => setSetting('contextFarmId', farmId ?? 'todas'));
    },
    createFarm: async (input) => {
      const operation: Operation = { id: randomUUID(), name: input.name };
      const farm: Farm = { id: randomUUID(), operationId: operation.id, ...input };
      await runTransition(
        { kind: 'farm', eyebrow: enteringPhrase(farm.name), title: farm.name, subtitle: farm.city ?? '' },
        async () => {
          await db.withTransactionAsync(async () => {
            await repo.insertOperation(db, operation);
            await repo.insertMembership(db, { operationId: operation.id, userId: user.id, role: 'socio', sharePct: 100 });
            await repo.saveFarm(db, farm);
            await repo.setSetting(db, 'contextFarmId', farm.id);
          });
          await reload();
        },
      );
      return farm;
    },
    updateFarm: async (farmId, input) => {
      const current = farms.find((f) => f.id === farmId);
      if (!current) return;
      const operation = operations.find((o) => o.id === current.operationId);
      await repo.saveFarm(db, { ...current, ...input });
      // Operação criada junto com a fazenda acompanha o nome dela.
      if (operation && operation.name === current.name) {
        await db.runAsync('UPDATE operations SET name = ? WHERE id = ?', [input.name, operation.id]);
      }
      await reload();
    },
    createLot: async (input) => {
      const lot: Lot = { id: randomUUID(), operationId: farmOperation(input.farmId), ...input };
      await repo.insertLot(db, lot);
      await reload();
      return lot;
    },
    invitePerson: async (input) => {
      const invite: Invite = { id: randomUUID(), createdAt: nowISO(), createdBy: user.id, ...input };
      await repo.insertInvite(db, invite);
      await reload();
      return invite;
    },
    cancelInvite: async (inviteId) => {
      await repo.deleteInvite(db, inviteId);
      await reload();
    },
    acceptInvite: async (inviteId) => {
      const invite = invites.find((i) => i.id === inviteId);
      if (!invite) return;
      const person: User = { id: randomUUID(), name: invite.name, email: null };
      await db.withTransactionAsync(async () => {
        await repo.insertUser(db, person);
        await repo.insertMembership(db, {
          operationId: invite.operationId,
          userId: person.id,
          role: invite.role,
          sharePct: invite.sharePct,
        });
        await repo.deleteInvite(db, invite.id);
      });
      await reload();
    },
    setOnline: async (next) => {
      await setSetting('online', next ? '1' : '0');
      if (next) await runSync();
    },
    setReduceMotion: (next) => setSetting('reduceMotion', next ? '1' : '0'),
    sync: async () => {
      if (online) await runSync();
    },

    saveEntry: async (input, { submit, existingId }) => {
      const now = nowISO();
      const existing = existingId ? entries.find((e) => e.id === existingId) : undefined;
      const history = existing
        ? [...existing.history, { at: now, by: user.id, action: 'revisado' as const }]
        : [{ at: now, by: user.id, action: 'criado' as const }];
      if (submit) history.push({ at: now, by: user.id, action: 'enviado' });
      const { kind, payload, operationId, farmId, title, amountCents, occurredAt } = input;
      let entry = {
        id: existing?.id ?? randomUUID(),
        status: submit ? submittedStatus(online) : 'rascunho',
        operationId,
        farmId,
        authorId: existing?.authorId ?? user.id,
        title,
        amountCents,
        occurredAt,
        createdAt: existing?.createdAt ?? now,
        decidedBy: null,
        decidedAt: null,
        decisionNote: null,
        pendingDecision: null,
        pendingDecisionBy: null,
        pendingDecisionNote: null,
        conflictReason: null,
        history,
        kind,
        payload,
      } as Entry;
      if (submit && online) entry = receive(workflowContext(), entry);
      await repo.saveEntry(db, entry);
      await reload();
      return entry;
    },
    decide: async (entryId, decision, note) => {
      const current = entries.find((e) => e.id === entryId);
      if (!current) throw new Error('Lançamento não encontrado.');
      const updated = decideEntry(workflowContext(), current, user.id, decision, note, online);
      await repo.saveEntry(db, updated);
      await reload();
      return updated;
    },
    discard: async (entryId) => {
      await repo.deleteEntry(db, entryId);
      await reload();
    },
    loadSampleData: async () => {
      if (!account || operations.some((o) => sample.SAMPLE_OPERATION_IDS.includes(o.id))) return;
      await runTransition(
        { kind: 'data', eyebrow: 'Carregando', title: 'Dados de exemplo', subtitle: '2 fazendas, 4 lotes e lançamentos' },
        async () => {
          await sample.loadSampleData(db, account.id);
          await repo.setSetting(db, 'currentUserId', account.id);
          await reload();
        },
      );
    },
    removeSampleData: async () => {
      await runTransition({ kind: 'data', eyebrow: 'Removendo', title: 'Dados de exemplo', subtitle: '' }, async () => {
        await sample.removeSampleData(db);
        if (account) await repo.setSetting(db, 'currentUserId', account.id);
        await repo.setSetting(db, 'online', '1');
        await reload();
      });
    },
    wipeDevice: async () => {
      await runTransition({ kind: 'data', eyebrow: 'Apagando', title: 'Dados deste aparelho', subtitle: '' }, async () => {
        await wipeDatabase(db);
        await reload();
      });
    },
  };

  return (
    <ReduceMotionContext.Provider value={value.reduceMotion}>
      <AppContext.Provider value={value}>{children}</AppContext.Provider>
    </ReduceMotionContext.Provider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
});
