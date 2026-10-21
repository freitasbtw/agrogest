import { router } from 'expo-router';

import { Note } from '@/components/ui/controls';
import { Group, ListRow, Section } from '@/components/ui/layout';
import { formatCents } from '@/domain/format';
import type { Lot } from '@/domain/types';
import { useApp } from '@/state/app-state';

/** Falta informação de pagamento; o valor da compra ainda não é uma dívida confirmada. */
export function PendingPurchases({ lots }: { lots: Lot[] }) {
  const app = useApp();
  if (lots.length === 0) return null;
  return (
    <Section title={`Compras sem pagamento informado · ${lots.length}`}>
      <Note boxed tone="warning" icon="cash-clock">
        Informe se estas compras já foram pagas ou ainda serão pagas. Sem essa informação, elas não entram nas contas a pagar nem nas baixas.
      </Note>
      <Group>
        {lots.map((lot) => (
          <ListRow
            key={lot.id}
            icon="cash-clock"
            iconTone="warning"
            title={`Origem ${lot.code} · Informar pagamento`}
            subtitle={`${app.farm(lot.farmId)?.name ?? 'Fazenda de origem'} · Compra de ${formatCents(lot.purchaseCents + lot.commissionCents + lot.freightCents)}${lot.transfer?.outgoing ? ' · Animais transferidos' : ''}`}
            onPress={() => router.push({ pathname: '/lote/pagamento/[id]', params: { id: lot.id } })}
          />
        ))}
      </Group>
    </Section>
  );
}
