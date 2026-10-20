import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/header';
import { Note } from '@/components/ui/controls';
import { Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText, Avatar } from '@/components/ui/text';
import { plural } from '@/domain/format';
import type { Mode } from '@/domain/types';
import { firstName, useApp } from '@/state/app-state';
import { useThemePreference } from '@/state/theme-preference';
import { space } from '@/theme';

const MODE_LABEL: Record<Mode, string> = { essencial: 'Essencial', gerencial: 'Gerencial', analitico: 'Analítico' };
const THEME_LABEL = { system: 'tema automático', light: 'tema claro', dark: 'tema escuro' } as const;

export default function MaisScreen() {
  const app = useApp();
  const theme = useThemePreference();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const account = app.account;
  const actingAsOther = account !== null && app.user.id !== account.id;

  // Pessoas da fazenda em que se está trabalhando (ou de todas, sem fazenda escolhida).
  const scopedOps = new Set(app.scopedFarms.map((f) => f.operationId));
  const others = new Set(
    app.scopedFarms.flatMap((f) => app.peopleIn(f.operationId).map((m) => m.user.id)).filter((id) => id !== app.user.id),
  ).size;
  const scopedInvites = app.invites.filter((inv) => scopedOps.has(inv.operationId));
  const peopleLabel = plural(scopedInvites.length, 'convite pendente', 'convites pendentes');
  const mapped = app.visibleFarms.filter((f) => f.boundary).length;
  const financeVisible = app.scopedFarms.some((f) => app.canSeeFinance(f.operationId));
  const overdue = app.installments.filter((v) => v.openCents > 0 && v.daysToDue < 0).length;
  const farmSubtitle =
    app.visibleFarms.length === 0
      ? 'Crie a primeira fazenda'
      : `${plural(app.visibleFarms.length, 'fazenda', 'fazendas')} · ${mapped === 0 ? 'desenhe a área no mapa' : `${mapped} com mapa`}`;

  return (
    <Screen tab header={<AppHeader title="Mais" />}>
      <FadeIn index={0}>
        <View style={styles.account}>
          <Avatar name={app.user.name} size={52} tone="accent" />
          <View style={styles.flex}>
            <AppText variant="heading">{app.user.name}</AppText>
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {actingAsOther ? 'Pessoa simulada' : (account?.email ?? '')}
            </AppText>
          </View>
        </View>
        {actingAsOther && account ? (
          <Note boxed tone="info" icon="account-switch-outline" title={`Vendo como ${firstName(app.user.name)}`}>
            {`Para testar aprovações. Volte para ${firstName(account.name)} em Ferramentas do protótipo.`}
          </Note>
        ) : null}
      </FadeIn>

      <FadeIn index={1}>
        <Section title="Fazenda e equipe">
          <Group>
            <ListRow
              icon="barn"
              title="Fazendas e mapas"
              subtitle={farmSubtitle}
              onPress={() => router.push('/fazendas')}
            />
            {app.visibleFarms.length > 0 ? (
              <ListRow
                icon="grass"
                title="Pastos e manejo"
                subtitle={
                  app.pastures.length === 0
                    ? 'Cadastre área e capim de cada pasto'
                    : `${plural(app.pastures.filter((p) => p.active).length, 'pasto ativo', 'pastos ativos')} · ocupação e GMD`
                }
                onPress={() => router.push('/pastos')}
              />
            ) : null}
            <ListRow
              icon="account-multiple-outline"
              title="Pessoas"
              subtitle={
                others > 0
                  ? `${others + 1} pessoas com acesso${app.contextFarm ? ` a ${app.contextFarm.name}` : ''}`
                  : scopedInvites.length > 0
                    ? peopleLabel
                    : app.contextFarm
                      ? `Só você em ${app.contextFarm.name}`
                      : 'Convide um sócio ou funcionário'
              }
              onPress={() => router.push('/pessoas')}
            />
          </Group>
        </Section>
        <Section title="Insumos e financeiro">
          <Group>
            <ListRow
              icon="silo"
              title="Estoque de insumos"
              subtitle={
                app.supplies.length === 0
                  ? 'Sal, proteinado, ração: compra, consumo e saldo'
                  : app.stock().some((s) => s.low)
                    ? 'Há insumo com estoque baixo'
                    : `${plural(app.supplies.filter((s) => s.active).length, 'insumo', 'insumos')} · saldo e duração`
              }
              onPress={() => router.push('/estoque')}
            />
            {financeVisible ? (
              <ListRow
                icon="cash-multiple"
                title="Financeiro"
                subtitle={
                  overdue > 0
                    ? `${plural(overdue, 'conta vencida', 'contas vencidas')} · contas a pagar e a receber`
                    : 'Contas a pagar e a receber, baixas e saldos'
                }
                onPress={() => router.push('/financeiro')}
              />
            ) : null}
          </Group>
        </Section>
        <Section title="Registros">
          <Group>
            <ListRow icon="history" title="Histórico" subtitle="Tudo o que foi registrado, por mês" onPress={() => router.push('/historico')} />
            {app.cloudMode ? (
              <ListRow
                icon="cloud-sync-outline"
                title="Sincronização"
                subtitle={app.pendingCommands > 0 ? `${app.pendingCommands} registros aguardando envio` : 'Tudo enviado · conferir conexão'}
                onPress={() => router.push('/sincronizacao')}
              />
            ) : null}
          </Group>
        </Section>
        <Section title="Aplicativo">
          <Group>
            <ListRow
              icon="tune-variant"
              title="Preferências"
              subtitle={`Modo ${MODE_LABEL[app.mode]} · ${THEME_LABEL[theme.preference]}`}
              onPress={() => router.push('/preferencias')}
            />
            <ListRow
              icon="flask-outline"
              title={app.cloudMode ? 'Aparência e dados locais' : 'Ferramentas do protótipo'}
              subtitle={app.cloudMode ? 'Marca, ilustrações e limpeza do aparelho' : 'Internet, ver como outra pessoa, marca'}
              onPress={() => router.push('/prototipo')}
            />
          </Group>
        </Section>
      </FadeIn>

      {!app.cloudMode ? <FadeIn index={2}>
        <Section title="Dados de exemplo">
          <Group>
            {app.hasSampleData ? (
              <ListRow
                icon={confirmRemove ? 'alert-outline' : 'database-remove-outline'}
                iconTone={confirmRemove ? 'danger' : 'neutral'}
                title={confirmRemove ? 'Toque de novo para remover' : 'Remover dados de exemplo'}
                subtitle="Suas fazendas e registros continuam."
                chevron={false}
                onPress={async () => {
                  if (!confirmRemove) {
                    setConfirmRemove(true);
                    return;
                  }
                  setConfirmRemove(false);
                  await app.removeSampleData();
                }}
              />
            ) : (
              <ListRow
                icon="database-import-outline"
                title="Carregar dados de exemplo"
                subtitle="Duas fazendas fictícias com lotes, despesas e aprovações, ao lado dos seus dados."
                chevron={false}
                onPress={() => app.loadSampleData()}
              />
            )}
          </Group>
        </Section>
      </FadeIn> : null}

      <FadeIn index={3}>
        <Group>
          <ListRow icon="logout" title="Sair" chevron={false} onPress={() => app.signOut()} />
        </Group>
        <AppText variant="caption" tone="muted" style={styles.center}>
          {app.cloudMode ? 'Dados locais com sincronização segura. Leitura de notas por IA ainda em preparação.' : 'Protótipo 0.3 · tudo fica neste aparelho. Sincronização e IA são simuladas.'}
        </AppText>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  account: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  center: { textAlign: 'center' },
});
