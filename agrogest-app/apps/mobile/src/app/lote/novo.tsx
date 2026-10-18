import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { FieldInput, FormField, MoneyInput, QuantityStepper, ToggleGroup } from '@/components/fields';
import { Button, ButtonSpinner, ButtonText } from '@/components/gluestack/button';
import { Card } from '@/components/gluestack/card';
import { Divider } from '@/components/gluestack/divider';
import { HStack } from '@/components/gluestack/hstack';
import { Pressable } from '@/components/gluestack/pressable';
import { Text } from '@/components/gluestack/text';
import { VStack } from '@/components/gluestack/vstack';
import { IllustrationHeader } from '@/components/illustration-header';
import { FarmPicker } from '@/components/pickers';
import { DateField } from '@/components/ui/form';
import { EmptyState, Screen, Section } from '@/components/ui/layout';
import { haptics } from '@/components/ui/motion';
import { Icon, type IconName } from '@/components/ui/text';
import { formatCents, parseDecimal, parseInteger } from '@/domain/format';
import { useApp } from '@/state/app-state';
import { usePalette } from '@/theme';

const CATEGORIES: { label: string; icon: IconName }[] = [
  { label: 'Bezerros', icon: 'baby-face-outline' },
  { label: 'Bezerras', icon: 'flower-outline' },
  { label: 'Garrotes', icon: 'horse-variant' },
  { label: 'Novilhas', icon: 'sprout-outline' },
  { label: 'Bois', icon: 'gender-male' },
  { label: 'Vacas', icon: 'cow' },
];

const PURCHASE_UNITS: { value: 'total' | 'cabeca'; label: string }[] = [
  { value: 'total', label: 'Total' },
  { value: 'cabeca', label: 'Por cabeça' },
];

/** Categoria em cartão com ícone: grade de 3 colunas que se ajusta à largura da tela. */
function CategoryTile({ label, icon, selected, onPress }: { label: string; icon: IconName; selected: boolean; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      aria-selected={selected}
      accessibilityLabel={label}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      className={
        selected
          ? 'min-w-24 grow basis-[30%] items-center gap-2 rounded-2xl border-[1.5px] border-primary bg-accent py-3 data-[active=true]:opacity-80'
          : 'min-w-24 grow basis-[30%] items-center gap-2 rounded-2xl border-[1.5px] border-transparent bg-secondary py-3 data-[active=true]:opacity-80'
      }>
      <VStack className={selected ? 'h-11 w-11 items-center justify-center rounded-xl bg-primary' : 'h-11 w-11 items-center justify-center rounded-xl bg-card'}>
        <Icon name={icon} size={22} color={selected ? p.onAccent : p.text} />
      </VStack>
      <Text size="sm" className={selected ? 'font-semibold text-accent-foreground' : 'font-semibold'}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Linha de resumo: rótulo à esquerda, valor à direita. */
function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <HStack className="items-center justify-between gap-3">
      <Text className={strong ? 'font-semibold' : 'text-muted-foreground'}>{label}</Text>
      <Text className={strong ? 'font-semibold tabular-nums' : 'tabular-nums'}>{value}</Text>
    </HStack>
  );
}

function DocumentNumbers({ kind, values, onChange }: { kind: 'GTA' | 'nota fiscal'; values: string[]; onChange: (values: string[]) => void }) {
  return (
    <VStack space="md">
      {values.map((value, index) => (
        <HStack key={index} className="items-end gap-2">
          <VStack className="flex-1">
            <FormField label={`Número ${kind === 'GTA' ? 'da GTA' : 'da nota fiscal'} ${index + 1} (opcional)`}>
              <FieldInput
                value={value}
                onChangeText={(next) => onChange(values.map((item, at) => at === index ? next : item))}
                maxLength={100}
                autoCapitalize="characters"
                autoCorrect={false}
              />
            </FormField>
          </VStack>
          {values.length > 1 ? (
            <Button variant="ghost" size="sm" className="min-h-11" accessibilityLabel={`Remover ${kind} ${index + 1}`} onPress={() => onChange(values.filter((_, at) => at !== index))}>
              <ButtonText>Remover</ButtonText>
            </Button>
          ) : null}
        </HStack>
      ))}
      <Button variant="secondary" isDisabled={values.length >= 100} onPress={() => onChange([...values, ''])}>
        <ButtonText>{kind === 'GTA' ? 'Adicionar outra GTA' : 'Adicionar outra nota fiscal'}</ButtonText>
      </Button>
    </VStack>
  );
}

