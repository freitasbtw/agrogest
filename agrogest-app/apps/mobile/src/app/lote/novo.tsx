import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { IllustrationHeader } from '@/components/illustration-header';
import { FarmPicker } from '@/components/pickers';
import { Button, Chip, ChipWrap } from '@/components/ui/controls';
import { DateField, Field, MoneyField, TextField } from '@/components/ui/form';
import { Card, EmptyState, KV, Screen, Section } from '@/components/ui/layout';
import { FadeIn, haptics } from '@/components/ui/motion';
import { formatCents, parseDecimal, parseInteger } from '@/domain/format';
import { useApp } from '@/state/app-state';
import { space } from '@/theme';

const CATEGORIES = ['Bezerros', 'Bezerras', 'Garrotes', 'Novilhas', 'Bois', 'Vacas'];

/** Entrada de animais: cria o lote de origem que guarda cabeças, peso e custo de entrada. */
export default function NovoLoteScreen() {
  const app = useApp();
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
  const [commissionCents, setCommissionCents] = useState(0);
  const [freightCents, setFreightCents] = useState(0);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const farm = app.farm(farmId);
  if (!farm) {
    return (
      <Screen>
        <EmptyState icon="barn" illustration="farm" title="Crie uma fazenda primeiro" message="O lote fica dentro de uma fazenda.">
          <Button title="Criar fazenda" icon="plus" onPress={() => router.replace('/fazenda/nova')} />
        </EmptyState>
      </Screen>
    );
  }

  const finance = app.canSeeFinance(farm.operationId);
  const heads = parseInteger(headsText);
  const weight = parseDecimal(weightText);
  const errors = {
    category: category ? null : 'Escolha a categoria.',
    heads: heads === null || heads <= 0 || heads > 20_000 ? 'Informe quantas cabeças entraram.' : null,
    weight: weight === null || weight < 20 || weight > 1500 ? 'Informe um peso médio entre 20 e 1.500 kg.' : null,
    code: code.trim() ? null : 'Dê um código para o lote.',
  };
  const shown = (key: keyof typeof errors) => (touched ? errors[key] : null);
  const totalCents = purchaseCents + commissionCents + freightCents;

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
      purchaseCents,
      commissionCents,
      freightCents,
    });
    haptics.success();
    router.replace({ pathname: '/lote/[id]', params: { id: lot.id } });
  };

  return (
    <Screen footer={<Button title="Cadastrar lote" size="lg" disabled={busy} onPress={save} />}>
      <FadeIn>
        <IllustrationHeader name="herd" title="Seu rebanho começa aqui" description="Reúna os animais que entraram juntos para acompanhar peso e custos." />
        <FarmPicker value={farmId} onChange={setFarmId} />
        <Field label="Categoria" error={shown('category')}>
          <ChipWrap>
            {CATEGORIES.map((c) => (
              <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
            ))}
          </ChipWrap>
        </Field>
        <Field label="Cabeças" error={shown('heads')}>
          <TextField
            keyboardType="number-pad"
            suffix="cab."
            placeholder="Ex.: 40"
            value={headsText}
            onChangeText={setHeadsText}
            invalid={!!shown('heads')}
          />
        </Field>
        <Field label="Peso médio na entrada" error={shown('weight')}>
          <TextField
            keyboardType="decimal-pad"
            suffix="kg"
            placeholder="Ex.: 220"
            value={weightText}
            onChangeText={setWeightText}
            invalid={!!shown('weight')}
          />
        </Field>
        <DateField label="Data de entrada" value={date} onChange={setDate} />
      </FadeIn>

      <FadeIn index={1}>
        <Section title="Identificação">
          <View style={styles.fields}>
            <Field label="Código do lote" error={shown('code')} hint="Sugerido em sequência. Pode trocar.">
              <TextField value={code} onChangeText={setCode} autoCapitalize="characters" invalid={!!shown('code')} />
            </Field>
            <Field label="Pasto (opcional)" hint="Onde os animais estão agora.">
              <TextField value={pasture} onChangeText={setPasture} placeholder="Pasto principal" autoCapitalize="words" />
            </Field>
            <Field label="Origem (opcional)" hint="De quem os animais vieram.">
              <TextField value={supplier} onChangeText={setSupplier} placeholder="Fornecedor ou cria própria" autoCapitalize="words" />
            </Field>
          </View>
        </Section>
      </FadeIn>

      {finance ? (
        <FadeIn index={2}>
          <Section title="Custo de entrada (opcional)">
            <View style={styles.fields}>
              <Field label="Valor dos animais" hint="Em branco se forem de cria própria.">
                <MoneyField accessibilityLabel="Valor dos animais" cents={purchaseCents} onChange={setPurchaseCents} />
              </Field>
              <Field label="Comissão">
                <MoneyField accessibilityLabel="Comissão" cents={commissionCents} onChange={setCommissionCents} />
              </Field>
              <Field label="Frete">
                <MoneyField accessibilityLabel="Frete" cents={freightCents} onChange={setFreightCents} />
              </Field>
              {totalCents > 0 && heads ? (
                <Card>
                  <KV label="Custo de entrada" value={formatCents(totalCents)} strong />
                  <KV label="Por cabeça" value={formatCents(Math.round(totalCents / heads))} />
                </Card>
              ) : null}
            </View>
          </Section>
        </FadeIn>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fields: { gap: space.lg },
});
