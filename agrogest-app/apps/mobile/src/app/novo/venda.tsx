import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { IllustrationHeader } from '@/components/illustration-header';
import { FarmPicker, LotGroupPicker, LotPicker, useLotGroup } from '@/components/pickers';
import { Note } from '@/components/ui/controls';
import { DateField, Field, MoneyField, TextField } from '@/components/ui/form';
import { Card, Divider, KV, Screen, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { DoneState, SubmitButtons } from '@/components/wizard';
import { carcassArrobas, saleGrossCents } from '@/domain/cattle';
import { formatCents, formatNumber, parseDecimal, parseInteger } from '@/domain/format';
import type { Entry } from '@/domain/types';
import { useApp } from '@/state/app-state';

export default function VendaScreen() {
  const app = useApp();
  const params = useLocalSearchParams<{ id?: string; lote?: string }>();
  const existing = params.id ? app.entry(params.id) : undefined;
  const initial = existing?.kind === 'venda' ? existing : undefined;
  const initialLot = initial?.payload.lotId ?? params.lote ?? null;

  const [farmId, setFarmId] = useState(
    initial?.farmId ?? (initialLot ? app.lotSummary(initialLot)?.lot.farmId : undefined) ?? app.defaultFarmId,
  );
  const [lotId, setLotId] = useState<string | null>(initialLot);
  const [buyer, setBuyer] = useState(initial?.payload.buyer ?? '');
  const [headsText, setHeadsText] = useState(initial ? String(initial.payload.heads) : '');
  const [date, setDate] = useState(initial?.occurredAt ?? app.today);
  const [carcassText, setCarcassText] = useState(initial ? formatNumber(initial.payload.carcassKg, 1) : '');
  const [priceCents, setPriceCents] = useState(initial?.payload.pricePerArrobaCents ?? 0);
  const [deductionsCents, setDeductionsCents] = useState(initial?.payload.deductionsCents ?? 0);
  const [groupId, setGroupId] = useState<string | null>(initial?.payload.pastureId ?? null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<Entry | null>(null);

  const summary = lotId ? app.lotSummary(lotId) : undefined;
  const finance = summary ? app.canSeeFinance(summary.lot.operationId) : false;
  const group = useLotGroup(lotId, groupId);
  const available = group.split ? (group.heads ?? 0) : (summary?.headsCurrent ?? 0);
  const heads = parseInteger(headsText);
  const carcassKg = parseDecimal(carcassText);
  const headsError =
    summary && headsText && (heads === null || heads <= 0 || heads > available)
      ? `De 1 a ${available} cabeças (saldo confirmado${group.split ? ' no pasto' : ''}).`
      : null;
  const carcassError = carcassText && (carcassKg === null || carcassKg <= 0) ? 'Informe o peso total de carcaça.' : null;
  const valid =
    summary !== undefined &&
    summary.lot.farmId === farmId &&
    (!group.split || group.pastureId !== null) &&
    buyer.trim() !== '' &&
    heads !== null &&
    !headsError &&
    carcassKg !== null &&
    !carcassError &&
    priceCents > 0;

  const arrobas = carcassKg ? carcassArrobas(carcassKg) : 0;
  const gross = carcassKg ? saleGrossCents(carcassKg, priceCents) : 0;
  const soldCostEstimate = summary && heads ? summary.costPerHeadCents * heads : 0;

  if (saved) {
    return (
      <Screen>
        <DoneState entry={saved} againLabel="Outra venda" onAgain={() => router.replace('/novo/venda')} />
      </Screen>
    );
  }

  const save = async (submit: boolean) => {
    if (!summary || heads === null || carcassKg === null) return;
    setBusy(true);
    const farm = app.farm(summary.lot.farmId)!;
    const entry = await app.saveEntry(
      {
        kind: 'venda',
        payload: { lotId: summary.lot.id, buyer: buyer.trim(), heads, carcassKg, pricePerArrobaCents: priceCents, deductionsCents, pastureId: group.pastureId },
        operationId: farm.operationId,
        farmId: farm.id,
        title: `Venda de ${heads} cabeças — Origem ${summary.lot.code}`,
        amountCents: gross,
        occurredAt: date,
      },
      { submit, existingId: initial?.id },
    );
    setBusy(false);
    setSaved(entry);
  };

  return (
    <Screen
      footer={
        <SubmitButtons
          disabled={!valid}
          busy={busy}
          onSave={save}
          scope={summary ? { operationId: summary.lot.operationId, kind: 'venda' } : undefined}
        />
      }>
      {initial?.status === 'conflito' && initial.conflictReason ? (
        <Note boxed tone="conflict" icon="alert-outline" title="Revisando um conflito">
          {initial.conflictReason}
        </Note>
      ) : null}
      <FadeIn>
        {summary ? null : <IllustrationHeader name="sale" title="Da fazenda ao resultado" description="Escolha o lote e confira as cabeças e o valor da venda." />}
        <FarmPicker
          value={farmId}
          onChange={(id) => {
            setFarmId(id);
            setLotId(null);
          }}
        />
        <LotPicker farmId={farmId} value={lotId} onChange={setLotId} />
      </FadeIn>
      {summary ? (
        <FadeIn>
          <LotGroupPicker lotId={summary.lot.id} value={group.pastureId} onChange={setGroupId} title="De qual pasto saem os animais?" />
          <Field label="Frigorífico">
            <TextField value={buyer} onChangeText={setBuyer} placeholder="Frigorífico Vale do Rio" />
          </Field>
          <Field label="Cabeças vendidas" error={headsError}>
            <TextField keyboardType="number-pad" suffix="cab." value={headsText} onChangeText={setHeadsText} />
          </Field>
          <DateField label="Data do abate" value={date} onChange={setDate} />
          <Field label="Peso de carcaça total (romaneio)" error={carcassError}>
            <TextField keyboardType="decimal-pad" suffix="kg" placeholder="2.400" value={carcassText} onChangeText={setCarcassText} />
          </Field>
          <Field label="Preço negociado por arroba" hint="O acertado com o frigorífico, não a cotação do dia.">
            <MoneyField accessibilityLabel="Preço por arroba" cents={priceCents} onChange={setPriceCents} />
          </Field>
          <Field label="Deduções" hint="Frete, comissão, impostos e descontos.">
            <MoneyField accessibilityLabel="Deduções" cents={deductionsCents} onChange={setDeductionsCents} />
          </Field>

          <Section title="Cálculo">
            <Card>
              <KV label="Arrobas de carcaça" value={`${formatNumber(arrobas, 2)} @`} hint="kg ÷ 15" />
              <KV label="Receita bruta" value={formatCents(gross)} />
              <KV label="Receita líquida" value={formatCents(gross - deductionsCents)} strong />
              {finance && heads ? (
                <>
                  <Divider />
                  <KV
                    label="Custo dos vendidos"
                    value={`− ${formatCents(soldCostEstimate)}`}
                    hint={`${formatCents(summary.costPerHeadCents)} por cabeça hoje`}
                  />
                  <KV
                    label="Resultado previsto"
                    value={formatCents(gross - deductionsCents - soldCostEstimate)}
                    strong
                    hint={app.needsApproval({ authorId: app.user.id, operationId: summary.lot.operationId, kind: 'venda' }) ? 'provisório até a aprovação' : 'estimativa'}
                  />
                </>
              ) : null}
            </Card>
          </Section>
          {heads !== null && !headsError && heads < summary.headsCurrent ? (
            <Note>{`Venda parcial: ${summary.headsCurrent - heads} cabeças continuam no lote com o custo delas.`}</Note>
          ) : null}
        </FadeIn>
      ) : null}
    </Screen>
  );
}
