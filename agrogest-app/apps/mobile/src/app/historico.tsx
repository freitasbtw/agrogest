import { useState } from 'react';

import { EntryRow } from '@/components/rows';
import { KIND_META } from '@/components/status';
import { Chip, ChipRow } from '@/components/ui/controls';
import { EmptyState, Group, Screen, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { monthTitle } from '@/domain/dates';
import type { Entry, EntryKind } from '@/domain/types';
import { useApp } from '@/state/app-state';

const KINDS: EntryKind[] = ['pesagem', 'manejo', 'despesa', 'nota_fiscal', 'mortalidade', 'venda', 'consumo', 'ajuste_estoque', 'transferencia_estoque', 'receita'];

/** Tudo o que foi registrado, do mais recente para o mais antigo, agrupado por mês. */
export default function HistoricoScreen() {
  const app = useApp();
  const [kind, setKind] = useState<EntryKind | null>(null);
  const farmIds = new Set(app.scopedFarms.map((f) => f.id));
  const scoped = app.visibleEntries.filter((e) => farmIds.has(e.farmId));
  const present = KINDS.filter((k) => scoped.some((e) => e.kind === k));
  const list = [...scoped]
    .filter((e) => kind === null || e.kind === kind)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || b.createdAt.localeCompare(a.createdAt));

  const months = new Map<string, Entry[]>();
  for (const entry of list) {
    const key = entry.occurredAt.slice(0, 7);
    months.set(key, [...(months.get(key) ?? []), entry]);
  }

  return (
    <Screen>
      {present.length > 1 ? (
        <ChipRow>
          <Chip label="Todos" selected={kind === null} onPress={() => setKind(null)} />
          {present.map((k) => (
            <Chip key={k} label={KIND_META[k].label} selected={kind === k} onPress={() => setKind(k)} />
          ))}
        </ChipRow>
      ) : null}
      {list.length === 0 ? (
        <EmptyState icon="history" title="Nada registrado ainda" message="Pesagens, despesas, vendas e notas aparecem aqui." />
      ) : (
        [...months.entries()].map(([key, entries], i) => (
          <FadeIn key={`${kind ?? 'todos'}-${key}`} index={i}>
            <Section title={monthTitle(`${key}-01`)}>
              <Group>
                {entries.map((entry) => (
                  <EntryRow key={entry.id} entry={entry} />
                ))}
              </Group>
            </Section>
          </FadeIn>
        ))
      )}
    </Screen>
  );
}
