import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ToggleGroup } from '@/components/fields';
import { DueCard, InstallmentRow, PAYMENT_STATUS } from '@/components/finance-ui';
import { PendingPurchases } from '@/components/pending-purchases';
import { Button, Chip, ChipRow, Note, StatusText } from '@/components/ui/controls';
import { EmptyState, Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn, haptics } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { formatDate, monthTitle } from '@/domain/dates';
import { dueSummary, installmentId, METHOD_LABEL, paymentTotal, type InstallmentView } from '@/domain/finance';
import { formatCents, plural } from '@/domain/format';
import { MOVEMENT_LABEL } from '@/domain/treasury';
import type { PaymentDirection } from '@/domain/types';
import { requestDueAlertPermission } from '@/services/due-alerts';
import { useApp } from '@/state/app-state';
import { space } from '@/theme';

type Tab = PaymentDirection | 'pagas';
type Period = 'todas' | 'vencidas' | '7' | '15' | '30';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'vencidas', label: 'Vencidas' },
  { value: '7', label: '7 dias' },
  { value: '15', label: '15 dias' },
  { value: '30', label: '30 dias' },
];

function inPeriod(v: InstallmentView, period: Period): boolean {
  if (period === 'todas') return true;
  if (period === 'vencidas') return v.daysToDue < 0;
  return v.daysToDue <= Number(period);
}

/**
 * Contas a pagar e a receber das fazendas do contexto. Só para sócios. A seleção junta parcelas
 * da mesma operação para uma baixa só (ex.: um Pix que quita duas notas do mesmo fornecedor).
 */
