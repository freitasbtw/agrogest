import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { space, usePalette } from '@/theme';

import { Screen } from './ui/layout';
import { FadeIn, haptics } from './ui/motion';
import { AppText } from './ui/text';

/** Estrutura comum de Entrar e Criar conta: título, campos e a troca entre as duas no rodapé. */
export function AuthLayout({
  title,
  subtitle,
  children,
  switchPrompt,
  switchLabel,
  onSwitch,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  switchPrompt: string;
  switchLabel: string;
  onSwitch: () => void;
}) {
  const p = usePalette();
  return (
    <Screen>
      <FadeIn index={0} style={styles.header}>
        <AppText variant="largeTitle" accessibilityRole="header">
          {title}
        </AppText>
        {subtitle ? <AppText tone="muted">{subtitle}</AppText> : null}
      </FadeIn>
      <FadeIn index={1} style={styles.fields}>
        {children}
      </FadeIn>
      <View style={styles.switchRow}>
        <AppText tone="muted">{switchPrompt}</AppText>
        <Pressable
          accessibilityRole="button"
          hitSlop={12}
          onPress={() => {
            haptics.tap();
            onSwitch();
          }}>
          <AppText variant="bodyStrong" style={{ color: p.accent }}>
            {switchLabel}
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: space.xs },
  fields: { gap: space.lg },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space.xs, flexWrap: 'wrap' },
});
