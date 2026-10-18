import { router, type Href } from 'expo-router';

import { Heading } from '@/components/gluestack/heading';
import { HStack } from '@/components/gluestack/hstack';
import { Pressable } from '@/components/gluestack/pressable';
import { FadeIn, haptics } from '@/components/ui/motion';
import { Icon, type IconName } from '@/components/ui/text';
import { usePalette } from '@/theme';
import { useApp } from '@/state/app-state';

import { AttentionRows, RecentEntries } from './attention';

const ACTIONS: { icon: IconName; label: string; href: Href }[] = [
  { icon: 'scale-balance', label: 'Pesagem', href: '/novo/pesagem' },
  { icon: 'receipt-text-outline', label: 'Despesa', href: '/novo/despesa' },
  { icon: 'camera-outline', label: 'Nota fiscal', href: '/novo/nota-fiscal' },
  { icon: 'heart-broken-outline', label: 'Morte', href: '/novo/mortalidade' },
];

/** Home Essencial: ações grandes, o que pede atenção e os últimos registros. Sem gráficos. */
export function EssentialHome() {
  const app = useApp();
  const p = usePalette();
  return (
    <>
      <FadeIn index={1}>
        <HStack className="flex-wrap gap-3">
          {ACTIONS.filter((action) => !app.cloudMode || action.href !== '/novo/nota-fiscal').map((action) => (
            <Pressable
              key={action.label}
              accessibilityRole="button"
              accessibilityLabel={`Registrar ${action.label}`}
              onPress={() => {
                haptics.tap();
                router.push(action.href);
              }}
              className="min-h-28 grow basis-[46%] justify-between rounded-[20px] bg-secondary p-4 data-[active=true]:bg-fill-strong">
              <Icon name={action.icon} size={30} color={p.accent} />
              <Heading size="md" className="font-semibold">
                {action.label}
              </Heading>
            </Pressable>
          ))}
        </HStack>
      </FadeIn>
      <FadeIn index={2}>
        <AttentionRows />
        <RecentEntries />
      </FadeIn>
    </>
  );
}
