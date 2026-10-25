import { Redirect } from 'expo-router';

import { HomeHeader } from '@/components/header';
import { PendingPurchases } from '@/components/pending-purchases';
import { AnalyticHome } from '@/components/home/analytic-home';
import { EssentialHome } from '@/components/home/essential-home';
import { FirstLotNext, FirstSteps, StartWithFarm, useFirstLot, useFirstSteps } from '@/components/home/getting-started';
import { ManagerHome } from '@/components/home/manager-home';
import { Screen } from '@/components/ui/layout';
import { useApp } from '@/state/app-state';

/**
 * Início em três momentos: sem fazenda (convite recebido ou criar fazenda), primeiros passos e o
 * dia a dia (por modo). Logo após o primeiro lote, o resumo dele e o próximo passo vêm antes.
 */
export default function HomeScreen() {
  const app = useApp();
  const firstSteps = useFirstSteps();
  const firstLot = useFirstLot();
  const hasFarm = app.visibleFarms.length > 0;

  // Conta nova (sem fazenda e sem modo escolhido) passa antes pelo primeiro acesso.
  if (!hasFarm && !app.modeChosen) return <Redirect href="/comecar" />;

  return (
    <Screen tab hero header={<HomeHeader />}>
      {!hasFarm ? <StartWithFarm /> : null}
      {hasFarm && firstSteps.visible ? <FirstSteps /> : null}
      {hasFarm && firstSteps.hasLots ? <FirstLotNext /> : null}
      {/* O número do modo vem primeiro; as compras por informar pagamento ficam logo abaixo. */}
      {hasFarm && firstSteps.hasLots ? (
        app.mode === 'essencial' ? (
          <EssentialHome />
        ) : app.mode === 'gerencial' ? (
          <ManagerHome />
        ) : (
          <AnalyticHome />
        )
      ) : null}
      {/* A compra do primeiro lote já tem botão no resumo dele: não repete aqui. */}
      <PendingPurchases lots={app.pendingPurchases.filter((lot) => lot.id !== firstLot?.lot.id)} />
    </Screen>
  );
}
