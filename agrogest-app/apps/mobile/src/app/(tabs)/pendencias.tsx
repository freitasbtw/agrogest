import { router } from 'expo-router';

import { AppHeader } from '@/components/header';
import { EntryRow } from '@/components/rows';
import { SyncBar } from '@/components/sync-bar';
import { Button } from '@/components/ui/controls';
import { EmptyState, Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import type { Entry } from '@/domain/types';
import { useApp } from '@/state/app-state';

/**
 * Caixa de entrada do que pede ação: cada grupo só aparece quando tem itens.
 * O que já foi resolvido fica no Histórico.
 */
export default function PendenciasScreen() {
  const app = useApp();
  const entries = app.visibleEntries;
  const mine = entries.filter((e) => e.authorId === app.user.id);

  const sections: { key: string; title: string; hint?: string; items: Entry[] }[] = [
    {
      key: 'aprovar',
      title: 'Para você aprovar',
      items: entries.filter((e) => e.status === 'aguardando_aprovacao' && !e.pendingDecision && app.blockReason(e) === null),
    },
    {
      key: 'conflitos',
      title: 'Conflitos',
      hint: 'Não couberam no saldo confirmado. Nada foi sobrescrito.',
      items: entries.filter((e) => e.status === 'conflito'),
    },
    { key: 'recusados', title: 'Recusados', hint: 'Corrija e envie de novo.', items: mine.filter((e) => e.status === 'rejeitado') },
    { key: 'rascunhos', title: 'Rascunhos', items: mine.filter((e) => e.status === 'rascunho') },
    {
      key: 'fila',
      title: 'Esperando internet',
      items: entries.filter((e) => e.status === 'aguardando_envio' || e.pendingDecision !== null),
    },
    {
      key: 'outros',
      title: 'Com outra pessoa',
      hint: 'Aguardando a aprovação de quem pode aprovar.',
      items: entries.filter((e) => e.status === 'aguardando_aprovacao' && !e.pendingDecision && app.blockReason(e) !== null),
    },
  ];
  const visible = sections.filter((s) => s.items.length > 0);
  const queue = app.counts.unsent + app.counts.intents > 0 || !app.online;

  return (
    <Screen tab header={<AppHeader title="Pendências" />}>
      {queue ? <SyncBar /> : null}
      {visible.length === 0 ? (
        <FadeIn>
          <EmptyState
            icon="check-all"
            title="Tudo em dia"
            message={
              app.visibleEntries.length > 0
                ? 'Nada esperando por você. O que foi registrado fica no histórico.'
                : 'Rascunhos, conflitos e aprovações aparecem aqui quando houver.'
            }>
            {app.visibleEntries.length > 0 ? (
              <Button title="Ver histórico" variant="secondary" onPress={() => router.push('/historico')} />
            ) : null}
          </EmptyState>
        </FadeIn>
      ) : (
        visible.map((section, i) => (
          <FadeIn key={section.key} index={i}>
            <Section title={`${section.title} · ${section.items.length}`}>
              <Group>
                {section.items.map((entry) => (
                  <EntryRow key={entry.id} entry={entry} hideStatus />
                ))}
              </Group>
              {section.hint ? (
                <AppText variant="caption" tone="muted">
                  {section.hint}
                </AppText>
              ) : null}
            </Section>
          </FadeIn>
        ))
      )}
      {visible.length > 0 ? (
        <Group>
          <ListRow icon="history" title="Histórico" subtitle="Tudo o que já foi registrado" onPress={() => router.push('/historico')} />
        </Group>
      ) : null}
    </Screen>
  );
}
