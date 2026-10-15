import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
} from 'react-native-reanimated';

import { useApp, type ContextTransition as TransitionInfo } from '@/state/app-state';
import { space, usePalette } from '@/theme';

import { useMotion } from './ui/motion';
import { AppText, IconTile, type IconName } from './ui/text';

const ICON: Record<TransitionInfo['kind'], IconName> = {
  farm: 'barn',
  overview: 'view-grid-outline',
  user: 'account-outline',
  data: 'database-outline',
};

/** Feedback durante operações reais; a simples seleção de fazenda não bloqueia a tela. */
export function ContextTransition() {
  const { transition } = useApp();
  return transition ? <Overlay key={transition.id} info={transition} /> : null;
}

function Overlay({ info }: { info: TransitionInfo }) {
  const p = usePalette();
  const motion = useMotion();

  return (
    <Animated.View
      entering={motion ? FadeIn.duration(100) : undefined}
      exiting={motion ? FadeOut.duration(120) : undefined}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${info.eyebrow} ${info.title}`}
      style={[StyleSheet.absoluteFill, styles.overlay, { backgroundColor: p.background }]}>
      <View style={styles.content}>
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
        {motion ? <ActivityIndicator color={p.accent} /> : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { alignItems: 'center', justifyContent: 'center', zIndex: 20 },
  content: { alignItems: 'center', gap: space.lg, paddingHorizontal: space.xl },
  text: { alignItems: 'center', gap: 2 },
  center: { textAlign: 'center' },
});
