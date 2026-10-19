import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Chip, ChipRow } from '@/components/ui/controls';
import { EmptyState, Group, Screen, Section } from '@/components/ui/layout';
import { FadeIn, haptics } from '@/components/ui/motion';
import { AppText, Avatar, Icon, type IconName } from '@/components/ui/text';
import { activityDay, activityTime, describeActivity, type ActivityItem } from '@/domain/activity';
import { firstName, useApp } from '@/state/app-state';
import { space, toneColor, usePalette } from '@/theme';

const PAGE = 60;

/** Quem fez o quê nas fazendas do contexto, do mais recente para o mais antigo, agrupado por dia. */
export default function AtividadeScreen() {
  const app = useApp();
  const [actor, setActor] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const { markActivitySeen } = app;

  // Abrir a tela marca tudo como visto (o ponto ao lado do sino some).
  useEffect(() => {
    void markActivitySeen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const actors = [...new Map(app.activity.filter((a) => a.actorName).map((a) => [a.actorId, a.actorName!])).entries()];
  const list = app.activity.filter((a) => actor === null || a.actorId === actor);
  const shown = list.slice(0, limit);
  const days = new Map<string, ActivityItem[]>();
  for (const item of shown) {
    const day = activityDay(item.at, app.today);
    days.set(day, [...(days.get(day) ?? []), item]);
  }
  const scope = app.contextFarm?.name ?? 'Todas as fazendas';

  return (
    <Screen>
      <AppText tone="muted">{`${scope} · o que cada pessoa fez, com data e hora.`}</AppText>
      {actors.length > 1 ? (
        <ChipRow>
          <Chip label="Todos" selected={actor === null} onPress={() => setActor(null)} />
          {actors.map(([id, name]) => (
            <Chip key={id} label={id === app.user.id ? 'Você' : firstName(name)} selected={actor === id} onPress={() => setActor(id)} />
          ))}
        </ChipRow>
      ) : null}

      {list.length === 0 ? (
        <EmptyState
          icon="history"
          title="Nenhuma atividade ainda"
          message="Cadastros, mudanças de pasto, pesagens e aprovações aparecem aqui, com quem fez e quando."
        />
      ) : (
        [...days.entries()].map(([day, items], i) => (
          <FadeIn key={day} index={Math.min(i, 4)}>
            <Section title={day}>
              <Group>
                {items.map((item) => (
                  <ActivityRow key={item.id} item={item} />
                ))}
              </Group>
            </Section>
          </FadeIn>
        ))
      )}
      {list.length > shown.length ? <Button title="Mostrar mais" variant="secondary" onPress={() => setLimit((n) => n + PAGE)} /> : null}
    </Screen>
  );
}

function ActivityRow({ item }: { item: ActivityItem }) {
  const app = useApp();
  const p = usePalette();
  const text = describeActivity(item);
  const mine = item.actorId === app.user.id;
  const who = mine ? 'Você' : item.actorName ? firstName(item.actorName) : 'Alguém da equipe';
  const color = text.tone === 'neutral' ? p.textMuted : toneColor(p, text.tone);
  const time = activityTime(item.at);
  const s = item.subject;
  const target =
    s.entryId && app.entry(s.entryId)
      ? () => router.push({ pathname: '/lancamento/[id]', params: { id: s.entryId! } })
      : s.pastureId && app.pasture(s.pastureId)
        ? () => router.push({ pathname: '/pastos/[id]', params: { id: s.pastureId! } })
        : s.lotId && app.lotSummary(s.lotId)
          ? () => router.push({ pathname: '/lote/[id]', params: { id: s.lotId! } })
          : undefined;

  const body = (pressed: boolean) => (
    <View style={[styles.row, pressed && { backgroundColor: p.fill }]}>
      <View>
        <Avatar name={item.actorName ?? '?'} size={40} tone={mine ? 'accent' : 'neutral'} />
        <View style={[styles.kind, { backgroundColor: p.surface, borderColor: p.surface }]}>
          <Icon name={text.icon as IconName} size={12} color={color} />
        </View>
      </View>
      <View style={styles.text}>
        <Text style={[styles.sentence, { color: p.textMuted }]}>
          <Text style={[styles.strong, { color: p.text }]}>{who}</Text> {text.action}
          {text.object ? (
            <>
              {' '}
              <Text style={[styles.strong, { color: p.text }]}>{text.object}</Text>
            </>
          ) : null}
        </Text>
        {text.detail ? (
          <AppText variant="caption" tone="faint" numberOfLines={2}>
            {text.detail}
          </AppText>
        ) : null}
      </View>
      {time ? (
        <AppText variant="caption" tone="faint" numeric>
          {time}
        </AppText>
      ) : null}
    </View>
  );
  if (!target) return body(false);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        haptics.tap();
        target();
      }}>
      {({ pressed }) => body(pressed)}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  kind: { position: 'absolute', right: -4, bottom: -4, width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2, paddingTop: 1 },
  sentence: { fontSize: 15, lineHeight: 21 },
  strong: { fontWeight: '600' },
});
