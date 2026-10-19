import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatNumber } from '@/domain/format';
import { useApp } from '@/state/app-state';
import { usePalette } from '@/theme';

import { CategoryIcon } from './cattle-icon';
import { Button } from './ui/controls';
import { EmptyState, Group, ListRow, Section } from './ui/layout';

/**
 * Fazenda com a operação responsável sempre visível. Com uma fazenda só, vira uma linha
 * informativa (sem escolha a fazer). Depois da escolha, recolhe e mostra só a escolhida.
 */
export function FarmPicker({ value, onChange }: { value: string | null; onChange: (farmId: string) => void }) {
  const app = useApp();
  const [open, setOpen] = useState(!value);
  if (app.visibleFarms.length === 1) {
    const farm = app.visibleFarms[0];
    return (
      <Group>
        <ListRow icon="barn" title={farm.name} subtitle={app.farmCaption(farm)} />
      </Group>
    );
  }
  const chosen = app.visibleFarms.find((farm) => farm.id === value);
  const shown = open || !chosen ? app.visibleFarms : [chosen];
  return (
    <Section title="Fazenda" action={!open && chosen ? { label: 'Trocar', onPress: () => setOpen(true) } : undefined}>
      <Group>
        {shown.map((farm) => (
          <ListRow
            key={farm.id}
            icon="barn"
            title={farm.name}
            subtitle={app.farmCaption(farm)}
            selected={open ? farm.id === value : undefined}
            onPress={
              open
                ? () => {
                    onChange(farm.id);
                    setOpen(false);
                  }
                : () => setOpen(true)
            }
            chevron={false}
          />
        ))}
      </Group>
    </Section>
  );
}

/** Lotes com animais da fazenda; recolhe no escolhido para os campos do formulário subirem. */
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
  const p = usePalette();
  const [open, setOpen] = useState(!value);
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
  const chosen = lots.find((s) => s.lot.id === value);
  const expanded = open || !chosen;
  const shown = expanded ? lots : [chosen];
  return (
    <Section title="Lote" action={!expanded ? { label: 'Trocar', onPress: () => setOpen(true) } : undefined}>
      <Group>
        {shown.map((s) => {
          const w = s.lastWeighing;
          return (
            <ListRow
              key={s.lot.id}
              leading={
                <View style={[styles.icon, { backgroundColor: p.fill }]}>
                  <CategoryIcon category={s.lot.category} size={28} />
                </View>
              }
              title={`Origem ${s.lot.code}`}
              subtitle={`${s.headsCurrent} cab. · ${s.lot.managementGroup} · ${w.method === 'estimado' ? '≈' : ''}${formatNumber(w.kg)} kg`}
              selected={expanded ? s.lot.id === value : undefined}
              chevron={false}
              onPress={
                expanded
                  ? () => {
                      onChange(s.lot.id);
                      setOpen(false);
                    }
                  : () => setOpen(true)
              }
            />
          );
        })}
      </Group>
    </Section>
  );
}

const styles = StyleSheet.create({
  icon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 2 },
});
