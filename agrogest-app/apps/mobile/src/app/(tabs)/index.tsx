import { HomeHeader } from '@/components/header';
import { PendingPurchases } from '@/components/pending-purchases';
import { AnalyticHome } from '@/components/home/analytic-home';
import { EssentialHome } from '@/components/home/essential-home';
import { FirstSteps, StartWithFarm, useFirstSteps } from '@/components/home/getting-started';
import { ManagerHome } from '@/components/home/manager-home';
import { Screen } from '@/components/ui/layout';
import { useApp } from '@/state/app-state';

/** Início em três momentos: sem fazenda, primeiros passos e o dia a dia (por modo). */
export default function HomeScreen() {
  const app = useApp();
  const firstSteps = useFirstSteps();
  const hasFarm = app.visibleFarms.length > 0;

  return (
    <Screen tab hero header={<HomeHeader />}>
      {!hasFarm ? <StartWithFarm /> : null}
      {hasFarm && firstSteps.visible ? <FirstSteps /> : null}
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
      <PendingPurchases lots={app.pendingPurchases} />
    </Screen>
  );
}
