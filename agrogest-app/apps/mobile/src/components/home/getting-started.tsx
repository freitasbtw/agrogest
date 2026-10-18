import { router, type Href } from 'expo-router';
import { Fragment } from 'react';

import { Badge, BadgeText } from '@/components/gluestack/badge';
import { Button, ButtonText } from '@/components/gluestack/button';
import { Card } from '@/components/gluestack/card';
import { Divider } from '@/components/gluestack/divider';
import { Heading } from '@/components/gluestack/heading';
import { HStack } from '@/components/gluestack/hstack';
import { Pressable } from '@/components/gluestack/pressable';
import { Progress, ProgressFilledTrack } from '@/components/gluestack/progress';
import { Text } from '@/components/gluestack/text';
import { VStack } from '@/components/gluestack/vstack';
import { EmptyState } from '@/components/ui/layout';
import { FadeIn, haptics } from '@/components/ui/motion';
import { Icon } from '@/components/ui/text';
import { useApp } from '@/state/app-state';
import { usePalette } from '@/theme';

/** Conta nova, sem fazenda: um único próximo passo, ou explorar um exemplo pronto. */
export function StartWithFarm() {
  const app = useApp();
  const p = usePalette();
  return (
    <FadeIn index={1}>
      <EmptyState
        icon="barn"
        illustration="farm"
        tone="accent"
        title="Comece pela sua fazenda"
        message="Cadastre a fazenda e, depois, os lotes de animais. Leva menos de um minuto.">
        <Button size="lg" onPress={() => router.push('/fazenda/nova')}>
          <Icon name="plus" size={20} color={p.onAccent} />
          <ButtonText>Criar fazenda</ButtonText>
        </Button>
        {app.cloudMode && app.invites.length > 0 ? (
          <Button variant="secondary" onPress={() => router.push('/pessoas')}><ButtonText>Ver convites para participar</ButtonText></Button>
        ) : null}
        {!app.cloudMode && !app.hasSampleData ? (
          <Button variant="ghost" onPress={() => app.loadSampleData()}>
            <ButtonText className="text-primary">Explorar com dados de exemplo</ButtonText>
          </Button>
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

/** Primeiros passos com barra de progresso: some sozinho quando o essencial estiver feito. */
export function FirstSteps() {
  const p = usePalette();
  const { steps, hasLots } = useFirstSteps();
  const required = steps.filter((s) => !s.optional);
  const doneCount = required.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);

  return (
    <FadeIn index={1}>
      <Card className="gap-0 overflow-hidden p-0">
        <VStack className="gap-3 p-4">
          <HStack className="items-center justify-between gap-2">
            <Heading size="sm">Primeiros passos</Heading>
            <Badge variant="soft">
              <BadgeText>{`${doneCount} de ${required.length}`}</BadgeText>
            </Badge>
          </HStack>
          <Progress
            value={(doneCount / required.length) * 100}
            accessibilityLabel={`${doneCount} de ${required.length} passos feitos`}>
            <ProgressFilledTrack />
          </Progress>
        </VStack>
        {steps.map((step) => {
          const blocked = step.href === '/novo/pesagem' && !hasLots;
          const isNext = step === next;
          return (
            <Fragment key={step.title}>
              <Divider />
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: step.done || blocked, checked: step.done }}
                disabled={step.done || blocked}
                onPress={() => {
                  haptics.tap();
                  router.push(step.href);
                }}
                className="min-h-16 flex-row items-center gap-3 px-4 py-3 data-[active=true]:bg-secondary data-[disabled=true]:opacity-100">
                <Icon
                  name={step.done ? 'check-circle' : isNext ? 'arrow-right-circle' : 'circle-outline'}
                  size={26}
                  color={step.done ? p.accent : isNext ? p.text : p.textFaint}
                />
                <VStack className="flex-1 gap-px">
                  <Text
                    strikeThrough={step.done}
                    className={step.done || blocked ? 'font-semibold text-muted-foreground' : 'font-semibold'}>
                    {step.title}
                  </Text>
                  <Text size="sm" className="text-muted-foreground">
                    {step.hint}
                  </Text>
                </VStack>
                {!step.done && !blocked ? <Icon name="chevron-right" size={20} color={p.textFaint} /> : null}
              </Pressable>
            </Fragment>
          );
        })}
      </Card>
    </FadeIn>
  );
}