export default function FinanceiroScreen() {
  const app = useApp();
  const [tab, setTab] = useState<Tab>('pagar');
  const [period, setPeriod] = useState<Period>('todas');
  const [counterparty, setCounterparty] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [selecting, setSelecting] = useState(false);
  const financeFarms = app.scopedFarms.filter((f) => app.canSeeFinance(f.operationId));

  useEffect(() => {
    if (financeFarms.length > 0) void requestDueAlertPermission();
  }, [financeFarms.length]);

  if (financeFarms.length === 0) {
    return (
      <Screen>
        <EmptyState icon="lock-outline" title="Financeiro dos sócios" message="Contas a pagar, a receber e saldos aparecem só para os sócios da operação." />
      </Screen>
    );
  }

  const direction: PaymentDirection = tab === 'receber' ? 'receber' : 'pagar';
  const views = app.installments.filter((v) => v.direction === direction);
  const open = views
    .filter((v) => v.openCents > 0)
    .filter((v) => inPeriod(v, period) && (!counterparty || (v.counterparty || 'Sem nome') === counterparty) && (!category || v.categoryName === category))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title));
  const summary = dueSummary(views, direction);
  const counterparties = [...new Set(views.filter((v) => v.openCents > 0).map((v) => v.counterparty || 'Sem nome'))].sort();
  const categories = [...new Set(views.filter((v) => v.openCents > 0).map((v) => v.categoryName).filter(Boolean))].sort();
  const waiting = app.visibleEntries.filter(
    (e) => (e.kind === 'despesa' || e.kind === 'venda') && e.status === 'aguardando_aprovacao' && app.scopedFarms.some((f) => f.id === e.farmId),
  ).length;

  const chosen = app.installments.filter((v) => selected.includes(v.id));
  const operationId = chosen[0]?.operationId ?? null;
  const toggle = (v: InstallmentView) => {
    // A fatura do cartão se paga por transferência: abre a fatura em vez de entrar na seleção.
    if (v.source === 'fatura') {
      router.push({ pathname: '/financeiro/parcela/[id]', params: { id: v.id } });
      return;
    }
    haptics.tap();
    setSelected((ids) => (ids.includes(v.id) ? ids.filter((id) => id !== v.id) : [...ids, v.id]));
  };
  const previstas = direction === 'pagar' ? app.occurrences.filter((o) => !o.entryId && o.daysToDue <= 30) : [];
  const pay = (ids: string[]) =>
    router.push({ pathname: '/financeiro/baixa', params: { parcelas: ids.join(','), direcao: direction } });

  const scopedOps = new Set(financeFarms.map((f) => f.operationId));
  const payments = app.payments.filter((x) => scopedOps.has(x.operationId));
  const movements = app.movements.filter((m) => scopedOps.has(m.operationId));
  const firstOperation = financeFarms[0].operationId;

  return (
    <Screen
      footer={
        tab !== 'pagas' && selecting && selected.length > 0 ? (
          <>
            <Button title="Cancelar" variant="secondary" onPress={() => { setSelecting(false); setSelected([]); }} />
            <Button title="Renegociar" variant="secondary" onPress={() => router.push({ pathname: '/financeiro/renegociar', params: { parcelas: selected.join(',') } })} />
            <Button
              title={`${direction === 'pagar' ? 'Pagar' : 'Receber'} ${plural(selected.length, 'parcela', 'parcelas')} · ${formatCents(chosen.reduce((acc, v) => acc + v.openCents, 0))}`}
              icon="check"
              onPress={() => pay(selected)}
              style={styles.grow}
            />
          </>
        ) : undefined
      }>
      <PendingPurchases lots={app.pendingPurchases} />
      <ChipRow>
        <Chip label="Movimentar" onPress={() => router.push({ pathname: '/financeiro/movimentar', params: { operacao: firstOperation } })} />
        <Chip label="Nova receita" onPress={() => router.push('/novo/receita')} />
        <Chip label="Fluxo de caixa" onPress={() => router.push('/financeiro/fluxo')} />
        <Chip label="Relatórios" onPress={() => router.push('/financeiro/relatorios')} />
      </ChipRow>
      <ToggleGroup<Tab>
        accessibilityLabel="Contas"
        options={[
          { value: 'pagar', label: 'A pagar' },
          { value: 'receber', label: 'A receber' },
          { value: 'pagas', label: 'Baixas' },
        ]}
        value={tab}
        onChange={(next) => { setTab(next); setSelected([]); setSelecting(false); setCounterparty(null); setCategory(null); }}
      />

      {tab !== 'pagas' ? (
        <>
          <FadeIn index={0}>
            <DueCard overdue={summary.overdueCents} next7={summary.next7Cents} open={summary.openCents} label={direction === 'pagar' ? 'Em aberto' : 'A receber'} />
          </FadeIn>
          <ChipRow>
            {PERIODS.map((p) => (
              <Chip key={p.value} label={p.label} selected={period === p.value} onPress={() => setPeriod(p.value)} />
            ))}
          </ChipRow>
          {counterparties.length > 1 ? (
            <ChipRow>
              <Chip label={direction === 'pagar' ? 'Todos os fornecedores' : 'Todos os clientes'} selected={!counterparty} onPress={() => setCounterparty(null)} />
              {counterparties.map((c) => (
                <Chip key={c} label={c} selected={counterparty === c} onPress={() => setCounterparty(c)} />
              ))}
            </ChipRow>
          ) : null}
          {categories.length > 1 ? (
            <ChipRow>
              <Chip label="Todas as categorias" selected={!category} onPress={() => setCategory(null)} />
              {categories.map((c) => (
                <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
              ))}
            </ChipRow>
          ) : null}

          {open.length === 0 ? (
            <EmptyState
              icon={direction === 'pagar' ? 'cash-check' : 'cash-plus'}
              title={views.some((v) => v.openCents > 0) ? 'Nada neste filtro' : direction === 'pagar' ? 'Nenhuma conta a pagar' : 'Nada a receber'}
              message={
                direction === 'pagar'
                  ? app.pendingPurchases.length > 0
                    ? 'Há compras com pagamento não informado acima. Confira como foram ou serão pagas para completar o financeiro.'
                    : 'Cada despesa aprovada vira conta a pagar, com as parcelas que você informou.'
                  : 'Cada venda aprovada vira conta a receber, à vista ou nas parcelas combinadas.'
              }>
              {direction === 'pagar' && !views.length ? <Button title="Registrar despesa" variant="secondary" icon="plus" onPress={() => router.push('/novo/despesa')} /> : null}
            </EmptyState>
          ) : (
            <Section
              title={`${plural(open.length, 'parcela', 'parcelas')} · ${formatCents(open.reduce((acc, v) => acc + v.openCents, 0))}`}
              action={{ label: selecting ? 'Concluir' : 'Selecionar', onPress: () => { setSelecting(!selecting); setSelected([]); } }}>
              <Group>
                {open.map((v) => (
                  <InstallmentRow
                    key={v.id}
                    view={v}
                    selected={selecting ? selected.includes(v.id) : undefined}
                    onPress={
                      selecting
                        ? operationId && v.operationId !== operationId
                          ? () => undefined
                          : () => toggle(v)
                        : undefined
                    }
                  />
                ))}
              </Group>
              {selecting ? (
                <AppText variant="caption" tone="muted">
                  Escolha as parcelas pagas juntas, da mesma operação. Depois informe a conta, a data e os acréscimos.
                </AppText>
              ) : null}
            </Section>
          )}
          {previstas.length > 0 ? (
            <Section title="Despesas recorrentes previstas" action={{ label: 'Ver todas', onPress: () => router.push('/financeiro/recorrencias') }}>
              <Group>
                {previstas.map((o) => (
                  <ListRow
                    key={o.id}
                    icon="calendar-clock"
                    iconTone={o.daysToDue < 0 ? 'danger' : 'neutral'}
                    title={
                      <View style={styles.titleRow}>
                        <AppText variant="bodyStrong" style={styles.flex} numberOfLines={1}>
                          {o.title}
                        </AppText>
                        <AppText variant="bodyStrong" numeric>
                          {formatCents(o.cents)}
                        </AppText>
                      </View>
                    }
                    subtitle={
                      <View style={styles.titleRow}>
                        <AppText variant="caption" tone="muted" style={styles.flex}>
                          {`${monthTitle(`${o.month}-01`)} · vence ${formatDate(o.dueDate)}`}
                        </AppText>
                        <StatusText label="Prevista" tone="info" />
                      </View>
                    }
                    onPress={() => router.push({ pathname: '/novo/despesa', params: { recorrencia: o.recurrenceId, mes: o.month } })}
                  />
                ))}
              </Group>
              <AppText variant="caption" tone="muted">
                Toque para lançar a despesa do mês. Ela passa pela aprovação e então vira conta a pagar.
              </AppText>
            </Section>
          ) : null}
          {waiting > 0 ? (
            <Note icon="account-clock-outline">
              {`${plural(waiting, 'lançamento aguarda', 'lançamentos aguardam')} aprovação. A conta aparece aqui quando for aprovada.`}
            </Note>
          ) : null}
        </>
      ) : payments.length === 0 && movements.length === 0 ? (
        <EmptyState icon="history" title="Nenhuma baixa ainda" message="Pagamentos e recebimentos registrados aparecem aqui, com a conta e o comprovante." />
      ) : (
        <>
        {movements.length > 0 ? (
          <Section title="Movimentações">
            <Group>
              {movements.slice(0, 30).map((m) => {
                const meta = PAYMENT_STATUS[m.status];
                return (
                  <ListRow
                    key={m.id}
                    icon="swap-horizontal"
                    title={
                      <View style={styles.titleRow}>
                        <AppText variant="bodyStrong" style={styles.flex} numberOfLines={1}>
                          {`${MOVEMENT_LABEL[m.kind]}${m.partnerId ? ` · ${app.userName(m.partnerId).split(' ')[0]}` : ''}`}
                        </AppText>
                        <AppText variant="bodyStrong" numeric>
                          {formatCents(m.cents)}
                        </AppText>
                      </View>
                    }
                    subtitle={
                      <View style={styles.titleRow}>
                        <AppText variant="caption" tone="muted" style={styles.flex} numberOfLines={1}>
                          {[formatDate(m.occurredAt), app.accounts.find((a) => a.id === m.fromAccountId)?.name, app.accounts.find((a) => a.id === m.toAccountId)?.name].filter(Boolean).join(' · ')}
                        </AppText>
                        <StatusText label={meta.label} tone={meta.tone} />
                      </View>
                    }
                    onPress={() => router.push({ pathname: '/financeiro/movimento/[id]', params: { id: m.id } })}
                  />
                );
              })}
            </Group>
          </Section>
        ) : null}
        {payments.length > 0 ? (
        <Section title="Baixas">
          <Group>
            {payments.map((x) => {
              const meta = PAYMENT_STATUS[x.status];
              const account = x.partnerId
                ? { name: `${app.userName(x.partnerId).split(' ')[0]} (próprio bolso)` }
                : x.advanceId
                  ? { name: 'Adiantamento' }
                  : app.accounts.find((a) => a.id === x.accountId);
              return (
                <ListRow
                  key={x.id}
                  icon={x.direction === 'pagar' ? 'cash-minus' : 'cash-plus'}
                  title={
                    <View style={styles.titleRow}>
                      <AppText variant="bodyStrong" style={styles.flex} numberOfLines={1}>
                        {x.direction === 'pagar' ? 'Pagamento' : 'Recebimento'} · {plural(x.items.length, 'parcela', 'parcelas')}
                      </AppText>
                      <AppText variant="bodyStrong" numeric>
                        {formatCents(paymentTotal(x))}
                      </AppText>
                    </View>
                  }
                  subtitle={
                    <View style={styles.titleRow}>
                      <AppText variant="caption" tone="muted" style={styles.flex} numberOfLines={1}>
                        {`${formatDate(x.paidAt)} · ${account?.name ?? 'Conta'} · ${METHOD_LABEL[x.method]}`}
                      </AppText>
                      <StatusText label={meta.label} tone={meta.tone} />
                    </View>
                  }
                  onPress={() => router.push({ pathname: '/financeiro/parcela/[id]', params: { id: installmentId(x.items[0].entryId, x.items[0].index) } })}
                />
              );
            })}
          </Group>
        </Section>
        ) : null}
        </>
      )}

      <Section title="Gestão">
        <Group>
          <ListRow icon="account-cash-outline" title="Sócios" subtitle="Aportes, retiradas, reembolsos e distribuição de lucro" onPress={() => router.push('/financeiro/socios')} />
          <ListRow icon="bank-transfer-in" title="Financiamentos" subtitle={plural(app.financings.filter((f) => scopedOps.has(f.operationId)).length, 'contrato', 'contratos')} onPress={() => router.push('/financeiro/financiamentos')} />
          <ListRow icon="calendar-sync" title="Despesas recorrentes" subtitle="Salário, energia, aluguel de pasto" onPress={() => router.push('/financeiro/recorrencias')} />
          <ListRow icon="target" title="Orçamento" subtitle="Orçado × realizado por categoria" onPress={() => router.push('/financeiro/orcamento')} />
          <ListRow icon="bank-check" title="Conciliação bancária" subtitle="Importe o extrato OFX ou CSV" onPress={() => router.push('/financeiro/conciliacao')} />
          <ListRow icon="file-table-outline" title="Importar planilha" subtitle="Contas em aberto e saldos iniciais" onPress={() => router.push('/financeiro/importar')} />
        </Group>
      </Section>

      <Section title="Cadastros">
        <Group>
          <ListRow icon="bank-outline" title="Contas e saldos" subtitle={plural(app.accounts.filter((a) => scopedOps.has(a.operationId)).length, 'conta', 'contas')} onPress={() => router.push('/financeiro/contas')} />
          <ListRow icon="card-account-details-outline" title="Fornecedores e clientes" subtitle={plural(app.counterparties.filter((c) => scopedOps.has(c.operationId)).length, 'contato', 'contatos')} onPress={() => router.push('/financeiro/contatos')} />
          <ListRow icon="shape-outline" title="Plano de contas" subtitle="Categorias e natureza de cada lançamento" onPress={() => router.push('/financeiro/categorias')} />
        </Group>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flexGrow: 2 },
  titleRow: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
});
