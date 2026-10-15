import { router } from 'expo-router';
import { useState } from 'react';

import { AppHeader } from '@/components/header';
import { LotRow } from '@/components/rows';
import { Button, IconButton, Segmented } from '@/components/ui/controls';
import { EmptyState, Group, ListRow, Section, Screen } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import type { LotSummary } from '@/domain/lot-metrics';
import { useApp } from '@/state/app-state';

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
          <Segmented
            accessibilityLabel="Tipo de lote"
            options={[
              { value: 'origem', label: 'Lotes de origem' },
              { value: 'manejo', label: 'No pasto' },
            ]}
            value={tab}
            onChange={setTab}
          />
          {tab === 'origem' ? (
            <>
              {active.length > 0 ? (
                <FadeIn index={0}>
                  <Group>
                    {active.map((s) => (
                      <LotRow key={s.lot.id} summary={s} />
                    ))}
                  </Group>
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
              <FadeIn key={`${group.farmId}:${group.name}`} index={i}>
                <Section title={`${group.name} · ${group.lots.reduce((acc, s) => acc + s.headsCurrent, 0)} cabeças`}>
                  <Group>
                    {group.lots.map((s) => (
                      <ListRow
                        key={s.lot.id}
                        title={`Origem ${s.lot.code}`}
                        subtitle={s.lot.supplier || s.lot.category}
                        right={
                          <AppText variant="bodyStrong" numeric>
                            {s.headsCurrent}
                          </AppText>
                        }
                        onPress={() => router.push({ pathname: '/lote/[id]', params: { id: s.lot.id } })}
                      />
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
