import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useApp } from '@/state/app-state';
import { usePalette } from '@/theme';
import { PressableScale } from './ui/motion';
import { AppText, Icon } from './ui/text';

/** Actionable items, derived from the same account snapshot as the destination. */
export function useNotifications() {
  const app = useApp();
  const invites = app.cloudMode ? app.invites.filter((i) => i.contact.toLowerCase() === app.account?.email?.toLowerCase() && !app.roleIn(i.operationId)) : [];
  const entries = app.visibleEntries.filter((e) =>
    e.status === 'conflito' || (e.status === 'rejeitado' && e.authorId === app.user.id) ||
    (e.status === 'aguardando_aprovacao' && !e.pendingDecision && app.blockReason(e) === null));
  const purchases = app.allPendingPurchases;
  return { invites, entries, purchases, count: invites.length + entries.length + purchases.length };
}

export function NotificationBell() {
  const { count } = useNotifications();
  const p = usePalette();
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={count ? `Notificações, ${count} itens para revisar` : 'Notificações, tudo em dia'}
      onPress={() => router.push('/notificacoes')}
      style={[styles.bell, { backgroundColor: p.fill }]}>
      <Icon name={count ? 'bell-ring-outline' : 'bell-outline'} size={24} color={p.text} />
      {count > 0 ? <View style={[styles.badge, { backgroundColor: p.accent, borderColor: p.background }]}>
        <AppText variant="label" style={{ color: p.onAccent, fontSize: 10, lineHeight: 14 }}>{count > 99 ? '99+' : count}</AppText>
      </View> : null}
    </PressableScale>
  );
}

/** Atividade da fazenda (quem fez o quê), ao lado do sino; o ponto marca ações novas de outras pessoas. */
export function ActivityButton() {
  const app = useApp();
  const p = usePalette();
  const unseen = app.unseenActivity;
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={unseen ? `Atividade da fazenda, ${unseen} novas` : 'Atividade da fazenda'}
      onPress={() => router.push('/atividade')}
      style={[styles.bell, { backgroundColor: p.fill }]}>
      <Icon name="history" size={24} color={p.text} />
      {unseen > 0 ? <View style={[styles.dot, { backgroundColor: p.highlight, borderColor: p.background }]} /> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  bell: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 1, right: 1, width: 13, height: 13, borderRadius: 7, borderWidth: 2 },
  badge: { position: 'absolute', top: -3, right: -3, minWidth: 21, height: 21, paddingHorizontal: 4, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
