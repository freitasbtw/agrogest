import { useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { addDays, formatDate, parseBRDate, todayISO } from '@/domain/dates';
import { formatCents } from '@/domain/format';
import { radius, space, usePalette } from '@/theme';

import { Chip } from './controls';
import { AppText } from './text';

export function Field({
  label,
  hint,
  error,
  children,
  right,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: ReactNode;
  right?: ReactNode;
}) {
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <AppText variant="label" tone="muted">
          {label}
        </AppText>
        {right}
      </View>
      {children}
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" tone="faint">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export function TextField({ suffix, style, onFocus, onBlur, ...props }: TextInputProps & { suffix?: string }) {
  const p = usePalette();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.inputBox, { backgroundColor: p.fill, borderColor: focused ? p.accent : 'transparent' }]}>
      <TextInput
        placeholderTextColor={p.textFaint}
        selectionColor={p.accent}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, { color: p.text }, props.multiline && styles.multiline, style]}
      />
      {suffix ? (
        <AppText tone="muted" style={styles.suffix}>
          {suffix}
        </AppText>
      ) : null}
    </View>
  );
}

/** Valor em reais digitado como centavos ("12345" → R$ 123,45). */
export function MoneyField({
  cents,
  onChange,
  accessibilityLabel,
}: {
  cents: number;
  onChange: (cents: number) => void;
  accessibilityLabel?: string;
}) {
  return (
    <TextField
      accessibilityLabel={accessibilityLabel}
      value={cents > 0 ? formatCents(cents) : ''}
      placeholder="R$ 0,00"
      keyboardType="number-pad"
      onChangeText={(text) => {
        const digits = text.replace(/\D/g, '').slice(0, 12);
        onChange(digits ? Number(digits) : 0);
      }}
    />
  );
}

function maskDate(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function DateField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  hint?: string;
}) {
  const [text, setText] = useState(formatDate(value));
  const today = todayISO();
  const yesterday = addDays(today, -1);
  const invalid = text.length === 10 && parseBRDate(text) === null;

  const set = (iso: string) => {
    setText(formatDate(iso));
    onChange(iso);
  };

  return (
    <Field label={label} hint={hint} error={invalid ? 'Data inválida.' : null}>
      <View style={styles.dateRow}>
        <View style={styles.flex}>
          <TextField
            accessibilityLabel={label}
            value={text}
            placeholder="dd/mm/aaaa"
            keyboardType="number-pad"
            maxLength={10}
            onChangeText={(t) => {
              const masked = maskDate(t);
              setText(masked);
              const iso = parseBRDate(masked);
              if (iso) onChange(iso);
            }}
          />
        </View>
        <Chip label="Hoje" selected={value === today && !invalid} onPress={() => set(today)} />
        <Chip label="Ontem" selected={value === yesterday && !invalid} onPress={() => set(yesterday)} />
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  field: { gap: space.sm },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
    minHeight: 50,
  },
  input: { flex: 1, fontSize: 16, paddingHorizontal: space.md + 2, paddingVertical: space.md, minWidth: 0 },
  multiline: { minHeight: 84, textAlignVertical: 'top' },
  suffix: { paddingRight: space.md + 2 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
