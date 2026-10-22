import { router, type Href } from 'expo-router';
import { useEffect } from 'react';

import { dueAlerts } from '@/domain/finance';
import { onDueAlertOpened, syncDueAlerts } from '@/services/due-alerts';
import { useApp } from '@/state/app-state';

/**
 * Mantém agendados no aparelho os avisos de vencimento (por padrão 3 dias antes e no dia; a pessoa
 * escolhe em Preferências) das parcelas em aberto, das faturas do cartão e das despesas recorrentes
 * previstas das operações em que a pessoa é sócia, e o lembrete diário das vencidas. Reagenda quando uma baixa, um estorno ou uma
 * sincronização muda as parcelas. Sem conta, cancela tudo.
 */
export function DueAlertsScheduler() {
  const app = useApp();
  const alerts = app.signedIn ? dueAlerts(app.allInstallments, app.today, 60, app.alertOptions) : [];
  const key = JSON.stringify(alerts);

  useEffect(() => {
    void syncDueAlerts(JSON.parse(key));
  }, [key]);

  useEffect(() => onDueAlertOpened((url) => router.push(url as Href)), []);

  return null;
}
