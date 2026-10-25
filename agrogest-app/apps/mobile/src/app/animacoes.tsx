import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { AppLottie, type IllustrationName } from '@/components/animation';
import { Button } from '@/components/ui/controls';
import { Card, Screen, Section } from '@/components/ui/layout';
import { useMotion } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { radius, space, usePalette } from '@/theme';

const SCENES: { name: IllustrationName; label: string; description: string }[] = [
  { name: 'farm', label: 'Fazenda', description: 'O ponto de partida da sua operação.' },
  { name: 'herd', label: 'Rebanho', description: 'Animais reunidos em um lote para acompanhar a evolução.' },
  { name: 'sale', label: 'Venda', description: 'A saída dos animais e a entrada de receita.' },
  { name: 'expense', label: 'Despesa', description: 'Custos organizados, com parcelas e rateio.' },
  { name: 'weighing', label: 'Pesagem', description: 'O peso do rebanho e o ganho ao longo do tempo.' },
  { name: 'invoice', label: 'Nota fiscal', description: 'A leitura do documento, seguida da sua conferência.' },
  { name: 'team', label: 'Equipe', description: 'As pessoas que trabalham com você na fazenda.' },
  { name: 'loss', label: 'Mortalidade', description: 'Um registro cuidadoso para manter o saldo correto.' },
];

/** Galeria do protótipo: só a cena selecionada anima; todas as miniaturas são estáticas. */
export default function AnimacoesScreen() {
  const p = usePalette();
  const motion = useMotion();
  const [selected, setSelected] = useState(SCENES[0]);
  const [replay, setReplay] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);

  return (
    <Screen scrollRef={scroll}>
      <Card style={styles.preview}>
        <AppLottie key={`${selected.name}:${replay}`} name={selected.name} size={200} />
        <AppText variant="heading" accessibilityRole="header">{selected.label}</AppText>
        <AppText tone="muted" style={styles.center}>{selected.description}</AppText>
        <Button title="Reproduzir de novo" variant="secondary" icon="replay" disabled={!motion} onPress={() => setReplay((value) => value + 1)} />
        {!motion ? <AppText variant="caption" tone="muted" style={styles.center}>As animações estão reduzidas nas preferências ou no sistema.</AppText> : null}
      </Card>
      <Section title="Escolha uma ilustração">
        <View style={styles.grid}>
          {SCENES.map((scene) => (
            <Pressable
              key={scene.name}
              accessibilityRole="button"
              accessibilityLabel={scene.label}
              accessibilityState={{ selected: selected.name === scene.name }}
              onPress={() => {
                setSelected(scene);
                setReplay((value) => value + 1);
                scroll.current?.scrollTo({ y: 0, animated: motion });
              }}
              style={({ pressed }) => [styles.tile, {
                backgroundColor: selected.name === scene.name || pressed ? p.accentSoft : p.surface,
                borderColor: selected.name === scene.name ? p.accent : p.border,
              }]}>
              <AppLottie name={scene.name} size={104} animated={false} />
              <AppText variant="caption" style={styles.center}>{scene.label}</AppText>
            </Pressable>
          ))}
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center', gap: space.sm },
  center: { textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.sm },
  tile: { width: '48%', alignItems: 'center', padding: space.sm, borderWidth: 1, borderRadius: radius.lg, gap: space.xs },
});
