import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button, Note } from '@/components/ui/controls';
import { Field, TextField } from '@/components/ui/form';
import { Card, EmptyState, Group, KV, ListRow, Screen, Section } from '@/components/ui/layout';
import { haptics } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { formatDate } from '@/domain/dates';
import { formatCents, formatNumber, plural } from '@/domain/format';
import type { TransferLotInput } from '@/domain/lot-transfer';
import { useApp } from '@/state/app-state';

export default function TransferirLoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const [destinationId, setDestinationId] = useState('');
  const [code, setCode] = useState(() => app.nextLotCode());
  const [pasture, setPasture] = useState('Pasto principal');
  const [review, setReview] = useState<TransferLotInput | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [commandId] = useState(randomUUID);
  const [destinationLotId] = useState(randomUUID);
  const summary = app.lotSummary(id);
  if (!summary) return <Screen><EmptyState icon="cow-off" title="Lote não encontrado" /></Screen>;
  const { lot } = summary;
  if (!app.canSeeFinance(lot.operationId)) return <Screen><EmptyState icon="lock-outline" title="Transferência por um sócio" message="Um sócio nas duas fazendas pode realizar a transferência." /></Screen>;
  if (lot.transfer?.outgoing || summary.headsCurrent <= 0) return <Screen><EmptyState icon="truck-check-outline" title="Lote sem animais para transferir" message="Este lote foi encerrado ou já foi transferido." /></Screen>;
  const farms = app.visibleFarms.filter((f) => f.id !== lot.farmId && app.canSeeFinance(f.operationId));
  const destination = farms.find((f) => f.id === destinationId);
  const blocked = summary.pendingCount > 0 || (app.cloudMode && (!app.online || app.pendingCommands > 0));
  const confirm = async () => {
    if (!review || busy) return;
    setBusy(true); setError(null);
    try {
      const received = await app.transferLot(lot.id, review);
      haptics.success();
      router.replace({ pathname: '/lote/[id]', params: { id: received.id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível confirmar a transferência.');
    } finally { setBusy(false); }
  };
  return <Screen footer={farms.length > 0 ? <Button disabled={busy || blocked || !destination || !code.trim() || !pasture.trim()}
    title={busy ? 'Transferindo…' : review ? 'Confirmar transferência' : 'Revisar transferência'} icon="truck-delivery-outline"
    onPress={review ? confirm : () => {
      setError(null);
      setReview({ destinationFarmId: destinationId, code: code.trim(), managementGroup: pasture.trim(), commandId, destinationLotId,
        expectedHeads: summary.headsCurrent, expectedCostCents: summary.remainingCostCents, expectedWeightKg: summary.lastWeighing.kg, date: app.today });
    }} /> : undefined}>
    <AppText variant="title">{review ? 'Confira a transferência' : `Transferir lote ${lot.code}`}</AppText>
    <Card>
      <AppText variant="label" tone="muted">FAZENDA DE ORIGEM</AppText>
      <AppText variant="heading">{app.farm(lot.farmId)?.name}</AppText>
      <AppText tone="muted">{plural(review?.expectedHeads ?? summary.headsCurrent, 'cabeça', 'cabeças')} · {lot.category}</AppText>
    </Card>
    {farms.length === 0 ? <EmptyState icon="barn" title="Nenhuma fazenda de destino" message="Você precisa participar como sócio de outra fazenda para transferir o lote." /> : review ? <>
      <Section title="Destino" action={busy ? undefined : { label: 'Alterar', onPress: () => setReview(null) }}>
        <Group><ListRow icon="barn" title={destination?.name ?? 'Fazenda indisponível'} subtitle={`Lote ${review.code} · ${review.managementGroup}`} /></Group>
      </Section>
      <Card>
        <KV label="Data" value={formatDate(review.date)} />
        <KV label="Animais" value={String(review.expectedHeads)} />
        <KV label="Peso médio" value={`${formatNumber(review.expectedWeightKg)} kg`} />
        <KV label="Custo recebido" value={formatCents(review.expectedCostCents)} />
      </Card>
      <Note boxed icon="information-outline" title="Histórico preservado">
        Pesagens, vendas, perdas e despesas anteriores ficam na origem. Todos os animais disponíveis e o custo acumulado passam para o lote de destino, sem registrar compra ou venda.
      </Note>
    </> : <>
      <Section title="Fazenda de destino"><Group>{farms.map((farm) => <ListRow key={farm.id} icon="barn" title={farm.name}
        subtitle={app.farmCaption(farm)} selected={destinationId === farm.id} onPress={() => setDestinationId(farm.id)} />)}</Group></Section>
      <Field label="Código do lote no destino"><TextField accessibilityLabel="Código do lote no destino" value={code} onChangeText={setCode} maxLength={100} /></Field>
      <Field label="Pasto no destino"><TextField accessibilityLabel="Pasto no destino" value={pasture} onChangeText={setPasture} maxLength={150} /></Field>
      <Note icon="truck-outline">O lote inteiro será transferido com o peso mais recente e o custo acumulado dos animais restantes.</Note>
    </>}
    {summary.pendingCount > 0 ? <Note tone="warning">Resolva os lançamentos pendentes do lote antes de transferir.</Note> : null}
    {app.cloudMode && !app.online ? <Note tone="warning">Conecte-se à internet para confirmar a transferência.</Note> : null}
    {app.cloudMode && app.pendingCommands > 0 ? <Note tone="warning">Sincronize os registros pendentes antes de transferir.</Note> : null}
    {error ? <Note tone="danger">{error}</Note> : null}
  </Screen>;
}
