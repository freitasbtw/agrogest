import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, type TextInput } from 'react-native';

import { AuthLayout } from '@/components/auth';
import { Button, Note } from '@/components/ui/controls';
import { Field, PasswordField, TextField } from '@/components/ui/form';
import { haptics } from '@/components/ui/motion';
import { AppText } from '@/components/ui/text';
import { emailError } from '@/domain/account';
import { useApp } from '@/state/app-state';
import { usePalette } from '@/theme';

export default function EntrarScreen() {
  const app = useApp();
  const p = usePalette();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  const [forgot, setForgot] = useState(false);
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<TextInput>(null);

  const errors = { email: emailError(email), password: password ? null : 'Informe a senha.' };
  const shown = (field: 'email' | 'password') => (touched[field] ? errors[field] : null);

  const submit = async () => {
    setTouched({ email: true, password: true });
    if (errors.email || errors.password) return;
    setBusy(true);
    try {
      await app.signIn({ email });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Entrar"
      subtitle="Use o e-mail da sua conta."
      switchPrompt="Ainda não tem conta?"
      switchLabel="Criar conta"
      onSwitch={() => router.replace('/cadastro')}>
      <Field label="E-mail" error={shown('email')}>
        <TextField
          value={email}
          onChangeText={setEmail}
          onBlur={() => email && setTouched((t) => ({ ...t, email: true }))}
          invalid={!!shown('email')}
          placeholder="voce@exemplo.com"
          keyboardType="email-address"
          autoComplete="email"
          textContentType="username"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
      </Field>
      <Field
        label="Senha"
        error={shown('password')}
        right={
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => {
              haptics.tap();
              setForgot((v) => !v);
            }}>
            <AppText variant="label" style={{ color: p.accent }}>
              Esqueci a senha
            </AppText>
          </Pressable>
        }>
        <PasswordField
          ref={passwordRef}
          value={password}
          onChangeText={setPassword}
          invalid={!!shown('password')}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
      </Field>
      {forgot ? (
        <Note boxed icon="email-fast-outline" title="Recuperar senha">
          {email && !errors.email
            ? `Quando o login estiver ativo, enviaremos um link para ${email.trim()}.`
            : 'Quando o login estiver ativo, enviaremos um link para o seu e-mail.'}
        </Note>
      ) : null}
      <Button title={busy ? 'Entrando…' : 'Entrar'} size="lg" disabled={busy} onPress={submit} />
      <AppText variant="caption" tone="muted" style={styles.center}>
        Protótipo: qualquer e-mail e senha entram, e a conta fica só neste aparelho.
      </AppText>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
});
