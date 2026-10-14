import { router } from 'expo-router';

import { formatNumber } from '@/domain/format';
import { useApp } from '@/state/app-state';

import { Button } from './ui/controls';
import { EmptyState, Group, ListRow, Section } from './ui/layout';

/**
 * Fazenda com a operação responsável sempre visível. Com uma fazenda só, vira uma linha
 * informativa (sem escolha a fazer).
 */
export function FarmPicker({ value, onChange }: { value: string | null; onChange: (farmId: string) => void }) {
  const app = useApp();
  if (app.visibleFarms.length === 1) {
    const farm = app.visibleFarms[0];
    return (
      <Group>
        <ListRow icon="barn" title={farm.name} subtitle={app.farmCaption(farm)} />
      </Group>
    );
  }
  return (
    <Section title="Fazenda">
      <Group>
        {app.visibleFarms.map((farm) => (
          <ListRow
            key={farm.id}
            title={farm.name}
            subtitle={app.farmCaption(farm)}
            selected={farm.id === value}
            onPress={() => onChange(farm.id)}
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
      <EmptyState icon="cow" title="Nenhum lote com animais" message="Cadastre o lote antes de registrar no rebanho.">
        <Button
          title="Cadastrar lote"
          icon="plus"
          onPress={() => router.push({ pathname: '/lote/novo', params: farmId ? { fazenda: farmId } : {} })}
        />
      </EmptyState>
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
