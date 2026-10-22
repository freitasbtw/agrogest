import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn, FadeInDown, SlideInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Carousel, Pagination, type CarouselRef } from 'react-native-reanimated-carousel';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { G, Rect } from 'react-native-svg';

import { ChevronRight, Eye, EyeOff, X, type LucideIcon } from '@/components/ui/lucide';
import { haptics, PressableScale, useMotion } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { formatCents, formatCentsShort, plural } from '@/domain/format';
import { radius, soft, space, toneColor, usePalette, type Tone } from '@/theme';

/** Valor escondido pelo botão de olho, como nos apps de banco. */
export const HIDDEN_MONEY = 'R$ ••••••';

const WHITE = '#FFFFFF';

/** Ícone Lucide num quadrado arredondado com fundo suave da cor do tom. */
export function IconBadge({ icon: Icon, tone = 'neutral', size = 40 }: { icon: LucideIcon; tone?: Tone; size?: number }) {
  const p = usePalette();
  const color = tone === 'neutral' ? p.text : toneColor(p, tone);
  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: size * 0.32, backgroundColor: tone === 'neutral' ? p.fill : soft(color) }]}>
      <Icon size={size * 0.5} color={color} strokeWidth={2} />
    </View>
  );
}

// ─── Carrossel de indicadores ──────────────────────────────────────────────────────────────

export type KpiSlide = {
  key: string;
  /** Degradê do cartão (escuro o bastante para texto branco nos dois temas). */
  colors: readonly [string, string, ...string[]];
  icon: LucideIcon;
  label: string;
  value: string;
  /** Linha curta abaixo do número (ex.: "em 2 contas"). */
  caption?: string;
  /** Conteúdo livre no pé do cartão: mini gráfico, entradas e saídas. */
  extra?: ReactNode;
  action: { label: string; onPress: () => void };
};

const CARD_HEIGHT = 212;
const PEEK = 26;
const GAP = 10;

/**
 * Indicadores em cartões que se arrastam para os lados (saldo, previsão, mês, cartões), como a
 * home do PicPay. O próximo cartão aparece na borda para mostrar que dá para arrastar; os pontos
 * abaixo também levam direto a cada cartão.
 */
export function KpiCarousel({ slides, hidden, onToggleHidden }: { slides: KpiSlide[]; hidden: boolean; onToggleHidden: () => void }) {
  const p = usePalette();
  const motion = useMotion();
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(0);
  const ref = useRef<CarouselRef>(null);
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));
  const itemSize = slides.length > 1 ? width - PEEK : width;
  return (
    <View onLayout={onLayout} style={styles.carouselBox}>
      {width > 0 ? (
        <>
          <Carousel
            ref={ref}
            data={slides}
            keyExtractor={(s) => s.key}
            style={{ width, height: CARD_HEIGHT, overflow: 'visible' }}
            itemSize={itemSize}
            progress={progress}
            snapMode="page"
            overscrollEnabled={false}
            animation={motion ? { type: 'spring', damping: 22, stiffness: 180, mass: 0.9 } : { type: 'timing', duration: 0 }}
            onConfigurePanGesture={(g) => {
              // Só captura o arrasto horizontal: a rolagem vertical da tela continua livre.
              g.activeOffsetX([-12, 12]).failOffsetY([-10, 10]);
            }}
            onSnapToItem={() => haptics.tap()}
            renderItem={({ item }) => (
              <View style={{ width: itemSize, height: CARD_HEIGHT, paddingRight: slides.length > 1 ? GAP : 0 }}>
                <KpiCard slide={item} hidden={hidden} onToggleHidden={onToggleHidden} />
              </View>
            )}
          />
          {slides.length > 1 ? (
            <Pagination
              count={slides.length}
              progress={progress}
              onPress={(index) => ref.current?.scrollTo({ index, animated: motion })}
              getItemAccessibilityLabel={(index, count) => `${slides[index]?.label ?? 'Cartão'}, ${index + 1} de ${count}`}
              containerStyle={styles.dots}
              dotStyle={{ width: 6, height: 6, borderRadius: 3, backgroundColor: p.fillStrong }}
              activeDotStyle={{ width: 20, height: 6, borderRadius: 3, backgroundColor: p.accent }}
            />
          ) : null}
        </>
      ) : (
        <View style={{ height: CARD_HEIGHT }} />
      )}
    </View>
  );
}

