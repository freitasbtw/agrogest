import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BarChart } from '@/components/bar-chart';
import { StatsStrip } from '@/components/home/manager-home';
import { formatGmd } from '@/components/rows';
import { WeightTag } from '@/components/status';
import { Button, Note, Segmented } from '@/components/ui/controls';
import { Card, Divider, EmptyState, Group, KV, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText, Icon } from '@/components/ui/text';
import { CRITERION_LABEL } from '@/domain/allocation';
import { formatDate, formatDateShort } from '@/domain/dates';
import { formatCents, formatNumber, plural } from '@/domain/format';
import type { LotSummary } from '@/domain/lot-metrics';
import { useApp } from '@/state/app-state';
import { space, usePalette } from '@/theme';

type Tab = 'resumo' | 'custos' | 'peso' | 'venda';

const TABS: { value: Tab; label: string }[] = [
  { value: 'resumo', label: 'Resumo' },
  { value: 'custos', label: 'Custos' },
  { value: 'peso', label: 'Peso' },
  { value: 'venda', label: 'Venda' },
];

const restricted = (
  <Note icon="lock-outline" title="Valores restritos">
    Seu vínculo nesta operação não inclui custos e resultados.
  </Note>
);

export default function LoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const [tab, setTab] = useState<Tab>('resumo');
  const s = app.lotSummary(id);

  if (!s) {
    return (
      <Screen>
        <EmptyState icon="cow-off" title="Lote não encontrado" />
      </Screen>
    );
  }

  const { lot } = s;
  const finance = app.canSeeFinance(lot.operationId);
  const operationName = app.operation(lot.operationId)?.name;
  // A operação criada junto com a fazenda tem o mesmo nome dela: não repete.
  const operationLabel = operationName !== app.farm(lot.farmId)?.name ? operationName : null;

  return (
    <Screen
      footer={
        s.headsCurrent > 0 ? (
          <>
            <Button
              title="Venda"
              variant="secondary"
              icon="truck-outline"
              onPress={() => router.push({ pathname: '/novo/venda', params: { lote: lot.id } })}
            />
            <Button
              title="Pesagem"
              icon="scale-balance"
              onPress={() => router.push({ pathname: '/novo/pesagem', params: { lote: lot.id } })}
            />
          </>
        ) : undefined
      }>
      <FadeIn index={0} style={styles.header}>
        <AppText variant="caption" tone="muted">
          Lote de origem · {lot.category.toLowerCase()}
          {lot.supplier ? ` de ${lot.supplier}` : ''}
        </AppText>
        <AppText variant="largeTitle">Origem {lot.code}</AppText>
        <AppText variant="caption" tone="muted">
          {[app.farm(lot.farmId)?.name, operationLabel, lot.managementGroup].filter(Boolean).join(' · ')}
        </AppText>
      </FadeIn>

      <FadeIn index={1}>
        <StatsStrip
          items={[
            { label: 'no lote', value: String(s.headsCurrent) },
            { label: 'na compra', value: String(lot.headsPurchased) },
            { label: s.headsDead > 0 ? 'vendidas · mortes' : 'vendidas', value: s.headsDead > 0 ? `${s.headsSold} · ${s.headsDead}` : String(s.headsSold) },
          ]}
        />
      </FadeIn>

      {s.pendingCount > 0 ? (
        <Note icon="clock-outline" tone="warning">
          {`${plural(s.pendingCount, 'lançamento pendente ainda não entra', 'lançamentos pendentes ainda não entram')} nos números.`}
        </Note>
      ) : null}

      <Segmented accessibilityLabel="Seções do lote" options={TABS} value={tab} onChange={setTab} />

      {tab === 'resumo' && ((lot.gtaNumbers?.length ?? 0) > 0 || (lot.invoiceNumbers?.length ?? 0) > 0) ? (
        <Section title="Documentos da compra">
          <Card>
            {(lot.gtaNumbers ?? []).map((number, index) => <KV key={`gta-${index}`} label={`GTA ${index + 1}`} value={number} />)}
            {(lot.invoiceNumbers ?? []).map((number, index) => <KV key={`nf-${index}`} label={`Nota fiscal ${index + 1}`} value={number} />)}
          </Card>
        </Section>
      ) : null}

      <FadeIn key={tab}>
        <View style={styles.tab}>
          {tab === 'resumo' ? <Resumo s={s} finance={finance} /> : null}
          {tab === 'custos' ? (finance ? <Custos s={s} /> : restricted) : null}
          {tab === 'peso' ? <Peso s={s} /> : null}
          {tab === 'venda' ? (finance ? <Venda s={s} /> : restricted) : null}
        </View>
      </FadeIn>
    </Screen>
  );
}

