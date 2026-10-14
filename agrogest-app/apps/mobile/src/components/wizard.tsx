import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { Entry, EntryKind } from '@/domain/types';
import { useApp } from '@/state/app-state';
import { space, usePalette } from '@/theme';

import { AppLottie } from './animation';
import { STATUS_META } from './status';
import { Button } from './ui/controls';
import { haptics, useMotion } from './ui/motion';
import { AppText, IconTile } from './ui/text';

export function StepHeader({ steps, current }: { steps: string[]; current: number }) {
  const p = usePalette();
  const progress = useSharedValue((current + 1) / steps.length);
  useEffect(() => {
    progress.set(withTiming((current + 1) / steps.length, { duration: 320 }));
  }, [current, steps.length, progress]);
  const barStyle = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));

  return (
    <View style={styles.stepHeader}>
      <View style={[styles.track, { backgroundColor: p.fill }]}>
        <Animated.View style={[styles.bar, { backgroundColor: p.accent }, barStyle]} />
      </View>
      <AppText variant="caption" tone="faint">
        {current + 1} de {steps.length}
      </AppText>
      <AppText variant="title" accessibilityRole="header">
        {steps[current]}
      </AppText>
    </View>
  );
}

/** Rascunho e envio ficam separados; offline, "enviar" vira fila. */
export function SubmitButtons({
  disabled,
  draftDisabled = disabled,
  busy,
  onSave,
}: {
  disabled: boolean;
  /** Rascunho pode ter regras mais leves que o envio. */
  draftDisabled?: boolean;
  busy: boolean;
  onSave: (submit: boolean) => void;
}) {
  const app = useApp();
  return (
    <>
      <Button title="Rascunho" variant="secondary" disabled={draftDisabled || busy} onPress={() => onSave(false)} />
      <Button
        title={app.online ? 'Enviar' : 'Enviar ao conectar'}
        icon={app.online ? 'arrow-up' : 'cloud-upload-outline'}
        disabled={disabled || busy}
        onPress={() => onSave(true)}
        style={styles.grow}
      />
    </>
  );
}

export function WizardNav({
  step,
  last,
  canNext,
  onStep,
  busy,
  onSave,
}: {
  step: number;
  last: number;
  canNext: boolean;
  onStep: (step: number) => void;
  busy: boolean;
  onSave: (submit: boolean) => void;
}) {
  if (step === last) return <SubmitButtons disabled={!canNext} busy={busy} onSave={onSave} />;
  return (
    <>
      {step > 0 ? <Button title="Voltar" variant="secondary" onPress={() => onStep(step - 1)} /> : null}
      <Button title="Continuar" disabled={!canNext} onPress={() => onStep(step + 1)} style={styles.grow} />
    </>
  );
}

export function editHref(entry: Pick<Entry, 'id' | 'kind'>): Href {
  const params = { id: entry.id };
  const routes: Record<EntryKind, Href> = {
    pesagem: { pathname: '/novo/pesagem', params },
    despesa: { pathname: '/novo/despesa', params },
    mortalidade: { pathname: '/novo/mortalidade', params },
    venda: { pathname: '/novo/venda', params },
    nota_fiscal: { pathname: '/novo/nota-fiscal', params },
  };
  return routes[entry.kind];
}

const DONE_TITLE: Partial<Record<Entry['status'], string>> = {
  rascunho: 'Rascunho salvo',
  aguardando_envio: 'Salvo no aparelho',
  aguardando_aprovacao: 'Enviado',
  conflito: 'Precisa de revisão',
};

/** Confirmação depois de salvar: salvo ≠ enviado ≠ aprovado. */
export function DoneState({
  entry,
  againLabel,
  onAgain,
  message,
}: {
  entry: Entry;
  againLabel: string;
  onAgain: () => void;
  message?: string;
}) {
  const app = useApp();
  const motion = useMotion();
  const meta = STATUS_META[entry.status];
  const approvers = app.approversFor(entry);
  const waiting = entry.status === 'aguardando_envio' || entry.status === 'aguardando_aprovacao';

  useEffect(() => {
    if (entry.status === 'conflito') haptics.warning();
    else haptics.success();
  }, [entry.status]);

  const enter = (delay: number) => (motion ? FadeInDown.duration(380).delay(delay) : undefined);

  return (
    <View style={styles.done}>
      {entry.status === 'conflito' ? (
        <IconTile name="alert-outline" tone="conflict" size={88} />
      ) : (
        <AppLottie name={entry.status === 'aguardando_aprovacao' ? 'success' : 'pending'} loop={entry.status !== 'aguardando_aprovacao'} size={148} />
      )}
      <Animated.View entering={enter(250)} style={styles.doneText}>
        <AppText variant="title" style={styles.center} accessibilityRole="header">
          {DONE_TITLE[entry.status] ?? meta.label}
        </AppText>
        <AppText tone="muted" style={styles.center}>
          {message ?? (entry.status === 'conflito' && entry.conflictReason ? entry.conflictReason : meta.help)}
        </AppText>
        {waiting ? (
          <AppText variant="caption" tone="faint" style={styles.center}>
            {approvers.length > 0
              ? `Pode aprovar: ${approvers.map((u) => u.name.split(' ')[0]).join(', ')}`
              : 'Ninguém além de você pode aprovar agora. Fica pendente.'}
          </AppText>
        ) : null}
      </Animated.View>
      <Animated.View entering={enter(380)} style={styles.actions}>
        <Button title="Concluir" onPress={() => router.back()} />
        <View style={styles.row}>
          <Button
            title="Ver lançamento"
            variant="secondary"
            onPress={() => router.replace({ pathname: '/lancamento/[id]', params: { id: entry.id } })}
          />
          <Button title={againLabel} variant="secondary" onPress={onAgain} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flexGrow: 2 },
  stepHeader: { gap: space.xs },
  track: { height: 3, borderRadius: 2, overflow: 'hidden', marginBottom: space.md },
  bar: { height: 3, borderRadius: 2 },
  done: { alignItems: 'center', gap: space.lg, paddingTop: space.xxl },
  doneText: { alignItems: 'center', gap: space.sm, paddingHorizontal: space.md },
  center: { textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: space.sm, marginTop: space.lg },
  row: { flexDirection: 'row', gap: space.sm },
});
