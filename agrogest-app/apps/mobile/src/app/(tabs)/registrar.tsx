import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/header';
import { Badge, Button } from '@/components/ui/controls';
import { EmptyState, Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn, PressableScale } from '@/components/ui/motion';
import { AppText, Icon, type IconName } from '@/components/ui/text';
import { useApp } from '@/state/app-state';
import { radius, soft, space, usePalette } from '@/theme';

const LOT_ACTIONS: { icon: IconName; label: string; hint: string; href: Href }[] = [
  { icon: 'scale-balance', label: 'Pesagem', hint: 'Balança ou estimativa', href: '/novo/pesagem' },
  { icon: 'heart-broken-outline', label: 'Mortalidade', hint: 'Baixa de animais', href: '/novo/mortalidade' },
  { icon: 'truck-outline', label: 'Venda', hint: 'Por arroba de carcaça', href: '/novo/venda' },
];

export default function RegistrarScreen() {
  const app = useApp();
  const p = usePalette();
  const hasLots = app.visibleFarms.some((f) => app.farmLotSummaries(f.id).some((s) => s.headsCurrent > 0));
  const newLot = () => router.push({ pathname: '/lote/novo', params: app.contextFarm ? { fazenda: app.contextFarm.id } : {} });

  if (app.visibleFarms.length === 0) {
    return (
      <Screen tab header={<AppHeader title="Registrar" />}>
        <EmptyState icon="barn" title="Crie uma fazenda primeiro" message="Todo registro pertence a uma fazenda.">
          <Button title="Criar fazenda" icon="plus" onPress={() => router.push('/fazenda/nova')} />
        </EmptyState>
      </Screen>
    );
  }

  return (
    <Screen tab header={<AppHeader title="Registrar" />}>
      <FadeIn index={0}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Importar nota fiscal com IA"
          onPress={() => router.push('/novo/nota-fiscal')}
          style={[styles.hero, { backgroundColor: p.fill }]}>
          <View style={styles.heroTop}>
            <View style={[styles.heroIcon, { backgroundColor: soft(p.highlight) }]}>
              <Icon name="file-document-outline" size={26} color={p.highlight} />
            </View>
            <Badge label="IA" tone="highlight" icon="creation" />
          </View>
          <AppText variant="title">Importar nota fiscal</AppText>
          <AppText tone="muted">Fotografe ou escolha o PDF. A IA preenche e você só confere.</AppText>
        </PressableScale>
      </FadeIn>

      <FadeIn index={1}>
        <Group>
          <ListRow
            icon="receipt-text-outline"
            title="Despesa"
            subtitle="Com parcelas e rateio"
            onPress={() => router.push('/novo/despesa')}
          />
          <ListRow icon="cow" title="Novo lote" subtitle="Entrada ou compra de animais" onPress={newLot} />
        </Group>
      </FadeIn>

      <FadeIn index={2}>
        <Section title="No lote">
          {hasLots ? (
            <Group>
              {LOT_ACTIONS.map((action) => (
                <ListRow
                  key={action.label}
                  icon={action.icon}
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
  hero: { borderRadius: radius.xl, padding: space.lg + 4, gap: space.sm },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: space.sm },
  heroIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
