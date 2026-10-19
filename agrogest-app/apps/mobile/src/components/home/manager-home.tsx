import { BarChart } from '@/components/bar-chart';
import { Alert } from '@/components/gluestack/alert';
import { Card } from '@/components/gluestack/card';
import { Heading } from '@/components/gluestack/heading';
import { Text } from '@/components/gluestack/text';
import { VStack } from '@/components/gluestack/vstack';
import { Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { Icon } from '@/components/ui/text';
import { formatCents, formatCentsShort } from '@/domain/format';
import { monthlyCosts, summarizePortfolio } from '@/domain/lot-metrics';
import { useApp } from '@/state/app-state';
import { usePalette } from '@/theme';

import { AttentionRows } from './attention';
import { FarmMapCard, HerdToday, MonthCard } from './blocks';

/** Home Gerencial: o número que importa, o rebanho, o mês, os custos e o mapa. */
export function ManagerHome() {
  const app = useApp();
  const p = usePalette();
  const financeLots = app.lotSummaries.filter((s) => app.canSeeFinance(s.lot.operationId));
  const hasFinance = financeLots.length > 0;
  const finance = summarizePortfolio(financeLots);
  const sold = financeLots.some((s) => s.sales.length > 0);
  const financeOps = new Set(app.scopedFarms.map((f) => f.operationId).filter((id) => app.canSeeFinance(id)));
  const farmIds = new Set(app.scopedFarms.map((f) => f.id));
  const months = monthlyCosts(app.visibleEntries, financeOps, farmIds, app.today);

  return (
    <>
      {hasFinance ? (
        <FadeIn index={1} style={{ gap: 2 }}>
          <Text size="sm" className="text-muted-foreground">
            {sold ? 'Resultado real das vendas' : 'Investido no rebanho'}
          </Text>
          <Heading size="3xl" className="tracking-tight tabular-nums">
            {formatCents(sold ? finance.realResultCents : finance.remainingCostCents)}
          </Heading>
          <Text size="sm" className="text-muted-foreground">
            {sold
              ? `${formatCents(finance.adjustedResultCents)} com aluguel de pastagem`
              : `${formatCents(finance.avgCostPerHeadCents)} por cabeça · o resultado aparece com a primeira venda`}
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
        <AttentionRows />
      </FadeIn>

      <FadeIn index={3}>
        <HerdToday />
      </FadeIn>

      <FadeIn index={4}>
        <MonthCard />
      </FadeIn>

      {hasFinance && months.some((m) => m.cents > 0) ? (
        <FadeIn index={5}>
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

      <FadeIn index={6}>
        <FarmMapCard />
      </FadeIn>
    </>
  );
}
