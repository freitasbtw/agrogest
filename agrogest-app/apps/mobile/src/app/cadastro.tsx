import { router } from 'expo-router';
import { useRef, useState } from 'react';
import type { TextInput } from 'react-native';

import { AuthLayout } from '@/components/auth';
import { Button } from '@/components/ui/controls';
import { Field, PasswordField, TextField } from '@/components/ui/form';
import { AppText } from '@/components/ui/text';
import { emailError, nameError, PASSWORD_MIN, passwordError } from '@/domain/account';
import { useApp } from '@/state/app-state';

type FieldName = 'name' | 'email' | 'password';

export default function CadastroScreen() {
  const app = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState<Record<FieldName, boolean>>({ name: false, email: false, password: false });
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  const errors = { name: nameError(name), email: emailError(email), password: passwordError(password) };
  const shown = (field: FieldName) => (touched[field] ? errors[field] : null);
  const touch = (field: FieldName) => setTouched((t) => ({ ...t, [field]: true }));

  const submit = async () => {
    setTouched({ name: true, email: true, password: true });
    if (errors.name || errors.email || errors.password) return;
    setBusy(true);
    setFormError(null);
    try {
      await app.signUp({ name, email });
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Não deu para criar a conta.');
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Criar conta"
      subtitle="Leva menos de um minuto."
      switchPrompt="Já tem conta?"
      switchLabel="Entrar"
      onSwitch={() => router.replace({ pathname: '/entrar', params: email ? { email } : {} })}>
      <Field label="Seu nome" error={shown('name')}>
        <TextField
          value={name}
          onChangeText={setName}
          onBlur={() => name && touch('name')}
          invalid={!!shown('name')}
          placeholder="Nome e sobrenome"
          autoComplete="name"
          textContentType="name"
          autoCapitalize="words"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
        />
      </Field>
      <Field label="E-mail" error={shown('email')}>
        <TextField
          ref={emailRef}
          value={email}
          onChangeText={setEmail}
          onBlur={() => email && touch('email')}
          invalid={!!shown('email')}
          placeholder="voce@exemplo.com"
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
      </Field>
      <Field label="Senha" error={shown('password')} hint={`Pelo menos ${PASSWORD_MIN} caracteres.`}>
        <PasswordField
          ref={passwordRef}
          value={password}
          onChangeText={setPassword}
          onBlur={() => password && touch('password')}
          invalid={!!shown('password')}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
      </Field>
      {formError ? (
        <AppText tone="danger" accessibilityLiveRegion="polite">
          {formError}
        </AppText>
      ) : null}
      <Button title={busy ? 'Criando…' : 'Criar conta'} size="lg" disabled={busy} onPress={submit} />
      <AppText variant="caption" tone="muted">
        Ao criar a conta, você concorda com os Termos de uso e a Política de privacidade.
      </AppText>
    </AuthLayout>
  );
}