/** Entrada de animais: cria o lote de origem que guarda cabeças, peso e custo de entrada. */
export default function NovoLoteScreen() {
  const app = useApp();
  const p = usePalette();
  const params = useLocalSearchParams<{ fazenda?: string }>();
  const [farmId, setFarmId] = useState(params.fazenda ?? app.defaultFarmId);
  const [category, setCategory] = useState('');
  const [headsText, setHeadsText] = useState('');
  const [weightText, setWeightText] = useState('');
  const [date, setDate] = useState(app.today);
  const [code, setCode] = useState(app.nextLotCode());
  const [pasture, setPasture] = useState('');
  const [supplier, setSupplier] = useState('');
  const [purchaseCents, setPurchaseCents] = useState(0);
  const [purchaseUnit, setPurchaseUnit] = useState<'total' | 'cabeca'>('total');
  const [commissionCents, setCommissionCents] = useState(0);
  const [freightCents, setFreightCents] = useState(0);
  const [gtaNumbers, setGtaNumbers] = useState<string[]>(['']);
  const [invoiceNumbers, setInvoiceNumbers] = useState<string[]>(['']);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const farm = app.farm(farmId);
  if (!farm) {
    return (
      <Screen>
        <EmptyState icon="barn" illustration="farm" title="Crie uma fazenda primeiro" message="O lote fica dentro de uma fazenda.">
          <Button onPress={() => router.replace('/fazenda/nova')}>
            <Icon name="plus" size={20} color={p.onAccent} />
            <ButtonText>Criar fazenda</ButtonText>
          </Button>
        </EmptyState>
      </Screen>
    );
  }

  const finance = app.canSeeFinance(farm.operationId);
  if (app.cloudMode && !finance) return <Screen><FarmPicker value={farmId} onChange={setFarmId} /><EmptyState icon="lock-outline" title="Cadastro por um sócio" message="Peça a um sócio desta operação para cadastrar o lote e os custos de entrada." /></Screen>;
  const heads = parseInteger(headsText);
  const weight = parseDecimal(weightText);
  const errors = {
    category: category ? null : 'Escolha a categoria.',
    heads: heads === null || heads <= 0 || heads > 20_000 ? 'Informe quantas cabeças entraram.' : null,
    weight: weight === null || weight < 20 || weight > 1500 ? 'Informe um peso médio entre 20 e 1.500 kg.' : null,
    code: code.trim() ? null : 'Dê um código para o lote.',
  };
  const shown = (key: keyof typeof errors) => (touched ? errors[key] : null);
  // O valor digitado pode ser por cabeça: nesse caso o total é valor × cabeças.
  const purchaseTotalCents = purchaseUnit === 'cabeca' ? purchaseCents * (heads ?? 0) : purchaseCents;
  const totalCents = purchaseTotalCents + commissionCents + freightCents;

  const save = async () => {
    setTouched(true);
    if (Object.values(errors).some(Boolean) || heads === null || weight === null) return;
    setBusy(true);
    const lot = await app.createLot({
      code: code.trim(),
      farmId: farm.id,
      managementGroup: pasture.trim() || 'Pasto principal',
      supplier: supplier.trim(),
      category,
      purchasedAt: date,
      headsPurchased: heads,
      entryWeightKg: weight,
      purchaseCents: purchaseTotalCents,
      commissionCents,
      freightCents,
      gtaNumbers: [...new Set(gtaNumbers.map((number) => number.trim()).filter(Boolean))],
      invoiceNumbers: [...new Set(invoiceNumbers.map((number) => number.trim()).filter(Boolean))],
    });
    haptics.success();
    router.replace({ pathname: '/lote/[id]', params: { id: lot.id } });
  };

  return (
    <Screen
      footer={
        <Button size="lg" className="flex-1" isDisabled={busy} onPress={save}>
          {busy ? <ButtonSpinner color={p.onAccent} /> : null}
          <ButtonText>Cadastrar lote</ButtonText>
        </Button>
      }>
      <VStack className="gap-6">
        <IllustrationHeader name="herd" title="Seu rebanho começa aqui" description="Reúna os animais que entraram juntos para acompanhar peso e custos." />
        <FarmPicker value={farmId} onChange={setFarmId} />
        <FormField label="Categoria" error={shown('category')}>
          <HStack className="flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <CategoryTile key={c.label} label={c.label} icon={c.icon} selected={category === c.label} onPress={() => setCategory(c.label)} />
            ))}
          </HStack>
        </FormField>
        <FormField label="Cabeças" error={shown('heads')}>
          <FieldInput keyboardType="number-pad" suffix="cab." placeholder="Ex.: 40" value={headsText} onChangeText={setHeadsText} />
          <QuantityStepper value={heads} onChange={(next) => setHeadsText(String(next))} />
        </FormField>
        <FormField label="Peso médio na entrada" error={shown('weight')}>
          <FieldInput keyboardType="decimal-pad" suffix="kg" placeholder="Ex.: 220" value={weightText} onChangeText={setWeightText} />
        </FormField>
        <DateField label="Data de entrada" value={date} onChange={setDate} />
      </VStack>

      <VStack className="gap-6">
        <Section title="Identificação">
          <VStack space="lg">
            <FormField label="Código do lote" error={shown('code')} hint="Sugerido em sequência. Pode trocar.">
              <FieldInput value={code} onChangeText={setCode} autoCapitalize="characters" />
            </FormField>
            <FormField label="Pasto (opcional)" hint="Onde os animais estão agora.">
              <FieldInput value={pasture} onChangeText={setPasture} placeholder="Pasto principal" autoCapitalize="words" />
            </FormField>
            <FormField label="Origem (opcional)" hint="De quem os animais vieram.">
              <FieldInput value={supplier} onChangeText={setSupplier} placeholder="Fornecedor ou cria própria" autoCapitalize="words" />
            </FormField>
          </VStack>
        </Section>
      </VStack>

      <VStack className="gap-6">
        <Section title="Documentos da compra (opcional)">
          <VStack space="lg">
            <Text size="sm" className="text-muted-foreground">Informe os números se tiver. A compra pode ter mais de uma GTA e mais de uma nota fiscal.</Text>
            <DocumentNumbers kind="GTA" values={gtaNumbers} onChange={setGtaNumbers} />
            <Divider />
            <DocumentNumbers kind="nota fiscal" values={invoiceNumbers} onChange={setInvoiceNumbers} />
          </VStack>
        </Section>
      </VStack>

      {finance ? (
        <VStack className="gap-6">
          <Section title="Custo de entrada (opcional)">
            <VStack space="lg">
              <FormField
                label="Valor dos animais"
                hint={purchaseUnit === 'cabeca' && !heads ? 'Informe as cabeças para calcular o total.' : 'Em branco se forem de cria própria.'}>
                <ToggleGroup
                  accessibilityLabel="Unidade do valor dos animais"
                  options={PURCHASE_UNITS}
                  value={purchaseUnit}
                  onChange={setPurchaseUnit}
                />
                <MoneyInput accessibilityLabel="Valor dos animais" cents={purchaseCents} onChange={setPurchaseCents} />
              </FormField>
              <FormField label="Comissão">
                <MoneyInput accessibilityLabel="Comissão" cents={commissionCents} onChange={setCommissionCents} />
              </FormField>
              <FormField label="Frete">
                <MoneyInput accessibilityLabel="Frete" cents={freightCents} onChange={setFreightCents} />
              </FormField>
              {totalCents > 0 && heads ? (
                <Card>
                  <SummaryRow label="Custo de entrada" value={formatCents(totalCents)} strong />
                  <Divider />
                  <SummaryRow label="Por cabeça" value={formatCents(Math.round(totalCents / heads))} />
                </Card>
              ) : null}
            </VStack>
          </Section>
        </VStack>
      ) : null}
    </Screen>
  );
}
