import { StyleSheet, View } from 'react-native';

import { elevation, radius, space, usePalette } from '@/theme';

import { Button } from './controls';
import { AppText } from './text';

/**
 * Cartão-herói: o número que mais importa, grande, com uma ação clara. Fica logo abaixo da faixa escura do
 * topo, sem sobrepô-la (o que vier antes na tela não colide). Um número por cartão; o resto vai em listas.
 */
export function HeroCard({
  caption,
  value,
  detail,
  action,
}: {
  caption: string;
  value: string;
  detail?: string;
  action?: { title: string; onPress: () => void };
}) {
  const p = usePalette();
  return (
    <View style={[styles.card, { backgroundColor: p.surface }, elevation(p)]}>
      <AppText variant="label" tone="muted">
        {caption}
      </AppText>
      <AppText variant="display" numeric numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} accessibilityRole="header">
        {value}
      </AppText>
      {detail ? (
        <AppText variant="caption" tone="muted">
          {detail}
        </AppText>
      ) : null}
      {action ? <Button title={action.title} onPress={action.onPress} size="lg" style={styles.action} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: space.md,
    borderRadius: radius.xxl,
    padding: space.lg + 4,
    gap: space.xs,
  },
  action: { marginTop: space.md, alignSelf: 'stretch' },
});
