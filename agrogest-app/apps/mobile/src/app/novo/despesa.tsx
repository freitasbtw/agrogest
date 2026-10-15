import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import {
  AllocationEditor,
  initialAllocationState,
  resolveAllocation,
  type AllocationState,
} from '@/components/allocation-editor';
import { FarmPicker } from '@/components/pickers';
import { Chip, ChipWrap, Note, Segmented } from '@/components/ui/controls';
import { DateField, Field, MoneyField, TextField } from '@/components/ui/form';
import { Card, Divider, KV, Screen, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { DoneState, StepHeader, WizardNav } from '@/components/wizard';
import { IllustrationHeader } from '@/components/illustration-header';
import { CRITERION_LABEL, monthlyInstallments } from '@/domain/allocation';
import { formatDate } from '@/domain/dates';
import { formatCents, plural } from '@/domain/format';
import type { Entry, Installment } from '@/domain/types';
import { useApp } from '@/state/app-state';

const STEPS = ['O que foi?', 'Onde?', 'Como pagar?', 'Dividir entre lotes', 'Confira'];

const CATEGORIES = [
  'Alimentação e insumos',
  'Mão de obra',
  'Medicamentos e vacinas',
  'Manutenção de cercas',
  'Pastagem',
  'Combustível',
  'Frete',
  'Outros',
];

export default function DespesaScreen() {
  const app = useApp();
  const params = useLocalSearchParams<{ id?: string }>();
  const existing = params.id ? app.entry(params.id) : undefined;
  const initial = existing?.kind === 'despesa' ? existing : undefined;
  const initialFarm = initial?.farmId ?? app.defaultFarmId;
  const activeLots = (farmId: string) => app.farmLotSummaries(farmId).filter((s) => s.headsCurrent > 0);

  const [step, setStep] = useState(0);
  const [category, setCategory] = useState(initial?.payload.category ?? '');
  const [amountCents, setAmountCents] = useState(initial?.amountCents ?? 0);
  const [description, setDescription] = useState(initial?.payload.description ?? '');
  const [date, setDate] = useState(initial?.occurredAt ?? app.today);
  const [farmId, setFarmId] = useState(initialFarm);
  const [supplier, setSupplier] = useState(initial?.payload.supplier ?? '');
  const [document, setDocument] = useState(initial?.payload.document ?? '');
  const [parcelado, setParcelado] = useState((initial?.payload.installments.length ?? 1) > 1);
  const [count, setCount] = useState(Math.max(2, initial?.payload.installments.length ?? 2));
  const [firstDue, setFirstDue] = useState(initial?.payload.installments[0]?.dueDate ?? app.today);
  const [alloc, setAlloc] = useState<AllocationState>(() =>
    initial
      ? {
          criterion: initial.payload.criterion,
          selectedIds: initial.payload.allocations.map((a) => a.lotId),
          manualPct:
            initial.payload.criterion === 'manual'
              ? Object.fromEntries(initial.payload.allocations.map((a) => [a.lotId, String(a.basis)]))
              : {},
        }
      : initialAllocationState(activeLots(initialFarm)),
  );
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<Entry | null>(null);

  const farm = app.farm(farmId);
  const lots = activeLots(farmId);
  const allocation = resolveAllocation(lots, amountCents, alloc);
  const installments: Installment[] = parcelado
    ? monthlyInstallments(amountCents, count, firstDue)
    : [{ dueDate: firstDue, cents: amountCents }];
  const approvers = farm
    ? app.approversFor({ authorId: initial?.authorId ?? app.user.id, operationId: farm.operationId, kind: 'despesa' })
    : [];

  const canNext = [
    category !== '' && amountCents > 0 && description.trim() !== '',
    farm !== undefined,
    true,
    allocation.error === null,
    true,
  ][step];

  if (saved) {
    return (
      <Screen>
        <DoneState entry={saved} againLabel="Outra despesa" onAgain={() => router.replace('/novo/despesa')} />
      </Screen>
    );
  }

  const save = async (submit: boolean) => {
    if (!farm || allocation.error) return;
    setBusy(true);
    const entry = await app.saveEntry(
      {
        kind: 'despesa',
        payload: {
          category,
          description: description.trim(),
          supplier: supplier.trim(),
          document: document.trim(),
          installments,
          criterion: alloc.criterion,
          allocations: allocation.allocations,
        },
        operationId: farm.operationId,
        farmId: farm.id,
        title: description.trim(),
        amountCents,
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
        <WizardNav
          step={step}
          last={STEPS.length - 1}
          canNext={canNext}
          onStep={setStep}
          busy={busy}
          onSave={save}
          scope={farm ? { operationId: farm.operationId, kind: 'despesa' } : undefined}
        />
      }>
      <StepHeader steps={STEPS} current={step} />
      {step === 0 ? <IllustrationHeader name="expense" title="Cada custo no lugar certo" description="Registre o valor, organize as parcelas e divida entre os lotes." /> : null}

      <FadeIn key={step}>
        {step === 0 ? (
          <>
            <Field label="Valor">
              <MoneyField accessibilityLabel="Valor" cents={amountCents} onChange={setAmountCents} />
            </Field>
            <Field label="Descrição">
              <TextField value={description} onChangeText={setDescription} placeholder="Proteinado de outubro" />
            </Field>
            <Field label="Natureza">
              <ChipWrap>
                {CATEGORIES.map((c) => (
                  <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
                ))}
              </ChipWrap>
            </Field>
            <DateField label="Quando aconteceu" value={date} onChange={setDate} />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <FarmPicker
              value={farmId}
              onChange={(id) => {
                setFarmId(id);
                setAlloc(initialAllocationState(activeLots(id)));
              }}
            />
            <Field label="Fornecedor">
              <TextField value={supplier} onChangeText={setSupplier} placeholder="Opcional" />
            </Field>
            <Field label="Documento">
              <TextField value={document} onChangeText={setDocument} placeholder="Nº da nota ou recibo (opcional)" />
            </Field>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Segmented
              accessibilityLabel="Forma de pagamento"
              options={[
                { value: 'avista', label: 'À vista' },
                { value: 'parcelado', label: 'Parcelado' },
              ]}
              value={parcelado ? 'parcelado' : 'avista'}
              onChange={(v) => setParcelado(v === 'parcelado')}
            />
            {parcelado ? (
              <Field label="Parcelas">
                <ChipWrap>
                  {[2, 3, 4, 5, 6].map((n) => (
                    <Chip key={n} label={`${n}x`} selected={count === n} onPress={() => setCount(n)} />
                  ))}
                </ChipWrap>
              </Field>
            ) : null}
            <DateField label={parcelado ? 'Primeiro vencimento' : 'Vencimento'} value={firstDue} onChange={setFirstDue} />
            <Card>
              {installments.map((item, i) => (
                <KV key={i} label={`${parcelado ? `${i + 1}ª · ` : ''}${formatDate(item.dueDate)}`} value={formatCents(item.cents)} />
              ))}
            </Card>
            <Note>{`A despesa conta em ${formatDate(date)}. O caixa só muda quando cada pagamento for feito.`}</Note>
          </>
        ) : null}

        {step === 3 ? (
          lots.length === 0 ? (
            <Note>Esta fazenda não tem lotes ativos. Fica como despesa geral.</Note>
          ) : (
            <AllocationEditor lots={lots} totalCents={amountCents} state={alloc} onChange={setAlloc} />
          )
        ) : null}

        {step === 4 && farm ? (
          <>
            <Card>
              <KV label="Despesa" value={description} />
              <KV label="Natureza" value={category} />
              <KV label="Valor" value={formatCents(amountCents)} strong />
              <KV label="Quando" value={formatDate(date)} />
              <Divider />
              <KV label="Operação" value={app.operation(farm.operationId)?.name ?? ''} strong />
              <KV label="Fazenda" value={farm.name} />
              {supplier ? <KV label="Fornecedor" value={supplier} /> : null}
            </Card>
            <Section
              title={
                allocation.allocations.length > 0
                  ? `Impacto nos lotes · ${CRITERION_LABEL[alloc.criterion].toLowerCase()}`
                  : 'Impacto'
              }>
              <Card>
                {allocation.allocations.length === 0 ? (
                  <KV label="Despesa geral da fazenda" value={formatCents(amountCents)} />
                ) : (
                  allocation.allocations.map((a) => (
                    <KV
                      key={a.lotId}
                      label={`Origem ${lots.find((s) => s.lot.id === a.lotId)?.lot.code ?? ''}`}
                      value={`+ ${formatCents(a.cents)}`}
                    />
                  ))
                )}
                <Divider />
                <KV label="Conta a pagar" value={plural(installments.length, 'parcela', 'parcelas')} hint="uma só obrigação" />
              </Card>
            </Section>
            <Note icon="account-check-outline">
              {approvers.length > 0
                ? `Precisa da aprovação de outro sócio: ${approvers.map((u) => u.name).join(', ')}.`
                : 'Não há outro sócio para aprovar: entra direto.'}
            </Note>
          </>
        ) : null}
      </FadeIn>
    </Screen>
  );
}
