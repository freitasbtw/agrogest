import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppLottie, type IllustrationName } from '@/components/animation';
import { AppHeader } from '@/components/header';
import { Badge, Button } from '@/components/ui/controls';
import { EmptyState, Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn, PressableScale } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { useApp } from '@/state/app-state';
import { radius, space, usePalette } from '@/theme';

const LOT_ACTIONS: { illustration: IllustrationName; label: string; hint: string; href: Href }[] = [
  { illustration: 'weighing', label: 'Pesagem', hint: 'Balança ou estimativa', href: '/novo/pesagem' },
  { illustration: 'loss', label: 'Mortalidade', hint: 'Baixa de animais', href: '/novo/mortalidade' },
  { illustration: 'sale', label: 'Venda', hint: 'Por arroba de carcaça', href: '/novo/venda' },
];

export default function RegistrarScreen() {
  const app = useApp();
  const p = usePalette();
  const hasLots = app.visibleFarms.some((f) => app.farmLotSummaries(f.id).some((s) => s.headsCurrent > 0));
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
        <Group>
          <ListRow
            leading={<AppLottie name="expense" size={68} animated={false} />}
            title="Despesa"
            subtitle="Com parcelas e rateio"
            onPress={() => router.push('/novo/despesa')}
          />
          <ListRow leading={<AppLottie name="herd" size={68} animated={false} />} title="Novo lote" subtitle="Entrada ou compra de animais" onPress={newLot} />
        </Group>
      </FadeIn>

      <FadeIn index={2}>
        <Section title="No lote">
          {hasLots ? (
            <Group>
              {LOT_ACTIONS.filter((action) => !app.cloudMode || action.label !== 'Venda' || app.scopedFarms.some((farm) => app.canSeeFinance(farm.operationId))).map((action) => (
                <ListRow
                  key={action.label}
                  leading={<AppLottie name={action.illustration} size={68} animated={false} />}
                  title={action.label}
                  subtitle={action.hint}
                  onPress={() => router.push(action.href)}
                />
              ))}
            </Group>
          ) : (
            <AppText tone="muted">Pesagem, mortalidade e venda aparecem quando houver um lote com animais.</AppText>
          )}
        </Section>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, padding: space.lg + 4, gap: space.sm },
  heroCopy: { flex: 1, alignItems: 'flex-start', gap: space.sm },
});
