import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { pastureCaption } from '@/components/pasture-form';
import { MetricGrid, MetricTile, MoveRow } from '@/components/pasture-report';
import { FarmPicker } from '@/components/pickers';
import { Badge, Button, Note } from '@/components/ui/controls';
import { EmptyState, Group, ListRow, Screen, Section } from '@/components/ui/layout';
import { FadeIn } from '@/components/ui/motion';
import { formatNumber, plural } from '@/domain/format';
import { NO_FILTER, type PastureReport } from '@/domain/pasture';
import { useApp } from '@/state/app-state';

/** Pastos de uma fazenda: área, capim, ocupação de hoje e acesso a movimentações e relatório. */
export default function PastosScreen() {
  const app = useApp();
  const params = useLocalSearchParams<{ fazenda?: string }>();
  const [farmId, setFarmId] = useState(params.fazenda ?? app.defaultFarmId);
  const farm = app.farm(farmId);

  if (!farm) {
    return (
      <Screen>
        <EmptyState icon="barn" illustration="farm" title="Crie uma fazenda primeiro" message="Os pastos ficam dentro de uma fazenda.">
          <Button title="Criar fazenda" icon="plus" onPress={() => router.push('/fazenda/nova')} />
        </EmptyState>
      </Screen>
    );
  }

  const manage = app.canManagePastures(farm.operationId);
  const { reports } = app.pastureReport([farm.id], NO_FILTER);
  const all = app.farmPastures(farm.id, true);
  const active = reports.filter((r) => r.pasture?.active);
  const inactive = reports.filter((r) => r.pasture && !r.pasture.active);
  // Lote sem referência estruturada aparece à parte, sem ser perdido.
  const unknown = reports.filter((r) => !r.pasture && r.currentHeads > 0);
  const area = all.filter((p) => p.active).reduce((acc, p) => acc + (p.areaHa ?? 0), 0);
  const heads = reports.reduce((acc, r) => acc + r.currentHeads, 0);
  const incomplete = all.filter((p) => p.active && (!p.areaHa || !p.forage.trim())).length;
  const pending = app.visibleEntries
    .filter((e) => e.kind === 'manejo' && e.farmId === farm.id && (e.status === 'aguardando_aprovacao' || e.status === 'aguardando_envio' || e.status === 'conflito'))
    .slice(0, 5);
  const canMove = app.farmLotSummaries(farm.id).some((s) => s.headsCurrent > 0) && active.length > 1;

  return (
    <Screen
      footer={
        canMove || manage ? (
          <>
            {canMove ? (
              <Button title="Mover animais" variant="secondary" icon="swap-horizontal" onPress={() => router.push('/novo/manejo')} />
            ) : null}
            {manage ? (
              <Button title="Novo pasto" icon="plus" onPress={() => router.push({ pathname: '/pastos/editar', params: { fazenda: farm.id } })} />
            ) : null}
          </>
        ) : undefined
      }>
      <FarmPicker value={farmId} onChange={setFarmId} />

      {all.length === 0 ? (
        <EmptyState
          icon="grass"
          tone="accent"
          title="Nenhum pasto cadastrado"
          message={manage ? 'Cadastre os pastos com área e capim para acompanhar a ocupação e o ganho de peso em cada um.' : 'Peça a um sócio para cadastrar os pastos desta fazenda.'}
        />
      ) : (
        <>
          <FadeIn index={0}>
            <MetricGrid>
              <MetricTile label="Pastos ativos" value={String(active.length)} hint={inactive.length > 0 ? `${inactive.length} inativos` : undefined} />
              <MetricTile label="Área de pasto" value={`${formatNumber(area, 1)} ha`} hint="soma dos cadastrados" />
              <MetricTile label="Cabeças hoje" value={formatNumber(heads)} hint={area > 0 ? `${formatNumber(heads / area, 2)} cab./ha` : undefined} />
            </MetricGrid>
          </FadeIn>
          {incomplete > 0 ? (
            <Note icon="pencil-outline" title={`${plural(incomplete, 'pasto sem área ou capim', 'pastos sem área ou capim')}`}>
              Pastos convertidos do nome antigo do lote não têm área nem capim. Complete para entrarem nos indicadores por hectare e por capim.
            </Note>
          ) : null}

          <FadeIn index={1}>
            <Group>
              <ListRow
                icon="chart-bar"
                iconTone="accent"
                title="Relatório e ganho de peso"
                subtitle="Ocupação, movimentações e GMD por pasto e capim"
                onPress={() => router.push({ pathname: '/pastos/relatorio', params: { fazenda: farm.id } })}
              />
            </Group>
          </FadeIn>

          <FadeIn index={2}>
            <Section title={plural(active.length, 'pasto ativo', 'pastos ativos')}>
              <Group>
                {active.map((report) => (
                  <PastureRow key={report.pastureId} report={report} />
                ))}
              </Group>
            </Section>
          </FadeIn>
          {unknown.length > 0 ? (
            <Section title="Sem pasto informado">
              <Group>
                {unknown.map((report) => (
                  <PastureRow key={report.pastureId || 'unknown'} report={report} />
                ))}
              </Group>
            </Section>
          ) : null}
          {pending.length > 0 ? (
            <Section title="Mudanças aguardando">
              <Group>
                {pending.map((entry) => (
                  <MoveRow key={entry.id} entry={entry} />
                ))}
              </Group>
            </Section>
          ) : null}
          {inactive.length > 0 ? (
            <Section title="Inativos · histórico preservado">
              <Group>
                {inactive.map((report) => (
                  <PastureRow key={report.pastureId} report={report} />
                ))}
              </Group>
            </Section>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function PastureRow({ report }: { report: PastureReport }) {
  const app = useApp();
  const { pasture } = report;
  const lots = report.currentLots.length;
  const occupancy =
    report.currentHeads > 0
      ? `${plural(report.currentHeads, 'cabeça', 'cabeças')} · ${plural(lots, 'lote', 'lotes')}${report.headsPerHa !== null ? ` · ${formatNumber(report.headsPerHa, 2)} cab./ha` : ''}`
      : 'Vazio hoje';
  return (
    <ListRow
      icon="grass"
      iconTone={report.currentHeads > 0 ? 'accent' : 'neutral'}
      title={pasture?.name ?? app.pastureName(report.pastureId)}
      subtitle={`${pasture ? pastureCaption(pasture) : 'Lotes antigos sem referência'}\n${occupancy}`}
      right={pasture?.legacy && (!pasture.areaHa || !pasture.forage) ? <Badge label="Completar" tone="warning" /> : undefined}
      onPress={pasture ? () => router.push({ pathname: '/pastos/[id]', params: { id: pasture.id } }) : undefined}
    />
  );
}
