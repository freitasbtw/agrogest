import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useApp } from '@/state/app-state';
import { radius, space, toneColor, usePalette, type Tone } from '@/theme';

import { Logo } from './brand';
import { haptics, useMotion } from './ui/motion';
import { AppText, Icon } from './ui/text';

/** Topo das abas: logo (ou título), conexão e o contexto fazenda/operação. */
export function AppHeader({ title }: { title?: string }) {
  const app = useApp();
  const p = usePalette();
  const operationName = app.contextFarm
    ? (app.operation(app.contextFarm.operationId)?.name ?? '')
    : 'Operações autorizadas';
  const farmName = app.contextFarm?.name ?? 'Todas as fazendas';

  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        {title ? (
          <AppText variant="largeTitle" accessibilityRole="header">
            {title}
          </AppText>
        ) : (
          <Logo height={30} />
        )}
        <ConnectionPill />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Contexto: ${farmName}, ${operationName}. Toque para trocar.`}
        onPress={() => {
          haptics.tap();
          router.push('/contexto');
        }}
        hitSlop={8}
        style={({ pressed }) => [styles.context, { opacity: pressed ? 0.6 : 1 }]}>
        <View style={styles.contextRow}>
          <AppText variant="bodyStrong">{farmName}</AppText>
          <Icon name="chevron-down" size={18} color={p.textMuted} />
        </View>
        <AppText variant="caption" tone="muted">
          {operationName}
        </AppText>
      </Pressable>
    </View>
  );
}

function SpinningSync({ color }: { color: string }) {
  const motion = useMotion();
  const rotation = useSharedValue(0);
  useEffect(() => {
    if (motion) rotation.set(withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1));
    return () => cancelAnimation(rotation);
  }, [motion, rotation]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.get()}deg` }] }));
  return (
    <Animated.View style={style}>
      <Icon name="sync" size={14} color={color} />
    </Animated.View>
  );
}

export function ConnectionPill() {
  const app = useApp();
  const p = usePalette();
  let state: { label: string; tone: Tone };
  if (app.syncing) state = { label: 'Sincronizando', tone: 'info' };
  else if (app.counts.conflicts > 0 && app.online) state = { label: 'Conflito', tone: 'conflict' };
  else if (app.online) state = { label: 'Online', tone: 'success' };
  else state = { label: 'Offline', tone: 'neutral' };
  const color = state.tone === 'neutral' ? p.textMuted : toneColor(p, state.tone);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: app.online }}
      accessibilityLabel={`Conexão: ${state.label}. Toque para simular ${app.online ? 'perda de sinal' : 'conexão'}.`}
      disabled={app.syncing}
      onPress={() => {
        haptics.tap();
        app.setOnline(!app.online);
      }}
      style={({ pressed }) => [styles.pill, { backgroundColor: p.fill, opacity: pressed ? 0.7 : 1 }]}>
      {app.syncing ? <SpinningSync color={color} /> : <View style={[styles.dot, { backgroundColor: color }]} />}
      <AppText variant="label" style={{ color: state.tone === 'neutral' ? p.textMuted : p.text }}>
        {state.label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 },
  context: { alignSelf: 'flex-start' },
  contextRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    height: 30,
    borderRadius: radius.pill,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
