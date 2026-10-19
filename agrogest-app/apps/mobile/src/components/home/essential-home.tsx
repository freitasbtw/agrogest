import { FadeIn } from '@/components/ui/motion';

import { AttentionRows, RecentEntries } from './attention';
import { FarmMapCard, HerdToday, LotPulse } from './blocks';

/**
 * Home Essencial (quem está no campo): o que pede ação, o rebanho de hoje, o mapa e os lotes.
 * Sem dinheiro e sem gráficos; os lançamentos ficam na aba Registrar.
 */
export function EssentialHome() {
  return (
    <>
      <FadeIn index={1}>
        <AttentionRows />
      </FadeIn>
      <FadeIn index={2}>
        <HerdToday />
      </FadeIn>
      <FadeIn index={3}>
        <FarmMapCard />
      </FadeIn>
      <FadeIn index={4}>
        <LotPulse />
      </FadeIn>
      <FadeIn index={5}>
        <RecentEntries />
      </FadeIn>
    </>
  );
}
