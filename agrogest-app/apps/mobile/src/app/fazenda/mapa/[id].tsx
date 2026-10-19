import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryIcon, categoryKind } from '@/components/cattle-icon';
import { FarmMap } from '@/components/farm-map/farm-map';
import type { FarmMapHandle, MapMode, MapPin } from '@/components/farm-map/types';
import { formatGmd, weightLabel } from '@/components/rows';
import { Button, Chip, ChipRow, IconButton, Note } from '@/components/ui/controls';
import { EmptyState, Screen } from '@/components/ui/layout';
import { haptics } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { plural } from '@/domain/format';
import { closeRing, formatHectares, isSimpleRing, ringAreaHa, ringPerimeterM, type Position } from '@/domain/geo';
import { useApp } from '@/state/app-state';
import { radius, space, usePalette } from '@/theme';

/** Busca aproximada da cidade no OpenStreetMap (Nominatim) para começar o desenho perto da fazenda. */
async function geocodeCity(city: string): Promise<Position | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(city)}`;
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    const [hit] = (await response.json()) as { lat: string; lon: string }[];
    return hit ? [Number(hit.lon), Number(hit.lat)] : null;
  } catch {
    return null;
  }
}

/** Mapa da fazenda no satélite: ver a área, desenhar o contorno e posicionar os lotes. */
export default function FarmMapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const p = usePalette();
  const map = useRef<FarmMapHandle>(null);
  const [mode, setMode] = useState<MapMode>('view');
  const [draft, setDraft] = useState<{ points: Position[]; closed: boolean }>({ points: [], closed: false });
  const [selectedLot, setSelectedLot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [mapFailed, setMapFailed] = useState(false);

  const farm = app.farm(id);
  const lots = app.farmLotSummaries(id).filter((s) => s.headsCurrent > 0);
  const partner = farm ? app.canSeeFinance(farm.operationId) : false;
  const boundary = farm?.boundary ?? null;

  const pins = useMemo<MapPin[]>(
    () =>
      lots
        .filter((s) => s.lot.location)
        .map((s) => ({
          id: s.lot.id,
          position: s.lot.location!,
          kind: categoryKind(s.lot.category),
          label: s.lot.code,
          selected: s.lot.id === selectedLot,
        })),
    [lots, selectedLot],
  );

  // Sem área nem pinos: começa perto da cidade da fazenda.
  const city = farm?.city;
  const empty = !boundary && pins.length === 0;
  useEffect(() => {
    if (!city || !empty) return;
    let alive = true;
    geocodeCity(city).then((position) => {
      if (alive && position) map.current?.center(position, 13);
    });
    return () => {
      alive = false;
    };
  }, [city, empty]);

  if (!farm) {
    return (
      <Screen>
        <EmptyState icon="barn" title="Fazenda não encontrada" />
      </Screen>
    );
  }

  const ring = draft.closed ? closeRing(draft.points) : null;
  const valid = ring ? isSimpleRing(ring) : false;
  const areaHa = mode === 'draw' ? (draft.points.length >= 3 ? ringAreaHa(draft.points) : 0) : boundary ? ringAreaHa(boundary) : 0;
  const selected = lots.find((s) => s.lot.id === selectedLot);
  const placed = lots.filter((s) => s.lot.location).length;

  const locate = async () => {
    setMessage(null);
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      setMessage('Sem permissão de localização. Você pode navegar pelo mapa com os dedos.');
      return;
    }
    try {
      const here = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      map.current?.center([here.coords.longitude, here.coords.latitude], 16);
    } catch {
      setMessage('Não foi possível achar sua localização agora.');
    }
  };

  const saveBoundary = async (next: Position[] | null) => {
    setBusy(true);
    setMessage(null);
    try {
      await app.updateFarmBoundary(farm.id, next);
      haptics.success();
      setMode('view');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não foi possível salvar a área.');
    } finally {
      setBusy(false);
    }
  };

  const placeSelected = async (position: Position | null) => {
    if (!selectedLot) {
      setMessage('Escolha o lote acima antes de tocar no mapa.');
      return;
    }
    setMessage(null);
    try {
      await app.placeLot(selectedLot, position);
      haptics.success();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não foi possível posicionar o lote.');
    }
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.flex, { backgroundColor: p.background }]}>
      <View style={styles.flex}>
        <FarmMap
          ref={map}
          boundary={boundary}
          pins={pins}
          mode={mode}
          accent={p.accent}
          onDraft={(points, closed) => setDraft({ points, closed })}
          onTap={(position) => void placeSelected(position)}
          onPinPress={(lotId) => {
            haptics.tap();
            setSelectedLot(lotId);
          }}
          onError={() => setMapFailed(true)}
        />
        <View style={styles.tools}>
          <IconButton icon="crosshairs-gps" accessibilityLabel="Minha localização" onPress={() => void locate()} />
          <IconButton icon="fit-to-screen-outline" accessibilityLabel="Enquadrar a fazenda" onPress={() => map.current?.fit()} />
        </View>
      </View>

      <View style={[styles.panel, { backgroundColor: p.surface, borderColor: p.border }]}>
        {mapFailed ? <Note tone="warning" icon="wifi-off">O mapa precisa de internet para carregar. A área e os pinos ficam salvos.</Note> : null}

        {mode === 'draw' ? (
          <>
            <AppText variant="heading">{draft.closed ? 'Área fechada' : 'Desenhe o contorno'}</AppText>
            <AppText tone="muted">
              {draft.closed
                ? 'Arraste os pontos para ajustar. Desfazer reabre o contorno.'
                : draft.points.length < 3
                  ? 'Toque no mapa em cada canto da fazenda.'
                  : 'Toque no primeiro ponto (o maior) para fechar a área.'}
            </AppText>
            {draft.points.length >= 3 ? (
              <AppText variant="bodyStrong" numeric>
                {formatHectares(areaHa)} · {(ringPerimeterM(draft.points) / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} km de perímetro
              </AppText>
            ) : null}
            {draft.closed && !valid ? <Note tone="danger" icon="alert-outline">As linhas se cruzam. Ajuste os pontos.</Note> : null}
            <View style={styles.row}>
              <Button title="Desfazer" variant="secondary" icon="undo" disabled={draft.points.length === 0} onPress={() => map.current?.undo()} />
              <Button title="Limpar" variant="ghost" disabled={draft.points.length === 0} onPress={() => map.current?.clear()} />
            </View>
            <View style={styles.row}>
              <Button title="Cancelar" variant="secondary" onPress={() => setMode('view')} />
              <Button title="Salvar área" icon="check" disabled={!valid || busy} onPress={() => void saveBoundary(ring)} />
            </View>
          </>
        ) : mode === 'place' ? (
          <>
            <AppText variant="heading">Onde está cada lote?</AppText>
            <AppText tone="muted">Escolha o lote e toque no mapa no lugar dele.</AppText>
            <ChipRow>
              {lots.map((s) => (
                <Chip
                  key={s.lot.id}
                  label={`${s.lot.code}${s.lot.location ? ' ✓' : ''}`}
                  selected={s.lot.id === selectedLot}
                  onPress={() => setSelectedLot(s.lot.id)}
                />
              ))}
            </ChipRow>
            <View style={styles.row}>
              {selected?.lot.location ? (
                <Button title="Tirar do mapa" variant="ghost" onPress={() => void placeSelected(null)} />
              ) : null}
              <Button title="Concluir" icon="check" onPress={() => setMode('view')} />
            </View>
          </>
        ) : selected ? (
          <>
            <View style={styles.lotHeader}>
              <View style={[styles.lotIcon, { backgroundColor: p.fill }]}>
                <CategoryIcon category={selected.lot.category} size={40} />
              </View>
              <View style={styles.flex}>
                <AppText variant="heading">Origem {selected.lot.code}</AppText>
                <AppText variant="caption" tone="muted">
                  {plural(selected.headsCurrent, 'cabeça', 'cabeças')} · {selected.lot.category.toLowerCase()} · {selected.lot.managementGroup}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {weightLabel(selected)} · {formatGmd(selected)}
                </AppText>
              </View>
              <IconButton icon="close" accessibilityLabel="Fechar" onPress={() => setSelectedLot(null)} />
            </View>
            <View style={styles.row}>
              <Button title="Mover" variant="secondary" icon="cursor-move" onPress={() => setMode('place')} />
              <Button
                title="Abrir lote"
                icon="arrow-right"
                onPress={() => router.push({ pathname: '/lote/[id]', params: { id: selected.lot.id } })}
              />
            </View>
          </>
        ) : (
          <>
            <AppText variant="heading">{farm.name}</AppText>
            <AppText tone="muted">
              {boundary
                ? `${formatHectares(areaHa)} · ${placed} de ${plural(lots.length, 'lote', 'lotes')} no mapa`
                : partner
                  ? 'Desenhe o contorno da fazenda no satélite para ver a área em hectares.'
                  : 'Um sócio ainda não desenhou a área da fazenda.'}
            </AppText>
            <View style={styles.row}>
              {partner ? (
                <Button
                  title={boundary ? 'Editar área' : 'Desenhar área'}
                  variant={boundary ? 'secondary' : 'primary'}
                  icon="vector-polygon"
                  onPress={() => {
                    setSelectedLot(null);
                    setMode('draw');
                  }}
                />
              ) : null}
              {lots.length > 0 ? (
                <Button
                  title="Posicionar lotes"
                  variant={boundary ? 'primary' : 'secondary'}
                  icon="map-marker-plus-outline"
                  onPress={() => {
                    setSelectedLot(lots.find((s) => !s.lot.location)?.lot.id ?? lots[0].lot.id);
                    setMode('place');
                  }}
                />
              ) : null}
            </View>
          </>
        )}
        {message ? <Note tone="warning" icon="alert-outline">{message}</Note> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tools: { position: 'absolute', right: space.md, top: space.md, gap: space.sm },
  panel: {
    gap: space.sm + 2,
    padding: space.lg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: -radius.xl,
  },
  row: { flexDirection: 'row', gap: space.sm },
  lotHeader: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  lotIcon: { width: 52, height: 52, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 3 },
});
