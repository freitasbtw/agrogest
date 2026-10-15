import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/controls';
import { EmptyState, Group, Section } from '@/components/ui/layout';
import { FadeIn, haptics } from '@/components/ui/motion';
import { AppText, Icon } from '@/components/ui/text';
import { useApp } from '@/state/app-state';
import { space, usePalette } from '@/theme';

/** Conta nova, sem fazenda: um único próximo passo, ou explorar um exemplo pronto. */
export function StartWithFarm() {
  const app = useApp();
  return (
    <FadeIn index={1}>
      <EmptyState
        icon="barn"
        illustration="farm"
        tone="accent"
        title="Comece pela sua fazenda"
        message="Cadastre a fazenda e, depois, os lotes de animais. Leva menos de um minuto.">
        <Button title="Criar fazenda" icon="plus" size="lg" onPress={() => router.push('/fazenda/nova')} />
        {!app.hasSampleData ? (
          <Button title="Explorar com dados de exemplo" variant="ghost" onPress={() => app.loadSampleData()} />
        ) : null}
      </EmptyState>
    </FadeIn>
  );
}

interface Step {
  title: string;
  hint: string;
  done: boolean;
  href: Href;
  optional?: boolean;
}

export function useFirstSteps() {
  const app = useApp();
  const hasLots = app.visibleFarms.some((f) => app.farmLotSummaries(f.id).length > 0);
  const hasEntries = app.visibleEntries.length > 0;
  const hasTeam =
    app.invites.length > 0 || app.visibleFarms.some((f) => app.peopleIn(f.operationId).length > 1);
  const steps: Step[] = [
    { title: 'Criar a fazenda', hint: 'Feito', done: app.visibleFarms.length > 0, href: '/fazenda/nova' },
    { title: 'Cadastrar o primeiro lote', hint: 'Animais que entraram juntos', done: hasLots, href: '/lote/novo' },
    {
      title: 'Registrar uma pesagem',
      hint: hasLots ? 'Na balança ou no olho' : 'Depois do lote',
      done: hasEntries,
      href: '/novo/pesagem',
    },
    {
      title: 'Convidar sócio ou funcionário',
      hint: 'Opcional. Só com você, tudo entra direto',
      done: hasTeam,
      href: '/pessoas/nova',
      optional: true,
    },
  ];
  return { steps, hasLots, hasEntries, visible: !(hasLots && hasEntries) };
}

/** Lista curta de primeiros passos: some sozinha quando o essencial estiver feito. */
export function FirstSteps() {
  const p = usePalette();
  const { steps, hasLots } = useFirstSteps();
  const required = steps.filter((s) => !s.optional);
  const doneCount = required.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);

  return (
    <FadeIn index={1}>
      <Section title={`Primeiros passos · ${doneCount} de ${required.length}`}>
        <Group>
          {steps.map((step) => {
            const blocked = step.href === '/novo/pesagem' && !hasLots;
            const isNext = step === next;
            return (
              <Pressable
                key={step.title}
                accessibilityRole="button"
                accessibilityState={{ disabled: step.done || blocked, checked: step.done }}
                disabled={step.done || blocked}
                onPress={() => {
                  haptics.tap();
                  router.push(step.href);
                }}>
                {({ pressed }) => (
                  <View style={[styles.step, pressed && { backgroundColor: p.fill }]}>
                    <Icon
                      name={step.done ? 'check-circle' : isNext ? 'arrow-right-circle' : 'circle-outline'}
                      size={26}
                      color={step.done ? p.accent : isNext ? p.text : p.textFaint}
                    />
                    <View style={styles.stepText}>
                      <AppText
                        variant="bodyStrong"
                        tone={step.done || blocked ? 'muted' : 'default'}
                        style={step.done && styles.done}>
                        {step.title}
                      </AppText>
                      <AppText variant="caption" tone="muted">
                        {step.hint}
                      </AppText>
                    </View>
                    {!step.done && !blocked ? <Icon name="chevron-right" size={20} color={p.textFaint} /> : null}
                  </View>
                )}
              </Pressable>
            );
          })}
        </Group>
      </Section>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    minHeight: 64,
  },
  stepText: { flex: 1, gap: 1 },
  done: { textDecorationLine: 'line-through' },
});
