import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FieldInput, FormField } from '@/components/fields';
import { dueText, PAYMENT_STATUS, STATE_TONE } from '@/components/finance-ui';
import { Button, Note, StatusText } from '@/components/ui/controls';
import { Card, Divider, EmptyState, Group, KV, ListRow, Screen, Section } from '@/components/ui/layout';
import { haptics } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { formatDate } from '@/domain/dates';
import { installmentId, METHOD_LABEL, paymentTotal, STATE_LABEL } from '@/domain/finance';
import { formatCents } from '@/domain/format';
import type { Payment } from '@/domain/types';
import { useApp } from '@/state/app-state';
import { space } from '@/theme';

/** Uma parcela: quanto falta, as baixas que a citam e o estorno auditável de cada uma. */
export default function ParcelaScreen() {
  const app = useApp();
  const { id } = useLocalSearchParams<{ id: string }>();
  const view = app.allInstallments.find((v) => v.id === id);
  const [reversing, setReversing] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  if (!view || !app.canSeeFinance(view.operationId)) {
    return (
      <Screen>
        <EmptyState icon="cash-remove" title="Parcela indisponível" message="Ela pode ter sido de um lançamento recusado, ou você não é sócio desta operação." />
      </Screen>
    );
  }

  const reverse = async (payment: Payment) => {
    setBusy(true);
    setFailure(null);
    try {
      await app.reversePayment(payment.id, reason);
      haptics.success();
      setReversing(null);
      setReason('');
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'Não foi possível estornar.');
    } finally {
      setBusy(false);
    }
  };

  const share = (payment: Payment) =>
    payment.items.find((i) => installmentId(i.entryId, i.index) === view.id)?.cents ?? 0;
  const farm = app.farm(view.farmId);

  return (
    <Screen
      footer={
        view.openCents > 0 ? (
          <Button
            title={view.direction === 'pagar' ? 'Registrar pagamento' : 'Registrar recebimento'}
            icon="check"
            size="lg"
            onPress={() => router.push({ pathname: '/financeiro/baixa', params: { parcelas: view.id, direcao: view.direction } })}
          />
        ) : undefined
      }>
      <View style={styles.head}>
        <AppText variant="caption" tone="muted">
          {view.direction === 'pagar' ? 'Conta a pagar' : 'Conta a receber'}
          {view.count > 1 ? ` · parcela ${view.position} de ${view.count}` : ''}
        </AppText>
        <AppText variant="title">{view.title}</AppText>
        <StatusText label={STATE_LABEL[view.state]} tone={STATE_TONE[view.state]} />
      </View>

      <Card>
        <KV label="Valor da parcela" value={formatCents(view.cents)} />
        <KV label={view.direction === 'pagar' ? 'Já pago' : 'Já recebido'} value={formatCents(view.paidCents)} />
        <KV label="Em aberto" value={formatCents(view.openCents)} strong />
        <Divider />
        <KV label="Vencimento" value={formatDate(view.dueDate)} hint={view.openCents > 0 ? dueText(view) : undefined} />
        <KV label="Competência" value={formatDate(view.occurredAt)} hint="quando o fato aconteceu" />
        {view.counterparty ? <KV label={view.direction === 'pagar' ? 'Fornecedor' : 'Cliente'} value={view.counterparty} /> : null}
        {view.categoryName ? <KV label="Categoria" value={view.categoryName} /> : null}
        {farm ? <KV label="Fazenda" value={farm.name} /> : null}
      </Card>
      <Group>
        {app.lotSummary(view.entryId) ? (
          <ListRow icon="cow" title="Ver o lote" subtitle="Dados e pagamento da compra" onPress={() => router.push({ pathname: '/lote/[id]', params: { id: view.entryId } })} />
        ) : (
          <ListRow icon="file-document-outline" title="Ver o lançamento" subtitle="Aprovação, rateio e histórico" onPress={() => router.push({ pathname: '/lancamento/[id]', params: { id: view.entryId } })} />
        )}
      </Group>

      <Section title="Baixas">
        {view.payments.length === 0 ? (
          <AppText variant="caption" tone="muted">
            Nenhuma baixa ainda. O caixa só muda quando o pagamento for registrado.
          </AppText>
        ) : (
          view.payments.map((payment) => {
            const meta = PAYMENT_STATUS[payment.status];
            const account = app.accounts.find((a) => a.id === payment.accountId);
            const extras = payment.interestCents + payment.fineCents - payment.discountCents;
            return (
              <Card key={payment.id} style={styles.card}>
                <View style={styles.row}>
                  <AppText variant="bodyStrong" style={styles.flex}>
                    {formatDate(payment.paidAt)} · {formatCents(share(payment))}
                  </AppText>
                  <StatusText label={meta.label} tone={meta.tone} />
                </View>
                <AppText variant="caption" tone="muted">
                  {[account?.name, METHOD_LABEL[payment.method], payment.proof ? `Comprovante ${payment.proof}` : null, app.userName(payment.authorId).split(' ')[0]]
                    .filter(Boolean)
                    .join(' · ')}
                </AppText>
                {payment.items.length > 1 || extras !== 0 ? (
                  <AppText variant="caption" tone="muted">
                    {`Baixa de ${formatCents(paymentTotal(payment))} na conta`}
                    {payment.items.length > 1 ? `, junto com outras ${payment.items.length - 1} parcelas` : ''}
                    {payment.interestCents + payment.fineCents > 0 ? `, com ${formatCents(payment.interestCents + payment.fineCents)} de juros e multa` : ''}
                    {payment.discountCents > 0 ? `, ${formatCents(payment.discountCents)} de desconto` : ''}.
                  </AppText>
                ) : null}
                {payment.conflictReason && payment.status === 'conflito' ? (
                  <Note tone="danger" icon="alert-circle-outline">
                    {payment.conflictReason}
                  </Note>
                ) : null}
                {payment.reverseReason ? (
                  <AppText variant="caption" tone="warning">
                    {`Estornada por ${app.userName(payment.reversedBy ?? '').split(' ')[0]}: ${payment.reverseReason}`}
                  </AppText>
                ) : null}
                {payment.status === 'efetivado' || payment.status === 'conflito' ? (
                  reversing === payment.id ? (
                    <View style={styles.reverse}>
                      {payment.status === 'efetivado' ? (
                        <FormField label="Motivo do estorno">
                          <FieldInput value={reason} onChangeText={setReason} placeholder="Ex.: Pix devolvido pelo banco" maxLength={500} />
                        </FormField>
                      ) : null}
                      <View style={styles.row}>
                        <Button title="Voltar" variant="secondary" disabled={busy} onPress={() => setReversing(null)} />
                        <Button
                          title={payment.status === 'efetivado' ? 'Estornar baixa' : 'Descartar'}
                          variant="danger"
                          disabled={busy || (payment.status === 'efetivado' && !reason.trim())}
                          onPress={() => void reverse(payment)}
                          style={styles.grow}
                        />
                      </View>
                    </View>
                  ) : (
                    <Button
                      title={payment.status === 'efetivado' ? 'Estornar' : 'Descartar baixa em conflito'}
                      variant="ghost"
                      icon="undo-variant"
                      onPress={() => { setReversing(payment.id); setReason(''); setFailure(null); }}
                    />
                  )
                ) : null}
              </Card>
            );
          })
        )}
        {failure ? (
          <Note boxed tone="danger" icon="alert-circle-outline">
            {failure}
          </Note>
        ) : null}
        <AppText variant="caption" tone="faint">
          Estornar não apaga: a baixa fica no histórico e a parcela volta a ficar em aberto.
        </AppText>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.xs },
  card: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  reverse: { gap: space.sm },
  flex: { flex: 1 },
  grow: { flexGrow: 2 },
});
