import LottieView from 'lottie-react-native';

import { usePalette } from '@/theme';

import { useMotion } from './ui/motion';

const SOURCES = {
  success: require('@/assets/animations/success.json'),
  pending: require('@/assets/animations/pending.json'),
  scan: require('@/assets/animations/scan.json'),
};

export type AnimationName = keyof typeof SOURCES;

/**
 * Animações Lottie do app (arquivos locais, funcionam offline). As cores seguem o tema
 * por camada. Com movimento reduzido, mostra o quadro final parado.
 */
export function AppLottie({ name, size = 120, loop = false }: { name: AnimationName; size?: number; loop?: boolean }) {
  const p = usePalette();
  const motion = useMotion();
  const colors: Record<AnimationName, { keypath: string; color: string }[]> = {
    success: [
      { keypath: 'circle', color: p.accent },
      { keypath: 'check', color: p.accent },
      { keypath: 'glow', color: p.accent },
    ],
    pending: [
      { keypath: 'arc', color: p.accent },
      { keypath: 'dot', color: p.accent },
      { keypath: 'track', color: p.textFaint },
    ],
    scan: [
      { keypath: 'beam', color: p.accent },
      { keypath: 'doc', color: p.text },
      ...[0, 1, 2, 3, 4].map((i) => ({ keypath: `line${i}`, color: p.textFaint })),
    ],
  };
  return (
    <LottieView
      source={SOURCES[name]}
      autoPlay={motion}
      loop={loop && motion}
      progress={motion ? undefined : loop ? 0.5 : 1}
      colorFilters={colors[name]}
      style={{ width: size, height: size }}
    />
  );
}