function Resumo({ s, finance }: { s: LotSummary; finance: boolean }) {
  const p = usePalette();
  const first = s.weighings[0];
  const last = s.lastWeighing;
  return (
    <>
      <Card>
        <View style={styles.weightRow}>
          <View style={styles.weightCol}>
            <AppText variant="caption" tone="faint">
              Entrada · {formatDateShort(first.date)}
            </AppText>
            <AppText variant="title" numeric>
              {formatNumber(first.kg)} kg
            </AppText>
            <WeightTag method={first.method} />
          </View>
          <Icon name="arrow-right" size={20} color={p.textFaint} />
          <View style={styles.weightCol}>
            <AppText variant="caption" tone="faint">
              Último · {formatDateShort(last.date)}
            </AppText>
            <AppText variant="title" numeric>
              {last.method === 'estimado' ? '≈' : ''}
              {formatNumber(last.kg)} kg
            </AppText>
            <WeightTag method={last.method} />
          </View>
        </View>
        <Divider />
        <KV label="Ganho médio diário" value={formatGmd(s)} strong hint={s.gmdEstimated ? 'com base em estimativa' : undefined} />
      </Card>
      {finance ? (
        <Card>
          <KV label="Custo acumulado" value={formatCents(s.totalCostCents)} />
          <KV label="Receita realizada" value={formatCents(s.revenueCents)} />
          <Divider />
          <KV label="Resultado real" value={s.sales.length > 0 ? formatCents(s.realResultCents) : '—'} strong hint="dos animais vendidos" />
          <KV
            label="Com aluguel de pastagem"
            value={s.sales.length > 0 ? formatCents(s.adjustedResultCents) : '—'}
            hint="custo de oportunidade, não é caixa"
          />
          {s.headsCurrent > 0 ? (
            <KV label="Custo por cabeça hoje" value={formatCents(s.costPerHeadCents)} hint="dos remanescentes" />
          ) : null}
        </Card>
      ) : (
        restricted
      )}
    </>
  );
}

function Custos({ s }: { s: LotSummary }) {
  const [perHead, setPerHead] = useState(false);
  const div = perHead ? s.lot.headsPurchased : 1;
  const fmt = (cents: number) => formatCents(Math.round(cents / div));
  const soldCost = s.sales.reduce((acc, sale) => acc + sale.soldCostCents, 0);

  return (
    <>
      <Segmented
        accessibilityLabel="Unidade dos custos"
        options={[
          { value: 'total', label: 'Total' },
          { value: 'cabeca', label: 'Por cabeça' },
        ]}
        value={perHead ? 'cabeca' : 'total'}
        onChange={(v) => setPerHead(v === 'cabeca')}
      />
      <Section title="Compra">
        <Card>
          <KV label="Animais" value={fmt(s.lot.purchaseCents)} />
          <KV label="Comissão" value={fmt(s.lot.commissionCents)} />
          <KV label="Frete" value={fmt(s.lot.freightCents)} />
        </Card>
      </Section>
      <Section title="Despesas apropriadas">
        {s.expenseItems.length === 0 ? (
          <AppText tone="faint">Nenhuma aprovada ainda.</AppText>
        ) : (
          <Group>
            {s.expenseItems.map((item) => (
              <ListRow
                key={item.entryId}
                title={item.title}
                subtitle={`${formatDate(item.date)} · ${CRITERION_LABEL[item.criterion].toLowerCase()}`}
                right={
                  <AppText numeric variant="bodyStrong">
                    {fmt(item.cents)}
                  </AppText>
                }
                onPress={() => router.push({ pathname: '/lancamento/[id]', params: { id: item.entryId } })}
              />
            ))}
          </Group>
        )}
      </Section>
      <Card>
        <KV label="Custo acumulado" value={fmt(s.totalCostCents)} strong />
        {soldCost > 0 ? <KV label="Saiu com as vendas" value={`− ${fmt(soldCost)}`} /> : null}
        <KV label="Fica com os remanescentes" value={fmt(s.remainingCostCents)} strong />
      </Card>
      <Note icon="sprout-outline" title={`Aluguel simbólico: ${fmt(s.pastureRentAccruedCents)}`}>
        Cabeça-dia × tarifa da fazenda. Só entra no resultado ajustado; não é caixa.
      </Note>
    </>
  );
}

