import { router } from 'expo-router';

import { InviteCard } from '@/components/invite-card';
import { useNotifications } from '@/components/notifications';
import { PendingPurchases } from '@/components/pending-purchases';
import { EntryRow } from '@/components/rows';
import { EmptyState, Group, Screen, Section } from '@/components/ui/layout';
import { AppText } from '@/components/ui/text';

export default function NotificacoesScreen() {
  const { invites, entries, purchases, count } = useNotifications();
  return (
    <Screen>
      {count === 0 ? <EmptyState icon="bell-check-outline" title="Tudo em dia" message="Seus convites e os registros que precisam da sua atenção aparecem aqui." /> : <>
        <AppText tone="muted">{count === 1 ? 'Você tem 1 item para revisar.' : `Você tem ${count} itens para revisar.`}</AppText>
        <PendingPurchases lots={purchases} />
        {invites.length > 0 ? <Section title={`Convites para você · ${invites.length}`}>
          {invites.map((invite) => <InviteCard key={invite.id} invite={invite} />)}
        </Section> : null}
        {entries.length > 0 ? <Section title="Registros para revisar" action={{ label: 'Ver pendências', onPress: () => router.push('/pendencias') }}>
          <Group>{entries.map((entry) => <EntryRow key={entry.id} entry={entry} />)}</Group>
        </Section> : null}
      </>}
    </Screen>
  );
}
