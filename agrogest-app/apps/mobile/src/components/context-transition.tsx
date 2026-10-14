import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useApp, type ContextTransition as TransitionInfo } from '@/state/app-state';
import { radius, space, usePalette } from '@/theme';

import { useMotion } from './ui/motion';
import { AppText, IconTile, type IconName } from './ui/text';

const ICON: Record<TransitionInfo['kind'], IconName> = {
  farm: 'barn',
  overview: 'view-grid-outline',
  user: 'account-outline',
  data: 'database-outline',
};

/** "Entrando na Fazenda Santa Rita": cobre a tela enquanto o contexto troca por baixo. */
export function ContextTransition() {
  const { transition } = useApp();
  return transition ? <Overlay key={transition.id} info={transition} /> : null;
}

function Overlay({ info }: { info: TransitionInfo }) {
  const p = usePalette();
  const motion = useMotion();
  const progress = useSharedValue(motion ? 0 : 1);

  useEffect(() => {
    if (motion) progress.set(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) }));
  }, [motion, progress]);

  const barStyle = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));

  return (
    <Animated.View
      entering={motion ? FadeIn.duration(220) : undefined}
      exiting={motion ? FadeOut.duration(280) : undefined}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${info.eyebrow} ${info.title}`}
      style={[StyleSheet.absoluteFill, styles.overlay, { backgroundColor: p.background }]}>
      <Animated.View entering={motion ? FadeInDown.delay(80).duration(420) : undefined} style={styles.content}>
        <IconTile name={ICON[info.kind]} tone="accent" size={68} />
        <View style={styles.text}>
          <AppText variant="caption" tone="muted">
            {info.eyebrow}
          </AppText>
          <AppText variant="title" style={styles.center}>
            {info.title}
          </AppText>
          {info.subtitle ? (
            <AppText variant="caption" tone="faint" style={styles.center}>
              {info.subtitle}
            </AppText>
          ) : null}
        </View>
        <View style={[styles.track, { backgroundColor: p.fill }]}>
          <Animated.View style={[styles.bar, { backgroundColor: p.accent }, barStyle]} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { alignItems: 'center', justifyContent: 'center', zIndex: 20 },
  content: { alignItems: 'center', gap: space.lg, paddingHorizontal: space.xl },
  text: { alignItems: 'center', gap: 2 },
  center: { textAlign: 'center' },
  track: { width: 72, height: 3, borderRadius: radius.sm, overflow: 'hidden' },
  bar: { height: 3, borderRadius: radius.sm },
});
