import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import {
  AllocationEditor,
  initialAllocationState,
  resolveAllocation,
  type AllocationState,
} from '@/components/allocation-editor';
import { ToggleGroup } from '@/components/fields';
import { CounterpartyField } from '@/components/finance-ui';
import { FarmPicker } from '@/components/pickers';
import { draftsFrom, resolveStockItems, StockItemsEditor, type StockItemDraft } from '@/components/stock-ui';
import { Chip, ChipWrap, Note, Segmented } from '@/components/ui/controls';
import { DateField, Field, MoneyField, TextField } from '@/components/ui/form';
import { Card, Divider, KV, Screen, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { DoneState, StepHeader, WizardNav } from '@/components/wizard';
import { IllustrationHeader } from '@/components/illustration-header';
import { CRITERION_LABEL, monthlyInstallments } from '@/domain/allocation';
import { formatDate } from '@/domain/dates';
import { categoryOf, EXPENSE_NATURES, STOCK_CATEGORY_ID } from '@/domain/finance';
import { formatCents, plural } from '@/domain/format';
import { formatQty } from '@/domain/stock';
import type { Entry, Installment, NfDestination } from '@/domain/types';
import { useApp } from '@/state/app-state';

export default function DespesaScreen() {
  const app = useApp();
  const params = useLocalSearchParams<{ id?: string; destino?: string; recorrencia?: string; mes?: string }>();
  const existing = params.id ? app.entry(params.id) : undefined;
  const initial = existing?.kind === 'despesa' ? existing : undefined;
  // Lançar o mês de uma despesa recorrente: o modelo preenche o formulário.
  const template = !initial && params.recorrencia ? app.recurrences.find((r) => r.id === params.recorrencia) : undefined;
  const recurrence = initial?.payload.recurrence ?? (template && params.mes ? { id: template.id, month: params.mes } : null);
  const templateDue = template && params.mes ? `${params.mes}-${String(template.dayOfMonth).padStart(2, '0')}` : null;
  const initialFarm = initial?.farmId ?? template?.farmId ?? app.defaultFarmId;
  const activeLots = (farmId: string) => app.farmLotSummaries(farmId).filter((s) => s.headsCurrent > 0);

  const [step, setStep] = useState(0);
  const [destination, setDestination] = useState<NfDestination>(
    initial?.payload.destination ?? (params.destino === 'estoque' ? 'estoque' : 'despesa'),
  );
  const [categoryId, setCategoryId] = useState<string | null>(() =>
    initial ? (categoryOf(initial.payload, app.categories)?.id ?? null) : (template?.categoryId ?? null),
  );
  const [amountCents, setAmountCents] = useState(initial?.amountCents ?? template?.cents ?? 0);
  const [description, setDescription] = useState(
    initial?.payload.description ?? (template && params.mes ? `${template.title} · ${params.mes.slice(5, 7)}/${params.mes.slice(0, 4)}` : ''),
  );
  const [date, setDate] = useState(initial?.occurredAt ?? (templateDue && templateDue < app.today ? templateDue : app.today));
  const [farmId, setFarmId] = useState(initialFarm);
  const [supplier, setSupplier] = useState(initial?.payload.supplier ?? template?.counterparty ?? '');
  const [counterpartyId, setCounterpartyId] = useState<string | null>(initial?.payload.counterpartyId ?? template?.counterpartyId ?? null);
  const [document, setDocument] = useState(initial?.payload.document ?? '');
  const [parcelado, setParcelado] = useState((initial?.payload.installments.length ?? 1) > 1);
  const [count, setCount] = useState(Math.max(2, initial?.payload.installments.length ?? 2));
  const [firstDue, setFirstDue] = useState(initial?.payload.installments[0]?.dueDate ?? templateDue ?? app.today);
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
  const [items, setItems] = useState<StockItemDraft[]>(() => {
    const restored = draftsFrom(initial?.payload.stockItems);
    return restored.length > 0 ? restored : [{ supplyId: null, quantityText: '', unit: null, cents: 0 }];
  });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<Entry | null>(null);

  const stock = destination === 'estoque';
  const steps = ['O que foi?', 'Onde?', 'Como pagar?', stock ? 'O que entra no estoque' : 'Dividir entre lotes', 'Confira'];
  const farm = app.farm(farmId);
  const lots = activeLots(farmId);
  const allocation = resolveAllocation(lots, amountCents, alloc);
  // Um item só já começa com o valor da compra: o caso mais comum (um caminhão de sal).
  const itemDrafts = items.length === 1 && items[0].cents === 0 ? [{ ...items[0], cents: amountCents }] : items;
  const stockItems = resolveStockItems(itemDrafts, amountCents, (id) => app.supply(id));
  const installments: Installment[] = parcelado
    ? monthlyInstallments(amountCents, count, firstDue)
    : [{ dueDate: firstDue, cents: amountCents }];
  const approvers = farm
    ? app.approversFor({ authorId: initial?.authorId ?? app.user.id, operationId: farm.operationId, kind: 'despesa' })
    : [];
  const options = app.categories.filter(
    (c) => c.active && EXPENSE_NATURES.includes(c.nature) && c.id !== STOCK_CATEGORY_ID && (c.operationId === null || c.operationId === farm?.operationId),
  );
  const category = stock ? app.categories.find((c) => c.id === STOCK_CATEGORY_ID) : options.find((c) => c.id === categoryId);
  const partner = farm ? app.canSeeFinance(farm.operationId) : false;

  const canNext = [
    category !== undefined && amountCents > 0 && description.trim() !== '',
    farm !== undefined,
    true,
    stock ? stockItems.error === null : allocation.error === null,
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
    if (!farm || !category || (stock ? stockItems.error : allocation.error)) return;
    setBusy(true);
    const entry = await app.saveEntry(
      {
        kind: 'despesa',
        payload: {
          category: category.name,
          categoryId: category.id,
          description: description.trim(),
          supplier: supplier.trim(),
          counterpartyId,
          document: document.trim(),
          installments,
          criterion: alloc.criterion,
          allocations: stock ? [] : allocation.allocations,
          ...(stock ? { destination: 'estoque' as const, stockItems: stockItems.items } : {}),
          ...(recurrence && !stock ? { recurrence } : {}),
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
          last={steps.length - 1}
          canNext={canNext}
          onStep={setStep}
          busy={busy}
          onSave={save}
          scope={farm ? { operationId: farm.operationId, kind: 'despesa' } : undefined}
        />
      }>
      <StepHeader steps={steps} current={step} />
      {step === 0 ? <IllustrationHeader name="expense" title="Cada custo no lugar certo" description="Registre o valor, organize as parcelas e divida entre os lotes." /> : null}

      <FadeIn key={step}>
        {step === 0 ? (
          <>
            <ToggleGroup
              accessibilityLabel="Para onde vai"
              options={[
                { value: 'despesa', label: 'Custo dos lotes' },
                { value: 'estoque', label: 'Compra para o estoque' },
              ]}
              value={destination}
              onChange={setDestination}
            />
            <Field label="Valor">
              <MoneyField accessibilityLabel="Valor" cents={amountCents} onChange={setAmountCents} />
            </Field>
            <Field label="Descrição">
              <TextField value={description} onChangeText={setDescription} placeholder={stock ? 'Caminhão de sal mineral' : 'Diária de outubro'} />
            </Field>
            {stock ? (
              <Note icon="silo">O valor entra no estoque e vira conta a pagar. Os lotes recebem o custo quando você apontar o consumo.</Note>
            ) : (
              <Field label="Categoria">
                <ChipWrap>
                  {options.map((c) => (
                    <Chip key={c.id} label={c.name} selected={categoryId === c.id} onPress={() => setCategoryId(c.id)} />
                  ))}
                </ChipWrap>
              </Field>
            )}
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
                setCounterpartyId(null);
              }}
            />
            {farm && partner ? (
              <CounterpartyField
                operationId={farm.operationId}
                kind="fornecedor"
                label="Fornecedor"
                name={supplier}
                counterpartyId={counterpartyId}
                onChange={(name, id) => {
                  setSupplier(name);
                  setCounterpartyId(id);
                }}
              />
            ) : (
              <Field label="Fornecedor">
                <TextField value={supplier} onChangeText={setSupplier} placeholder="Opcional" />
              </Field>
            )}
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
                  {[2, 3, 4, 5, 6, 10, 12].map((n) => (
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
            <Note>{`A despesa conta em ${formatDate(date)}. Cada parcela vira conta a pagar; o caixa só muda quando o pagamento for registrado.`}</Note>
          </>
        ) : null}

        {step === 3 ? (
          stock ? (
            farm ? <StockItemsEditor operationId={farm.operationId} drafts={itemDrafts} onChange={setItems} totalCents={amountCents} /> : null
          ) : lots.length === 0 ? (
            <Note>Esta fazenda não tem lotes ativos. Fica como despesa geral.</Note>
          ) : (
            <AllocationEditor lots={lots} totalCents={amountCents} state={alloc} onChange={setAlloc} />
          )
        ) : null}

        {step === 4 && farm ? (
          <>
            <Card>
              <KV label="Despesa" value={description} />
              <KV label="Categoria" value={category?.name ?? ''} />
              <KV label="Valor" value={formatCents(amountCents)} strong />
              <KV label="Quando" value={formatDate(date)} />
              <Divider />
              <KV label="Operação" value={app.operation(farm.operationId)?.name ?? ''} strong />
              <KV label="Fazenda" value={farm.name} />
              {supplier ? <KV label="Fornecedor" value={supplier} /> : null}
            </Card>
            <Section
              title={
                stock
                  ? 'Entra no estoque'
                  : allocation.allocations.length > 0
                    ? `Impacto nos lotes · ${CRITERION_LABEL[alloc.criterion].toLowerCase()}`
                    : 'Impacto'
              }>
              <Card>
                {stock ? (
                  stockItems.items.map((item, i) => {
                    const s = app.supply(item.supplyId);
                    return <KV key={i} label={s?.name ?? 'Insumo'} hint={formatQty(item.quantity, s?.unit ?? '')} value={`+ ${formatCents(item.cents)}`} />;
                  })
                ) : allocation.allocations.length === 0 ? (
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
                {stock ? <KV label="Custo nos lotes agora" value={formatCents(0)} hint="vem no consumo" /> : null}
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
