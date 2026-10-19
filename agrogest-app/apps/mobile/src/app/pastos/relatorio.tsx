import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BarChart } from '@/components/bar-chart';
import { pastureCaption } from '@/components/pasture-form';
import { formatPastureGmd, gmdBase, GmdCard, GmdReadingNote, MetricGrid, MetricTile, MoveRow } from '@/components/pasture-report';
import { Chip, ChipRow, Note, Segmented } from '@/components/ui/controls';
import { DateField } from '@/components/ui/form';
import { Card, EmptyState, Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { addDays, addMonths, formatDate } from '@/domain/dates';
import { formatNumber, plural } from '@/domain/format';
import type { PastureFilter } from '@/domain/pasture';
import { useApp } from '@/state/app-state';
import { space } from '@/theme';

type Tab = 'ocupacao' | 'movimentacoes' | 'gmd';
type Period = '30' | '90' | '365' | 'tudo' | 'outro';

const PERIODS: { value: Period; label: string }[] = [
  { value: '30', label: '30 dias' },
  { value: '90', label: '90 dias' },
  { value: '365', label: '12 meses' },
  { value: 'tudo', label: 'Tudo' },
  { value: 'outro', label: 'Escolher' },
];

/** Ocupação, histórico de movimentações e comparação de GMD por pasto e capim, com filtros. */
export default function RelatorioPastosScreen() {
  const app = useApp();
  const params = useLocalSearchParams<{ fazenda?: string }>();
  const [tab, setTab] = useState<Tab>('ocupacao');
  const [farmId, setFarmId] = useState<string | null>(params.fazenda ?? app.contextFarm?.id ?? null);
  const [pastureId, setPastureId] = useState<string | null>(null);
  const [lotId, setLotId] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [measuredOnly, setMeasuredOnly] = useState(false);
  const [period, setPeriod] = useState<Period>('tudo');
  const [customFrom, setCustomFrom] = useState(() => addMonths(app.today, -3));
  const [customTo, setCustomTo] = useState(app.today);

  const farms = farmId ? app.visibleFarms.filter((f) => f.id === farmId) : app.visibleFarms;
  const farmIds = farms.map((f) => f.id);
  if (farms.length === 0) {
    return (
      <Screen>
        <EmptyState icon="barn" title="Nenhuma fazenda" message="Crie uma fazenda e cadastre os pastos para ver o relatório." />
      </Screen>
    );
  }

  const from = period === 'tudo' ? null : period === 'outro' ? customFrom : addDays(app.today, -Number(period));
  const to = period === 'outro' ? customTo : null;
  const filter: PastureFilter = { from, to, lotId, category, measuredOnly };
  const result = app.pastureReport(farmIds, filter);
  const reports = result.reports.filter((r) => !pastureId || r.pastureId === pastureId).filter((r) => r.pasture || r.headDays > 0);
  const lots = app.visibleFarms.filter((f) => farmIds.includes(f.id)).flatMap((f) => app.farmLotSummaries(f.id));
  const categories = [...new Set(lots.map((s) => s.lot.category))].sort();
  const pastures = app.pastures.filter((p) => farmIds.includes(p.farmId)).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const inPeriod = (date: string) => (!from || date >= from) && (!to || date <= to);
  const moves = app.visibleEntries
    .filter((e) => e.kind === 'manejo' && farmIds.includes(e.farmId) && e.status !== 'rascunho' && inPeriod(e.occurredAt))
    .filter((e) => e.kind === 'manejo' && (!lotId || e.payload.lotId === lotId) && (!pastureId || e.payload.fromPastureId === pastureId || e.payload.toPastureId === pastureId))
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || b.createdAt.localeCompare(a.createdAt));
  const ranked = reports.filter((r) => r.gmd).sort((a, b) => b.gmd!.gmdKg - a.gmd!.gmdKg);
  const missing = reports.filter((r) => !r.gmd && r.pasture);
  const headDays = reports.reduce((acc, r) => acc + r.headDays, 0);
  const heads = reports.reduce((acc, r) => acc + r.currentHeads, 0);
  const periodLabel = from || to ? `${from ? formatDate(from) : 'início'} a ${to ? formatDate(to) : 'hoje'}` : 'todo o histórico';

  return (
    <Screen>
      <View style={styles.filters}>
        {app.visibleFarms.length > 1 ? (
          <ChipRow>
            <Chip label="Todas as fazendas" selected={farmId === null} onPress={() => { setFarmId(null); setPastureId(null); setLotId(null); }} />
            {app.visibleFarms.map((f) => (
              <Chip key={f.id} label={f.name} selected={farmId === f.id} onPress={() => { setFarmId(f.id); setPastureId(null); setLotId(null); }} />
            ))}
          </ChipRow>
        ) : null}
        <ChipRow>
          {PERIODS.map((option) => (
            <Chip key={option.value} label={option.label} selected={period === option.value} onPress={() => setPeriod(option.value)} />
          ))}
        </ChipRow>
        {period === 'outro' ? (
          <View style={styles.dates}>
            <DateField label="De" value={customFrom} onChange={setCustomFrom} error={customFrom > customTo ? 'A data inicial é depois da final.' : null} />
            <DateField label="Até" value={customTo} onChange={setCustomTo} />
          </View>
        ) : null}
        {pastures.length > 1 ? (
          <ChipRow>
            <Chip label="Todos os pastos" selected={pastureId === null} onPress={() => setPastureId(null)} />
            {pastures.map((p) => (
              <Chip key={p.id} label={p.name} selected={pastureId === p.id} onPress={() => setPastureId(p.id)} />
            ))}
          </ChipRow>
        ) : null}
        {lots.length > 1 ? (
          <ChipRow>
            <Chip label="Todos os lotes" selected={lotId === null} onPress={() => setLotId(null)} />
            {lots.map((s) => (
              <Chip key={s.lot.id} label={`Origem ${s.lot.code}`} selected={lotId === s.lot.id} onPress={() => setLotId(s.lot.id)} />
            ))}
          </ChipRow>
        ) : null}
      </View>

      <Segmented
        accessibilityLabel="Visão do relatório"
        options={[
          { value: 'ocupacao', label: 'Ocupação' },
          { value: 'movimentacoes', label: 'Movimentações' },
          { value: 'gmd', label: 'GMD' },
        ]}
        value={tab}
        onChange={setTab}
      />

      <FadeIn key={tab}>
        <View style={styles.tab}>
          {tab === 'ocupacao' ? (
            <>
              <MetricGrid>
                <MetricTile label="Cabeças hoje" value={formatNumber(heads)} hint={plural(reports.filter((r) => r.currentHeads > 0).length, 'pasto ocupado', 'pastos ocupados')} />
                <MetricTile label="Cabeça-dias" value={formatNumber(headDays)} hint={periodLabel} />
              </MetricGrid>
              {reports.length === 0 ? (
                <Note icon="grass">Nenhum pasto cadastrado nas fazendas escolhidas.</Note>
              ) : (
                <Group>
                  {reports.map((r) => (
                    <ListRow
                      key={r.pastureId || 'unknown'}
                      icon="grass"
                      iconTone={r.currentHeads > 0 ? 'accent' : 'neutral'}
                      title={r.pasture?.name ?? app.pastureName(r.pastureId)}
                      subtitle={[
                        r.pasture ? pastureCaption(r.pasture) : null,
                        `Hoje: ${plural(r.currentHeads, 'cabeça', 'cabeças')}${r.currentLots.length ? ` em ${plural(r.currentLots.length, 'lote', 'lotes')}` : ''}${r.headsPerHa !== null ? ` · ${formatNumber(r.headsPerHa, 2)} cab./ha` : ''}`,
                        `No período: ${formatNumber(r.headDays)} cab.-dia · ${plural(r.occupiedDays, 'dia ocupado', 'dias ocupados')} · +${r.headsIn} / −${r.headsOut} cab.`,
                      ]
                        .filter(Boolean)
                        .join('\n')}
                      onPress={r.pasture ? () => router.push({ pathname: '/pastos/[id]', params: { id: r.pastureId } }) : undefined}
                    />
                  ))}
                </Group>
              )}
              <AppText variant="caption" tone="faint">
                Ocupação confirmada: mudanças aguardando aprovação ou envio não entram nos números.
              </AppText>
            </>
          ) : null}

          {tab === 'movimentacoes' ? (
            moves.length === 0 ? (
              <EmptyState icon="swap-horizontal" title="Nenhuma movimentação" message={`Sem mudanças de pasto em ${periodLabel} com estes filtros.`} />
            ) : (
              <Section title={`${plural(moves.length, 'movimentação', 'movimentações')} · ${periodLabel}`}>
                <Group>
                  {moves.map((entry) => (
                    <MoveRow key={entry.id} entry={entry} />
                  ))}
                </Group>
              </Section>
            )
          ) : null}

          {tab === 'gmd' ? (
            <>
              <ChipRow>
                <Chip label="Todas as pesagens" selected={!measuredOnly} onPress={() => setMeasuredOnly(false)} />
                <Chip label="Só medidas na balança" selected={measuredOnly} onPress={() => setMeasuredOnly(true)} />
              </ChipRow>
              {categories.length > 1 ? (
                <ChipRow>
                  <Chip label="Todas as categorias" selected={category === null} onPress={() => setCategory(null)} />
                  {categories.map((c) => (
                    <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
                  ))}
                </ChipRow>
              ) : null}

              {ranked.length >= 2 && ranked.every((r) => r.gmd!.gmdKg > 0) ? (
                <Card>
                  <BarChart
                    accessibilityLabel={`GMD por pasto: ${ranked.map((r) => `${r.pasture?.name} ${formatNumber(r.gmd!.gmdKg, 2)} kg por dia`).join(', ')}`}
                    data={ranked.slice(0, 6).map((r) => ({ key: r.pastureId, label: r.pasture?.name ?? '', value: r.gmd!.gmdKg, estimated: r.gmd!.estimated }))}
                    formatValue={(v) => formatNumber(v, 2)}
                  />
                  <AppText variant="caption" tone="faint">
                    kg por cabeça por dia. Barras vazadas com ≈ incluem estimativa visual.
                  </AppText>
                </Card>
              ) : null}

              <Section title="Por pasto">
                {ranked.length === 0 ? (
                  <GmdCard gmd={null} insufficient="Nenhum pasto tem duas pesagens comparáveis do mesmo grupo dentro dos filtros." title="GMD por pasto" />
                ) : (
                  <Group>
                    {ranked.map((r) => (
                      <ListRow
                        key={r.pastureId}
                        icon="grass"
                        title={r.pasture?.name ?? app.pastureName(r.pastureId)}
                        subtitle={`${r.pasture?.forage || 'Capim não informado'} · ${gmdBase(r.gmd!)}${r.gmd!.sample ? ' · amostra parcial' : ''}${r.gmd!.categories.length ? ` · ${r.gmd!.categories.join(', ')}` : ''}`}
                        right={
                          <AppText variant="bodyStrong" numeric>
                            {formatPastureGmd(r.gmd!)}
                          </AppText>
                        }
                        onPress={r.pasture ? () => router.push({ pathname: '/pastos/[id]', params: { id: r.pastureId } }) : undefined}
                      />
                    ))}
                  </Group>
                )}
              </Section>
              {missing.length > 0 ? (
                <Section title="Dados insuficientes">
                  <Group>
                    {missing.map((r) => (
                      <ListRow key={r.pastureId} icon="help-circle-outline" title={r.pasture!.name} subtitle={r.insufficient ?? ''} />
                    ))}
                  </Group>
                </Section>
              ) : null}

              <Section title="Por tipo de capim">
                {result.byForage.length >= 2 ? (
                  <Group>
                    {result.byForage.map((f) => (
                      <ListRow
                        key={f.key}
                        icon="sprout-outline"
                        title={f.label}
                        subtitle={`${plural(f.pastureIds.length, 'pasto', 'pastos')} · ${gmdBase(f.gmd)}`}
                        right={
                          <AppText variant="bodyStrong" numeric>
                            {formatPastureGmd(f.gmd)}
                          </AppText>
                        }
                      />
                    ))}
                  </Group>
                ) : (
                  <Note icon="sprout-outline">
                    {result.byForage.length === 1
                      ? `Só ${result.byForage[0].label} tem pesagens comparáveis. A comparação aparece com dois tipos de capim com dados.`
                      : 'Nenhum tipo de capim tem pesagens comparáveis ainda.'}
                  </Note>
                )}
              </Section>
              {result.unattributed > 0 ? (
                <Note icon="scale-unbalanced" title={plural(result.unattributed, 'pesagem fora da comparação', 'pesagens fora da comparação')}>
                  Pesagens do lote inteiro feitas enquanto ele estava em mais de um pasto não pertencem a um pasto só.
                </Note>
              ) : null}
              <GmdReadingNote />
            </>
          ) : null}
        </View>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { gap: space.sm },
  dates: { gap: space.md },
  tab: { gap: space.lg },
});
