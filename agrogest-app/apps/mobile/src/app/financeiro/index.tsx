import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ToggleGroup } from '@/components/fields';
import { BalanceHero, FilterTag, PillButton, QuickActions, SelectionBar, Sheet, SheetGroup, StatusTiles, ToolGrid } from '@/components/finance-home';
import { DueDateTile, InstallmentRow, PAYMENT_STATUS } from '@/components/finance-ui';
import { PendingPurchases } from '@/components/pending-purchases';
import { Button, Chip, Note, StatusText } from '@/components/ui/controls';
import { EmptyState, Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { haptics } from '@/components/ui/motion';
import { AppText, IconTile, type IconName } from '@/components/ui/text';
import { formatDate, monthTitle } from '@/domain/dates';
import { dueSummary, installmentId, isCashAccount, METHOD_LABEL, paymentTotal, type InstallmentView } from '@/domain/finance';
import { formatCents, plural } from '@/domain/format';
import { MOVEMENT_LABEL } from '@/domain/treasury';
import type { MovementKind, PaymentDirection, PaymentStatus } from '@/domain/types';
import { requestDueAlertPermission } from '@/services/due-alerts';
import { useApp } from '@/state/app-state';
import { space, usePalette, type Tone } from '@/theme';

type Tab = PaymentDirection | 'baixas';
type Period = 'todas' | 'vencidas' | '7' | '15' | '30';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'vencidas', label: 'Vencidas' },
  { value: '7', label: 'Até 7 dias' },
  { value: '15', label: 'Até 15 dias' },
  { value: '30', label: 'Até 30 dias' },
];

function inPeriod(v: InstallmentView, period: Period): boolean {
  if (period === 'todas') return true;
  if (period === 'vencidas') return v.daysToDue < 0;
  return v.daysToDue <= Number(period);
}

/** Faixas de vencimento da lista: o que já passou primeiro, depois o que está perto. */
const BUCKETS: { key: string; title: string; test: (v: InstallmentView) => boolean }[] = [
  { key: 'vencidas', title: 'Vencidas', test: (v) => v.daysToDue < 0 },
  { key: 'semana', title: 'Próximos 7 dias', test: (v) => v.daysToDue >= 0 && v.daysToDue <= 7 },
  { key: 'mes', title: 'Até 30 dias', test: (v) => v.daysToDue > 7 && v.daysToDue <= 30 },
  { key: 'depois', title: 'Mais adiante', test: (v) => v.daysToDue > 30 },
];

/** Entra (+), sai (−) ou só troca de conta (transferência). */
const MOVEMENT_SIGN: Record<MovementKind, 1 | -1 | 0> = {
  transferencia: 0,
  aporte: 1,
  retirada: -1,
  distribuicao: -1,
  liberacao: 1,
  adiantamento: 1,
};

type FeedItem = {
  id: string;
  date: string;
  icon: IconName;
  title: string;
  subtitle: string;
  cents: number;
  sign: 1 | -1 | 0;
  status: PaymentStatus;
  onPress: () => void;
};

const sum = (list: InstallmentView[]) => list.reduce((acc, v) => acc + v.openCents, 0);

/**
 * Financeiro dos sócios, no formato dos apps de banco: saldo em destaque, atalhos, a situação
 * das contas em blocos que filtram e a lista por faixa de vencimento. Filtros finos ficam num
 * painel; gestão e cadastros, numa grade no fim. A seleção junta parcelas da mesma operação
 * para uma baixa só (ex.: um Pix que quita duas notas do mesmo fornecedor).
 */
