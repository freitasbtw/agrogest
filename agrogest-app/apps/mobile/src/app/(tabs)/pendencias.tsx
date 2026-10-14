import { router, useLocalSearchParams } from 'expo-router';

import { AppHeader } from '@/components/header';
import { EntryRow } from '@/components/rows';
import { SyncBar } from '@/components/sync-bar';
import { Chip, ChipRow } from '@/components/ui/controls';
import { EmptyState, Group, Screen } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText, type IconName } from '@/components/ui/text';
import { plural } from '@/domain/format';
import type { Entry } from '@/domain/types';
import { useApp } from '@/state/app-state';

const TABS = [
  { value: 'aprovar', label: 'Para aprovar' },
  { value: 'meus', label: 'Meus' },
  { value: 'envio', label: 'Na fila' },
  { value: 'conflitos', label: 'Conflitos' },
] as const;

type Tab = (typeof TABS)[number]['value'];

const EMPTY: Record<Tab, { icon: IconName; title: string; message: string }> = {
  aprovar: { icon: 'check-all', title: 'Nada para aprovar', message: 'O que outras pessoas enviarem para você aparece aqui.' },
  meus: { icon: 'file-outline', title: 'Nenhum lançamento seu', message: 'O que você registrar aparece aqui.' },
  envio: { icon: 'cloud-check-outline', title: 'Fila vazia', message: 'Nada esperando internet.' },
  conflitos: { icon: 'shield-check-outline', title: 'Sem conflitos', message: 'Nenhum lançamento passou do saldo.' },
};

function isTab(value: unknown): value is Tab {
  return TABS.some((t) => t.value === value);
}

export default function PendenciasScreen() {
  const app = useApp();
  const params = useLocalSearchParams<{ aba?: string }>();
  const tab: Tab = isTab(params.aba) ? params.aba : 'aprovar';
  const entries = app.visibleEntries;

  const lists: Record<Tab, Entry[]> = {
    aprovar: entries.filter((e) => e.status === 'aguardando_aprovacao' && app.blockReason(e) === null),
    meus: entries.filter((e) => e.authorId === app.user.id),
    envio: entries.filter((e) => e.status === 'aguardando_envio' || e.pendingDecision !== null),
    conflitos: entries.filter((e) => e.status === 'conflito'),
  };
  const waitingOthers = entries.filter((e) => e.status === 'aguardando_aprovacao' && app.blockReason(e) !== null).length;
  const list = lists[tab];

  return (
    <Screen tab header={<AppHeader title="Pendências" />}>
      <SyncBar />
      <ChipRow>
        {TABS.map((t) => (
          <Chip
            key={t.value}
            label={t.label}
            count={lists[t.value].length}
            selected={tab === t.value}
            onPress={() => router.setParams({ aba: t.value })}
          />
        ))}
      </ChipRow>
      {list.length === 0 ? (
        <EmptyState {...EMPTY[tab]} />
      ) : (
        <FadeIn key={tab}>
          <Group>
            {list.map((entry) => (
              <EntryRow key={entry.id} entry={entry} />
            ))}
          </Group>
        </FadeIn>
      )}
      {tab === 'aprovar' && waitingOthers > 0 ? (
        <AppText variant="caption" tone="faint">
          {plural(waitingOthers, 'lançamento espera', 'lançamentos esperam')} outra pessoa: você é o autor ou não pode
          aprovar.
        </AppText>
      ) : null}
    </Screen>
  );
}
