import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppLottie } from '@/components/animation';
import { AppHeader } from '@/components/header';
import { Badge, Button } from '@/components/ui/controls';
import { EmptyState, Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn, PressableScale } from '@/components/ui/motion';
import { AppText, Icon } from '@/components/ui/text';
import { useApp } from '@/state/app-state';
import { radius, space, usePalette } from '@/theme';

export default function RegistrarScreen() {
  const app = useApp();
  const p = usePalette();
  const hasLots = app.visibleFarms.some((f) => app.farmLotSummaries(f.id).some((s) => s.headsCurrent > 0));
  const canSell = !app.cloudMode || app.scopedFarms.some((farm) => app.canSeeFinance(farm.operationId));
  const newLot = () => router.push({ pathname: '/lote/novo', params: app.contextFarm ? { fazenda: app.contextFarm.id } : {} });

  if (app.visibleFarms.length === 0) {
    return (
      <Screen tab header={<AppHeader title="Registrar" />}>
        <EmptyState icon="barn" illustration="farm" title="Crie uma fazenda primeiro" message="Todo registro pertence a uma fazenda.">
          <Button title="Criar fazenda" icon="plus" onPress={() => router.push('/fazenda/nova')} />
        </EmptyState>
      </Screen>
    );
  }

  return (
    <Screen tab header={<AppHeader title="Registrar" />}>
      {!app.cloudMode ? <FadeIn index={0}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Importar nota fiscal com IA"
          onPress={() => router.push('/novo/nota-fiscal')}
          style={[styles.hero, { backgroundColor: p.accentSoft }]}>
          <View style={styles.heroCopy}>
            <Badge label="IA" tone="highlight" icon="creation" />
            <AppText variant="heading">Importar nota fiscal</AppText>
            <AppText variant="caption" tone="muted">Fotografe ou escolha o PDF. A IA preenche e você só confere.</AppText>
          </View>
          <AppLottie name="invoice" size={112} />
        </PressableScale>
      </FadeIn> : null}

      <FadeIn index={1}>
        <Section title="No dia a dia">
          <Group>
            {hasLots ? (
              <ListRow
                leading={<AppLottie name="weighing" size={68} animated={false} />}
                title="Pesagem"
                subtitle="Balança ou estimativa no olho"
                onPress={() => router.push('/novo/pesagem')}
              />
            ) : null}
            <ListRow
              leading={<AppLottie name="expense" size={68} animated={false} />}
              title="Despesa"
              subtitle="Vacina, mão de obra, frete… com parcelas e rateio"
              onPress={() => router.push('/novo/despesa')}
            />
            <ListRow
              leading={
                <View style={[styles.tile, { backgroundColor: p.accentSoft }]}>
                  <Icon name="truck-delivery-outline" size={30} color={p.accent} />
                </View>
              }
              title="Compra para o estoque"
              subtitle="Caminhão de sal, proteinado: entra no estoque e vira conta a pagar"
              onPress={() => router.push({ pathname: '/novo/despesa', params: { destino: 'estoque' } })}
            />
            {hasLots ? (
              <ListRow
                leading={
                  <View style={[styles.tile, { backgroundColor: p.accentSoft }]}>
                    <Icon name="swap-horizontal" size={30} color={p.accent} />
                  </View>
                }
                title="Mudança de pasto"
                subtitle="Mover todos ou parte dos animais na mesma fazenda"
                onPress={() => router.push('/novo/manejo')}
              />
            ) : null}
            {hasLots && app.supplies.some((s) => s.active) ? (
              <ListRow
                leading={
                  <View style={[styles.tile, { backgroundColor: p.accentSoft }]}>
                    <Icon name="silo" size={30} color={p.accent} />
                  </View>
                }
                title="Consumo de insumo"
                subtitle="Sal, proteinado ou ração que saiu do estoque"
                onPress={() => router.push('/novo/consumo')}
              />
            ) : null}
            {hasLots ? (
              <ListRow
                leading={<AppLottie name="loss" size={68} animated={false} />}
                title="Mortalidade"
                subtitle="Baixa de animais do lote"
                onPress={() => router.push('/novo/mortalidade')}
              />
            ) : null}
          </Group>
        </Section>
      </FadeIn>

      <FadeIn index={2}>
        <Section title="Compra e venda">
          <Group>
            <ListRow
              leading={<AppLottie name="herd" size={68} animated={false} />}
              title="Novo lote"
              subtitle="Entrada ou compra de animais"
              onPress={newLot}
            />
            {hasLots && canSell ? (
              <ListRow
                leading={<AppLottie name="sale" size={68} animated={false} />}
                title="Venda"
                subtitle="Por arroba de carcaça"
                onPress={() => router.push('/novo/venda')}
              />
            ) : null}
            {app.scopedFarms.some((farm) => app.canSeeFinance(farm.operationId)) ? (
              <ListRow
                leading={
                  <View style={[styles.tile, { backgroundColor: p.accentSoft }]}>
                    <Icon name="cash-plus" size={30} color={p.accent} />
                  </View>
                }
                title="Outra receita"
                subtitle="Couro, arrendamento recebido, serviços: vira conta a receber"
                onPress={() => router.push('/novo/receita')}
              />
            ) : null}
          </Group>
          {!hasLots ? (
            <AppText variant="caption" tone="muted">
              Pesagem, mortalidade e venda aparecem quando houver um lote com animais.
            </AppText>
          ) : null}
        </Section>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, padding: space.lg + 4, gap: space.sm },
  heroCopy: { flex: 1, alignItems: 'flex-start', gap: space.sm },
  tile: { width: 68, height: 68, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
});
