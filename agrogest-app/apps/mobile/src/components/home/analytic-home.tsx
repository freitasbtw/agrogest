import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { formatGmd } from '@/components/rows';
import { HISTORY_LABEL } from '@/components/status';
import { Card, Group, ListRow, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { CRITERION_LABEL } from '@/domain/allocation';
import { formatDateShort, formatDateTime } from '@/domain/dates';
import { formatCents, formatNumber } from '@/domain/format';
import { byOccurrence, lotAllocations } from '@/domain/lot-metrics';
import { useApp } from '@/state/app-state';
import { space, usePalette } from '@/theme';

const COLUMNS = [
  { key: 'lote', label: 'Lote', width: 52 },
  { key: 'cab', label: 'Cab.', width: 48 },
  { key: 'peso', label: 'Peso', width: 64 },
  { key: 'gmd', label: 'GMD', width: 96 },
  { key: 'custo', label: 'Custo/cab.', width: 104 },
  { key: 'real', label: 'Real', width: 104 },
  { key: 'ajust', label: 'C/ pastagem', width: 108 },
];

/** Home Analítica: tabela densa, rateios e trilha de auditoria. */
export function AnalyticHome() {
  const app = useApp();
  const p = usePalette();
  const farmIds = new Set(app.scopedFarms.map((f) => f.id));
  const scoped = app.visibleEntries.filter((e) => farmIds.has(e.farmId));
  const allocationsRecent = scoped
    .filter((e) => e.status === 'aprovado' && lotAllocations(e).length > 0)
    .sort(byOccurrence)
    .reverse()
    .slice(0, 4);
  const trail = scoped
    .flatMap((entry) => entry.history.map((item) => ({ entry, item })))
    .sort((a, b) => b.item.at.localeCompare(a.item.at))
    .slice(0, 6);

  return (
    <>
      <FadeIn index={1}>
        <Section title="Lotes de origem">
          <Card style={styles.tableCard}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View>
                <View style={styles.tr}>
                  {COLUMNS.map((c) => (
                    <AppText key={c.key} variant="caption" tone="faint" style={[styles.td, { width: c.width }]}>
                      {c.label}
                    </AppText>
                  ))}
                </View>
                {app.lotSummaries.map((s) => {
                  const finance = app.canSeeFinance(s.lot.operationId);
                  const cells = [
                    s.lot.code,
                    String(s.headsCurrent),
                    `${s.lastWeighing.method === 'estimado' ? '≈' : ''}${formatNumber(s.lastWeighing.kg)}`,
                    formatGmd(s),
                    finance ? (s.headsCurrent > 0 ? formatCents(s.costPerHeadCents) : '—') : '•••',
                    finance ? (s.sales.length > 0 ? formatCents(s.realResultCents) : '—') : '•••',
                    finance ? (s.sales.length > 0 ? formatCents(s.adjustedResultCents) : '—') : '•••',
                  ];
                  return (
                    <Pressable
                      key={s.lot.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Abrir origem ${s.lot.code}`}
                      onPress={() => router.push({ pathname: '/lote/[id]', params: { id: s.lot.id } })}
                      style={({ pressed }) => [
                        styles.tr,
                        { borderTopColor: p.border, borderTopWidth: StyleSheet.hairlineWidth },
                        pressed && { backgroundColor: p.fill },
                      ]}>
                      {cells.map((cell, i) => (
                        <AppText key={COLUMNS[i].key} numeric style={[styles.td, { width: COLUMNS[i].width }]}>
                          {cell}
                        </AppText>
                      ))}
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </Card>
          <AppText variant="caption" tone="faint">
            ≈ peso estimado. Resultados só das vendas aprovadas.
          </AppText>
        </Section>
      </FadeIn>

      <FadeIn index={2}>
        <Section title="Rateios recentes">
          <Group>
            {allocationsRecent.map((entry) => (
              <ListRow
                key={entry.id}
                title={
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {entry.title}
                  </AppText>
                }
                subtitle={`${'criterion' in entry.payload ? CRITERION_LABEL[entry.payload.criterion] : ''} · ${lotAllocations(entry)
                  .map((a) => app.lotSummary(a.lotId)?.lot.code)
                  .join(', ')} · ${formatDateShort(entry.occurredAt)}`}
                right={
                  app.canSeeFinance(entry.operationId) ? (
                    <AppText variant="bodyStrong" numeric>
                      {formatCents(lotAllocations(entry).reduce((acc, a) => acc + a.cents, 0))}
                    </AppText>
                  ) : undefined
                }
                onPress={() => router.push({ pathname: '/lancamento/[id]', params: { id: entry.id } })}
              />
            ))}
          </Group>
        </Section>
      </FadeIn>

      <FadeIn index={3}>
        <Section title="Trilha de auditoria">
          <Card style={styles.trail}>
            {trail.map(({ entry, item }, i) => (
              <Pressable
                key={`${entry.id}-${i}`}
                accessibilityRole="link"
                onPress={() => router.push({ pathname: '/lancamento/[id]', params: { id: entry.id } })}
                style={styles.trailItem}>
                <View style={[styles.trailDot, { backgroundColor: i === 0 ? p.accent : p.fillStrong }]} />
                <View style={styles.flex}>
                  <AppText variant="caption">
                    <AppText variant="caption" style={styles.bold}>
                      {app.userName(item.by).split(' ')[0]}
                    </AppText>{' '}
                    {HISTORY_LABEL[item.action]} · {entry.title}
                  </AppText>
                  <AppText variant="caption" tone="faint">
                    {formatDateTime(item.at)}
                  </AppText>
                </View>
              </Pressable>
            ))}
          </Card>
        </Section>
      </FadeIn>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '600' },
  tableCard: { padding: 0, overflow: 'hidden' },
  tr: { flexDirection: 'row', paddingHorizontal: space.sm },
  td: { paddingVertical: space.sm + 2, paddingHorizontal: space.xs + 2 },
  trail: { gap: space.md },
  trailItem: { flexDirection: 'row', gap: space.md },
  trailDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
});
