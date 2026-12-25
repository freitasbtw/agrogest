import { router } from 'expo-router';
import { useMemo } from 'react';

import { EntryStatusText } from '@/components/status';
import { Button } from '@/components/ui/controls';
import { EmptyState, ListRow, SectionListScreen } from '@/components/ui/layout';
import { VaccinationExports } from '@/components/vaccination';
import { formatDate } from '@/domain/dates';
import { plural } from '@/domain/format';
import { vaccinationTotals, type VaccinationEntry } from '@/domain/vaccination';
import { useApp } from '@/state/app-state';

export default function VaccinationsScreen() {
  const app = useApp();
  const entries = useMemo(() => {
    const farms = new Set(app.scopedFarms.map((farm) => farm.id));
    return app.visibleEntries.filter((entry): entry is VaccinationEntry => entry.kind === 'vacinacao' && farms.has(entry.farmId))
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || b.createdAt.localeCompare(a.createdAt));
  }, [app.scopedFarms, app.visibleEntries]);

  return (
    <SectionListScreen
      sections={entries.length ? [{ key: 'vacinacoes', title: 'Histórico', data: entries }] : []}
      keyExtractor={(entry) => entry.id}
      header={
        <>
          <Button title="Abrir contagem" icon="needle" onPress={() => router.push('/novo/vacinacao')} />
          {entries.length > 0 ? <VaccinationExports entries={entries} /> : null}
        </>
      }
      empty={<EmptyState icon="needle" title="Nenhuma vacinação registrada" message="As contagens finalizadas aparecem aqui, inclusive enquanto aguardam envio." />}
      renderItem={(entry) => (
        <ListRow
          icon="needle"
          title={entry.title}
          subtitle={`${formatDate(entry.occurredAt)} · ${app.farm(entry.farmId)?.name ?? 'Fazenda'} · ${plural(vaccinationTotals(entry.payload.counts).total, 'animal', 'animais')}`}
          right={<EntryStatusText entry={entry} />}
          onPress={() => router.push({ pathname: '/lancamento/[id]', params: { id: entry.id } })}
        />
      )}
    />
  );
}
