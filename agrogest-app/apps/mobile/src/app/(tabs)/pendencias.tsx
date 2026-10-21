import { router } from 'expo-router';

import { InstallmentRow } from '@/components/finance-ui';
import { AppHeader } from '@/components/header';
import { PendingPurchases } from '@/components/pending-purchases';
import { EntryRow } from '@/components/rows';
import { StockRow } from '@/components/stock-ui';
import { SyncBar } from '@/components/sync-bar';
import { Button } from '@/components/ui/controls';
import { EmptyState, Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { formatDate } from '@/domain/dates';
import { ALERT_DAYS, installmentId } from '@/domain/finance';
import { formatCents } from '@/domain/format';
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
  const horizon = Math.max(...ALERT_DAYS);
  const overdue = app.installments.filter((v) => v.openCents > 0 && v.daysToDue < 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const dueSoon = app.installments.filter((v) => v.openCents > 0 && v.daysToDue >= 0 && v.daysToDue <= horizon).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const scopedOps = new Set(app.scopedFarms.map((f) => f.operationId));
  const paymentConflicts = app.payments.filter((x) => x.status === 'conflito' && scopedOps.has(x.operationId));
  const lowStock = app.stock().filter((p) => p.low);
  const queue = app.counts.unsent + app.counts.intents > 0 || !app.online;
  const nothing = visible.length === 0 && overdue.length === 0 && dueSoon.length === 0 && paymentConflicts.length === 0 && lowStock.length === 0 && app.pendingPurchases.length === 0;
  const sum = (list: typeof overdue) => formatCents(list.reduce((acc, v) => acc + v.openCents, 0));

  return (
    <Screen tab header={<AppHeader title="Pendências" />}>
      {queue ? <SyncBar /> : null}
      <PendingPurchases lots={app.pendingPurchases} />
      {nothing ? (
        <FadeIn>
          <EmptyState
            icon="check-all"
            title="Tudo em dia"
            message={
              app.visibleEntries.length > 0
                ? 'Nada esperando por você. O que foi registrado fica no histórico.'
                : 'Rascunhos, conflitos, aprovações e contas a vencer aparecem aqui quando houver.'
            }>
            {app.visibleEntries.length > 0 ? (
              <Button title="Ver histórico" variant="secondary" onPress={() => router.push('/historico')} />
            ) : null}
          </EmptyState>
        </FadeIn>
      ) : null}
      {overdue.length > 0 ? (
        <FadeIn>
          <Section title={`Contas vencidas · ${sum(overdue)}`} action={{ label: 'Financeiro', onPress: () => router.push('/financeiro') }}>
            <Group>
              {overdue.map((v) => (
                <InstallmentRow key={v.id} view={v} />
              ))}
            </Group>
          </Section>
        </FadeIn>
      ) : null}
      {dueSoon.length > 0 ? (
        <FadeIn>
          <Section title={`Vencem em até ${horizon} dias · ${sum(dueSoon)}`}>
            <Group>
              {dueSoon.map((v) => (
                <InstallmentRow key={v.id} view={v} />
              ))}
            </Group>
          </Section>
        </FadeIn>
      ) : null}
      {paymentConflicts.length > 0 ? (
        <FadeIn>
          <Section title={`Baixas em conflito · ${paymentConflicts.length}`}>
            <Group>
              {paymentConflicts.map((x) => (
                <ListRow
                  key={x.id}
                  icon="cash-remove"
                  iconTone="danger"
                  title={`${x.direction === 'pagar' ? 'Pagamento' : 'Recebimento'} de ${formatDate(x.paidAt)}`}
                  subtitle={x.conflictReason ?? undefined}
                  onPress={() => router.push({ pathname: '/financeiro/parcela/[id]', params: { id: installmentId(x.items[0].entryId, x.items[0].index) } })}
                />
              ))}
            </Group>
            <AppText variant="caption" tone="muted">
              Não entraram no caixa. Confira a parcela e descarte ou registre de novo.
            </AppText>
          </Section>
        </FadeIn>
      ) : null}
      {lowStock.length > 0 ? (
        <FadeIn>
          <Section title={`Estoque baixo · ${lowStock.length}`}>
            <Group>
              {lowStock.map((p) => (
                <StockRow key={`${p.supply.id}:${p.farmId}`} position={p} showValue={app.canSeeFinance(p.supply.operationId)} />
              ))}
            </Group>
          </Section>
        </FadeIn>
      ) : null}
      {visible.map((section, i) => (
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
      ))}
      {!nothing ? (
        <Group>
          <ListRow icon="history" title="Histórico" subtitle="Tudo o que já foi registrado" onPress={() => router.push('/historico')} />
        </Group>
      ) : null}
    </Screen>
  );
}
