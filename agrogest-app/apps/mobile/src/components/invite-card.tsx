import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { Invite } from '@/domain/types';
import { useApp } from '@/state/app-state';
import { radius, space, usePalette } from '@/theme';
import { StatusText } from './ui/controls';
import { PressableScale } from './ui/motion';
import { AppText, Icon, IconTile } from './ui/text';

export function getInviteDetails(app: ReturnType<typeof useApp>, invite: Invite) {
  return {
    inviter: invite.context?.inviterName ?? app.users.find((u) => u.id === invite.createdBy)?.name ?? 'Uma pessoa da operação',
    farms: invite.context?.farmNames ?? app.visibleFarms.filter((f) => f.operationId === invite.operationId).map((f) => f.name),
    operation: invite.context?.operationName ?? app.operation(invite.operationId)?.name,
    role: invite.role === 'socio' ? 'Sócio' : 'Funcionário',
  };
}

export function InviteCard({ invite }: { invite: Invite }) {
  const app = useApp();
  const { inviter, farms, operation, role } = getInviteDetails(app, invite);
  const p = usePalette();
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={`Convite de ${inviter} para ${farms.join(', ') || operation || 'uma operação'}, como ${role}. Ver convite.`}
      onPress={() => router.push({ pathname: '/pessoas/convite/[id]', params: { id: invite.id } })}
      style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
      <View style={styles.row}>
        <IconTile name="email-open-outline" tone="accent" size={42} />
        <View style={styles.text}><AppText variant="heading">Convite para participar</AppText><StatusText label="Aguardando sua resposta" tone="warning" /></View>
      </View>
      <View style={styles.description}>
        <AppText variant="bodyStrong">{farms.join(', ') || operation || 'Operação compartilhada'}</AppText>
        <AppText variant="caption" tone="muted">{inviter} convidou você para participar como {role.toLowerCase()}.</AppText>
      </View>
      <View style={[styles.action, { borderTopColor: p.border }]}><AppText variant="label" tone="accent">Ver convite</AppText><Icon name="arrow-right" size={18} color={p.accent} /></View>
    </PressableScale>
  );
}
const styles = StyleSheet.create({
  card: { padding: space.lg, borderRadius: radius.xl, borderWidth: 1, gap: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  description: { gap: space.xs },
  text: { flex: 1, minWidth: 0, gap: space.xs },
  action: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.md, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