function KpiCard({ slide, hidden, onToggleHidden }: { slide: KpiSlide; hidden: boolean; onToggleHidden: () => void }) {
  const Icon = slide.icon;
  return (
    <LinearGradient colors={slide.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.kpi}>
      {/* Formas de fundo, só decoração. */}
      <View pointerEvents="none" style={[styles.blob, styles.blobA]} />
      <View pointerEvents="none" style={[styles.blob, styles.blobB]} />
      <View style={styles.kpiTop}>
        <View style={styles.kpiChip}>
          <Icon size={15} color={WHITE} strokeWidth={2.2} />
          <AppText variant="label" numberOfLines={1} style={styles.onDark}>
            {slide.label}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={slide.action.label}
          hitSlop={8}
          onPress={() => {
            haptics.tap();
            slide.action.onPress();
          }}
          style={({ pressed }) => [styles.kpiAction, pressed && { opacity: 0.75 }]}>
          <AppText variant="label" numberOfLines={1} style={styles.onDark}>
            {slide.action.label}
          </AppText>
          <ChevronRight size={16} color={WHITE} strokeWidth={2.4} />
        </Pressable>
      </View>
      <View style={styles.kpiMain}>
        <View style={styles.kpiValueRow}>
          <AppText variant="largeTitle" numeric numberOfLines={1} style={[styles.onDark, styles.kpiValue]} accessibilityLabel={`${slide.label}: ${hidden ? 'oculto' : slide.value}`}>
            {hidden ? HIDDEN_MONEY : slide.value}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar valores' : 'Esconder valores'}
            hitSlop={10}
            onPress={() => {
              haptics.tap();
              onToggleHidden();
            }}
            style={({ pressed }) => [styles.eye, pressed && { opacity: 0.7 }]}>
            {hidden ? <EyeOff size={17} color={WHITE} /> : <Eye size={17} color={WHITE} />}
          </Pressable>
        </View>
        {slide.caption ? (
          <AppText variant="caption" numberOfLines={1} style={styles.onDarkMuted}>
            {slide.caption}
          </AppText>
        ) : null}
      </View>
      {slide.extra ? <View>{slide.extra}</View> : <View />}
    </LinearGradient>
  );
}

