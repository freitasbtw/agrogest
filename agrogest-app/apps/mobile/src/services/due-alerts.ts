import { Platform } from 'react-native';

import { ALERT_HOUR, type DueAlert } from '@/domain/finance';

type NotificationsModule = typeof import('expo-notifications');

const PREFIX = 'agrogest-due:';
const CHANNEL = 'vencimentos';

/**
 * O Expo Go (SDK 57) não traz o módulo nativo do `expo-notifications`: importar o pacote no topo
 * derruba o app inteiro. Carrega sob demanda e, sem o módulo, os avisos ficam desligados (os
 * vencimentos continuam em Pendências). Em build próprio, funciona normalmente.
 */
let cached: NotificationsModule | null | undefined;
function notifications(): NotificationsModule | null {
  if (cached !== undefined) return cached;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const module = require('expo-notifications') as NotificationsModule;
    module.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
    });
    cached = module;
  } catch {
    cached = null;
  }
  return cached;
}

let channelReady = false;
async function ensureChannel(Notifications: NotificationsModule): Promise<void> {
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
  const Notifications = notifications();
  if (!Notifications) return false;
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
let pendingSync: Promise<void> = Promise.resolve();

export function syncDueAlerts(alerts: DueAlert[]): Promise<void> {
  // A logout or account switch must reconcile after any older scheduling call.
  // Otherwise a slow native call can recreate the previous account's alerts.
  const work = pendingSync.catch(() => {}).then(() => reconcileDueAlerts(alerts));
  pendingSync = work;
  return work;
}

async function reconcileDueAlerts(alerts: DueAlert[]): Promise<void> {
  const Notifications = notifications();
  if (!Notifications) return;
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
    await ensureChannel(Notifications);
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
  const Notifications = notifications();
  if (!Notifications) return () => {};
  try {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const url = response.notification.request.content.data?.url;
      if (typeof url === 'string') open(url);
    });
    return () => subscription.remove();
  } catch {
    return () => {};
  }
}
