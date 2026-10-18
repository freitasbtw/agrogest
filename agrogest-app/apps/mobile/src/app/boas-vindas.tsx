import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LogoMark, Wordmark } from '@/components/brand';
import { Button, ButtonText } from '@/components/gluestack/button';
import { Text } from '@/components/gluestack/text';
import { useMotion } from '@/components/ui/motion';
import { cloudEnabled } from '@/services/supabase';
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
            <Text size="lg" className="mt-2 max-w-80 text-center font-medium text-muted-foreground">
              Rebanho, custos e resultados da fazenda num lugar só. Funciona sem internet.
            </Text>
          </Animated.View>
        </View>

        <Animated.View entering={enter(440)} style={styles.actions}>
          <Button size="lg" onPress={() => router.push('/cadastro')}>
            <ButtonText>Criar conta</ButtonText>
          </Button>
          <Button size="lg" variant="secondary" onPress={() => router.push('/entrar')}>
            <ButtonText>Já tenho conta</ButtonText>
          </Button>
          <Text size="sm" className="mt-1 text-center text-muted-foreground">
            {cloudEnabled ? 'Entre para acessar suas fazendas e trabalhar no campo.' : 'Protótipo: a conta fica só neste aparelho.'}
          </Text>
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
  actions: { gap: space.sm },
});
