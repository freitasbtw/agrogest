import { StyleSheet, View } from 'react-native';

import { formatDateTime } from '@/domain/dates';
import { plural } from '@/domain/format';
import { useApp } from '@/state/app-state';
import { radius, space, usePalette } from '@/theme';

import { PressableScale } from './ui/motion';
import { AppText, Icon } from './ui/text';

/** Situação da sincronização numa linha (Tela F, enxuta). */
export function SyncBar() {
  const app = useApp();
  const p = usePalette();
  const { unsent, intents, conflicts } = app.counts;
  const queued = app.cloudMode ? app.pendingCommands : unsent + intents;
  const detail = [
    queued > 0 ? plural(queued, 'item na fila', 'itens na fila') : null,
    conflicts > 0 ? plural(conflicts, 'conflito', 'conflitos') : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const last = app.lastSyncAt ? `sincronizado ${formatDateTime(app.lastSyncAt)}` : 'nunca sincronizado';

  return (
    <View style={[styles.bar, { backgroundColor: p.fill }]}>
      <Icon name={app.online ? 'cloud-check-outline' : 'cloud-off-outline'} size={22} color={app.online ? p.accent : p.textMuted} />
      <View style={styles.text}>
        <AppText variant="bodyStrong">{app.syncing ? 'Sincronizando…' : app.online ? 'Online' : 'Sem internet'}</AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {(app.syncError ?? detail) || last}
        </AppText>
      </View>
      <PressableScale
        accessibilityRole="button"
        disabled={app.syncing}
        onPress={() => {
          if (app.online) app.sync();
          else app.setOnline(true);
        }}
        style={[styles.action, { backgroundColor: p.surface }]}>
        <AppText variant="label">{app.online ? 'Sincronizar' : 'Conectar'}</AppText>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.xl },
  text: { flex: 1 },
  action: { paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.pill },
});
