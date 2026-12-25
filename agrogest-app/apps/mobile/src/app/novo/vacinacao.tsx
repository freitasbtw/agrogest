import { router, useLocalSearchParams } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { FarmPicker } from '@/components/pickers';
import { Button, IconButton, Note } from '@/components/ui/controls';
import { DateField, Field, TextField } from '@/components/ui/form';
import { Card, EmptyState, Group, ListRow, Screen } from '@/components/ui/layout';
import { AppText } from '@/components/ui/text';
import { setSetting } from '@/db/repo';
import { parseISODate } from '@/domain/dates';
import { formatNumber } from '@/domain/format';
import type { VaccinationAge, VaccinationSex } from '@/domain/types';
import {
  emptyVaccinationCounts, isVaccinationPayload, MAX_VACCINATION_COUNT, VACCINATION_AGES, VACCINATION_SEXES,
  VACCINE_BATCH_LIMIT, VACCINE_NAME_LIMIT, vaccinationDraftKey, vaccinationError, vaccinationTotals,
  type VaccinationDraft, type VaccinationEntry,
} from '@/domain/vaccination';
import { cloudTransaction } from '@/services/cloud-sync';
import { useApp } from '@/state/app-state';
import { space } from '@/theme';

export default function VaccinationScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const app = useApp();
  const existing = id ? app.entry(id) : undefined;
  if (id && (existing?.kind !== 'vacinacao' || existing.authorId !== app.user.id || !['rascunho', 'rejeitado', 'conflito'].includes(existing.status))) {
    return <Screen><EmptyState icon="needle" title="Vacinação indisponível para revisão" /></Screen>;
  }
  return <DraftLoader key={id ?? 'new'} existing={existing?.kind === 'vacinacao' ? existing : undefined} />;
}

function DraftLoader({ existing }: { existing?: VaccinationEntry }) {
  const db = useSQLiteContext();
  const key = vaccinationDraftKey(existing?.id);
  const [result, setResult] = useState<{ draft: VaccinationDraft | null } | 'error' | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void cloudTransaction(db, async () => {
      const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
      const draft: VaccinationDraft | null = row ? JSON.parse(row.value) : null;
      if (draft && (typeof draft.id !== 'string' || typeof draft.farmId !== 'string' || typeof draft.occurredAt !== 'string' || !isVaccinationPayload(draft.payload))) {
        throw new Error('Contagem local inválida.');
      }
      return draft;
    }).then(
      (draft) => { if (active) setResult({ draft }); },
      () => { if (active) setResult('error'); },
    );
    return () => { active = false; };
  }, [attempt, db, key]);

  if (result === 'error') {
    return (
      <Screen>
        <EmptyState icon="alert-outline" title="Não foi possível abrir a contagem">
          <Button title="Tentar novamente" onPress={() => { setResult(null); setAttempt((n) => n + 1); }} />
        </EmptyState>
      </Screen>
    );
  }
  if (!result) return <Screen><ActivityIndicator accessibilityLabel="Abrindo contagem" /></Screen>;
  return <VaccinationForm initial={result.draft} existing={existing} />;
}

