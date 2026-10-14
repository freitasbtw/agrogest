import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/header';
import { Badge } from '@/components/ui/controls';
import { Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn, PressableScale } from '@/components/ui/motion';
import { AppText, Icon, type IconName } from '@/components/ui/text';
import { radius, soft, space, usePalette } from '@/theme';

const ACTIONS: { icon: IconName; label: string; hint: string; href: Href }[] = [
  { icon: 'scale-balance', label: 'Pesagem', hint: 'Balança ou estimativa', href: '/novo/pesagem' },
  { icon: 'receipt-text-outline', label: 'Despesa', hint: 'Com parcelas e rateio', href: '/novo/despesa' },
  { icon: 'heart-broken-outline', label: 'Mortalidade', hint: 'Baixa de animais', href: '/novo/mortalidade' },
  { icon: 'truck-outline', label: 'Venda', hint: 'Por arroba de carcaça', href: '/novo/venda' },
];

const SOON = ['Compra de animais', 'Consumo de insumo', 'Transferência', 'Pagamentos e recebimentos'];

export default function RegistrarScreen() {
  const p = usePalette();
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
          {ACTIONS.map((action) => (
            <ListRow
              key={action.label}
              icon={action.icon}
              title={action.label}
              subtitle={action.hint}
              onPress={() => router.push(action.href)}
            />
          ))}
        </Group>
      </FadeIn>

      <FadeIn index={2}>
        <Section title="Em breve">
          <AppText tone="faint">{SOON.join(' · ')}</AppText>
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
