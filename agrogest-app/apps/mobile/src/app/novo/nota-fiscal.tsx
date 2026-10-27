import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AllocationEditor,
  initialAllocationState,
  resolveAllocation,
  type AllocationState,
} from '@/components/allocation-editor';
import { AppLottie } from '@/components/animation';
import { draftsFrom, resolveStockItems, StockItemsEditor, type StockItemDraft } from '@/components/stock-ui';
import { IllustrationHeader } from '@/components/illustration-header';
import { Badge, Button, CheckRow, Note } from '@/components/ui/controls';
import { DateField, Field, MoneyField, TextField } from '@/components/ui/form';
import { Card, Divider, Group, KV, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn, PressableScale } from '@/components/ui/motion';
import { AppText, Icon, type IconName } from '@/components/ui/text';
import { DoneState, SubmitButtons } from '@/components/wizard';
import { formatDate } from '@/domain/dates';
import { formatCents } from '@/domain/format';
import { SUPPLY_UNITS } from '@/domain/stock';
import type { Entry, NfDestination, NfExtraction, NfField, NotaFiscalPayload } from '@/domain/types';
import { extractInvoice, suggestedInstallments } from '@/services/nf-extraction';
import { CostCenterField } from '@/components/cost-center-field';
import { useApp } from '@/state/app-state';
import { radius, space, usePalette } from '@/theme';

type Phase = 'captura' | 'analisando' | 'revisao';

interface PickedFile {
  name: string;
  kind: NotaFiscalPayload['fileKind'];
  uri: string | null;
}

function FieldState({ field, extraction, edited }: { field: NfField; extraction: NfExtraction; edited: NfField[] }) {
  if (edited.includes(field)) return <Badge label="Editado" />;
  const confidence = extraction.confidence[field];
  if (confidence === 'alta') return <Badge label="IA" tone="accent" icon="creation" />;
  if (confidence === 'baixa') return <Badge label="Revisar" tone="warning" />;
  return <Badge label="Não encontrado" tone="danger" />;
}

function CaptureOption({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      containerStyle={styles.flex}
      style={[styles.capture, { backgroundColor: p.fill }]}>
      <Icon name={icon} size={30} color={p.accent} />
      <AppText variant="bodyStrong">{label}</AppText>
    </PressableScale>
  );
}

