import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatNumber } from '@/domain/format';
import { vaccinationReport } from '@/domain/vaccination-export';
import { VACCINATION_AGES, vaccinationTotals, type VaccinationEntry } from '@/domain/vaccination';
import { shareTextFile } from '@/services/file-export';
import { useApp } from '@/state/app-state';
import { space } from '@/theme';

import { statusMeta } from './status';
import { Button, Note } from './ui/controls';
import { Card, Divider, KV } from './ui/layout';

export function VaccinationBreakdown({ entry }: { entry: VaccinationEntry }) {
  const { vaccine, batch, counts } = entry.payload;
  const { males, females, total } = vaccinationTotals(counts);
  return (
    <Card>
      {vaccine ? <KV label="Vacina" value={vaccine} /> : null}
      {batch ? <KV label="Lote da vacina" value={batch} /> : null}
      <KV label="Total de animais" value={formatNumber(total)} strong />
      <KV label="Machos e fêmeas" value={`${formatNumber(males)} M · ${formatNumber(females)} F`} />
      <Divider />
      {VACCINATION_AGES.map(({ key, label }) => (
        <KV key={key} label={label} value={`${formatNumber(counts[key].macho)} M · ${formatNumber(counts[key].femea)} F`} />
      ))}
    </Card>
  );
}

export function VaccinationExports({ entries }: { entries: VaccinationEntry[] }) {
  const app = useApp();
  const exporting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (format: 'txt' | 'excel') => {
    if (exporting.current || entries.length === 0) return;
    exporting.current = true;
    setBusy(true);
    setError(null);
    try {
      const rows = entries.map((entry) => ({ entry, farm: app.farm(entry.farmId)?.name ?? 'Fazenda', author: app.userName(entry.authorId), status: statusMeta(entry).label }));
      const day = entries.length === 1 ? entries[0].occurredAt : app.today;
      const fileName = `vacinacoes-${day}.${format === 'txt' ? 'txt' : 'xml'}`;
      await shareTextFile(fileName, vaccinationReport(rows, format), format === 'txt' ? 'text/plain' : 'application/vnd.ms-excel');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível exportar as vacinações.');
    } finally {
      exporting.current = false;
      setBusy(false);
    }
  };

  return (
    <>
      <View style={styles.actions}>
        <Button title="Exportar TXT" icon="download-outline" variant="secondary" disabled={busy} onPress={() => save('txt')} />
        <Button title="Exportar Excel" icon="download-outline" variant="secondary" disabled={busy} onPress={() => save('excel')} />
      </View>
      {error ? <Note icon="alert-outline" tone="danger" boxed>{error}</Note> : null}
    </>
  );
}

const styles = StyleSheet.create({ actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm } });
