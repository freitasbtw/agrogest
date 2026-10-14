import { router } from 'expo-router';

import { Group, ListRow, Screen } from '@/components/ui/layout';
import { useApp } from '@/state/app-state';

export default function ContextoScreen() {
  const app = useApp();
  // Fecha na hora; a troca acontece por baixo da tela de transição.
  const choose = (farmId: string | null) => {
    router.back();
    app.enterFarm(farmId);
  };

  return (
    <Screen>
      <Group>
        {app.visibleFarms.map((farm) => (
          <ListRow
            key={farm.id}
            icon="barn"
            title={farm.name}
            subtitle={app.farmCaption(farm)}
            selected={app.contextFarm?.id === farm.id}
            onPress={() => choose(farm.id)}
          />
        ))}
        {app.visibleFarms.length > 1 ? (
          <ListRow
            icon="view-grid-outline"
            title="Visão geral"
            subtitle="Todas as fazendas juntas"
            selected={app.contextFarm === null}
            onPress={() => choose(null)}
          />
        ) : null}
      </Group>
      <Group>
        <ListRow icon="plus" iconTone="accent" title="Nova fazenda" onPress={() => router.replace('/fazenda/nova')} />
      </Group>
    </Screen>
  );
}
