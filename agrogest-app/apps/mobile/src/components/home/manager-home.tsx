import { router } from 'expo-router';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { BarChart } from '@/components/bar-chart';
import { Note } from '@/components/ui/controls';
import { Card, Group, ListRow, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { formatCents, formatCentsCompact, formatCentsShort, formatNumber } from '@/domain/format';
import { monthlyCosts, summarizePortfolio } from '@/domain/lot-metrics';
import { useApp } from '@/state/app-state';
import { space, usePalette } from '@/theme';

/** Faixa de indicadores separados por linhas finas. */
export function StatsStrip({ items }: { items: { label: string; value: string }[] }) {
  const p = usePalette();
  return (
    <Card style={styles.strip}>
      {items.map((item, i) => (
        <Fragment key={item.label}>
          {i > 0 ? <View style={[styles.vline, { backgroundColor: p.border }]} /> : null}
          <View style={styles.stat}>
            <AppText variant="heading" numeric numberOfLines={1}>
              {item.value}
            </AppText>
            <AppText variant="caption" tone="muted">
              {item.label}
            </AppText>
          </View>
        </Fragment>
      ))}
    </Card>
  );
}

/** Home Gerencial: resultado real × ajustado, indicadores, custos e pendências. */
export function ManagerHome() {
  const app = useApp();
  const financeLots = app.lotSummaries.filter((s) => app.canSeeFinance(s.lot.operationId));
  const hasFinance = financeLots.length > 0;
  const herd = summarizePortfolio(app.lotSummaries);
  const finance = summarizePortfolio(financeLots);
  const financeOps = new Set(app.scopedFarms.map((f) => f.operationId).filter((id) => app.canSeeFinance(id)));
  const farmIds = new Set(app.scopedFarms.map((f) => f.id));
  const months = monthlyCosts(app.visibleEntries, financeOps, farmIds, app.today);

  return (
    <>
      {hasFinance ? (
        <FadeIn index={1} style={styles.hero}>
          <AppText variant="caption" tone="muted">
            Resultado real das vendas
          </AppText>
          <AppText variant="display" numeric>
            {formatCents(finance.realResultCents)}
          </AppText>
          <AppText variant="caption" tone="muted">
            {formatCents(finance.adjustedResultCents)} com aluguel de pastagem
          </AppText>
        </FadeIn>
      ) : (
        <FadeIn index={1}>
          <Note icon="lock-outline" title="Sem acesso a valores">
            O modo muda a apresentação, não o acesso. Seu vínculo não inclui finanças.
          </Note>
        </FadeIn>
      )}

      <FadeIn index={2}>
        <StatsStrip
          items={[
            { label: 'cabeças', value: formatNumber(herd.heads) },
            { label: 'lotes ativos', value: String(herd.activeLots) },
            ...(hasFinance
              ? [{ label: 'custo/cabeça', value: formatCentsCompact(finance.avgCostPerHeadCents) }]
              : []),
          ]}
        />
      </FadeIn>

      {hasFinance ? (
        <FadeIn index={3}>
          <Section title="Custos por mês">
            <Card>
              <BarChart
                accessibilityLabel={`Custos por mês: ${months.map((m) => `${m.label} ${formatCents(m.cents)}`).join(', ')}`}
                data={months.map((m) => ({ key: m.key, label: m.label, value: m.cents }))}
                formatValue={formatCentsShort}
              />
            </Card>
          </Section>
        </FadeIn>
      ) : null}

      <FadeIn index={4}>
        <Group>
          <ListRow
            icon="checkbox-multiple-blank-outline"
            iconTone={app.counts.toApprove > 0 ? 'highlight' : 'neutral'}
            title="Para aprovar"
            right={
              <AppText variant="bodyStrong" numeric tone={app.counts.toApprove > 0 ? 'default' : 'faint'}>
                {app.counts.toApprove}
              </AppText>
            }
            onPress={() => router.navigate({ pathname: '/pendencias', params: { aba: 'aprovar' } })}
          />
          <ListRow
            icon="cow"
            title="Rebanho"
            subtitle={hasFinance && finance.arrobasSold > 0 ? `${formatNumber(finance.arrobasSold, 1)} @ vendidas` : undefined}
            onPress={() => router.navigate('/rebanho')}
          />
        </Group>
      </FadeIn>
    </>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 2 },
  strip: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.md, gap: 0 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  vline: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch' },
});
