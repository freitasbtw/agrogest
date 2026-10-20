import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { PAYMENT_STATUS } from '@/components/finance-ui';
import { Button, StatusText } from '@/components/ui/controls';
import { Card, Divider, EmptyState, Group, KV, ListRow, Screen, Section } from '@/components/ui/layout';
import { AppText } from '@/components/ui/text';
import { formatDate } from '@/domain/dates';
import { ACCOUNT_KIND_LABEL, installmentId, METHOD_LABEL, statement } from '@/domain/finance';
import { formatCents, plural } from '@/domain/format';
import { useApp } from '@/state/app-state';
import { space } from '@/theme';

/** Extrato da conta: saldo inicial e cada baixa que conta, com o saldo depois de cada uma. */
export default function ContaScreen() {
  const app = useApp();
  const { id } = useLocalSearchParams<{ id: string }>();
  const account = app.accounts.find((a) => a.id === id);
  if (!account) {
    return (
      <Screen>
        <EmptyState icon="bank-off-outline" title="Conta indisponível" />
      </Screen>
    );
  }
  const lines = statement(account, app.payments).reverse();
  const others = app.payments.filter((p) => p.accountId === account.id && (p.status === 'estornado' || p.status === 'conflito'));

  return (
    <Screen footer={<Button title="Editar conta" variant="secondary" icon="pencil-outline" onPress={() => router.push({ pathname: '/financeiro/conta/editar', params: { id: account.id } })} />}>
      <Stack.Screen options={{ title: account.name }} />
      <Card>
        <KV label="Saldo hoje" value={formatCents(app.accountBalance(account.id))} strong />
        <KV label={`Saldo inicial em ${formatDate(account.openingDate)}`} value={formatCents(account.openingBalanceCents)} />
        <Divider />
        <KV label="Tipo" value={ACCOUNT_KIND_LABEL[account.kind]} />
        {account.bank ? <KV label="Banco" value={[account.bank, account.agency && `ag. ${account.agency}`, account.number && `c/c ${account.number}`].filter(Boolean).join(' · ')} /> : null}
        {!account.active ? <KV label="Situação" value="Inativa" /> : null}
      </Card>
      <Section title={lines.length > 0 ? plural(lines.length, 'movimento', 'movimentos') : 'Movimentos'}>
        {lines.length === 0 ? (
          <AppText variant="caption" tone="muted">
            Nenhuma baixa nesta conta ainda.
          </AppText>
        ) : (
          <Group>
            {lines.map((line) => (
              <ListRow
                key={line.payment.id}
                icon={line.cents >= 0 ? 'arrow-down-bold-circle-outline' : 'arrow-up-bold-circle-outline'}
                iconTone={line.cents >= 0 ? 'success' : 'neutral'}
                title={
                  <View style={styles.row}>
                    <AppText variant="bodyStrong" style={styles.flex} numberOfLines={1}>
                      {line.payment.direction === 'pagar' ? 'Pagamento' : 'Recebimento'} · {plural(line.payment.items.length, 'parcela', 'parcelas')}
                    </AppText>
                    <AppText variant="bodyStrong" numeric tone={line.cents >= 0 ? 'success' : 'default'}>
                      {`${line.cents >= 0 ? '+' : '−'} ${formatCents(Math.abs(line.cents))}`}
                    </AppText>
                  </View>
                }
                subtitle={
                  <View style={styles.row}>
                    <AppText variant="caption" tone="muted" style={styles.flex}>
                      {`${formatDate(line.date)} · ${METHOD_LABEL[line.payment.method]}`}
                    </AppText>
                    <AppText variant="caption" tone="muted" numeric>
                      {`saldo ${formatCents(line.balanceCents)}`}
                    </AppText>
                  </View>
                }
                onPress={() => router.push({ pathname: '/financeiro/parcela/[id]', params: { id: installmentId(line.payment.items[0].entryId, line.payment.items[0].index) } })}
              />
            ))}
          </Group>
        )}
      </Section>
      {others.length > 0 ? (
        <Section title="Fora do saldo">
          <Group>
            {others.map((p) => (
              <ListRow
                key={p.id}
                icon="cash-remove"
                title={`${formatDate(p.paidAt)} · ${formatCents(Math.abs(p.items.reduce((acc, i) => acc + i.cents, 0)))}`}
                right={<StatusText label={PAYMENT_STATUS[p.status].label} tone={PAYMENT_STATUS[p.status].tone} />}
                onPress={() => router.push({ pathname: '/financeiro/parcela/[id]', params: { id: installmentId(p.items[0].entryId, p.items[0].index) } })}
              />
            ))}
          </Group>
        </Section>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
});
