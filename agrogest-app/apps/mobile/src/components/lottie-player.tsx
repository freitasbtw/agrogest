import LottieView, { type AnimationObject } from 'lottie-react-native';
import { useEffect, useRef } from 'react';

export interface LottiePlayerProps {
  source: AnimationObject;
  width: number;
  height: number;
  playing: boolean;
  still: boolean;
  loop: boolean;
  posterProgress: number;
  onFailure: () => void;
}

/** Player nativo: pausa ao sair da tela ou colocar o app em segundo plano. */
export function LottiePlayer({ source, width, height, playing, still, loop, posterProgress, onFailure }: LottiePlayerProps) {
  const player = useRef<LottieView>(null);
  const loaded = useRef(false);
  const completed = useRef(false);

  useEffect(() => {
    if (!loaded.current || still) return;
    if (playing && !completed.current) player.current?.resume();
    else player.current?.pause();
  }, [playing, still]);

  return (
    <LottieView
      ref={player}
      source={source}
      autoPlay={false}
      loop={loop && !still}
      progress={still ? posterProgress : undefined}
      resizeMode="contain"
      style={{ width, height }}
      onAnimationLoaded={() => {
        loaded.current = true;
        if (playing && !still) player.current?.play();
      }}
      onAnimationFinish={(cancelled) => {
        if (!cancelled) completed.current = true;
      }}
      onAnimationFailure={onFailure}
    />
  );
}
