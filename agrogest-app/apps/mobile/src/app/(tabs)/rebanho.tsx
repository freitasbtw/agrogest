import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/header';
import { LotRow, STALE_WEIGHING_DAYS } from '@/components/rows';
import { Button, IconButton, Segmented } from '@/components/ui/controls';
import { EmptyState, Group, Section, Screen } from '@/components/ui/layout';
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
  const active = lots.filter((s) => s.headsCurrent > 0);
  const closed = lots.filter((s) => s.headsCurrent === 0);
  const hasFarm = app.visibleFarms.length > 0;
  const newLot = () => router.push({ pathname: '/lote/novo', params: app.contextFarm ? { fazenda: app.contextFarm.id } : {} });

  const groups = new Map<string, { name: string; farmId: string; lots: LotSummary[] }>();
  for (const s of active) {
    const key = `${s.lot.farmId}:${s.lot.managementGroup}`;
    const group = groups.get(key) ?? { name: s.lot.managementGroup, farmId: s.lot.farmId, lots: [] };
    group.lots.push(s);
    groups.set(key, group);
  }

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
    <Screen
      tab
      header={
        <AppHeader
          title="Rebanho"
          context
          action={lots.length > 0 ? <IconButton icon="plus" accessibilityLabel="Novo lote" onPress={newLot} /> : null}
        />
      }>
      {lots.length === 0 ? (
        <EmptyState
          icon="cow"
          illustration="herd"
          tone="accent"
          title="Nenhum lote aqui"
          message="Um lote reúne os animais que entraram juntos, para acompanhar peso, custos e venda.">
          <Button title="Cadastrar primeiro lote" icon="plus" size="lg" onPress={newLot} />
        </EmptyState>
      ) : (
        <>
          <FadeIn index={0}>
            <HerdSummary lots={active} />
          </FadeIn>
          {groups.size > 1 ? (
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
          {tab === 'origem' || groups.size <= 1 ? (
            <>
              {active.length > 0 ? (
                <FadeIn index={1}>
                  <Section title={plural(active.length, 'lote ativo', 'lotes ativos')}>
                    <Group>
                      {active.map((s) => (
                        <LotRow key={s.lot.id} summary={s} />
                      ))}
                    </Group>
                  </Section>
                </FadeIn>
              ) : null}
              {closed.length > 0 ? (
                <Section title="Encerrados">
                  <Group>
                    {closed.map((s) => (
                      <LotRow key={s.lot.id} summary={s} />
                    ))}
                  </Group>
                </Section>
              ) : null}
            </>
          ) : (
            [...groups.values()].map((group, i) => (
              <FadeIn key={`${group.farmId}:${group.name}`} index={i + 1}>
                <Section title={`${group.name} · ${plural(group.lots.reduce((acc, s) => acc + s.headsCurrent, 0), 'cabeça', 'cabeças')}`}>
                  <Group>
                    {group.lots.map((s) => (
                      <LotRow key={s.lot.id} summary={s} />
                    ))}
                  </Group>
                </Section>
              </FadeIn>
            ))
          )}
        </>
      )}
    </Screen>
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
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  summaryMain: { gap: 0 },
  summarySide: { alignItems: 'flex-end', gap: 2, paddingBottom: 4 },
});
