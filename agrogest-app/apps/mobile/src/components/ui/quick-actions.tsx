import { StyleSheet, View } from 'react-native';

import { elevation, radius, space, usePalette } from '@/theme';

import type { LucideIcon } from './lucide';
import { PressableScale, haptics } from './motion';
import { AppText } from './text';

export interface QuickAction {
  key: string;
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  /** A ação principal ganha o fundo da marca; as demais ficam neutras. */
  primary?: boolean;
}

/**
 * "Pro dia a dia": blocos quadrados, com ícone de traço fino e rótulo de até 2 linhas, em grade de 4.
 * Toque de 44 pt ou mais (o bloco tem cerca de 80 pt de largura e 88 de altura).
 */
export function QuickActions({ actions }: { actions: QuickAction[] }) {
  return (
    <View style={styles.grid}>
      {actions.map((action) => (
        <QuickTile key={action.key} action={action} />
      ))}
    </View>
  );
}

function QuickTile({ action }: { action: QuickAction }) {
  const p = usePalette();
  const Glyph = action.icon;
  const background = action.primary ? p.accent : p.surface;
  const foreground = action.primary ? p.onAccent : p.text;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={action.label}
      containerStyle={styles.tileContainer}
      style={[styles.tile, { backgroundColor: background }, elevation(p)]}
      onPress={() => {
        haptics.tap();
        action.onPress();
      }}>
      <Glyph color={foreground} size={24} strokeWidth={1.75} />
      <AppText variant="label" numberOfLines={2} style={[styles.label, { color: foreground }]}>
        {action.label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.sm },
  tileContainer: { width: '23.5%' },
  tile: {
    minHeight: 88,
    borderRadius: radius.lg,
    paddingVertical: space.sm,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  // 11 pt: "Mortalidade" e "Movimentar" precisam caber numa linha no bloco de ~80 pt, sem quebrar a palavra.
  label: { textAlign: 'center', fontSize: 11, lineHeight: 14 },
});
