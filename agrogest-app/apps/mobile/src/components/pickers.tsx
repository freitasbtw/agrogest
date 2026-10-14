import { formatNumber } from '@/domain/format';
import { useApp } from '@/state/app-state';

import { EmptyState, Group, ListRow, Section } from './ui/layout';

/** Fazenda com a operação responsável sempre visível. */
export function FarmPicker({ value, onChange }: { value: string | null; onChange: (farmId: string) => void }) {
  const app = useApp();
  return (
    <Section title="Fazenda e operação">
      <Group>
        {app.visibleFarms.map((farm) => (
          <ListRow
            key={farm.id}
            title={farm.name}
            subtitle={app.operation(farm.operationId)?.name}
            selected={farm.id === value}
            onPress={app.visibleFarms.length > 1 || farm.id !== value ? () => onChange(farm.id) : undefined}
          />
        ))}
      </Group>
    </Section>
  );
}

export function LotPicker({
  farmId,
  value,
  onChange,
}: {
  farmId: string;
  value: string | null;
  onChange: (lotId: string) => void;
}) {
  const app = useApp();
  const lots = app.farmLotSummaries(farmId).filter((s) => s.headsCurrent > 0);
  if (lots.length === 0) {
    return (
      <EmptyState icon="cow-off" title="Nenhum lote ativo" message="Esta fazenda ainda não tem animais cadastrados." />
    );
  }
  return (
    <Section title="Lote">
      <Group>
        {lots.map((s) => {
          const w = s.lastWeighing;
          return (
            <ListRow
              key={s.lot.id}
              title={`Origem ${s.lot.code}`}
              subtitle={`${s.headsCurrent} cab. · ${s.lot.managementGroup} · ${w.method === 'estimado' ? '≈' : ''}${formatNumber(w.kg)} kg`}
              selected={s.lot.id === value}
              onPress={() => onChange(s.lot.id)}
            />
          );
        })}
      </Group>
    </Section>
  );
}
