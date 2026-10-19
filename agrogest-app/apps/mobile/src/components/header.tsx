import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { firstName, useApp } from '@/state/app-state';
import { radius, space, toneColor, usePalette, type Tone } from '@/theme';

import { Logo } from './brand';
import { ActivityButton, NotificationBell } from './notifications';
import { haptics, useMotion } from './ui/motion';
import { AppText, Icon } from './ui/text';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** Topo das abas: título, estado da conexão (só quando foge do normal) e uma ação opcional. */
export function AppHeader({ title, context = false, action }: { title: string; context?: boolean; action?: ReactNode }) {
  const app = useApp();
  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <AppText variant="largeTitle" accessibilityRole="header" style={styles.shrink} numberOfLines={1}>
          {title}
        </AppText>
        <View style={styles.right}>
          <ConnectionPill />
          {action}
          {app.visibleFarms.length > 0 ? <ActivityButton /> : null}
          <NotificationBell />
        </View>
      </View>
      {context && app.visibleFarms.length > 0 ? <ContextSwitch size="small" /> : null}
    </View>
  );
}

/** Topo do Início: logo, saudação e a fazenda atual em destaque. */
export function HomeHeader() {
  const app = useApp();
  const hasFarm = app.visibleFarms.length > 0;
  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <Logo height={26} />
        <View style={styles.right}><ConnectionPill />{hasFarm ? <ActivityButton /> : null}<NotificationBell /></View>
      </View>
      <View style={styles.homeText}>
        {/* Sem fazenda, a saudação é o título da tela. */}
        <AppText variant={hasFarm ? 'body' : 'title'} tone={hasFarm ? 'muted' : 'default'}>
          {greeting()}, {firstName(app.user.name)}
        </AppText>
        {hasFarm ? <ContextSwitch size="large" /> : null}
      </View>
    </View>
  );
}

/** Fazenda atual (ou visão geral) com a sociedade responsável; abre o seletor. */
export function ContextSwitch({ size }: { size: 'small' | 'large' }) {
  const app = useApp();
  const p = usePalette();
  const motion = useMotion();
  const farm = app.contextFarm;
  const title = farm?.name ?? 'Todas as fazendas';
  const caption = farm ? app.farmCaption(farm) : `${app.visibleFarms.length} fazendas`;
  const canSwitch = app.visibleFarms.length > 1;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Você está em ${title}, ${caption}. Toque para trocar.`}
      onPress={() => {
        haptics.tap();
        router.push('/contexto');
      }}
      hitSlop={8}
      style={({ pressed }) => [styles.context, { opacity: pressed ? 0.6 : 1 }]}>
      <Animated.View key={farm?.id ?? 'overview'} entering={motion ? FadeIn.duration(160) : undefined}>
        <View style={styles.contextRow}>
          <AppText variant={size === 'large' ? 'title' : 'bodyStrong'} numberOfLines={1} style={styles.shrink}>
            {title}
          </AppText>
          <Icon name={canSwitch ? 'chevron-down' : 'chevron-right'} size={size === 'large' ? 22 : 18} color={p.textMuted} />
        </View>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {caption}
        </AppText>
      </Animated.View>
    </Pressable>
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

/**
 * Conexão só aparece quando há algo a saber: sem internet (neutro, não é erro),
 * sincronizando ou com conflito. Online e em dia é o normal e não ocupa espaço.
 */
export function ConnectionPill() {
  const app = useApp();
  const p = usePalette();
  let state: { label: string; tone: Tone; action: string } | null = null;
  if (app.syncing) state = { label: 'Sincronizando', tone: 'info', action: '' };
  else if (!app.online) state = { label: 'Offline', tone: 'neutral', action: 'Toque para reconectar.' };
  else if (app.syncError) state = { label: 'Revisar envio', tone: 'conflict', action: 'Toque para revisar.' };
  else if (app.pendingCommands > 0) state = { label: 'Aguardando envio', tone: 'neutral', action: 'Toque para sincronizar.' };
  else if (app.counts.conflicts > 0) state = { label: 'Conflito', tone: 'conflict', action: 'Toque para revisar.' };
  if (!state) return null;
  const color = state.tone === 'neutral' ? p.textMuted : toneColor(p, state.tone);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Conexão: ${state.label}. ${state.action}`}
      disabled={app.syncing}
      onPress={() => {
        haptics.tap();
        if (!app.online) app.setOnline(true);
        else router.navigate(app.cloudMode ? '/sincronizacao' : '/pendencias');
      }}
      style={({ pressed }) => [styles.pill, { backgroundColor: p.fill, opacity: pressed ? 0.7 : 1 }]}>
      {app.syncing ? (
        <SpinningSync color={color} />
      ) : (
        <Icon name={app.online ? 'alert-circle-outline' : 'cloud-off-outline'} size={15} color={color} />
      )}
      <AppText variant="label" style={{ color: state.tone === 'neutral' ? p.textMuted : p.text }}>
        {state.label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, minHeight: 44 },
  right: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  shrink: { flexShrink: 1 },
  homeText: { gap: 2 },
  context: { alignSelf: 'flex-start', maxWidth: '100%' },
  contextRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    height: 32,
    borderRadius: radius.pill,
  },
});
