import { router, type Href } from 'expo-router';
import { StyleSheet } from 'react-native';

import { EntryStatusText, STATUS_META } from '@/components/status';
import { SyncBar } from '@/components/sync-bar';
import { Group, ListRow, Section } from '@/components/ui/layout';
import { FadeIn, PressableScale } from '@/components/ui/motion';
import { AppText, Icon, type IconName } from '@/components/ui/text';
import type { EntryStatus } from '@/domain/types';
import { useApp } from '@/state/app-state';
import { radius, space, usePalette } from '@/theme';

const ACTIONS: { icon: IconName; label: string; href: Href }[] = [
  { icon: 'scale-balance', label: 'Pesagem', href: '/novo/pesagem' },
  { icon: 'receipt-text-outline', label: 'Despesa', href: '/novo/despesa' },
  { icon: 'camera-outline', label: 'Nota fiscal', href: '/novo/nota-fiscal' },
  { icon: 'heart-broken-outline', label: 'Morte', href: '/novo/mortalidade' },
];

const MY_STATUSES: EntryStatus[] = ['aguardando_envio', 'aguardando_aprovacao', 'rascunho', 'rejeitado', 'conflito'];

/** Home Essencial: ações grandes, sem gráficos (Tela A). */
export function EssentialHome() {
  const app = useApp();
  const p = usePalette();
  const mine = app.visibleEntries.filter((e) => e.authorId === app.user.id);
  const rows = MY_STATUSES.map((status) => ({ status, count: mine.filter((e) => e.status === status).length })).filter(
    (r) => r.count > 0,
  );

  return (
    <>
      <FadeIn index={1} style={styles.grid}>
        {ACTIONS.map((action) => (
          <PressableScale
            key={action.label}
            accessibilityRole="button"
            accessibilityLabel={`Registrar ${action.label}`}
            onPress={() => router.push(action.href)}
            containerStyle={styles.tileContainer}
            style={[styles.tile, { backgroundColor: p.fill }]}>
            <Icon name={action.icon} size={30} color={p.accent} />
            <AppText variant="heading">{action.label}</AppText>
          </PressableScale>
        ))}
      </FadeIn>

      <FadeIn index={2}>
        <Section title="Meus lançamentos">
          <Group>
            {rows.length === 0 ? (
              <ListRow title="Tudo aprovado" subtitle="Nada pendente do que você registrou." />
            ) : (
              rows.map((row) => (
                <ListRow
                  key={row.status}
                  title={<EntryStatusText status={row.status} />}
                  subtitle={STATUS_META[row.status].help}
                  right={
                    <AppText variant="bodyStrong" numeric>
                      {row.count}
                    </AppText>
                  }
                  onPress={() => router.navigate({ pathname: '/pendencias', params: { aba: 'meus' } })}
                />
              ))
            )}
          </Group>
        </Section>
      </FadeIn>

      {app.counts.toApprove > 0 ? (
        <FadeIn index={3}>
          <Group>
            <ListRow
              icon="checkbox-multiple-blank-outline"
              iconTone="highlight"
              title="Para você aprovar"
              right={
                <AppText variant="bodyStrong" numeric>
                  {app.counts.toApprove}
                </AppText>
              }
              onPress={() => router.navigate({ pathname: '/pendencias', params: { aba: 'aprovar' } })}
            />
          </Group>
        </FadeIn>
      ) : null}

      {!app.online ? (
        <FadeIn index={4}>
          <SyncBar />
        </FadeIn>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tileContainer: { flexBasis: '46%', flexGrow: 1 },
  tile: { minHeight: 120, borderRadius: radius.xl, padding: space.lg, justifyContent: 'space-between' },
});

