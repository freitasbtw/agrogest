import * as Haptics from 'expo-haptics';
import { createContext, useContext, type ReactNode } from 'react';
import { Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

/** Preferência "Reduzir animações" do app; o sistema também é respeitado. */
export const ReduceMotionContext = createContext(false);

export function useMotion(): boolean {
  const appReduced = useContext(ReduceMotionContext);
  const systemReduced = useReducedMotion();
  return !appReduced && !systemReduced;
}

export const haptics = {
  tap: () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
  },
  success: () => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  warning: () => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  },
};

/** Botão/cartão que "afunda" levemente ao toque. */
export function PressableScale({
  children,
  style,
  containerStyle,
  scaleTo = 0.97,
  onPress,
  disabled,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Estilo de layout do toque (flex, largura); style vai no conteúdo animado. */
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
}) {
  const motion = useMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <Pressable
      {...rest}
      style={containerStyle}
      disabled={disabled}
      onPress={(e) => {
        haptics.tap();
        onPress?.(e);
      }}
      onPressIn={() => {
        if (motion) scale.set(withTiming(scaleTo, { duration: 90 }));
      }}
      onPressOut={() => {
        if (motion) scale.set(withSpring(1, { damping: 14, stiffness: 260 }));
      }}>
      <Animated.View style={[style, animated, disabled && { opacity: 0.4 }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Entrada suave em cascata para blocos de tela (empilha os filhos com o mesmo espaçamento da tela). */
export function FadeIn({ index = 0, children, style }: { index?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const motion = useMotion();
  return (
    <Animated.View style={[{ gap: 24 }, style]} entering={motion ? FadeInDown.duration(380).delay(60 + index * 55) : undefined}>
      {children}
    </Animated.View>
  );
}
