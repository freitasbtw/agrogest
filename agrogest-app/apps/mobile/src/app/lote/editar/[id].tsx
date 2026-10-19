import { router, useLocalSearchParams } from 'expo-router';

import { LotForm } from '@/components/lot-form';
import { Note } from '@/components/ui/controls';
import { EmptyState, Screen } from '@/components/ui/layout';
import { haptics } from '@/components/ui/motion';
import { useApp } from '@/state/app-state';

/** Correção dos dados de raiz de um lote já cadastrado. Só sócios editam. */
export default function EditarLoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const lot = app.lotSummary(id)?.lot;

  if (!lot) {
    return (
      <Screen>
        <EmptyState icon="cow-off" title="Lote não encontrado" />
      </Screen>
    );
  }
  if (!app.canSeeFinance(lot.operationId)) {
    return (
      <Screen>
        <EmptyState icon="lock-outline" title="Edição por um sócio" message="Peça a um sócio desta operação para corrigir os dados do lote." />
      </Screen>
    );
  }

  const farmName = app.farm(lot.farmId)?.name;
  return (
    <LotForm
      key={lot.id}
      initial={lot}
      finance
      limits={app.lotEditLimits(lot.id)}
      submitLabel="Salvar alterações"
      top={
        <Note icon="barn" title={farmName}>
          A fazenda não muda: pesagens, vendas e rateios do lote continuam ligados a ela.
        </Note>
      }
      onSubmit={async (result) => {
        await app.updateLot(lot.id, result);
        haptics.success();
        router.back();
      }}
    />
  );
}
