import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { ALERT_HOUR, type DueAlert } from '@/domain/finance';

const PREFIX = 'agrogest-due:';
const CHANNEL = 'vencimentos';

/** Avisos locais: o aparelho dispara na hora marcada, mesmo sem internet. Push remoto fica para depois. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

let channelReady = false;
async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android' || channelReady) return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Vencimentos',
    description: 'Parcelas a pagar e a receber perto do vencimento.',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  channelReady = true;
}

/** Pede a permissão uma vez (o sistema não pergunta de novo depois de uma resposta). */
export async function requestDueAlertPermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

function fireAt(alert: DueAlert): Date {
  const [y, m, d] = alert.date.split('-').map(Number);
  return new Date(y, m - 1, d, ALERT_HOUR, 0, 0);
}

/**
 * Deixa agendados exatamente os avisos pedidos: cancela os que não valem mais (parcela paga,
 * conta estornada, troca de conta) e agenda os novos. Avisos cuja hora já passou não voltam.
 */
export async function syncDueAlerts(alerts: DueAlert[]): Promise<void> {
  try {
    const permission = await Notifications.getPermissionsAsync();
    const scheduled = (await Notifications.getAllScheduledNotificationsAsync()).filter((n) => n.identifier.startsWith(PREFIX));
    const now = Date.now();
    const wanted = new Map(alerts.filter((a) => fireAt(a).getTime() > now).map((a) => [PREFIX + a.id, a]));
    for (const n of scheduled) {
      const alert = wanted.get(n.identifier);
      if (!alert || n.content.title !== alert.title || n.content.body !== alert.body || !permission.granted) {
        await Notifications.cancelScheduledNotificationAsync(n.identifier);
      } else {
        wanted.delete(n.identifier);
      }
    }
    if (!permission.granted) return;
    await ensureChannel();
    for (const [identifier, alert] of wanted) {
      await Notifications.scheduleNotificationAsync({
        identifier,
        content: { title: alert.title, body: alert.body, data: { url: '/financeiro' } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fireAt(alert), channelId: CHANNEL },
      });
    }
  } catch {
    // Sem suporte a notificações (simulador, permissão negada): os vencimentos seguem em Pendências.
  }
}

/** Tocar no aviso abre o Financeiro. */
export function onDueAlertOpened(open: (url: string) => void): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const url = response.notification.request.content.data?.url;
    if (typeof url === 'string') open(url);
  });
  return () => subscription.remove();
}
