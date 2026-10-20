import type { DueAlert } from '@/domain/finance';

/** Na web não há aviso agendado: os vencimentos aparecem em Pendências e no Financeiro. */
export async function requestDueAlertPermission(): Promise<boolean> {
  return false;
}

export async function syncDueAlerts(_alerts: DueAlert[]): Promise<void> {}

export function onDueAlertOpened(_open: (url: string) => void): () => void {
  return () => {};
}
