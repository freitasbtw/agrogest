import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LogoMark, Wordmark } from '@/components/brand';
import { Button } from '@/components/ui/controls';
import { useMotion } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { space, usePalette } from '@/theme';

/** Primeira tela sem sessão: a marca, uma frase do que o app faz e as duas saídas. Sem carrossel. */
export default function BoasVindasScreen() {
  const p = usePalette();
  const motion = useMotion();
  const enter = (delay: number) => (motion ? FadeInDown.duration(480).delay(delay) : undefined);

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: p.background }]}>
      <View style={styles.wrap}>
        <View style={styles.brand}>
          <Animated.View entering={enter(80)}>
            <LogoMark width={112} />
          </Animated.View>
          <Animated.View entering={enter(200)}>
            <Wordmark width={176} />
          </Animated.View>
          <Animated.View entering={enter(320)}>
            <AppText variant="heading" tone="muted" style={styles.tagline}>
              Rebanho, custos e resultados da fazenda num lugar só. Funciona sem internet.
            </AppText>
          </Animated.View>
        </View>

        <Animated.View entering={enter(440)} style={styles.actions}>
          <Button title="Criar conta" size="lg" onPress={() => router.push('/cadastro')} />
          <Button title="Já tenho conta" size="lg" variant="secondary" onPress={() => router.push('/entrar')} />
          <AppText variant="caption" tone="muted" style={styles.center}>
            Protótipo: a conta fica só neste aparelho.
          </AppText>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: {
    flex: 1,
    paddingHorizontal: space.xl,
    paddingBottom: space.lg,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  brand: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg },
  tagline: { textAlign: 'center', fontWeight: '500', maxWidth: 320, marginTop: space.sm },
  actions: { gap: space.sm },
  center: { textAlign: 'center', marginTop: space.xs },
});
