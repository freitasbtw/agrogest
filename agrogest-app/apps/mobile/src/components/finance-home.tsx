import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptics, PressableScale } from '@/components/ui/motion';
import { AppText, Icon, IconTile, type IconName } from '@/components/ui/text';
import { formatCents, formatCentsShort, plural } from '@/domain/format';
import { radius, soft, space, toneColor, usePalette, type Tone } from '@/theme';

/**
 * Saldo de hoje em destaque, como nos apps de banco: é o número que o sócio procura primeiro.
 * Abaixo, o que entra e o que sai nos próximos 30 dias (vencidas incluídas).
 */
export function BalanceHero({
  balance,
  accounts,
  cardDebt,
  payable30,
  receivable30,
}: {
  balance: number;
  accounts: number;
  cardDebt: number;
  payable30: number;
  receivable30: number;
}) {
  const p = usePalette();
  const [hidden, setHidden] = useState(false);
  const fg = p.onAccent;
  const money = (cents: number) => (hidden ? 'R$ •••••' : formatCents(cents));
  return (
    <View style={[styles.hero, { backgroundColor: p.accent }]}>
      <View style={styles.heroTop}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Saldo em contas, ${hidden ? 'oculto' : formatCents(balance)}. Ver contas e saldos`}
          style={styles.flex}
          onPress={() => {
            haptics.tap();
            router.push('/financeiro/contas');
          }}>
          <AppText variant="label" style={[styles.heroLabel, { color: fg }]}>
            {accounts > 0 ? `Saldo em ${plural(accounts, 'conta', 'contas')}` : 'Saldo em contas'}
          </AppText>
          <View style={styles.heroAmountRow}>
            <AppText variant="largeTitle" numeric numberOfLines={1} adjustsFontSizeToFit style={{ color: fg, flexShrink: 1 }}>
              {accounts > 0 ? money(balance) : 'Nenhuma conta'}
            </AppText>
            <Icon name="chevron-right" size={24} color={fg} />
          </View>
          {accounts === 0 ? (
            <AppText variant="caption" style={[styles.heroLabel, { color: fg }]}>
              Cadastre o banco ou o caixa para acompanhar o saldo.
            </AppText>
          ) : cardDebt > 0 ? (
            <AppText variant="caption" numeric style={[styles.heroLabel, { color: fg }]}>
              {`Faturas de cartão: ${money(cardDebt)}`}
            </AppText>
          ) : null}
        </Pressable>
        {accounts > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar valores' : 'Esconder valores'}
            hitSlop={10}
            onPress={() => {
              haptics.tap();
              setHidden(!hidden);
            }}
            style={[styles.eye, { backgroundColor: `${fg}26` }]}>
            <Icon name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color={fg} />
          </Pressable>
        ) : null}
      </View>
      <View style={[styles.heroSplit, { borderTopColor: `${fg}33` }]}>
        <HeroFigure icon="arrow-up-right" label="A pagar · 30 dias" value={money(payable30)} color={fg} />
        <View style={[styles.heroDivider, { backgroundColor: `${fg}33` }]} />
        <HeroFigure icon="arrow-bottom-left" label="A receber · 30 dias" value={money(receivable30)} color={fg} />
      </View>
    </View>
  );
}

function HeroFigure({ icon, label, value, color }: { icon: IconName; label: string; value: string; color: string }) {
  return (
    <View style={styles.heroFigure}>
      <View style={styles.inline}>
        <Icon name={icon} size={14} color={color} />
        <AppText variant="caption" numberOfLines={1} style={[styles.heroLabel, { color }]}>
          {label}
        </AppText>
      </View>
      <AppText variant="bodyStrong" numeric numberOfLines={1} adjustsFontSizeToFit style={{ color }}>
        {value}
      </AppText>
    </View>
  );
}

export type QuickAction = { icon: IconName; label: string; onPress: () => void };

/** Atalhos do dia a dia em círculos, logo abaixo do saldo. */
export function QuickActions({ actions }: { actions: QuickAction[] }) {
  const p = usePalette();
  return (
    <View style={styles.actions}>
      {actions.map((a) => (
        <PressableScale key={a.label} accessibilityRole="button" accessibilityLabel={a.label} onPress={a.onPress} containerStyle={styles.action} style={styles.actionInner}>
          <View style={[styles.actionCircle, { backgroundColor: p.fill }]}>
            <Icon name={a.icon} size={24} color={p.text} />
          </View>
          <AppText variant="label" numberOfLines={2} style={styles.actionLabel}>
            {a.label}
          </AppText>
        </PressableScale>
      ))}
    </View>
  );
}

/**
 * Situação das contas em três blocos que também filtram a lista (como a área de cobrança dos
 * bancos digitais: atrasadas, a vencer, todas). Tocar no bloco já escolhido volta para todas.
 */
export function StatusTiles({ tiles }: { tiles: { key: string; label: string; cents: number; count: number; tone: Tone; selected: boolean; onPress: () => void }[] }) {
  const p = usePalette();
  return (
    <View style={styles.tiles}>
      {tiles.map((t) => {
        const color = t.tone === 'neutral' ? p.text : toneColor(p, t.tone);
        const active = t.count > 0;
        return (
          <Pressable
            key={t.key}
            accessibilityRole="button"
            accessibilityState={{ selected: t.selected }}
            accessibilityLabel={`${t.label}: ${plural(t.count, 'parcela', 'parcelas')}, ${formatCents(t.cents)}`}
            onPress={() => {
              haptics.tap();
              t.onPress();
            }}
            style={({ pressed }) => [
              styles.tile,
              {
                backgroundColor: t.selected ? (t.tone === 'neutral' ? p.accentSoft : soft(color)) : p.fill,
                borderColor: t.selected ? (t.tone === 'neutral' ? p.accent : color) : 'transparent',
                opacity: pressed ? 0.85 : 1,
              },
            ]}>
            <View style={styles.inline}>
              {t.tone !== 'neutral' ? <View style={[styles.dot, { backgroundColor: active ? color : p.textFaint }]} /> : null}
              <AppText variant="label" tone="muted" numberOfLines={1} style={styles.flex}>
                {t.label}
              </AppText>
            </View>
            <AppText variant="bodyStrong" numeric numberOfLines={1} style={{ color: active ? color : p.textMuted }}>
              {t.cents === 0 ? 'R$ 0' : `R$ ${formatCentsShort(t.cents)}`}
            </AppText>
            <AppText variant="caption" tone="faint" numberOfLines={1}>
              {plural(t.count, 'parcela', 'parcelas')}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Botão pequeno em pílula para a barra acima da lista (Filtrar, Selecionar). */
export function PillButton({ icon, label, onPress, active, count }: { icon: IconName; label: string; onPress: () => void; active?: boolean; count?: number }) {
  const p = usePalette();
  const fg = active ? p.accent : p.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count ? `${label}, ${count} ativos` : label}
      hitSlop={6}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.pill, { backgroundColor: active ? p.accentSoft : p.fill, opacity: pressed ? 0.8 : 1 }]}>
      <Icon name={icon} size={16} color={fg} />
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
    </Pressable>
  );
}

/** Filtro aplicado, com um toque para remover. */
export function FilterTag({ label, onRemove }: { label: string; onRemove: () => void }) {
  const p = usePalette();
  return (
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
      <Icon name="close" size={14} color={p.accent} />
    </Pressable>
  );
}

/** Painel que sobe de baixo, para filtros e escolhas que não precisam de tela própria. */
export function Sheet({
  visible,
  title,
  onClose,
  children,
  footer,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.sheetRoot}>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar" style={[StyleSheet.absoluteFill, styles.backdrop]} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: p.background, paddingBottom: insets.bottom + space.md }]}>
          <View style={[styles.grabber, { backgroundColor: p.fillStrong }]} />
          <View style={styles.sheetHeader}>
            <AppText variant="title" accessibilityRole="header">
              {title}
            </AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={10} onPress={onClose} style={[styles.close, { backgroundColor: p.fill }]}>
              <Icon name="close" size={20} color={p.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.sheetBody}>{children}</ScrollView>
          {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
        </View>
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

export type Tool = { icon: IconName; label: string; hint?: string; onPress: () => void };

/** Atalhos de gestão e cadastros em grade de duas colunas, em vez de uma lista longa. */
export function ToolGrid({ tools }: { tools: Tool[] }) {
  const p = usePalette();
  return (
    <View style={styles.grid}>
      {tools.map((t) => (
        <PressableScale
          key={t.label}
          accessibilityRole="button"
          accessibilityLabel={t.hint ? `${t.label}, ${t.hint}` : t.label}
          onPress={t.onPress}
          containerStyle={styles.toolCell}
          style={[styles.tool, { backgroundColor: p.surface, borderColor: p.border }]}>
          <IconTile name={t.icon} size={34} />
          <View style={styles.toolText}>
            <AppText variant="bodyStrong" numberOfLines={1} style={styles.toolLabel}>
              {t.label}
            </AppText>
            {t.hint ? (
              <AppText variant="caption" tone="muted" numberOfLines={1} style={styles.toolHint}>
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

const styles = StyleSheet.create({
  flex: { flex: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  hero: { borderRadius: radius.xl + 4, padding: space.lg + 4, gap: space.lg },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  heroLabel: { opacity: 0.85 },
  heroAmountRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: 2 },
  eye: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  heroSplit: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.md, gap: space.md },
  heroDivider: { width: StyleSheet.hairlineWidth },
  heroFigure: { flex: 1, gap: 2 },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  action: { flex: 1 },
  actionInner: { alignItems: 'center', gap: space.xs + 2, paddingHorizontal: 2 },
  actionCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { textAlign: 'center' },
  tiles: { flexDirection: 'row', gap: space.sm },
  tile: { flex: 1, borderRadius: radius.lg, borderWidth: 1.5, paddingHorizontal: space.md, paddingVertical: space.md - 2, gap: 2, minHeight: 84 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: space.md, borderRadius: radius.pill },
  count: { minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, paddingHorizontal: space.md, borderRadius: radius.pill, borderWidth: 1 },
  sheetRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: radius.xl + 4, borderTopRightRadius: radius.xl + 4, maxHeight: '85%', width: '100%', maxWidth: 640, alignSelf: 'center' },
  grabber: { width: 40, height: 5, borderRadius: 3, alignSelf: 'center', marginTop: space.sm },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg + 4, paddingTop: space.md, paddingBottom: space.sm },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sheetBody: { paddingHorizontal: space.lg + 4, paddingVertical: space.md, gap: space.xl },
  sheetFooter: { flexDirection: 'row', gap: space.sm, paddingHorizontal: space.lg, paddingTop: space.md },
  sheetGroup: { gap: space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.xs },
  toolCell: { width: '50%', padding: space.xs },
  tool: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: space.md, gap: space.sm + 2, minHeight: 96 },
  toolText: { gap: 1 },
  toolLabel: { fontSize: 15, lineHeight: 20 },
  toolHint: { fontSize: 13, lineHeight: 17 },
  selection: { flex: 1, gap: space.sm },
  selectionActions: { flexDirection: 'row', gap: space.sm },
});
