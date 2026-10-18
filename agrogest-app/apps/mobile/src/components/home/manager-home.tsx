import { Fragment } from 'react';

import { BarChart } from '@/components/bar-chart';
import { Alert } from '@/components/gluestack/alert';
import { Card } from '@/components/gluestack/card';
import { Divider } from '@/components/gluestack/divider';
import { Heading } from '@/components/gluestack/heading';
import { Text } from '@/components/gluestack/text';
import { VStack } from '@/components/gluestack/vstack';
import { Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { Icon } from '@/components/ui/text';
import { formatCents, formatCentsCompact, formatCentsShort, formatNumber } from '@/domain/format';
import { monthlyCosts, summarizePortfolio } from '@/domain/lot-metrics';
import { useApp } from '@/state/app-state';
import { usePalette } from '@/theme';

import { AttentionRows } from './attention';

/** Faixa de indicadores separados por linhas finas. */
export function StatsStrip({ items }: { items: { label: string; value: string }[] }) {
  return (
    <Card className="flex-row items-center gap-0 px-0 py-3">
      {items.map((item, i) => (
        <Fragment key={item.label}>
          {i > 0 ? <Divider orientation="vertical" className="h-auto self-stretch" /> : null}
          <VStack className="flex-1 items-center gap-0.5 px-1">
            <Heading size="md" numberOfLines={1} className="font-semibold tabular-nums">
              {item.value}
            </Heading>
            <Text size="sm" className="text-muted-foreground">
              {item.label}
            </Text>
          </VStack>
        </Fragment>
      ))}
    </Card>
  );
}

/** Home Gerencial: resultado real × ajustado, indicadores, custos e pendências. */
export function ManagerHome() {
  const app = useApp();
  const p = usePalette();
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
        <FadeIn index={1} style={{ gap: 2 }}>
          <Text size="sm" className="text-muted-foreground">
            Resultado real das vendas
          </Text>
          <Heading size="3xl" className="tracking-tight tabular-nums">
            {formatCents(finance.realResultCents)}
          </Heading>
          <Text size="sm" className="text-muted-foreground">
            {formatCents(finance.adjustedResultCents)} com aluguel de pastagem
          </Text>
        </FadeIn>
      ) : (
        <FadeIn index={1}>
          <Alert>
            <Icon name="lock-outline" size={20} color={p.textMuted} />
            <VStack className="flex-1 gap-0.5">
              <Text className="font-semibold">Sem acesso a valores</Text>
              <Text size="sm" className="text-muted-foreground">
                O modo muda a apresentação, não o acesso. Seu vínculo não inclui finanças.
              </Text>
            </VStack>
          </Alert>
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
        <AttentionRows />
      </FadeIn>
    </>
  );
}
