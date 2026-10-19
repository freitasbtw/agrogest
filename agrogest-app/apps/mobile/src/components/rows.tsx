import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { formatDateShort } from '@/domain/dates';
import { formatCents, formatNumber } from '@/domain/format';
import type { LotSummary } from '@/domain/lot-metrics';
import type { Entry } from '@/domain/types';
import { useApp } from '@/state/app-state';
import { usePalette } from '@/theme';

import { CategoryIcon } from './cattle-icon';
import { EntryStatusText, KIND_META } from './status';
import { StatusText } from './ui/controls';
import { ListRow } from './ui/layout';
import { AppText } from './ui/text';

export function formatGmd(summary: LotSummary): string {
  if (summary.gmdKg === null) return '—';
  return `${summary.gmdEstimated ? '≈' : ''}${formatNumber(summary.gmdKg, 2)} kg/dia`;
}

export function weightLabel(summary: LotSummary): string {
  const w = summary.lastWeighing;
  return `${w.method === 'estimado' ? '≈' : ''}${formatNumber(w.kg)} kg ${w.method === 'estimado' ? 'estimado' : 'medido'}`;
}

export function EntryRow({ entry }: { entry: Entry }) {
  const app = useApp();
  const showAmount =
    entry.amountCents !== null && (app.canSeeFinance(entry.operationId) || entry.authorId === app.user.id);
  // Valor na linha do título: o status ganha a largura toda e não quebra.
  return (
    <ListRow
      icon={KIND_META[entry.kind].icon}
      accessibilityLabel={`${KIND_META[entry.kind].label}: ${entry.title}`}
      title={
        <View style={styles.titleRow}>
          <AppText variant="bodyStrong" numberOfLines={1} style={styles.flex}>
            {entry.title}
          </AppText>
          {showAmount ? (
            <AppText variant="bodyStrong" numeric>
              {formatCents(entry.amountCents ?? 0)}
            </AppText>
          ) : null}
        </View>
      }
      subtitle={
        <View style={styles.sub}>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {app.userName(entry.authorId).split(' ')[0]} · {formatDateShort(entry.occurredAt)}
          </AppText>
          {entry.pendingDecision ? <StatusText label="Decisão offline" tone="info" /> : <EntryStatusText entry={entry} />}
        </View>
      }
      onPress={() => router.push({ pathname: '/lancamento/[id]', params: { id: entry.id } })}
    />
  );
}

export function LotRow({ summary }: { summary: LotSummary }) {
  const p = usePalette();
  const { lot } = summary;
  return (
    <ListRow
      leading={
        <View style={[styles.lotIcon, { backgroundColor: p.fill }]}>
          <CategoryIcon category={lot.category} size={32} />
        </View>
      }
      accessibilityLabel={`Origem ${lot.code}, ${lot.category.toLowerCase()}, ${summary.headsCurrent} cabeças`}
      title={`Origem ${lot.code}`}
      subtitle={`${lot.managementGroup} · ${weightLabel(summary)} · ${formatGmd(summary)}`}
      right={
        <View style={styles.right}>
          <AppText variant="bodyStrong" numeric>
            {summary.headsCurrent}
          </AppText>
          <AppText variant="caption" tone="faint">
            cab.
          </AppText>
        </View>
      }
      onPress={() => router.push({ pathname: '/lote/[id]', params: { id: lot.id } })}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sub: { gap: 3, marginTop: 1 },
  right: { alignItems: 'flex-end' },
  lotIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 3 },
});
