import { AppHeader } from '@/components/header';
import { AnalyticHome } from '@/components/home/analytic-home';
import { EssentialHome } from '@/components/home/essential-home';
import { ManagerHome } from '@/components/home/manager-home';
import { Screen } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { useApp } from '@/state/app-state';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export default function HomeScreen() {
  const app = useApp();
  return (
    <Screen tab header={<AppHeader />}>
      <FadeIn index={0}>
        <AppText variant="title">
          {greeting()}, {app.user.name.split(' ')[0]}
        </AppText>
      </FadeIn>
      {app.mode === 'essencial' ? <EssentialHome /> : app.mode === 'gerencial' ? <ManagerHome /> : <AnalyticHome />}
    </Screen>
  );
}
