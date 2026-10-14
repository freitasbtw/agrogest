import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View, type ColorValue, type TextProps } from 'react-native';

import { soft, toneColor, usePalette, type Tone } from '@/theme';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color: ColorValue }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} />;
}

/** Ícone num quadrado arredondado: neutro por padrão, cor só quando há significado. */
export function IconTile({
  name,
  size = 36,
  tone = 'neutral',
}: {
  name: IconName;
  size?: number;
  tone?: Tone;
}) {
  const p = usePalette();
  const color = tone === 'neutral' ? p.text : toneColor(p, tone);
  return (
    <View
      style={[
        styles.tile,
        { width: size, height: size, borderRadius: size * 0.3, backgroundColor: tone === 'neutral' ? p.fill : soft(color) },
      ]}>
      <Icon name={name} size={size * 0.52} color={color} />
    </View>
  );
}

type Variant = 'display' | 'largeTitle' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'label' | 'caption';
export type TextTone = 'default' | 'muted' | 'faint' | Tone;

export function AppText({
  variant = 'body',
  tone = 'default',
  numeric,
  style,
  ...rest
}: TextProps & { variant?: Variant; tone?: TextTone; numeric?: boolean }) {
  const p = usePalette();
  const color =
    tone === 'default' ? p.text : tone === 'muted' ? p.textMuted : tone === 'faint' ? p.textFaint : toneColor(p, tone);
  return <Text {...rest} style={[styles[variant], { color }, numeric && styles.numeric, style]} />;
}

/** Círculo com as iniciais da pessoa. */
export function Avatar({ name, size = 44, tone = 'neutral' }: { name: string; size?: number; tone?: Tone }) {
  const p = usePalette();
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  const color = tone === 'neutral' ? p.text : toneColor(p, tone);
  return (
    <View
      accessible={false}
      style={[
        styles.tile,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: tone === 'neutral' ? p.fill : soft(color) },
      ]}>
      <Text style={{ color, fontSize: size * 0.38, fontWeight: '700' }}>{initials || '?'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  display: { fontSize: 36, lineHeight: 42, fontWeight: '700', letterSpacing: -1 },
  largeTitle: { fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.6 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3 },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  caption: { fontSize: 14, lineHeight: 19 },
  numeric: { fontVariant: ['tabular-nums'] },
  tile: { alignItems: 'center', justifyContent: 'center' },
});
