import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Note, StatusText } from '@/components/ui/controls';
import { Card, EmptyState, KV, Screen } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText, Avatar } from '@/components/ui/text';
import { formatDateTime } from '@/domain/dates';
import { firstName, useApp } from '@/state/app-state';
import { space } from '@/theme';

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

  const farm = app.visibleFarms.find((f) => f.operationId === invite.operationId);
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
      <FadeIn style={styles.header}>
        <Avatar name={invite.name} size={64} tone="warning" />
        <View style={styles.headerText}>
          <AppText variant="title">{invite.name}</AppText>
          <StatusText label="Convite pendente" tone="warning" />
        </View>
      </FadeIn>
      <Card>
        <KV label="Papel" value={invite.role === 'socio' ? 'Sócio' : 'Funcionário'} />
        <KV label="Fazenda" value={farm?.name ?? 'Operação compartilhada'} />
        <KV label="Contato" value={invite.contact} />
        <KV label="Criado em" value={formatDateTime(invite.createdAt)} />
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

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  headerText: { flex: 1, gap: space.xs },
  sim: { gap: space.sm },
});