export default function FinanceiroScreen() {
  const app = useApp();
  const p = usePalette();
  const [tab, setTab] = useState<Tab>('pagar');
  const [period, setPeriod] = useState<Period>('todas');
  const [counterparty, setCounterparty] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [selecting, setSelecting] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [feedLimit, setFeedLimit] = useState(30);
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

  const scopedOps = new Set(financeFarms.map((f) => f.operationId));
  const firstOperation = financeFarms[0].operationId;
  const accounts = app.accounts.filter((a) => scopedOps.has(a.operationId) && a.active);
  const balance = accounts.filter(isCashAccount).reduce((acc, a) => acc + app.accountBalance(a.id), 0);
  const cardDebt = accounts.filter((a) => !isCashAccount(a)).reduce((acc, a) => acc + Math.max(0, -app.accountBalance(a.id)), 0);
  const within30 = (d: PaymentDirection) => sum(app.installments.filter((v) => v.direction === d && v.openCents > 0 && v.daysToDue <= 30));

  const direction: PaymentDirection = tab === 'receber' ? 'receber' : 'pagar';
  const views = app.installments.filter((v) => v.direction === direction);
  const openViews = views.filter((v) => v.openCents > 0);
  const open = openViews
    .filter((v) => inPeriod(v, period) && (!counterparty || (v.counterparty || 'Sem nome') === counterparty) && (!category || v.categoryName === category))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title));
  const summary = dueSummary(views, direction);
  const counterparties = [...new Set(openViews.map((v) => v.counterparty || 'Sem nome'))].sort();
  const categories = [...new Set(openViews.map((v) => v.categoryName).filter(Boolean))].sort();
  const extraPeriod = period === '15' || period === '30';
  const filterCount = Number(extraPeriod) + Number(!!counterparty) + Number(!!category);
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
  const stopSelecting = () => {
    setSelecting(false);
    setSelected([]);
  };
  const previstas = direction === 'pagar' ? app.occurrences.filter((o) => !o.entryId && o.daysToDue <= 30) : [];
  const pay = (ids: string[]) => router.push({ pathname: '/financeiro/baixa', params: { parcelas: ids.join(','), direcao: direction } });
  const clearFilters = () => {
    setPeriod('todas');
    setCounterparty(null);
    setCategory(null);
  };

  const feed: FeedItem[] = [
    ...app.payments
      .filter((x) => scopedOps.has(x.operationId))
      .map((x): FeedItem => {
        const first = app.installments.find((v) => v.id === installmentId(x.items[0].entryId, x.items[0].index));
        const account = x.partnerId
          ? `${app.userName(x.partnerId).split(' ')[0]} (próprio bolso)`
          : x.advanceId
            ? 'Adiantamento'
            : (app.accounts.find((a) => a.id === x.accountId)?.name ?? 'Conta');
        return {
          id: x.id,
          date: x.paidAt,
          icon: x.direction === 'pagar' ? 'arrow-up-right' : 'arrow-bottom-left',
          title: `${first?.title ?? (x.direction === 'pagar' ? 'Pagamento' : 'Recebimento')}${x.items.length > 1 ? ` +${x.items.length - 1}` : ''}`,
          subtitle: `${account} · ${METHOD_LABEL[x.method]}`,
          cents: paymentTotal(x),
          sign: x.direction === 'pagar' ? -1 : 1,
          status: x.status,
          onPress: () => router.push({ pathname: '/financeiro/parcela/[id]', params: { id: installmentId(x.items[0].entryId, x.items[0].index) } }),
        };
      }),
    ...app.movements
      .filter((m) => scopedOps.has(m.operationId))
      .map((m): FeedItem => {
        const from = app.accounts.find((a) => a.id === m.fromAccountId)?.name;
        const to = app.accounts.find((a) => a.id === m.toAccountId)?.name;
        return {
          id: m.id,
          date: m.occurredAt,
          icon: 'swap-horizontal',
          title: `${MOVEMENT_LABEL[m.kind]}${m.partnerId ? ` · ${app.userName(m.partnerId).split(' ')[0]}` : ''}`,
          subtitle: [from, to].filter(Boolean).join(' → ') || 'Movimentação',
          cents: m.cents,
          sign: MOVEMENT_SIGN[m.kind],
          status: m.status,
          onPress: () => router.push({ pathname: '/financeiro/movimento/[id]', params: { id: m.id } }),
        };
      }),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const feedShown = feed.slice(0, feedLimit);
  const feedMonths = [...new Set(feedShown.map((f) => f.date.slice(0, 7)))];

  const tools = [
    { icon: 'bank-outline' as const, label: 'Contas e saldos', hint: plural(accounts.length, 'conta', 'contas'), onPress: () => router.push('/financeiro/contas') },
    { icon: 'chart-box-outline' as const, label: 'Relatórios', hint: 'DRE e gastos', onPress: () => router.push('/financeiro/relatorios') },
    { icon: 'account-cash-outline' as const, label: 'Sócios', hint: 'Aportes e retiradas', onPress: () => router.push('/financeiro/socios') },
    {
      icon: 'bank-transfer-in' as const,
      label: 'Financiamentos',
      hint: plural(app.financings.filter((f) => scopedOps.has(f.operationId)).length, 'contrato', 'contratos'),
      onPress: () => router.push('/financeiro/financiamentos'),
    },
    { icon: 'calendar-sync' as const, label: 'Recorrentes', hint: 'Salário, energia', onPress: () => router.push('/financeiro/recorrencias') },
    { icon: 'target' as const, label: 'Orçamento', hint: 'Orçado × real', onPress: () => router.push('/financeiro/orcamento') },
    { icon: 'bank-check' as const, label: 'Conciliação', hint: 'Extrato OFX/CSV', onPress: () => router.push('/financeiro/conciliacao') },
    {
      icon: 'card-account-details-outline' as const,
      label: 'Fornecedores',
      hint: plural(app.counterparties.filter((c) => scopedOps.has(c.operationId)).length, 'contato', 'contatos'),
      onPress: () => router.push('/financeiro/contatos'),
    },
    { icon: 'shape-outline' as const, label: 'Plano de contas', hint: 'Categorias', onPress: () => router.push('/financeiro/categorias') },
    { icon: 'file-table-outline' as const, label: 'Importar', hint: 'Planilha e saldos', onPress: () => router.push('/financeiro/importar') },
  ];

  return (
    <Screen
      footer={
        tab !== 'baixas' && selecting && selected.length > 0 ? (
          <SelectionBar summary={`${plural(selected.length, 'parcela escolhida', 'parcelas escolhidas')} · ${formatCents(chosen.reduce((acc, v) => acc + v.openCents, 0))}`}>
            <Button title="Renegociar" variant="secondary" onPress={() => router.push({ pathname: '/financeiro/renegociar', params: { parcelas: selected.join(',') } })} />
            <Button title={direction === 'pagar' ? 'Pagar' : 'Receber'} icon="check" onPress={() => pay(selected)} style={styles.grow} />
          </SelectionBar>
        ) : undefined
      }>
      <BalanceHero balance={balance} accounts={accounts.length} cardDebt={cardDebt} payable30={within30('pagar')} receivable30={within30('receber')} />

      <QuickActions
        actions={[
          { icon: 'cash-minus', label: 'Despesa', onPress: () => router.push('/novo/despesa') },
          { icon: 'cash-plus', label: 'Receita', onPress: () => router.push('/novo/receita') },
          { icon: 'swap-horizontal', label: 'Movimentar', onPress: () => router.push({ pathname: '/financeiro/movimentar', params: { operacao: firstOperation } }) },
          { icon: 'chart-timeline-variant', label: 'Fluxo de caixa', onPress: () => router.push('/financeiro/fluxo') },
        ]}
      />

      <PendingPurchases lots={app.pendingPurchases} compact />

      <View style={styles.block}>
        <ToggleGroup<Tab>
          accessibilityLabel="Contas"
          options={[
            { value: 'pagar', label: 'A pagar' },
            { value: 'receber', label: 'A receber' },
            { value: 'baixas', label: 'Baixas' },
          ]}
          value={tab}
          onChange={(next) => {
            setTab(next);
            stopSelecting();
            clearFilters();
          }}
        />

        {tab !== 'baixas' ? (
          <>
            <StatusTiles
              tiles={[
                { key: 'vencidas', label: 'Vencidas', cents: summary.overdueCents, count: summary.overdueCount, tone: 'danger', selected: period === 'vencidas', onPress: () => setPeriod(period === 'vencidas' ? 'todas' : 'vencidas') },
                { key: '7', label: '7 dias', cents: summary.next7Cents, count: summary.next7Count, tone: 'warning', selected: period === '7', onPress: () => setPeriod(period === '7' ? 'todas' : '7') },
                { key: 'todas', label: direction === 'pagar' ? 'Em aberto' : 'A receber', cents: summary.openCents, count: openViews.length, tone: 'neutral', selected: period === 'todas', onPress: () => setPeriod('todas') },
              ]}
            />

            {openViews.length > 0 ? (
              <View style={styles.toolbar}>
                <PillButton icon="tune-variant" label="Filtrar" count={filterCount} active={filterCount > 0} onPress={() => setFiltersOpen(true)} />
                <PillButton
                  icon={selecting ? 'close' : 'checkbox-multiple-marked-outline'}
                  label={selecting ? 'Cancelar' : 'Selecionar'}
                  active={selecting}
                  onPress={() => (selecting ? stopSelecting() : setSelecting(true))}
                />
              </View>
            ) : null}

            {filterCount > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tags}>
                {extraPeriod ? <FilterTag label={PERIODS.find((x) => x.value === period)?.label ?? ''} onRemove={() => setPeriod('todas')} /> : null}
                {counterparty ? <FilterTag label={counterparty} onRemove={() => setCounterparty(null)} /> : null}
                {category ? <FilterTag label={category} onRemove={() => setCategory(null)} /> : null}
              </ScrollView>
            ) : null}

            {selecting ? (
              <Note icon="gesture-tap">Toque nas parcelas pagas juntas, da mesma operação. Depois informe a conta, a data e os acréscimos.</Note>
            ) : null}
          </>
        ) : null}
      </View>

      {tab !== 'baixas' ? (
        <>
          {open.length === 0 ? (
            <EmptyState
              icon={openViews.length > 0 ? 'filter-off-outline' : direction === 'pagar' ? 'cash-check' : 'cash-plus'}
              title={openViews.length > 0 ? 'Nada neste filtro' : direction === 'pagar' ? 'Nenhuma conta a pagar' : 'Nada a receber'}
              message={
                openViews.length > 0
                  ? 'Mude o período ou limpe os filtros para ver as outras parcelas.'
                  : direction === 'pagar'
                    ? app.pendingPurchases.length > 0
                      ? 'Há compras com pagamento não informado acima. Confira como foram ou serão pagas para completar o financeiro.'
                      : 'Cada despesa aprovada vira conta a pagar, com as parcelas que você informou.'
                    : 'Cada venda aprovada vira conta a receber, à vista ou nas parcelas combinadas.'
              }>
              {openViews.length > 0 ? (
                <Button title="Limpar filtros" variant="secondary" icon="filter-remove-outline" onPress={clearFilters} />
              ) : direction === 'pagar' && !views.length ? (
                <Button title="Registrar despesa" variant="secondary" icon="plus" onPress={() => router.push('/novo/despesa')} />
              ) : null}
            </EmptyState>
          ) : (
            BUCKETS.map((bucket) => {
              const items = open.filter(bucket.test);
              if (items.length === 0) return null;
              return (
                <Section key={bucket.key} title={`${bucket.title} · ${formatCents(sum(items))}`}>
                  <Group>
                    {items.map((v) => (
                      <InstallmentRow
                        key={v.id}
                        view={v}
                        selected={selecting ? selected.includes(v.id) : undefined}
                        onPress={selecting ? (operationId && v.operationId !== operationId ? () => undefined : () => toggle(v)) : undefined}
                      />
                    ))}
                  </Group>
                </Section>
              );
            })
          )}

          {previstas.length > 0 ? (
            <Section title="Recorrentes a lançar" action={{ label: 'Ver todas', onPress: () => router.push('/financeiro/recorrencias') }}>
              <Group>
                {previstas.slice(0, 3).map((o) => (
                  <ListRow
                    key={o.id}
                    leading={<DueDateTile date={o.dueDate} tone={o.daysToDue < 0 ? 'danger' : 'info'} />}
                    accessibilityLabel={`${o.title}, ${formatCents(o.cents)}, vence ${formatDate(o.dueDate)}. Lançar a despesa do mês`}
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
                        <AppText variant="caption" tone="muted" style={styles.flex} numberOfLines={1}>
                          {`${monthTitle(`${o.month}-01`).split(' de ')[0]} · toque para lançar`}
                        </AppText>
                        <StatusText label="Prevista" tone="info" />
                      </View>
                    }
                    onPress={() => router.push({ pathname: '/novo/despesa', params: { recorrencia: o.recurrenceId, mes: o.month } })}
                  />
                ))}
              </Group>
            </Section>
          ) : null}

          {waiting > 0 ? (
            <Note icon="account-clock-outline">{`${plural(waiting, 'lançamento aguarda', 'lançamentos aguardam')} aprovação. A conta aparece aqui quando for aprovada.`}</Note>
          ) : null}
        </>
      ) : feed.length === 0 ? (
        <EmptyState icon="history" title="Nenhuma baixa ainda" message="Pagamentos, recebimentos e movimentações registrados aparecem aqui, com a conta e o comprovante." />
      ) : (
        <>
          {feedMonths.map((month) => (
            <Section key={month} title={monthTitle(`${month}-01`)}>
              <Group>
                {feedShown
                  .filter((f) => f.date.startsWith(month))
                  .map((f) => {
                    const meta = PAYMENT_STATUS[f.status];
                    const tone: Tone = f.sign > 0 ? 'success' : 'neutral';
                    const voided = f.status === 'estornado' || f.status === 'descartado';
                    return (
                      <ListRow
                        key={f.id}
                        leading={<IconTile name={f.icon} tone={tone} size={40} />}
                        accessibilityLabel={`${f.title}, ${f.sign < 0 ? 'saída' : f.sign > 0 ? 'entrada' : 'transferência'} de ${formatCents(f.cents)}, ${formatDate(f.date)}, ${meta.label}`}
                        title={
                          <View style={styles.titleRow}>
                            <AppText variant="bodyStrong" style={styles.flex} numberOfLines={2}>
                              {f.title}
                            </AppText>
                            <AppText
                              variant="bodyStrong"
                              numeric
                              style={[{ color: f.sign > 0 ? p.success : p.text }, voided && styles.voided]}>
                              {`${f.sign > 0 ? '+ ' : f.sign < 0 ? '− ' : ''}${formatCents(f.cents)}`}
                            </AppText>
                          </View>
                        }
                        subtitle={
                          <View style={styles.titleRow}>
                            <AppText variant="caption" tone="muted" style={styles.flex} numberOfLines={1}>
                              {`${formatDate(f.date).slice(0, 5)} · ${f.subtitle}`}
                            </AppText>
                            {f.status !== 'efetivado' ? <StatusText label={meta.label} tone={meta.tone} /> : null}
                          </View>
                        }
                        onPress={f.onPress}
                      />
                    );
                  })}
              </Group>
            </Section>
          ))}
          {feed.length > feedShown.length ? (
            <Button title={`Mostrar mais ${Math.min(30, feed.length - feedShown.length)}`} variant="secondary" onPress={() => setFeedLimit(feedLimit + 30)} />
          ) : null}
        </>
      )}

      <Section title="Gestão e cadastros">
        <ToolGrid tools={tools} />
      </Section>

      <Sheet
        visible={filtersOpen}
        title="Filtrar contas"
        onClose={() => setFiltersOpen(false)}
        footer={
          <>
            <Button title="Limpar" variant="secondary" onPress={clearFilters} disabled={filterCount === 0 && period === 'todas'} />
            <Button title={`Ver ${plural(open.length, 'parcela', 'parcelas')}`} onPress={() => setFiltersOpen(false)} style={styles.grow} />
          </>
        }>
        <SheetGroup title="Vencimento">
          {PERIODS.map((x) => (
            <Chip key={x.value} label={x.label} selected={period === x.value} onPress={() => setPeriod(x.value)} />
          ))}
        </SheetGroup>
        {counterparties.length > 1 ? (
          <SheetGroup title={direction === 'pagar' ? 'Fornecedor' : 'Cliente'}>
            <Chip label="Todos" selected={!counterparty} onPress={() => setCounterparty(null)} />
            {counterparties.map((c) => (
              <Chip key={c} label={c} selected={counterparty === c} onPress={() => setCounterparty(c)} />
            ))}
          </SheetGroup>
        ) : null}
        {categories.length > 1 ? (
          <SheetGroup title="Categoria">
            <Chip label="Todas" selected={!category} onPress={() => setCategory(null)} />
            {categories.map((c) => (
              <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
            ))}
          </SheetGroup>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flexGrow: 2 },
  block: { gap: space.md },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: space.sm },
  tags: { gap: space.sm },
  titleRow: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  voided: { textDecorationLine: 'line-through', opacity: 0.6 },
});
