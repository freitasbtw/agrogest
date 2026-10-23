import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/controls';
import { EmptyState, Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { formatNumber, plural } from '@/domain/format';
import { formatHectares, ringAreaHa } from '@/domain/geo';
import { useApp } from '@/state/app-state';

/**
 * Aba Mapa do Rebanho: cada fazenda do contexto com o que já está desenhado (contorno e pastos) e
 * onde estão os animais. Tocar abre o mapa no satélite, onde se vê, desenha e posiciona os lotes.
 */
export function FarmMapsPanel({ header }: { header: ReactNode }) {
  const app = useApp();
  const farms = app.scopedFarms;

  if (farms.length === 0) {
    return (
      <Screen tab header={header}>
        <EmptyState icon="map-outline" illustration="farm" title="Nenhuma fazenda ainda" message="O mapa mostra a área da fazenda, os pastos e onde estão os lotes.">
          <Button title="Criar fazenda" icon="plus" onPress={() => router.push('/fazenda/nova')} />
        </EmptyState>
      </Screen>
    );
  }

  return (
    <Screen tab header={header}>
      <FadeIn>
        <Section title={plural(farms.length, 'fazenda', 'fazendas')}>
          <Group>
            {farms.map((farm) => {
              const pastures = app.farmPastures(farm.id);
              const drawn = pastures.filter((p) => p.boundary).length;
              const heads = app.farmLotSummaries(farm.id).reduce((acc, s) => acc + Math.max(0, s.headsCurrent), 0);
              const outline = farm.boundary ? formatHectares(ringAreaHa(farm.boundary)) : 'Área ainda não desenhada';
              const pastureText = pastures.length === 0 ? 'sem pastos' : `${drawn} de ${plural(pastures.length, 'pasto desenhado', 'pastos desenhados')}`;
              return (
                <ListRow
                  key={farm.id}
                  icon={farm.boundary ? 'map-check-outline' : 'map-marker-plus-outline'}
                  iconTone={farm.boundary ? 'accent' : 'neutral'}
                  title={farm.name}
                  subtitle={`${outline} · ${pastureText}${heads > 0 ? ` · ${formatNumber(heads)} cabeças` : ''}`}
                  accessibilityLabel={`Abrir o mapa da ${farm.name}`}
                  onPress={() => router.push({ pathname: '/fazenda/mapa/[id]', params: { id: farm.id } })}
                />
              );
            })}
          </Group>
        </Section>
      </FadeIn>
      <AppText variant="caption" tone="muted">
        No mapa, o sócio desenha a área da fazenda e, se quiser, a de cada pasto. Os lotes aparecem no pasto em que estão.
      </AppText>
    </Screen>
  );
}
