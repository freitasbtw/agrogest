import { router } from 'expo-router';

import { Button, IconButton } from '@/components/ui/controls';
import { EmptyState, Group, ListRow, Screen } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { formatNumber, plural } from '@/domain/format';
import { formatHectares, ringAreaHa } from '@/domain/geo';
import { useApp } from '@/state/app-state';

export default function FazendasScreen() {
  const app = useApp();

  return (
    <Screen footer={<Button title="Nova fazenda" icon="plus" onPress={() => router.push('/fazenda/nova')} />}>
      {app.visibleFarms.length === 0 ? (
        <EmptyState icon="barn" illustration="farm" title="Nenhuma fazenda" message="Crie a primeira para cadastrar lotes e registrar o dia a dia." />
      ) : (
        <FadeIn>
          <Group>
            {app.visibleFarms.map((farm) => {
              const lots = app.farmLotSummaries(farm.id).filter((s) => s.headsCurrent > 0);
              const heads = lots.reduce((acc, s) => acc + s.headsCurrent, 0);
              return (
                <ListRow
                  key={farm.id}
                  icon="barn"
                  title={farm.name}
                  subtitle={`${app.farmCaption(farm)}\n${[
                    farm.boundary ? formatHectares(ringAreaHa(farm.boundary)) : null,
                    lots.length > 0 ? `${plural(lots.length, 'lote', 'lotes')} · ${formatNumber(heads)} cabeças` : 'Sem lotes',
                  ]
                    .filter(Boolean)
                    .join(' · ')}`}
                  right={
                    !app.cloudMode || app.canSeeFinance(farm.operationId) ? (
                      <IconButton
                        icon="pencil-outline"
                        accessibilityLabel={`Editar ${farm.name}`}
                        onPress={() => router.push({ pathname: '/fazenda/nova', params: { id: farm.id } })}
                      />
                    ) : undefined
                  }
                  accessibilityLabel={`Mapa da ${farm.name}`}
                  onPress={() => router.push({ pathname: '/fazenda/mapa/[id]', params: { id: farm.id } })}
                />
              );
            })}
          </Group>
        </FadeIn>
      )}
    </Screen>
  );
}