/** Entradas e saídas lado a lado dentro de um cartão escuro. */
export function KpiFlows({ items, hidden }: { items: { icon: LucideIcon; label: string; cents: number }[]; hidden: boolean }) {
  return (
    <View style={styles.flows}>
      {items.map(({ icon: Icon, label, cents }) => (
        <View key={label} style={styles.flow}>
          <View style={styles.flowIcon}>
            <Icon size={13} color={WHITE} strokeWidth={2.4} />
          </View>
          <View style={styles.flex}>
            <AppText variant="caption" numberOfLines={1} style={[styles.onDarkMuted, styles.small]}>
              {label}
            </AppText>
            <AppText variant="label" numeric numberOfLines={1} style={styles.onDark}>
              {hidden ? 'R$ ••••' : cents === 0 ? 'R$ 0' : `R$ ${formatCentsShort(cents)}`}
            </AppText>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Barras semanais de entradas (verdes) e saídas (rosadas) das próximas semanas. */
export function KpiBars({ weeks }: { weeks: { label: string; inCents: number; outCents: number }[] }) {
  const max = Math.max(1, ...weeks.flatMap((w) => [w.inCents, w.outCents]));
  const barW = 7;
  const h = 40;
  const groupW = 30;
  return (
    <View style={styles.bars} accessible accessibilityLabel="Entradas e saídas previstas por semana">
      <Svg width={groupW * weeks.length} height={h}>
        {weeks.map((w, i) => {
          const inH = w.inCents > 0 ? Math.max(3, (w.inCents / max) * h) : 2;
          const outH = w.outCents > 0 ? Math.max(3, (w.outCents / max) * h) : 2;
          const x = i * groupW + 6;
          return (
            <G key={w.label}>
              <Rect x={x} y={h - inH} width={barW} height={inH} rx={2} fill="#B9F6CA" />
              <Rect x={x + barW + 2} y={h - outH} width={barW} height={outH} rx={2} fill="#FFB4A8" />
            </G>
          );
        })}
      </Svg>
      <View style={styles.barLabels}>
        {weeks.map((w) => (
          <AppText key={w.label} variant="caption" style={[styles.onDarkMuted, styles.barLabel]}>
            {w.label}
          </AppText>
        ))}
      </View>
    </View>
  );
}

// ─── Atalhos ───────────────────────────────────────────────────────────────────────────────

export type Shortcut = { icon: LucideIcon; label: string; onPress: () => void; tone?: Tone };

/** "Pro dia a dia": atalhos em círculos que rolam para o lado, como no PicPay. */
export function ShortcutRow({ items }: { items: Shortcut[] }) {
  const p = usePalette();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shortcuts} style={styles.bleed}>
      {items.map(({ icon: Icon, label, onPress, tone }) => (
        <PressableScale key={label} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} scaleTo={0.92} containerStyle={styles.shortcut} style={styles.shortcutInner}>
          <View style={[styles.shortcutCircle, { backgroundColor: tone ? soft(toneColor(p, tone)) : p.fill }]}>
            <Icon size={24} color={tone ? toneColor(p, tone) : p.text} strokeWidth={1.9} />
          </View>
          <AppText variant="label" numberOfLines={2} style={styles.center}>
            {label}
          </AppText>
        </PressableScale>
      ))}
    </ScrollView>
  );
}

// ─── Abas ──────────────────────────────────────────────────────────────────────────────────

/** Abas com um indicador que desliza até a escolhida. */
export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  accessibilityLabel?: string;
}) {
  const p = usePalette();
  const motion = useMotion();
  const [w, setW] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const segment = w > 0 ? (w - 8) / options.length : 0;
  // Posição num valor compartilhado: a mola roda na thread de UI, sem renderizar de novo.
  const x = useSharedValue(index * segment);
  useEffect(() => {
    x.set(motion && segment > 0 ? withSpring(index * segment, { damping: 20, stiffness: 220 }) : index * segment);
  }, [index, segment, motion, x]);
  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  return (
    <View accessibilityRole="tablist" accessibilityLabel={accessibilityLabel} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[styles.tabs, { backgroundColor: p.fill }]}>
      {segment > 0 ? <Animated.View style={[styles.tabIndicator, { width: segment, backgroundColor: p.surface, borderColor: p.border }, indicator]} /> : null}
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              haptics.tap();
              onChange(o.value);
            }}
            style={styles.tab}>
            <AppText variant="label" numberOfLines={1} style={{ color: selected ? p.text : p.textMuted, fontSize: 14 }}>
              {o.label}
            </AppText>
            {o.count ? (
              <View style={[styles.tabCount, { backgroundColor: selected ? p.accent : p.fillStrong }]}>
                <AppText variant="label" numeric style={{ color: selected ? p.onAccent : p.textMuted, fontSize: 11, lineHeight: 14 }}>
                  {o.count}
                </AppText>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

// ─── Situação das contas ───────────────────────────────────────────────────────────────────

export type StatusTile = { key: string; icon: LucideIcon; label: string; cents: number; count: number; tone: Tone; selected: boolean; onPress: () => void };

/**
 * Situação das contas em três blocos que também filtram a lista (atrasadas, a vencer, todas).
 * Tocar no bloco já escolhido volta para todas.
 */
export function StatusTiles({ tiles, hidden }: { tiles: StatusTile[]; hidden?: boolean }) {
  const p = usePalette();
  return (
    <View style={styles.tiles}>
      {tiles.map(({ icon: Icon, ...t }) => {
        const color = t.tone === 'neutral' ? p.accent : toneColor(p, t.tone);
        const active = t.count > 0;
        return (
          <PressableScale
            key={t.key}
            accessibilityRole="button"
            accessibilityState={{ selected: t.selected }}
            accessibilityLabel={`${t.label}: ${plural(t.count, 'parcela', 'parcelas')}, ${formatCents(t.cents)}`}
            onPress={t.onPress}
            scaleTo={0.96}
            containerStyle={styles.flex}
            style={[styles.tile, { backgroundColor: t.selected ? soft(color) : p.surface, borderColor: t.selected ? color : p.border }]}>
            <View style={[styles.tileIcon, { backgroundColor: active ? soft(color) : p.fill }]}>
              <Icon size={16} color={active ? color : p.textFaint} strokeWidth={2.2} />
            </View>
            <AppText variant="label" tone="muted" numberOfLines={1}>
              {t.label}
            </AppText>
            <AppText variant="bodyStrong" numeric numberOfLines={1} style={{ color: active ? (t.tone === 'neutral' ? p.text : color) : p.textMuted }}>
              {hidden ? 'R$ •••' : t.cents === 0 ? 'R$ 0' : `R$ ${formatCentsShort(t.cents)}`}
            </AppText>
            <AppText variant="caption" tone="faint" numberOfLines={1} style={styles.small}>
              {plural(t.count, 'parcela', 'parcelas')}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

/** Botão pequeno em pílula para a barra acima da lista (Filtrar, Selecionar). */
export function PillButton({ icon: Icon, label, onPress, active, count }: { icon: LucideIcon; label: string; onPress: () => void; active?: boolean; count?: number }) {
  const p = usePalette();
  const fg = active ? p.accent : p.text;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={count ? `${label}, ${count} ativos` : label}
      hitSlop={6}
      onPress={onPress}
      style={[styles.pill, { backgroundColor: active ? p.accentSoft : p.surface, borderColor: active ? p.accent : p.border }]}>
      <Icon size={16} color={fg} strokeWidth={2.2} />
      <AppText variant="label" style={{ color: fg }}>
        {label}
      </AppText>
      {count ? (
        <View style={[styles.count, { backgroundColor: p.accent }]}>
          <AppText variant="label" numeric style={{ color: p.onAccent, fontSize: 11, lineHeight: 14 }}>
            {count}
          </AppText>
        </View>
      ) : null}
    </PressableScale>
  );
}

/** Filtro aplicado, com um toque para remover. */
export function FilterTag({ label, onRemove }: { label: string; onRemove: () => void }) {
  const p = usePalette();
  return (
    <Animated.View entering={FadeIn.duration(160)}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remover filtro ${label}`}
        onPress={() => {
          haptics.tap();
          onRemove();
        }}
        style={({ pressed }) => [styles.tag, { backgroundColor: p.accentSoft, borderColor: p.accent, opacity: pressed ? 0.8 : 1 }]}>
        <AppText variant="label" numberOfLines={1} style={{ color: p.accent, maxWidth: 200 }}>
          {label}
        </AppText>
        <X size={14} color={p.accent} strokeWidth={2.4} />
      </Pressable>
    </Animated.View>
  );
}

// ─── Painel inferior ───────────────────────────────────────────────────────────────────────

/** Painel que sobe de baixo, para filtros e escolhas que não precisam de tela própria. */
export function Sheet({ visible, title, onClose, children, footer }: { visible: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const p = usePalette();
  const motion = useMotion();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.sheetRoot}>
        <Animated.View entering={motion ? FadeIn.duration(180) : undefined} style={StyleSheet.absoluteFill}>
          <Pressable accessibilityRole="button" accessibilityLabel="Fechar" style={[StyleSheet.absoluteFill, styles.backdrop]} onPress={onClose} />
        </Animated.View>
        <Animated.View
          entering={motion ? SlideInDown.springify().damping(22).stiffness(200) : undefined}
          style={[styles.sheet, { backgroundColor: p.background, paddingBottom: insets.bottom + space.md }]}>
          <View style={[styles.grabber, { backgroundColor: p.fillStrong }]} />
          <View style={styles.sheetHeader}>
            <AppText variant="title" accessibilityRole="header">
              {title}
            </AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={10} onPress={onClose} style={[styles.close, { backgroundColor: p.fill }]}>
              <X size={20} color={p.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.sheetBody}>{children}</ScrollView>
          {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Grupo de opções dentro do painel de filtros. */
export function SheetGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.sheetGroup}>
      <AppText variant="label" tone="muted">
        {title}
      </AppText>
      <View style={styles.wrap}>{children}</View>
    </View>
  );
}

// ─── Gestão e cadastros ────────────────────────────────────────────────────────────────────

export type Tool = { icon: LucideIcon; label: string; hint?: string; onPress: () => void };

/** Atalhos de gestão e cadastros em grade de duas colunas, em vez de uma lista longa. */
export function ToolGrid({ tools }: { tools: Tool[] }) {
  const p = usePalette();
  return (
    <View style={styles.grid}>
      {tools.map(({ icon: Icon, ...t }) => (
        <PressableScale
          key={t.label}
          accessibilityRole="button"
          accessibilityLabel={t.hint ? `${t.label}, ${t.hint}` : t.label}
          onPress={t.onPress}
          containerStyle={styles.toolCell}
          style={[styles.tool, { backgroundColor: p.surface, borderColor: p.border }]}>
          <View style={[styles.toolIcon, { backgroundColor: p.accentSoft }]}>
            <Icon size={19} color={p.accent} strokeWidth={2} />
          </View>
          <View style={styles.toolText}>
            <AppText variant="bodyStrong" numberOfLines={1} style={styles.toolLabel}>
              {t.label}
            </AppText>
            {t.hint ? (
              <AppText variant="caption" tone="muted" numberOfLines={1} style={styles.small}>
                {t.hint}
              </AppText>
            ) : null}
          </View>
        </PressableScale>
      ))}
    </View>
  );
}

/** Rodapé da seleção: total escolhido e as duas ações possíveis. */
export function SelectionBar({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <View style={styles.selection}>
      <AppText variant="caption" tone="muted" numeric accessibilityLiveRegion="polite">
        {summary}
      </AppText>
      <View style={styles.selectionActions}>{children}</View>
    </View>
  );
}

/** Bloco que entra deslizando quando a lista muda (filtros, abas). */
export function Reveal({ children, index = 0 }: { children: ReactNode; index?: number }) {
  const motion = useMotion();
  return (
    <Animated.View
      entering={motion ? FadeInDown.duration(220).delay(index * 40).withInitialValues({ transform: [{ translateY: 10 }] }) : undefined}
      style={styles.reveal}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  small: { fontSize: 12, lineHeight: 16 },
  badge: { alignItems: 'center', justifyContent: 'center' },
  // Carrossel
  carouselBox: { gap: space.md },
  kpi: { flex: 1, borderRadius: radius.xl + 4, padding: space.lg + 2, overflow: 'hidden', justifyContent: 'space-between' },
  blob: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)' },
  blobA: { width: 180, height: 180, top: -70, right: -50 },
  blobB: { width: 120, height: 120, bottom: -60, right: 60, backgroundColor: 'rgba(255,255,255,0.05)' },
  kpiTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  kpiChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.16)', flexShrink: 1 },
  eye: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)' },
  kpiValueRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  kpiMain: { gap: 2 },
  kpiValue: { fontSize: 32, lineHeight: 38, flexShrink: 1 },
  kpiAction: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: 10, paddingRight: 6, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.16)' },
  onDark: { color: WHITE },
  onDarkMuted: { color: 'rgba(255,255,255,0.78)' },
  dots: { gap: 6, alignSelf: 'center' },
  flows: { flexDirection: 'row', gap: space.md },
  flow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  flowIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
  bars: { gap: 2, alignSelf: 'flex-start' },
  barLabels: { flexDirection: 'row' },
  barLabel: { width: 30, fontSize: 10, lineHeight: 12, textAlign: 'center' },
  // Atalhos
  bleed: { marginHorizontal: -(space.lg + 4) },
  shortcuts: { paddingHorizontal: space.lg + 4, gap: space.sm },
  shortcut: { width: 76 },
  shortcutInner: { alignItems: 'center', gap: space.xs + 2 },
  shortcutCircle: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  // Abas
  tabs: { flexDirection: 'row', padding: 4, borderRadius: radius.lg, position: 'relative' },
  tabIndicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
  },
  tab: { flex: 1, minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  tabCount: { minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  // Situação
  tiles: { flexDirection: 'row', gap: space.sm },
  tile: { borderRadius: radius.lg, borderWidth: 1, padding: space.md - 2, gap: 3, minHeight: 112 },
  tileIcon: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: space.md, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth },
  count: { minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, paddingHorizontal: space.md, borderRadius: radius.pill, borderWidth: 1 },
  // Painel
  sheetRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { borderTopLeftRadius: radius.xl + 4, borderTopRightRadius: radius.xl + 4, maxHeight: '85%', width: '100%', maxWidth: 640, alignSelf: 'center' },
  grabber: { width: 40, height: 5, borderRadius: 3, alignSelf: 'center', marginTop: space.sm },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg + 4, paddingTop: space.md, paddingBottom: space.sm },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sheetBody: { paddingHorizontal: space.lg + 4, paddingVertical: space.md, gap: space.xl },
  sheetFooter: { flexDirection: 'row', gap: space.sm, paddingHorizontal: space.lg, paddingTop: space.md },
  sheetGroup: { gap: space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  // Grade
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.xs },
  toolCell: { width: '50%', padding: space.xs },
  tool: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: space.md, gap: space.sm + 2, minHeight: 96 },
  toolIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  toolText: { gap: 1 },
  toolLabel: { fontSize: 15, lineHeight: 20 },
  selection: { flex: 1, gap: space.sm },
  selectionActions: { flexDirection: 'row', gap: space.sm },
  reveal: { gap: space.sm + 2 },
});
