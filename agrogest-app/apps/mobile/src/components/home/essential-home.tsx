import { router, type Href } from 'expo-router';
import { StyleSheet } from 'react-native';

import { FadeIn, PressableScale } from '@/components/ui/motion';
import { AppText, Icon, type IconName } from '@/components/ui/text';
import { radius, space, usePalette } from '@/theme';

import { AttentionRows, RecentEntries } from './attention';

const ACTIONS: { icon: IconName; label: string; href: Href }[] = [
  { icon: 'scale-balance', label: 'Pesagem', href: '/novo/pesagem' },
  { icon: 'receipt-text-outline', label: 'Despesa', href: '/novo/despesa' },
  { icon: 'camera-outline', label: 'Nota fiscal', href: '/novo/nota-fiscal' },
  { icon: 'heart-broken-outline', label: 'Morte', href: '/novo/mortalidade' },
];

/** Home Essencial: ações grandes, o que pede atenção e os últimos registros. Sem gráficos. */
export function EssentialHome() {
  const p = usePalette();
  return (
    <>
      <FadeIn index={1} style={styles.grid}>
        {ACTIONS.map((action) => (
          <PressableScale
            key={action.label}
            accessibilityRole="button"
            accessibilityLabel={`Registrar ${action.label}`}
            onPress={() => router.push(action.href)}
            containerStyle={styles.tileContainer}
            style={[styles.tile, { backgroundColor: p.fill }]}>
            <Icon name={action.icon} size={30} color={p.accent} />
            <AppText variant="heading">{action.label}</AppText>
          </PressableScale>
        ))}
      </FadeIn>
      <FadeIn index={2}>
        <AttentionRows />
        <RecentEntries />
      </FadeIn>
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tileContainer: { flexBasis: '46%', flexGrow: 1 },
  tile: { minHeight: 112, borderRadius: radius.xl, padding: space.lg, justifyContent: 'space-between' },
});