function Peso({ s }: { s: LotSummary }) {
  return (
    <>
      <Card>
        <BarChart
          accessibilityLabel={`Evolução do peso: ${s.weighings.map((w) => `${formatDate(w.date)} ${w.kg} kg ${w.method}`).join(', ')}`}
          data={s.weighings.map((w, i) => ({
            key: `${w.date}-${i}`,
            label: formatDateShort(w.date),
            value: w.kg,
            estimated: w.method === 'estimado',
          }))}
          formatValue={(v) => formatNumber(v)}
        />
        <AppText variant="caption" tone="faint">
          Barras vazadas com ≈ são estimativas visuais.
        </AppText>
      </Card>
      <Group>
        {[...s.weighings].reverse().map((w, i) => (
          <ListRow
            key={`${w.date}-${i}`}
            title={`${formatNumber(w.kg, 1)} kg`}
            subtitle={`${formatDate(w.date)} · ${w.entryId ? `${w.heads} cab. avaliadas` : 'entrada na compra'}`}
            right={<WeightTag method={w.method} />}
            onPress={w.entryId ? () => router.push({ pathname: '/lancamento/[id]', params: { id: w.entryId! } }) : undefined}
          />
        ))}
      </Group>
    </>
  );
}

function Venda({ s }: { s: LotSummary }) {
  if (s.sales.length === 0) {
    return <EmptyState icon="truck-outline" title="Nenhuma venda aprovada" message="Vendas usam o romaneio e o preço negociado por @." />;
  }
  return (
    <>
      {s.sales.map((sale) => (
        <Section key={sale.entryId} title={`${formatDate(sale.date)} · ${sale.heads} cab. · ${sale.buyer}`}>
          <Card>
            <KV label="Carcaça" value={`${formatNumber(sale.carcassKg)} kg`} hint={`${formatNumber(sale.arrobas, 2)} @`} />
            <KV label="Preço negociado" value={`${formatCents(sale.pricePerArrobaCents)}/@`} />
            <KV label="Receita bruta" value={formatCents(sale.grossCents)} />
            <KV label="Deduções" value={`− ${formatCents(sale.deductionsCents)}`} />
            <KV label="Custo dos vendidos" value={`− ${formatCents(sale.soldCostCents)}`} />
            <Divider />
            <KV label="Resultado real" value={formatCents(sale.realResultCents)} strong />
            <KV label="Com aluguel de pastagem" value={formatCents(sale.adjustedResultCents)} hint={`− ${formatCents(sale.pastureRentCents)} simbólico`} />
          </Card>
        </Section>
      ))}
      {s.headsCurrent > 0 ? (
        <Note>{`Venda parcial não encerra o lote: ${s.headsCurrent} cabeças seguem com ${formatCents(s.costPerHeadCents)} de custo cada.`}</Note>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  header: { gap: 2 },
  tab: { gap: space.lg },
  weightRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  weightCol: { flex: 1, gap: space.xs },
});

