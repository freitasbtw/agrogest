import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CategoryIcon } from '@/components/cattle-icon';
import { areaLabel } from '@/components/pasture-form';
import { GmdCard, GmdReadingNote, MetricGrid, MetricTile, MoveRow, OccupancyEventRow, StayRow } from '@/components/pasture-report';
import { Badge, IconButton, Note, Segmented } from '@/components/ui/controls';
import { Card, EmptyState, Group, KV, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { formatDate, formatDateShort } from '@/domain/dates';
import { formatNumber, plural } from '@/domain/format';
import { NO_FILTER } from '@/domain/pasture';
import { useApp } from '@/state/app-state';
import { radius, space, usePalette } from '@/theme';

type Tab = 'agora' | 'historico' | 'peso';

export default function PastoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const p = usePalette();
  const [tab, setTab] = useState<Tab>('agora');
  const pasture = app.pasture(id);

  if (!pasture || !app.farm(pasture.farmId)) {
    return (
      <Screen>
        <EmptyState icon="grass" title="Pasto não encontrado" />
      </Screen>
    );
  }
  const farm = app.farm(pasture.farmId)!;
  const report = app.pastureReport([farm.id], NO_FILTER).reports.find((r) => r.pastureId === pasture.id);
  const manage = app.canManagePastures(pasture.operationId);
  const moves = app.visibleEntries.filter(
    (e) => e.kind === 'manejo' && (e.payload.fromPastureId === pasture.id || e.payload.toPastureId === pasture.id) && e.status !== 'rascunho',
  );
  const pending = moves.filter((e) => e.status !== 'aprovado' && e.status !== 'rejeitado');
  const single = report?.currentLots.length === 1 ? report.currentLots[0].lotId : undefined;

  return (
    <Screen>
      <Stack.Screen options={{ title: pasture.name }} />
      <FadeIn index={0}>
        <Card style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.flex}>
              <View style={styles.badges}>
                <Badge label={pasture.active ? 'Ativo' : 'Inativo'} tone={pasture.active ? 'success' : 'neutral'} />
                {pasture.forage ? <Badge label={pasture.forage} tone="accent" icon="grass" /> : <Badge label="Capim não informado" tone="warning" />}
              </View>
              <AppText variant="largeTitle">{pasture.name}</AppText>
              <AppText variant="caption" tone="muted">
                {farm.name} · {areaLabel(pasture)}
              </AppText>
            </View>
            {manage ? (
              <IconButton icon="pencil-outline" accessibilityLabel="Editar pasto" onPress={() => router.push({ pathname: '/pastos/editar', params: { id: pasture.id } })} />
            ) : null}
          </View>
          {pasture.notes ? (
            <AppText variant="caption" tone="muted">
              {pasture.notes}
            </AppText>
          ) : null}
          <MetricGrid>
            <MetricTile label="Cabeças hoje" value={formatNumber(report?.currentHeads ?? 0)} hint={plural(report?.currentLots.length ?? 0, 'lote', 'lotes')} />
            <MetricTile label="Cabeças/ha" value={report?.headsPerHa !== null && report?.headsPerHa !== undefined ? formatNumber(report.headsPerHa, 2) : '—'} hint="não é UA/ha" />
            <MetricTile label="Cabeça-dias" value={formatNumber(report?.headDays ?? 0)} hint={`${plural(report?.occupiedDays ?? 0, 'dia', 'dias')} ocupado`} />
          </MetricGrid>
        </Card>
      </FadeIn>

      {pasture.active && (report?.currentHeads ?? 0) > 0 ? (
        <Group>
          <ListRow
            icon="swap-horizontal"
            iconTone="accent"
            title="Mover animais deste pasto"
            subtitle="Todos ou parte, para outro pasto da fazenda"
            onPress={() => router.push({ pathname: '/novo/manejo', params: { origem: pasture.id, ...(single ? { lote: single } : {}) } })}
          />
        </Group>
      ) : null}
      {pending.length > 0 ? (
        <Note icon="clock-outline" tone="warning">
          {`${plural(pending.length, 'mudança aguarda', 'mudanças aguardam')} aprovação ou envio e ainda não entra na ocupação.`}
        </Note>
      ) : null}

      <Segmented
        accessibilityLabel="Seções do pasto"
        options={[
          { value: 'agora', label: 'Agora' },
          { value: 'historico', label: 'Histórico' },
          { value: 'peso', label: 'Ganho de peso' },
        ]}
        value={tab}
        onChange={setTab}
      />

      <FadeIn key={tab}>
        <View style={styles.tab}>
          {tab === 'agora' ? (
            report && report.currentLots.length > 0 ? (
              <Section title="Lotes no pasto">
                <Group>
                  {report.currentLots.map(({ lotId, heads }) => {
                    const s = app.lotSummary(lotId);
                    if (!s) return null;
                    return (
                      <ListRow
                        key={lotId}
                        leading={
                          <View style={[styles.lotIcon, { backgroundColor: p.fill }]}>
                            <CategoryIcon category={s.lot.category} size={30} />
                          </View>
                        }
                        title={`Origem ${s.lot.code}`}
                        subtitle={`${s.lot.category} · ${s.lastWeighing.method === 'estimado' ? '≈' : ''}${formatNumber(s.lastWeighing.kg)} kg em ${formatDateShort(s.lastWeighing.date)}${s.headsCurrent > heads ? ` · lote com ${s.headsCurrent} no total` : ''}`}
                        right={
                          <AppText variant="heading" numeric>
                            {heads}
                          </AppText>
                        }
                        onPress={() => router.push({ pathname: '/lote/[id]', params: { id: lotId } })}
                      />
                    );
                  })}
                </Group>
              </Section>
            ) : (
              <Note icon="grass" title="Pasto vazio">
                {report?.stays.length ? `Último uso até ${formatDate(report.stays.reduce((max, s) => ((s.end ?? app.today) > max ? (s.end ?? app.today) : max), report.stays[0].start))}.` : 'Nenhum animal passou por aqui ainda.'}
              </Note>
            )
          ) : null}

          {tab === 'historico' ? (
            <>
              <Card>
                <KV label="Entradas" value={plural(report?.headsIn ?? 0, 'cabeça', 'cabeças')} />
                <KV label="Saídas" value={plural(report?.headsOut ?? 0, 'cabeça', 'cabeças')} hint="mudanças, mortes, vendas e transferências" />
                <KV label="Cabeça-dias" value={formatNumber(report?.headDays ?? 0)} strong />
              </Card>
              {report && report.stays.length > 0 ? (
                <Section title="Períodos de ocupação">
                  <Group>
                    {report.stays.map((stay) => (
                      <StayRow key={`${stay.lotId}-${stay.start}`} stay={stay} />
                    ))}
                  </Group>
                </Section>
              ) : null}
              {report && report.events.length > 0 ? (
                <Section title="Entradas e saídas">
                  <Group>
                    {report.events.slice(0, 40).map((event, i) => (
                      <OccupancyEventRow key={`${event.entryId ?? 'entrada'}-${event.lotId}-${event.type}-${i}`} event={event} />
                    ))}
                  </Group>
                </Section>
              ) : null}
              {moves.length > 0 ? (
                <Section title="Mudanças registradas">
                  <Group>
                    {moves.slice(0, 40).map((entry) => (
                      <MoveRow key={entry.id} entry={entry} />
                    ))}
                  </Group>
                </Section>
              ) : null}
            </>
          ) : null}

          {tab === 'peso' ? (
            <>
              <GmdCard gmd={report?.gmd ?? null} insufficient={report?.insufficient ?? 'Nenhum animal passou por este pasto.'} />
              {report && report.intervals.length > 0 ? (
                <Section title="Intervalos usados">
                  <Group>
                    {report.intervals.map((interval) => (
                      <ListRow
                        key={`${interval.lotId}-${interval.from}`}
                        icon={interval.estimated ? 'eye-outline' : 'scale-balance'}
                        title={`Origem ${app.lotSummary(interval.lotId)?.lot.code ?? '—'} · ${interval.estimated ? '≈' : ''}${formatNumber(interval.gmdKg, 2)} kg/dia`}
                        subtitle={`${formatDate(interval.from)} a ${formatDate(interval.to)} · ${plural(interval.days, 'dia', 'dias')} · ${interval.heads} cab. · ${formatNumber(interval.startKg)} → ${formatNumber(interval.endKg)} kg${interval.sample ? ' · amostra' : ''}`}
                      />
                    ))}
                  </Group>
                </Section>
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
  flex: { flex: 1, gap: space.xs },
  hero: { gap: space.md },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginBottom: 2 },
  tab: { gap: space.lg },
  lotIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 3 },
});
