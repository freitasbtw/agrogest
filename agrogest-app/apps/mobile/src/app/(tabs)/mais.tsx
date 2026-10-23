import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { heroBand } from '@/components/header';
import { Note } from '@/components/ui/controls';
import { Group, ListRow, Screen } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { AppText, Avatar } from '@/components/ui/text';
import { plural } from '@/domain/format';
import type { Mode } from '@/domain/types';
import { firstName, useApp } from '@/state/app-state';
import { useThemePreference } from '@/state/theme-preference';
import { space, usePalette } from '@/theme';

const MODE_LABEL: Record<Mode, string> = { essencial: 'Essencial', gerencial: 'Gerencial', analitico: 'Analítico' };
const THEME_LABEL = { system: 'tema automático', light: 'tema claro', dark: 'tema escuro' } as const;

/** Faixa escura do topo, como no Início: o título, a conta e o e-mail (ou "Pessoa simulada"). */
function MoreHero({ name, subtitle }: { name: string; subtitle: string }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <View style={[heroBand, { backgroundColor: p.hero, paddingTop: insets.top + space.md }]}>
      <AppText variant="largeTitle" style={{ color: p.onHero }} accessibilityRole="header">
        Mais
      </AppText>
      <View style={styles.account}>
        <Avatar name={name} size={52} onDark />
        <View style={styles.flex}>
          <AppText variant="heading" style={{ color: p.onHero }} numberOfLines={1}>
            {name}
          </AppText>
          <AppText variant="caption" numberOfLines={1} style={{ color: p.onHeroMuted }}>
            {subtitle}
          </AppText>
        </View>
      </View>
    </View>
  );
}

/**
 * A conta e o que não é do dia a dia: a Fazenda (fazendas, equipe e estoque), as preferências, a
 * sincronização e sair. Os módulos de trabalho ficam no menu; a Atividade, também no sino.
 */
export default function MaisScreen() {
  const app = useApp();
  const theme = useThemePreference();
  const account = app.account;
  const actingAsOther = account !== null && app.user.id !== account.id;
  const mapped = app.visibleFarms.filter((f) => f.boundary).length;
  const farmSubtitle =
    app.visibleFarms.length === 0
      ? 'Crie a primeira fazenda'
      : `${plural(app.visibleFarms.length, 'fazenda', 'fazendas')} · ${mapped === 0 ? 'desenhe a área no mapa' : `${mapped} com mapa`} · equipe e estoque`;

  return (
    <Screen tab hero header={<MoreHero name={app.user.name} subtitle={actingAsOther ? 'Pessoa simulada' : (account?.email ?? '')} />}>
      {actingAsOther && account ? (
        <FadeIn index={0}>
          <Note boxed tone="info" icon="account-switch-outline" title={`Vendo como ${firstName(app.user.name)}`}>
            {`Para testar aprovações. Volte para ${firstName(account.name)} em Preferências › Ferramentas do protótipo.`}
          </Note>
        </FadeIn>
      ) : null}

      <FadeIn index={1}>
        <Group>
          <ListRow icon="barn" title="Fazenda" subtitle={farmSubtitle} onPress={() => router.push('/fazenda')} />
          <ListRow
            icon="tune-variant"
            title="Preferências"
            subtitle={`Modo ${MODE_LABEL[app.mode]} · ${THEME_LABEL[theme.preference]} · ${app.cloudMode ? 'aparência e dados locais' : 'ferramentas do protótipo'}`}
            onPress={() => router.push('/preferencias')}
          />
          {app.cloudMode ? (
            <ListRow
              icon="cloud-sync-outline"
              title="Sincronização"
              subtitle={app.pendingCommands > 0 ? `${app.pendingCommands} registros aguardando envio` : 'Tudo enviado · conferir conexão'}
              onPress={() => router.push('/sincronizacao')}
            />
          ) : null}
        </Group>
      </FadeIn>

      <FadeIn index={2}>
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
