import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getInviteDetails } from '@/components/invite-card';
import { Button, Note, StatusText } from '@/components/ui/controls';
import { Card, Divider, EmptyState, Screen } from '@/components/ui/layout';
import { AppText, Avatar, Icon, type IconName } from '@/components/ui/text';
import { formatDateTime } from '@/domain/dates';
import { firstName, useApp } from '@/state/app-state';
import { space, usePalette } from '@/theme';

export default function ConviteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const invite = app.invites.find((i) => i.id === id);

  if (!invite) {
    return (
      <Screen>
        <EmptyState icon="account-question-outline" title="Convite não encontrado" message="Ele pode ter sido aceito ou cancelado." />
      </Screen>
    );
  }

  const { inviter, farms, operation, role } = getInviteDetails(app, invite);
  const name = firstName(invite.name);
  const incoming = app.cloudMode && invite.contact === app.account?.email && !app.roleIn(invite.operationId);
  const accept = async () => {
    setBusy(true); setError(null);
    try { await app.acceptInvite(invite.id); router.back(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível aceitar o convite.'); }
    finally { setBusy(false); }
  };

  return (
    <Screen
      footer={
        <>
          {incoming ? <Button title={busy ? 'Aceitando…' : 'Aceitar convite'} disabled={busy} onPress={accept} /> : <Button
            title={confirmCancel ? 'Confirmar' : 'Cancelar convite'}
            variant={confirmCancel ? 'danger' : 'secondary'}
            onPress={async () => {
              if (!confirmCancel) {
                setConfirmCancel(true);
                return;
              }
              await app.cancelInvite(invite.id);
              router.back();
            }}
          />}
        </>
      }>
      <View style={styles.intro}>
        <AppText variant="label" tone="accent">{incoming ? 'VOCÊ FOI CONVIDADO' : 'CONVITE ENVIADO'}</AppText>
        <AppText variant="title">{incoming ? `${inviter} convidou você` : `Convite para ${invite.name}`}</AppText>
        <AppText tone="muted">{incoming ? 'Confira os detalhes antes de participar.' : 'A participação começa quando o convite for aceito.'}</AppText>
      </View>
      <Card style={styles.details}>
        <View style={styles.header}>
          <Avatar name={inviter} size={48} />
          <View style={styles.headerText}>
            <AppText variant="caption" tone="muted">Convidado por</AppText>
            <AppText variant="heading">{inviter}</AppText>
          </View>
        </View>
        <Divider />
        <InviteField icon="barn" label={farms.length > 1 ? 'Fazendas da operação' : 'Fazenda'} value={farms.join(', ') || operation || 'Nome indisponível. Sincronize para atualizar.'} />
        {operation && operation !== farms[0] ? <InviteField icon="account-group-outline" label="Operação" value={operation} /> : null}
        <InviteField icon="shield-account-outline" label={incoming ? 'Seu papel' : 'Papel no convite'} value={role} />
        {invite.sharePct !== null ? <InviteField icon="percent-outline" label="Participação na sociedade" value={`${invite.sharePct}%`} /> : null}
        <Divider />
        <InviteField icon="email-outline" label={incoming ? 'Enviado para seu e-mail' : 'Enviado para'} value={invite.contact} />
        <InviteField icon="clock-outline" label="Enviado em" value={formatDateTime(invite.createdAt)} />
        <StatusText label="Convite pendente" tone="warning" />
      </Card>
      {error ? <Note tone="danger">{error}</Note> : null}
      <Note icon="information-outline">
        {incoming ? 'Ao aceitar, você passa a acessar esta operação com o papel indicado.' : `Enquanto ${name} não aceitar, não vê nada da fazenda nem aprova lançamentos.`}
      </Note>

      {!app.cloudMode ? <View style={styles.sim}>
        <AppText variant="label" tone="muted">
          PROTÓTIPO
        </AppText>
        <Button
          title={`Simular que ${name} aceitou`}
          variant="secondary"
          icon="account-check-outline"
          onPress={async () => {
            await app.acceptInvite(invite.id);
            router.back();
          }}
        />
        <AppText variant="caption" tone="muted">
          {invite.role === 'socio'
            ? `Depois disso, o que você registrar nessa fazenda espera a aprovação de ${name}. Para aprovar, use Ferramentas do protótipo › Ver como outra pessoa.`
            : `Depois disso, pesagens e mortes que você registrar esperam a aprovação de ${name}. Despesas continuam entrando direto, porque só outro sócio pode aprová-las.`}
        </AppText>
      </View> : null}
    </Screen>
  );
}

function InviteField({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const p = usePalette();
  return <View style={styles.field}>
    <View style={styles.fieldLabel}><Icon name={icon} size={18} color={p.textMuted} /><AppText variant="caption" tone="muted">{label}</AppText></View>
    <AppText selectable style={styles.fieldValue}>{value}</AppText>
  </View>;
}

const styles = StyleSheet.create({
  intro: { gap: space.sm },
  details: { gap: space.lg },
  field: { gap: space.xs, minWidth: 0 },
  fieldLabel: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  fieldValue: { fontSize: 15, lineHeight: 22 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  headerText: { flex: 1, gap: space.xs },
  sim: { gap: space.sm },
});
