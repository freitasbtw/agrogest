import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatDate, formatDateShort } from '@/domain/dates';
import { formatNumber, plural } from '@/domain/format';
import type { GmdSummary, OccupancyEvent, PastureStay } from '@/domain/pasture';
import type { Entry } from '@/domain/types';
import { useApp } from '@/state/app-state';
import { radius, space, usePalette } from '@/theme';

import { EntryStatusText } from './status';
import { Badge, Note } from './ui/controls';
import { Card, ListRow } from './ui/layout';
import { AppText } from './ui/text';

/** "≈ 0,85 kg/dia": o "≈" marca qualquer estimativa visual na base. */
export function formatPastureGmd(gmd: GmdSummary): string {
  return `${gmd.estimated ? '≈' : ''}${formatNumber(gmd.gmdKg, 2)} kg/dia`;
}

/** Base do cálculo sempre visível: sem ela, o número induz a conclusões erradas. */
export function gmdBase(gmd: GmdSummary): string {
  return [
    plural(gmd.intervals, 'intervalo de pesagens', 'intervalos de pesagens'),
    plural(gmd.lots, 'lote', 'lotes'),
    `${formatNumber(gmd.headDays)} cabeça-dias`,
    `${formatDateShort(gmd.from)} a ${formatDate(gmd.to)}`,
  ].join(' · ');
}

/** GMD do pasto, ou "Dados insuficientes" com o motivo. Nunca inventa desempenho. */
export function GmdCard({ gmd, insufficient, title = 'Ganho médio diário no pasto' }: { gmd: GmdSummary | null; insufficient: string | null; title?: string }) {
  const p = usePalette();
  return (
    <Card style={styles.card}>
      <AppText variant="caption" tone="muted">
        {title}
      </AppText>
      {gmd ? (
        <>
          <AppText variant="title" numeric>
            {formatPastureGmd(gmd)}
          </AppText>
          <AppText variant="caption" tone="muted">
            por cabeça · {gmdBase(gmd)}
          </AppText>
          <View style={styles.badges}>
            {gmd.estimated ? <Badge label="Inclui estimativa visual" tone="warning" /> : <Badge label="Só pesagens medidas" tone="success" />}
            {gmd.sample ? <Badge label="Amostra parcial do grupo" /> : null}
            {gmd.categories.map((c) => (
              <Badge key={c} label={c} />
            ))}
          </View>
        </>
      ) : (
        <>
          <AppText variant="title" style={{ color: p.textFaint }}>
            Dados insuficientes
          </AppText>
          {insufficient ? (
            <AppText variant="caption" tone="muted">
              {insufficient}
            </AppText>
          ) : null}
        </>
      )}
    </Card>
  );
}

/** Como ler a comparação: período, animais e manejo pesam tanto quanto o capim. */
export function GmdReadingNote() {
  return (
    <Note icon="information-outline" title="Como o GMD por pasto é calculado">
      Só entram duas pesagens do mesmo grupo de animais, no mesmo pasto e sem mudança de pasto ou de composição entre elas. Compare
      pastos com período, categoria e quantidade de animais parecidos: suplementação e manejo também influenciam o resultado.
    </Note>
  );
}

const EVENT_LABEL: Record<OccupancyEvent['type'], string> = {
  entrada: 'Entrada do lote',
  chegada: 'Chegou',
  saida: 'Saiu',
  morte: 'Morte',
  venda: 'Venda',
  transferencia: 'Transferência para outra fazenda',
};

export function OccupancyEventRow({ event }: { event: OccupancyEvent }) {
  const app = useApp();
  const lot = app.lotSummary(event.lotId)?.lot;
  const incoming = event.type === 'entrada' || event.type === 'chegada';
  const detail =
    event.type === 'chegada' && event.otherPastureId
      ? `de ${app.pastureName(event.otherPastureId)}`
      : event.type === 'saida' && event.otherPastureId
        ? `para ${app.pastureName(event.otherPastureId)}`
        : null;
  return (
    <ListRow
      icon={incoming ? 'arrow-down-bold-circle-outline' : 'arrow-up-bold-circle-outline'}
      iconTone={incoming ? 'success' : 'neutral'}
      title={`${EVENT_LABEL[event.type]}${detail ? ` ${detail}` : ''}`}
      subtitle={`${formatDate(event.date)} · Origem ${lot?.code ?? '—'}${event.apportioned ? ' · baixa apropriada entre pastos' : ''}`}
      right={
        <AppText variant="bodyStrong" numeric>
          {incoming ? '+' : '−'}
          {event.heads}
        </AppText>
      }
      onPress={event.entryId ? () => router.push({ pathname: '/lancamento/[id]', params: { id: event.entryId! } }) : undefined}
    />
  );
}

export function StayRow({ stay, showPasture }: { stay: PastureStay; showPasture?: boolean }) {
  const app = useApp();
  const lot = app.lotSummary(stay.lotId)?.lot;
  const title = showPasture ? app.pastureName(stay.pastureId) : `Origem ${lot?.code ?? '—'}`;
  return (
    <ListRow
      icon="calendar-range"
      title={title}
      subtitle={`${formatDate(stay.start)} a ${stay.end ? formatDate(stay.end) : 'hoje'} · ${plural(stay.days, 'dia', 'dias')} · até ${plural(stay.maxHeads, 'cabeça', 'cabeças')}`}
      right={
        <View style={styles.right}>
          <AppText variant="bodyStrong" numeric>
            {formatNumber(stay.headDays)}
          </AppText>
          <AppText variant="caption" tone="faint">
            cab.-dia
          </AppText>
        </View>
      }
      onPress={lot ? () => router.push({ pathname: '/lote/[id]', params: { id: lot.id } }) : undefined}
    />
  );
}

/** Movimentação registrada, com situação de aprovação: pendente nunca vira saldo definitivo. */
export function MoveRow({ entry }: { entry: Entry }) {
  const app = useApp();
  if (entry.kind !== 'manejo') return null;
  const lot = app.lotSummary(entry.payload.lotId)?.lot;
  return (
    <ListRow
      icon="swap-horizontal"
      title={`${app.pastureName(entry.payload.fromPastureId)} → ${app.pastureName(entry.payload.toPastureId)}`}
      subtitle={
        <View style={styles.sub}>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {formatDate(entry.occurredAt)} · Origem {lot?.code ?? '—'} · {app.userName(entry.authorId).split(' ')[0]}
          </AppText>
          {entry.pendingDecision ? <Badge label="Decisão offline" tone="info" /> : <EntryStatusText entry={entry} />}
        </View>
      }
      right={
        <View style={styles.right}>
          <AppText variant="heading" numeric>
            {entry.payload.heads}
          </AppText>
          <AppText variant="caption" tone="faint">
            cab.
          </AppText>
        </View>
      }
      onPress={() => router.push({ pathname: '/lancamento/[id]', params: { id: entry.id } })}
    />
  );
}

export function MetricTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  const p = usePalette();
  return (
    <View style={[styles.metric, { backgroundColor: p.fill }]}>
      <AppText variant="caption" tone="muted" numberOfLines={1}>
        {label}
      </AppText>
      <AppText variant="heading" numeric numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      {hint ? (
        <AppText variant="caption" tone="faint" numberOfLines={1}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export function MetricGrid({ children }: { children: ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { gap: space.xs },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: space.xs },
  right: { alignItems: 'flex-end' },
  sub: { gap: 3, marginTop: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  metric: { flexBasis: '30%', flexGrow: 1, borderRadius: radius.lg, paddingHorizontal: space.sm + 2, paddingVertical: space.sm, gap: 2 },
});
