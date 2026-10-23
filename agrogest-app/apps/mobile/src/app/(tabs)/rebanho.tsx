import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/header';
import { LotRow, STALE_WEIGHING_DAYS } from '@/components/rows';
import { Button, IconButton, Segmented } from '@/components/ui/controls';
import { EmptyState, Screen, SectionListScreen, type ListSection } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { formatNumber, plural } from '@/domain/format';
import { staleLots, summarizeHerd, type LotSummary } from '@/domain/lot-metrics';
import { useApp } from '@/state/app-state';
import { radius, space, usePalette } from '@/theme';

type Tab = 'origem' | 'manejo';

export default function RebanhoScreen() {
  const app = useApp();
  const [tab, setTab] = useState<Tab>('origem');
  const lots = app.lotSummaries;
  const { active, closed } = useMemo(() => {
    const active: LotSummary[] = [];
    const closed: LotSummary[] = [];
    for (const summary of lots) {
      if (summary.headsCurrent > 0) active.push(summary);
      else if (summary.headsCurrent === 0) closed.push(summary);
    }
    return { active, closed };
  }, [lots]);
  const hasFarm = app.visibleFarms.length > 0;
  const newLot = () => router.push({ pathname: '/lote/novo', params: app.contextFarm ? { fazenda: app.contextFarm.id } : {} });

  // Por pasto: a ocupação confirmada de hoje. Um lote dividido aparece em cada pasto em que está.
  const groups = useMemo(() => {
    const groups = new Map<string, { key: string; name: string; pastureId: string; heads: number; lots: LotSummary[] }>();
    for (const summary of active) {
      const split = app.lotGroups(summary.lot.id);
      for (const { pastureId, heads } of split.length > 0 ? split : [{ pastureId: summary.lot.pastureId ?? '', heads: summary.headsCurrent }]) {
        const key = `${summary.lot.farmId}:${pastureId}`;
        const group = groups.get(key) ?? { key, name: app.pastureName(pastureId), pastureId, heads: 0, lots: [] };
        group.lots.push(summary);
        group.heads += heads;
        groups.set(key, group);
      }
    }
    return [...groups.values()];
  }, [active, app]);
  const sections: ListSection<LotSummary>[] = tab === 'manejo' && groups.length > 1
    ? groups.map((group) => ({
      key: group.key,
      title: `${group.name} · ${plural(group.heads, 'cabeça', 'cabeças')}`,
      action: app.pasture(group.pastureId) ? {
        label: 'Ver pasto',
        onPress: () => router.push({ pathname: '/pastos/[id]', params: { id: group.pastureId } }),
      } : undefined,
      data: group.lots,
    }))
    : [
      ...(active.length > 0 ? [{ key: 'ativos', title: plural(active.length, 'lote ativo', 'lotes ativos'), data: active }] : []),
      ...(closed.length > 0 ? [{ key: 'encerrados', title: 'Encerrados', data: closed }] : []),
    ];

  if (!hasFarm) {
    return (
      <Screen tab header={<AppHeader title="Rebanho" />}>
        <EmptyState icon="barn" illustration="farm" title="Nenhuma fazenda ainda" message="Os lotes ficam dentro de uma fazenda.">
          <Button title="Criar fazenda" icon="plus" onPress={() => router.push('/fazenda/nova')} />
        </EmptyState>
      </Screen>
    );
  }

  return (
    <SectionListScreen
      resetKey={`${app.contextFarm?.id ?? 'todas'}:${tab}`}
      tab
      sections={sections}
      keyExtractor={(summary) => summary.lot.id}
      renderItem={(summary) => <LotRow summary={summary} />}
      header={<>
        <AppHeader
          title="Rebanho"
          context
          action={lots.length > 0 ? <IconButton icon="plus" accessibilityLabel="Novo lote" onPress={newLot} /> : null}
        />
        {lots.length > 0 ? <>
          <FadeIn index={0}>
            <HerdSummary lots={active} />
          </FadeIn>
          {groups.length > 1 ? (
            <Segmented
              accessibilityLabel="Agrupar lotes"
              options={[
                { value: 'origem', label: 'Por lote' },
                { value: 'manejo', label: 'Por pasto' },
              ]}
              value={tab}
              onChange={setTab}
            />
          ) : null}
        </> : null}
      </>}
      empty={
        <EmptyState
          icon="cow"
          illustration="herd"
          tone="accent"
          title="Nenhum lote aqui"
          message="Um lote reúne os animais que entraram juntos, para acompanhar peso, custos e venda.">
          <Button title="Cadastrar primeiro lote" icon="plus" size="lg" onPress={newLot} />
        </EmptyState>
      }
    />
  );
}

/** Topo do rebanho: o total e o que pede atenção, numa linha só. */
function HerdSummary({ lots }: { lots: LotSummary[] }) {
  const app = useApp();
  const p = usePalette();
  const herd = summarizeHerd(lots);
  const stale = staleLots(lots, app.today, STALE_WEIGHING_DAYS).length;
  return (
    <View style={[styles.summary, { backgroundColor: p.surface, borderColor: p.border }]}>
      <View style={styles.summaryMain}>
        <AppText variant="display" numeric>
          {formatNumber(herd.heads)}
        </AppText>
        <AppText tone="muted">cabeças no rebanho</AppText>
      </View>
      <View style={styles.summarySide}>
        <AppText variant="caption" tone="muted" numeric>
          {herd.avgWeightKg === null ? '' : `${herd.estimated ? '≈' : ''}${formatNumber(herd.avgWeightKg)} kg em média`}
        </AppText>
        {stale > 0 ? (
          <AppText variant="caption" tone="warning">
            {plural(stale, 'lote para pesar', 'lotes para pesar')}
          </AppText>
        ) : (
          <AppText variant="caption" tone="success">
            Pesagens em dia
          </AppText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  summaryMain: { gap: 0, flexGrow: 1 },
  summarySide: { alignItems: 'flex-end', gap: 2, paddingBottom: 4, flexGrow: 1 },
});
