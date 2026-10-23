import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppLottie } from '@/components/animation';
import { Badge, Button } from '@/components/ui/controls';
import { EmptyState, Group, ListRow, Section } from '@/components/ui/layout';
import { FadeIn, PressableScale } from '@/components/ui/motion';
import { AppText, Icon, type IconName } from '@/components/ui/text';
import { useApp } from '@/state/app-state';
import { radius, space, usePalette } from '@/theme';

/**
 * O que dá para registrar agora, do dia a dia à compra e venda. Usado na folha do "+" e na rota
 * `/registrar`; `onNavigate` fecha a folha antes de abrir o formulário.
 */
export function RegisterActions({ onNavigate }: { onNavigate?: () => void }) {
  const app = useApp();
  const p = usePalette();
  const hasLots = app.visibleFarms.some((f) => app.farmLotSummaries(f.id).some((s) => s.headsCurrent > 0));
  const finance = app.scopedFarms.some((farm) => app.canSeeFinance(farm.operationId));
  const canSell = !app.cloudMode || finance;
  const go = (href: Href) => {
    onNavigate?.();
    router.push(href);
  };
  const tile = (name: IconName) => (
    <View style={[styles.tile, { backgroundColor: p.accentSoft }]}>
      <Icon name={name} size={30} color={p.accent} />
    </View>
  );

  if (app.visibleFarms.length === 0) {
    return (
      <EmptyState icon="barn" illustration="farm" title="Crie uma fazenda primeiro" message="Todo registro pertence a uma fazenda.">
        <Button title="Criar fazenda" icon="plus" onPress={() => go('/fazenda/nova')} />
      </EmptyState>
    );
  }

  return (
    <>
      {!app.cloudMode ? <FadeIn index={0}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Importar nota fiscal com IA"
          onPress={() => go('/novo/nota-fiscal')}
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
                onPress={() => go('/novo/pesagem')}
              />
            ) : null}
            <ListRow
              leading={<AppLottie name="expense" size={68} animated={false} />}
              title="Despesa"
              subtitle="Vacina, mão de obra, frete… com parcelas e rateio"
              onPress={() => go('/novo/despesa')}
            />
            <ListRow
              leading={tile('truck-delivery-outline')}
              title="Compra para o estoque"
              subtitle="Caminhão de sal, proteinado: entra no estoque e vira conta a pagar"
              onPress={() => go({ pathname: '/novo/despesa', params: { destino: 'estoque' } })}
            />
            {hasLots ? (
              <ListRow
                leading={tile('swap-horizontal')}
                title="Mudança de pasto"
                subtitle="Mover todos ou parte dos animais na mesma fazenda"
                onPress={() => go('/novo/manejo')}
              />
            ) : null}
            {hasLots && app.supplies.some((s) => s.active) ? (
              <ListRow
                leading={tile('silo')}
                title="Consumo de insumo"
                subtitle="Sal, proteinado ou ração que saiu do estoque"
                onPress={() => go('/novo/consumo')}
              />
            ) : null}
            {hasLots ? (
              <ListRow
                leading={<AppLottie name="loss" size={68} animated={false} />}
                title="Mortalidade"
                subtitle="Baixa de animais do lote"
                onPress={() => go('/novo/mortalidade')}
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
              onPress={() => go({ pathname: '/lote/novo', params: app.contextFarm ? { fazenda: app.contextFarm.id } : {} })}
            />
            {hasLots && canSell ? (
              <ListRow
                leading={<AppLottie name="sale" size={68} animated={false} />}
                title="Venda"
                subtitle="Por arroba de carcaça"
                onPress={() => go('/novo/venda')}
              />
            ) : null}
            {finance ? (
              <ListRow
                leading={tile('cash-plus')}
                title="Outra receita"
                subtitle="Couro, arrendamento recebido, serviços: vira conta a receber"
                onPress={() => go('/novo/receita')}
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
    </>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, padding: space.lg + 4, gap: space.sm },
  heroCopy: { flex: 1, alignItems: 'flex-start', gap: space.sm },
  tile: { width: 68, height: 68, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
});