export default function NotaFiscalScreen() {
  const app = useApp();
  const params = useLocalSearchParams<{ id?: string }>();
  const existing = params.id ? app.entry(params.id) : undefined;
  const draft = existing?.kind === 'nota_fiscal' && existing.payload.extraction ? existing : undefined;
  // Com uma fazenda só, ela já vem escolhida; com várias, a pessoa confirma.
  const onlyFarm = app.visibleFarms.length === 1 ? app.visibleFarms[0].id : null;
  const confirmedFarm = draft && draft.payload.stage === 'revisada' ? draft.farmId : onlyFarm;
  const lotsOf = (farmId: string | null) => (farmId ? app.farmLotSummaries(farmId).filter((s) => s.headsCurrent > 0) : []);

  const [phase, setPhase] = useState<Phase>(draft ? 'revisao' : 'captura');
  const [file, setFile] = useState<PickedFile | null>(
    draft ? { name: draft.payload.fileName, kind: draft.payload.fileKind, uri: null } : null,
  );
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [extraction, setExtraction] = useState<NfExtraction | null>(draft?.payload.extraction ?? null);
  const [supplier, setSupplier] = useState(draft?.payload.extraction?.supplier ?? '');
  const [number, setNumber] = useState(draft?.payload.extraction?.number ?? '');
  const [issuedAt, setIssuedAt] = useState(draft?.payload.extraction?.issuedAt ?? app.today);
  const [totalCents, setTotalCents] = useState(draft?.payload.extraction?.totalCents ?? 0);
  const [edited, setEdited] = useState<NfField[]>(draft?.payload.edited ?? []);
  const [installmentsOk, setInstallmentsOk] = useState(draft?.payload.stage === 'revisada');
  const [farmId, setFarmId] = useState<string | null>(confirmedFarm);
  const [costCenterId, setCostCenterId] = useState<string | null>(draft?.payload.costCenterId ?? null);
  const [destination, setDestination] = useState<NfDestination>(draft?.payload.destination ?? 'estoque');
  const [alloc, setAlloc] = useState<AllocationState>(() =>
    initialAllocationState(lotsOf(confirmedFarm), draft?.payload.allocations, draft?.payload.criterion),
  );
  const [duplicateOk, setDuplicateOk] = useState(false);
  // Itens da nota que entram no estoque: a pessoa liga cada um a um insumo cadastrado.
  const [stockDrafts, setStockDrafts] = useState<StockItemDraft[] | null>(() => {
    const restored = draftsFrom(draft?.payload.stockItems);
    return restored.length > 0 ? restored : null;
  });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<{ entry: Entry; message?: string } | null>(null);

  if (app.cloudMode) {
    return <Screen><Note title="Leitura de notas em preparação">Por enquanto, registre a despesa manualmente. A importação real de arquivos será liberada depois.</Note><Button title="Registrar despesa" onPress={() => router.replace('/novo/despesa')} /></Screen>;
  }

  if (saved) {
    return (
      <Screen>
        <DoneState
          entry={saved.entry}
          message={saved.message}
          againLabel="Outra nota"
          onAgain={() => router.replace('/novo/nota-fiscal')}
        />
      </Screen>
    );
  }

  const markEdited = (field: NfField) => setEdited((prev) => (prev.includes(field) ? prev : [...prev, field]));

  const takePhoto = async () => {
    setCaptureError(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setCaptureError('Sem permissão para a câmera. Escolha um arquivo.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!result.canceled) {
      const asset = result.assets[0];
      setFile({ name: asset.fileName ?? 'foto-da-nota.jpg', kind: 'imagem', uri: asset.uri });
    }
  };

  const pickFile = async () => {
    setCaptureError(null);
    const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true });
    if (!result.canceled) {
      const asset = result.assets[0];
      setFile({ name: asset.name, kind: asset.mimeType?.includes('pdf') ? 'pdf' : 'imagem', uri: asset.uri });
    }
  };

  const analyze = async () => {
    if (!file) return;
    setPhase('analisando');
    const result = await extractInvoice(file.name);
    setExtraction(result);
    setSupplier(result.supplier);
    setNumber(result.number);
    setIssuedAt(result.issuedAt);
    setTotalCents(result.totalCents);
    setPhase('revisao');
  };

  const saveForLater = async () => {
    if (!file) return;
    setBusy(true);
    const farm = app.farm(app.defaultFarmId)!;
    const entry = await app.saveEntry(
      {
        kind: 'nota_fiscal',
        payload: {
          stage: 'aguardando_conexao',
          fileName: file.name,
          fileKind: file.kind,
          extraction: null,
          edited: [],
          destination: 'estoque',
          installments: [],
          criterion: 'cabeca',
          allocations: [],
        },
        operationId: farm.operationId,
        farmId: farm.id,
        title: 'Nota fiscal capturada',
        amountCents: null,
        occurredAt: app.today,
      },
      { submit: true },
    );
    setBusy(false);
    setSaved({ entry, message: 'A IA lê a nota quando a internet voltar. Depois você confere em Pendências.' });
  };

  if (phase === 'captura') {
    return (
      <Screen
        footer={
          file ? (
            app.online ? (
              <Button title="Ler nota" icon="creation" onPress={analyze} />
            ) : (
              <Button title="Guardar para ler depois" icon="cloud-upload-outline" disabled={busy} onPress={saveForLater} />
            )
          ) : undefined
        }>
        <FadeIn index={0}>
          <IllustrationHeader name="invoice" title="Menos digitação no campo" description="Fotografe ou escolha a nota. A IA preenche e você confere antes de lançar." />
        </FadeIn>
        <FadeIn index={1} style={styles.row}>
          <CaptureOption icon="camera-outline" label="Fotografar" onPress={takePhoto} />
          <CaptureOption icon="file-upload-outline" label="PDF ou imagem" onPress={pickFile} />
        </FadeIn>
        <Button
          title="Usar uma nota de exemplo"
          variant="ghost"
          onPress={() => setFile({ name: 'exemplo-nota-insumos.pdf', kind: 'exemplo', uri: null })}
        />
        {captureError ? <Note tone="danger">{captureError}</Note> : null}
        {file ? (
          <FadeIn>
            {file.uri && file.kind === 'imagem' ? (
              <Image source={{ uri: file.uri }} style={styles.preview} contentFit="cover" accessibilityLabel="Prévia da nota" />
            ) : null}
            <Group>
              <ListRow
                icon={file.kind === 'imagem' ? 'image-outline' : 'file-pdf-box'}
                title={
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {file.name}
                  </AppText>
                }
                subtitle={file.kind === 'exemplo' ? 'Nota fictícia de demonstração' : 'Pronto para ler'}
              />
            </Group>
          </FadeIn>
        ) : null}
        {!app.online ? (
          <Note icon="cloud-off-outline">Sem internet: dá para guardar a nota. A leitura acontece quando conectar.</Note>
        ) : null}
      </Screen>
    );
  }

  if (phase === 'analisando' || !extraction) {
    return (
      <Screen>
        <View style={styles.analyzing}>
          <AppLottie name="scan" size={180} loop />
          <AppText variant="title">Lendo a nota…</AppText>
          <AppText tone="muted" style={styles.center}>
            Fornecedor, itens, valores e vencimentos.
          </AppText>
        </View>
      </Screen>
    );
  }

  const farm = farmId ? app.farm(farmId) : undefined;
  const lots = lotsOf(farmId);
  const installments = suggestedInstallments({ ...extraction, issuedAt, totalCents });
  const itemsSum = extraction.items.reduce((acc, item) => acc + item.totalCents, 0);
  const sumMatches = itemsSum === totalCents;
  const allocation = resolveAllocation(lots, totalCents, alloc);
  const drafts: StockItemDraft[] =
    stockDrafts ??
    extraction.items.map((item) => ({
      supplyId: null,
      quantityText: String(item.quantity).replace('.', ','),
      unit: SUPPLY_UNITS.includes(item.unit.toLowerCase()) ? item.unit.toLowerCase() : null,
      cents: item.totalCents,
    }));
  const stock = resolveStockItems(drafts, totalCents, (id) => app.supply(id));
  const duplicate = app.visibleEntries.find(
    (e) =>
      e.id !== draft?.id &&
      e.kind === 'nota_fiscal' &&
      e.payload.extraction?.number === number &&
      e.payload.extraction?.supplierDoc === extraction.supplierDoc,
  );
  const missing = [
    !farm ? 'escolher a fazenda' : null,
    !installmentsOk ? 'conferir os vencimentos' : null,
    !sumMatches ? 'acertar o total' : null,
    destination === 'despesa' && allocation.error ? 'acertar o rateio' : null,
    destination === 'estoque' && stock.error ? 'ligar os itens aos insumos do estoque' : null,
    duplicate && !duplicateOk ? 'confirmar que não é repetida' : null,
    !supplier.trim() || !number.trim() ? 'preencher fornecedor e número' : null,
  ].filter((m): m is string => m !== null);

  const saveReview = async (submit: boolean) => {
    const target = farm ?? app.farm(app.defaultFarmId)!;
    setBusy(true);
    const entry = await app.saveEntry(
      {
        kind: 'nota_fiscal',
        payload: {
          stage: farm ? 'revisada' : 'pronta_para_revisao',
          fileName: file?.name ?? '',
          fileKind: file?.kind ?? 'exemplo',
          extraction: { ...extraction, supplier: supplier.trim(), number: number.trim(), issuedAt, totalCents },
          edited,
          destination,
          costCenterId,
          installments,
          criterion: alloc.criterion,
          allocations: destination === 'despesa' ? allocation.allocations : [],
          ...(destination === 'estoque' && !stock.error ? { stockItems: stock.items } : {}),
        },
        operationId: target.operationId,
        farmId: target.id,
        title: `NF ${number.trim()} — ${supplier.trim().split(' ').slice(0, 3).join(' ')}`,
        amountCents: totalCents,
        occurredAt: issuedAt,
      },
      { submit, existingId: draft?.id },
    );
    setBusy(false);
    setSaved({ entry });
  };

  return (
    <Screen
      footer={
        <SubmitButtons
          disabled={missing.length > 0}
          draftDisabled={false}
          busy={busy}
          onSave={saveReview}
          scope={farm ? { operationId: farm.operationId, kind: 'nota_fiscal' } : undefined}
        />
      }>
      <FadeIn index={0} style={styles.intro}>
        <AppText variant="title">Confira os dados</AppText>
        <AppText tone="muted">A IA pode errar. Compare com a nota antes de lançar.</AppText>
      </FadeIn>

      <FadeIn index={1}>
        <Field label="Fornecedor" right={<FieldState field="supplier" extraction={extraction} edited={edited} />}>
          <TextField
            value={supplier}
            onChangeText={(t) => {
              setSupplier(t);
              markEdited('supplier');
            }}
          />
        </Field>
        <View style={styles.row}>
          <View style={styles.flex}>
            <Field label="Número" right={<FieldState field="number" extraction={extraction} edited={edited} />}>
              <TextField
                value={number}
                onChangeText={(t) => {
                  setNumber(t);
                  markEdited('number');
                }}
              />
            </Field>
          </View>
          <View style={styles.flex}>
            <Field label="Total" right={<FieldState field="total" extraction={extraction} edited={edited} />}>
              <MoneyField
                accessibilityLabel="Total da nota"
                cents={totalCents}
                onChange={(c) => {
                  setTotalCents(c);
                  markEdited('total');
                }}
              />
            </Field>
          </View>
        </View>
        <DateField
          label="Emissão"
          value={issuedAt}
          onChange={(iso) => {
            setIssuedAt(iso);
            markEdited('issuedAt');
          }}
        />
      </FadeIn>

      <FadeIn index={2}>
        <Section title={`Itens · ${extraction.supplierDoc}`}>
          <Card>
            {extraction.items.map((item) => (
              <KV
                key={item.description}
                label={item.description}
                hint={`${item.quantity} ${item.unit} × ${formatCents(item.unitPriceCents)}`}
                value={formatCents(item.totalCents)}
              />
            ))}
            <Divider />
            <KV label="Soma" value={formatCents(itemsSum)} strong />
            <AppText variant="caption" tone={sumMatches ? 'success' : 'danger'}>
              {sumMatches ? 'Confere com o total.' : `Diferente do total (${formatCents(totalCents)}).`}
            </AppText>
          </Card>
        </Section>

        <Section title="Vencimentos">
          <Card>
            {installments.map((item, i) => (
              <KV key={i} label={formatDate(item.dueDate)} value={formatCents(item.cents)} />
            ))}
            {extraction.evidence.installments ? (
              <AppText variant="caption" tone="warning">
                {extraction.evidence.installments}
              </AppText>
            ) : null}
            <Divider />
            <CheckRow label="Conferi os vencimentos" checked={installmentsOk} onToggle={() => setInstallmentsOk(!installmentsOk)} />
          </Card>
        </Section>

        <Section title="Fazenda">
          <Group>
            {app.visibleFarms.map((f) => (
              <ListRow
                key={f.id}
                title={f.name}
                subtitle={app.farmCaption(f)}
                selected={farmId === f.id}
                onPress={() => {
                  setFarmId(f.id);
                  if (f.operationId !== farm?.operationId) setCostCenterId(null);
                  setAlloc(initialAllocationState(lotsOf(f.id)));
                }}
              />
            ))}
          </Group>
          {!farm && extraction.evidence.farm ? (
            <AppText variant="caption" tone="danger">
              {extraction.evidence.farm}
            </AppText>
          ) : null}
        </Section>

        {farm ? <CostCenterField operationId={farm.operationId} value={costCenterId} onChange={setCostCenterId} /> : null}
        <Section title="Destino">
          <Group>
            <ListRow
              icon="warehouse"
              title="Estoque de insumos"
              subtitle="Sugestão da IA. O custo vai para os lotes no consumo."
              selected={destination === 'estoque'}
              onPress={() => setDestination('estoque')}
            />
            <ListRow
              icon="chart-pie"
              title="Despesa nos lotes"
              subtitle="Divide o valor agora entre os lotes."
              selected={destination === 'despesa'}
              onPress={() => setDestination('despesa')}
            />
          </Group>
        </Section>
        {destination === 'estoque' && farm ? (
          <StockItemsEditor operationId={farm.operationId} drafts={drafts} onChange={setStockDrafts} totalCents={totalCents} />
        ) : null}
        {destination === 'despesa' && farm && lots.length > 0 ? (
          <AllocationEditor lots={lots} totalCents={totalCents} state={alloc} onChange={setAlloc} />
        ) : null}

        {duplicate ? (
          <Note boxed tone="warning" icon="content-duplicate" title="Possível nota repetida">
            <AppText variant="caption" tone="muted">
              {`Já existe a nota ${number} deste emitente. Lançar de novo duplicaria conta e estoque.`}
            </AppText>
            <CheckRow label="É outra nota" checked={duplicateOk} onToggle={() => setDuplicateOk(!duplicateOk)} />
          </Note>
        ) : (
          <Note icon="check-decagram-outline" tone="success">
            Nenhuma nota igual encontrada.
          </Note>
        )}

        {missing.length > 0 ? (
          <AppText variant="caption" tone="faint">
            Para enviar falta {missing.join(', ')}. Dá para salvar como rascunho.
          </AppText>
        ) : null}
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  intro: { gap: space.xs },
  row: { flexDirection: 'row', gap: space.md },
  capture: { minHeight: 120, borderRadius: radius.xl, padding: space.lg, justifyContent: 'space-between' },
  preview: { width: '100%', height: 200, borderRadius: radius.lg },
  analyzing: { alignItems: 'center', gap: space.sm, paddingTop: space.xxl * 2 },
  center: { textAlign: 'center' },
});
