import { useMemo, useState } from 'react';

import { EntryRow } from '@/components/rows';
import { KIND_META } from '@/components/status';
import { Chip, ChipRow } from '@/components/ui/controls';
import { EmptyState, SectionListScreen, type ListSection } from '@/components/ui/layout';
import { monthTitle } from '@/domain/dates';
import type { Entry, EntryKind } from '@/domain/types';
import { useApp } from '@/state/app-state';

const KINDS: EntryKind[] = ['pesagem', 'manejo', 'despesa', 'nota_fiscal', 'mortalidade', 'venda', 'consumo', 'ajuste_estoque', 'transferencia_estoque', 'receita'];

/** Tudo o que foi registrado, do mais recente para o mais antigo, agrupado por mês. */
export default function HistoricoScreen() {
  const app = useApp();
  const [kind, setKind] = useState<EntryKind | null>(null);
  const { scoped, present } = useMemo(() => {
    const farmIds = new Set(app.scopedFarms.map((farm) => farm.id));
    const scoped = app.visibleEntries
      .filter((entry) => farmIds.has(entry.farmId))
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || b.createdAt.localeCompare(a.createdAt));
    const kinds = new Set(scoped.map((entry) => entry.kind));
    return { scoped, present: KINDS.filter((kind) => kinds.has(kind)) };
  }, [app.scopedFarms, app.visibleEntries]);
  const selectedKind = kind !== null && present.includes(kind) ? kind : null;

  const sections = useMemo(() => {
    const months = new Map<string, ListSection<Entry> & { data: Entry[] }>();
    for (const entry of scoped) {
      if (selectedKind !== null && entry.kind !== selectedKind) continue;
      const key = entry.occurredAt.slice(0, 7);
      let month = months.get(key);
      if (!month) {
        month = { key, title: monthTitle(`${key}-01`), data: [] };
        months.set(key, month);
      }
      month.data.push(entry);
    }
    return [...months.values()];
  }, [scoped, selectedKind]);

  return (
    <SectionListScreen
      resetKey={`${app.contextFarm?.id ?? 'todas'}:${selectedKind ?? 'todos'}`}
      sections={sections}
      keyExtractor={(entry) => entry.id}
      renderItem={(entry) => <EntryRow entry={entry} />}
      empty={<EmptyState icon="history" title="Nada registrado ainda" message="Pesagens, despesas, vendas e notas aparecem aqui." />}
      header={present.length > 1 ? (
        <ChipRow>
          <Chip label="Todos" selected={selectedKind === null} onPress={() => setKind(null)} />
          {present.map((k) => (
            <Chip key={k} label={KIND_META[k].label} selected={selectedKind === k} onPress={() => setKind(k)} />
          ))}
        </ChipRow>
      ) : null}
    />
  );
}