function VaccinationForm({ initial, existing }: { initial: VaccinationDraft | null; existing?: VaccinationEntry }) {
  const app = useApp();
  const db = useSQLiteContext();
  const [draft, setDraft] = useState<VaccinationDraft>(() => initial ?? {
    id: randomUUID(),
    farmId: existing?.farmId ?? app.defaultFarmId ?? '',
    occurredAt: existing?.occurredAt ?? app.today,
    payload: existing?.payload ?? { vaccine: '', batch: '', counts: emptyVaccinationCounts() },
  });
  const latest = useRef(draft);
  const finalizing = useRef(false);
  const [localState, setLocalState] = useState<'saved' | 'saving' | 'unsaved'>(initial ? 'saved' : 'unsaved');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const farm = app.visibleFarms.find((item) => item.id === (draft.farmId || app.defaultFarmId));
  const { counts } = draft.payload;
  const totals = vaccinationTotals(counts);
  const dateError = !parseISODate(draft.occurredAt) || draft.occurredAt > app.today ? 'Informe uma data válida até hoje.' : null;
  const key = vaccinationDraftKey(existing?.id);

  const persist = (next: VaccinationDraft) => cloudTransaction(db, () => setSetting(db, key, JSON.stringify(next)));

  const change = (next: VaccinationDraft) => {
    if (finalizing.current) return;
    const updated = { ...next, farmId: next.farmId || farm?.id || '' };
    latest.current = updated;
    setDraft(updated);
    setError(null);
    setLocalState('saving');
    void persist(updated).then(
      () => { if (latest.current === updated) setLocalState('saved'); },
      () => {
        if (latest.current !== updated) return;
        setLocalState('unsaved');
        setError('A última alteração ainda precisa ser salva. Tente novamente antes de sair.');
      },
    );
  };

  const count = (age: VaccinationAge, sex: VaccinationSex, update: (value: number) => number) => {
    const current = latest.current;
    const previous = current.payload.counts[age][sex];
    const next = Math.min(MAX_VACCINATION_COUNT, Math.max(0, update(previous)));
    if (previous === next) return;
    change({ ...current, payload: { ...current.payload, counts: { ...current.payload.counts, [age]: { ...current.payload.counts[age], [sex]: next } } } });
  };

  const finish = async () => {
    if (!farm || finalizing.current) return;
    const current = latest.current;
    const { vaccine, batch } = current.payload;
    const payload = { ...current.payload, vaccine: vaccine.trim(), batch: batch.trim() };
    const failure = vaccinationError(payload, current.occurredAt, app.today);
    if (failure) { setError(failure); return; }
    finalizing.current = true;
    setBusy(true);
    setError(null);
    try {
      const saved = await app.saveEntry({
        kind: 'vacinacao', farmId: farm.id, operationId: farm.operationId, title: payload.vaccine || 'Vacinação',
        amountCents: null, occurredAt: current.occurredAt, payload,
      }, { submit: true, existingId: existing?.id, vaccinationDraftId: current.id });
      router.replace({ pathname: '/lancamento/[id]', params: { id: saved.id } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível finalizar a contagem. Tente novamente.');
    } finally {
      finalizing.current = false;
      setBusy(false);
    }
  };

  if (!app.visibleFarms.length || (draft.farmId && !farm)) {
    return <Screen><EmptyState icon="barn" title="Fazenda indisponível" message="Abra a contagem com acesso à fazenda em que ela foi iniciada." /></Screen>;
  }

  return (
    <Screen footer={
      <>
        <View style={styles.total}>
          <AppText variant="bodyStrong" numeric>{`Total ${formatNumber(totals.total)}`}</AppText>
          <AppText variant="caption" tone="muted" numeric>{`${formatNumber(totals.males)} M · ${formatNumber(totals.females)} F`}</AppText>
        </View>
        <Button title={busy ? 'Finalizando…' : 'Finalizar contagem'} icon="check" disabled={busy || !farm || !!dateError || totals.total === 0} onPress={finish} />
      </>
    }>
      {existing && farm ? <Group><ListRow icon="barn" title={farm.name} /></Group> : (
        <FarmPicker value={farm?.id ?? null} onChange={(farmId) => change({ ...latest.current, farmId })} />
      )}
      <DateField label="Data da vacinação" value={draft.occurredAt} onChange={(occurredAt) => change({ ...latest.current, occurredAt })} error={dateError} />
      <AppText variant="caption" tone="muted" accessibilityLiveRegion="polite">
        {localState === 'saved' ? 'Contagem salva neste aparelho.' : localState === 'saving' ? 'Salvando contagem…' : 'A contagem é salva no aparelho conforme você registra.'}
      </AppText>
      {error ? <Note icon="alert-outline" tone="danger" boxed>{error}</Note> : null}
      {error && localState === 'unsaved' ? <Button title="Salvar a contagem no aparelho" variant="secondary" onPress={() => change(latest.current)} /> : null}
      {VACCINATION_AGES.map(({ key: age, label }) => (
        <Card key={age}>
          <AppText variant="bodyStrong" accessibilityRole="header">{label}</AppText>
          <View style={styles.counters}>
            {VACCINATION_SEXES.map(({ key: sex, label: name }) => (
              <Counter key={sex} label={name} ageLabel={label} value={counts[age][sex]} busy={busy} onChange={(update) => count(age, sex, update)} />
            ))}
          </View>
        </Card>
      ))}
      <Field label="Vacina (opcional)">
        <TextField accessibilityLabel="Vacina" editable={!busy} maxLength={VACCINE_NAME_LIMIT} value={draft.payload.vaccine} onChangeText={(vaccine) => change({ ...latest.current, payload: { ...latest.current.payload, vaccine } })} />
      </Field>
      <Field label="Lote da vacina (opcional)">
        <TextField accessibilityLabel="Lote da vacina" editable={!busy} maxLength={VACCINE_BATCH_LIMIT} value={draft.payload.batch} onChangeText={(batch) => change({ ...latest.current, payload: { ...latest.current.payload, batch } })} />
      </Field>
    </Screen>
  );
}

function Counter({ label, ageLabel, value, busy, onChange }: {
  label: string; ageLabel: string; value: number; busy: boolean; onChange: (update: (value: number) => number) => void;
}) {
  const description = `${label} de ${ageLabel.toLowerCase()}`;
  return (
    <View style={styles.counter}>
      <AppText variant="label" tone="muted">{label}</AppText>
      <View style={styles.counterRow}>
        <IconButton icon="minus" accessibilityLabel={`Diminuir ${description}`} onPress={() => onChange((n) => n - 1)} />
        <View style={styles.number}>
          <TextField accessibilityLabel={description} editable={!busy} inputMode="numeric" keyboardType="number-pad" maxLength={6} selectTextOnFocus placeholder="0"
            value={value ? String(value) : ''} style={styles.numberInput} onChangeText={(text) => { if (/^\d{0,6}$/.test(text)) onChange(() => Number(text)); }} />
        </View>
        <IconButton icon="plus" accessibilityLabel={`Aumentar ${description}`} onPress={() => onChange((n) => n + 1)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  total: { flex: 1 },
  counters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  counter: { flex: 1, minWidth: 146, gap: space.xs },
  counterRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  number: { flex: 1, minWidth: 50 },
  numberInput: { paddingHorizontal: 2, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
