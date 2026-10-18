import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { Card } from '@/components/gluestack/card';
import { HStack } from '@/components/gluestack/hstack';
import { Pressable } from '@/components/gluestack/pressable';
import { Text } from '@/components/gluestack/text';
import { VStack } from '@/components/gluestack/vstack';
import { formatGmd } from '@/components/rows';
import { HISTORY_LABEL } from '@/components/status';
import { Group, ListRow, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { CRITERION_LABEL } from '@/domain/allocation';
import { formatDateShort, formatDateTime } from '@/domain/dates';
import { formatCents, formatNumber } from '@/domain/format';
import { byOccurrence, lotAllocations } from '@/domain/lot-metrics';
import { useApp } from '@/state/app-state';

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
          <Card className="gap-0 overflow-hidden p-0">
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View>
                <HStack className="px-2">
                  {COLUMNS.map((c) => (
                    <Text key={c.key} size="sm" className="px-1.5 py-2.5 text-faint" style={{ width: c.width }}>
                      {c.label}
                    </Text>
                  ))}
                </HStack>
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
                      className="flex-row border-t border-border px-2 data-[active=true]:bg-secondary">
                      {cells.map((cell, i) => (
                        <Text key={COLUMNS[i].key} className="px-1.5 py-2.5 tabular-nums" style={{ width: COLUMNS[i].width }}>
                          {cell}
                        </Text>
                      ))}
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </Card>
          <Text size="sm" className="text-faint">
            ≈ peso estimado. Resultados só das vendas aprovadas.
          </Text>
        </Section>
      </FadeIn>

      <FadeIn index={2}>
        <Section title="Rateios recentes">
          <Group>
            {allocationsRecent.map((entry) => (
              <ListRow
                key={entry.id}
                title={
                  <Text numberOfLines={1} className="font-semibold">
                    {entry.title}
                  </Text>
                }
                subtitle={`${'criterion' in entry.payload ? CRITERION_LABEL[entry.payload.criterion] : ''} · ${lotAllocations(entry)
                  .map((a) => app.lotSummary(a.lotId)?.lot.code)
                  .join(', ')} · ${formatDateShort(entry.occurredAt)}`}
                right={
                  app.canSeeFinance(entry.operationId) ? (
                    <Text className="font-semibold tabular-nums">
                      {formatCents(lotAllocations(entry).reduce((acc, a) => acc + a.cents, 0))}
                    </Text>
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
          <Card>
            {trail.map(({ entry, item }, i) => (
              <Pressable
                key={`${entry.id}-${i}`}
                accessibilityRole="link"
                onPress={() => router.push({ pathname: '/lancamento/[id]', params: { id: entry.id } })}
                className="flex-row gap-3 data-[active=true]:opacity-70">
                <View className={i === 0 ? 'mt-[5px] h-2 w-2 rounded-full bg-primary' : 'mt-[5px] h-2 w-2 rounded-full bg-fill-strong'} />
                <VStack className="flex-1">
                  <Text size="sm">
                    <Text size="sm" className="font-semibold">
                      {app.userName(item.by).split(' ')[0]}
                    </Text>{' '}
                    {HISTORY_LABEL[item.action]} · {entry.title}
                  </Text>
                  <Text size="sm" className="text-faint">
                    {formatDateTime(item.at)}
                  </Text>
                </VStack>
              </Pressable>
            ))}
          </Card>
        </Section>
      </FadeIn>
    </>
  );
}
