import { randomUUID } from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { ReduceMotionContext } from '@/components/ui/motion';
import * as repo from '@/db/repo';
import { resetDatabase } from '@/db/schema';
import { approvalBlockReason, eligibleApprovers } from '@/domain/approval';
import { nowISO, todayISO } from '@/domain/dates';
import { summarizeLot, type LotSummary } from '@/domain/lot-metrics';
import type {
  Decision,
  Entry,
  EntryContent,
  Farm,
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

type EntryRef = Pick<Entry, 'authorId' | 'operationId' | 'kind'>;

/** Tela breve exibida ao trocar de fazenda, visão geral ou usuário. */
export interface ContextTransition {
  id: number;
  kind: 'farm' | 'overview' | 'user';
  eyebrow: string;
  title: string;
  subtitle: string;
}

const MASCULINE_PLACES = ['sítio', 'sitio', 'rancho', 'haras', 'retiro'];

function enteringPhrase(place: string): string {
  return MASCULINE_PLACES.includes(place.split(' ')[0].toLowerCase()) ? 'Entrando no' : 'Entrando na';
}

interface AppContextValue {
  today: string;
  user: User;
  users: User[];
  mode: Mode;
  online: boolean;
  syncing: boolean;
  lastSyncAt: string | null;
  reduceMotion: boolean;
  /** Fazendas das operações em que o usuário tem vínculo. */
  visibleFarms: Farm[];
  /** Fazenda escolhida no seletor de contexto; null = todas. */
  contextFarm: Farm | null;
  scopedFarms: Farm[];
  /** Lotes das fazendas no contexto atual. */
  lotSummaries: LotSummary[];
  /** Lançamentos de todas as operações visíveis. */
  visibleEntries: Entry[];
  counts: { unsent: number; intents: number; toApprove: number; conflicts: number; mineOpen: number };
  defaultFarmId: string;
  userName: (id: string) => string;
  farm: (id: string) => Farm | undefined;
  operation: (id: string) => Operation | undefined;
  lotSummary: (lotId: string) => LotSummary | undefined;
  farmLotSummaries: (farmId: string) => LotSummary[];
  entry: (id: string) => Entry | undefined;
  roleIn: (operationId: string, userId?: string) => MemberRole | null;
  membershipsOf: (userId: string) => { operation: Operation; role: MemberRole; sharePct: number | null }[];
  canSeeFinance: (operationId: string) => boolean;
  blockReason: (entry: EntryRef) => string | null;
  approversFor: (entry: EntryRef) => User[];
  setMode: (mode: Mode) => Promise<void>;
  switchUser: (userId: string) => Promise<void>;
  /** Troca de fazenda (ou visão geral, com null) mostrando a transição. */
  enterFarm: (farmId: string | null) => Promise<void>;
  transition: ContextTransition | null;
  setOnline: (online: boolean) => Promise<void>;
  setReduceMotion: (value: boolean) => Promise<void>;
  sync: () => Promise<void>;
  saveEntry: (input: EntryInput, options: { submit: boolean; existingId?: string }) => Promise<Entry>;
  decide: (entryId: string, decision: Decision, note: string) => Promise<Entry>;
  discard: (entryId: string) => Promise<void>;
  resetDemo: () => Promise<void>;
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
  const { users, operations, memberships, farms, lots, entries, settings } = snapshot;
  const today = todayISO();
  const user = users.find((u) => u.id === settings.currentUserId) ?? users[0];
  const online = settings.online === '1';

  const visibleOperationIds = new Set(memberships.filter((m) => m.userId === user.id).map((m) => m.operationId));
  const visibleFarms = farms.filter((f) => visibleOperationIds.has(f.operationId));
  const contextFarm = visibleFarms.find((f) => f.id === settings.contextFarmId) ?? null;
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

  const counts = {
    unsent: visibleEntries.filter((e) => e.status === 'aguardando_envio').length,
    intents: visibleEntries.filter((e) => e.pendingDecision !== null).length,
    toApprove: visibleEntries.filter(
      (e) => e.status === 'aguardando_aprovacao' && !e.pendingDecision && blockReason(e) === null,
    ).length,
    conflicts: visibleEntries.filter((e) => e.status === 'conflito').length,
    mineOpen: visibleEntries.filter((e) => e.authorId === user.id && e.status !== 'aprovado').length,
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
    await change();
    await wait(calm ? 500 : 950);
    setTransition(null);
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

  const value: AppContextValue = {
    today,
    user,
    users,
    mode: (settings[`mode:${user.id}`] as Mode | undefined) ?? 'essencial',
    online,
    syncing,
    lastSyncAt: settings.lastSyncAt ?? null,
    reduceMotion: settings.reduceMotion === '1',
    visibleFarms,
    contextFarm,
    scopedFarms,
    lotSummaries,
    visibleEntries,
    counts,
    defaultFarmId: contextFarm?.id ?? visibleFarms[0]?.id ?? farms[0].id,
    userName: (id) => (id === SYSTEM_USER ? 'Sistema' : (users.find((u) => u.id === id)?.name ?? 'Desconhecido')),
    farm: (id) => farms.find((f) => f.id === id),
    operation: (id) => operations.find((o) => o.id === id),
    lotSummary: summarize,
    farmLotSummaries: (farmId) =>
      lots
        .filter((l) => l.farmId === farmId)
        .map((l) => summarize(l.id))
        .filter((s): s is LotSummary => s !== undefined),
    entry: (id) => entries.find((e) => e.id === id),
    roleIn,
    membershipsOf: (userId) =>
      memberships
        .filter((m) => m.userId === userId)
        .flatMap((m) => {
          const operation = operations.find((o) => o.id === m.operationId);
          return operation ? [{ operation, role: m.role, sharePct: m.sharePct }] : [];
        }),
    canSeeFinance: (operationId) => roleIn(operationId) === 'socio',
    blockReason,
    approversFor: (e) => eligibleApprovers(e, memberships, users),

    setMode: (mode) => setSetting(`mode:${user.id}`, mode),
    switchUser: async (userId) => {
      const next = users.find((u) => u.id === userId);
      if (!next || userId === user.id) return;
      const roles = memberships.filter((m) => m.userId === userId);
      const opIds = new Set(roles.map((m) => m.operationId));
      await runTransition(
        {
          kind: 'user',
          eyebrow: 'Entrando como',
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
    transition,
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
            subtitle: `${visibleFarms.length} fazendas · ${visibleOperationIds.size} operações`,
          };
      await runTransition(info, () => setSetting('contextFarmId', farmId ?? 'todas'));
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
    resetDemo: async () => {
      await resetDatabase(db);
      await reload();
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
