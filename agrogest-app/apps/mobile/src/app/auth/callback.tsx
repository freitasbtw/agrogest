import { router } from 'expo-router';
import { useEffect } from 'react';

import { Button } from '@/components/ui/controls';
import { Screen } from '@/components/ui/layout';
import { AppText } from '@/components/ui/text';
import { useAuth } from '@/state/auth-state';

export default function AuthCallbackScreen() {
  const auth = useAuth();
  useEffect(() => {
    if (auth.recovering) router.replace('/recuperar-senha');
    else if (auth.session) router.replace('/');
  }, [auth.recovering, auth.session]);
  return (
    <Screen>
      <AppText variant="heading">{auth.error ? 'Não foi possível confirmar' : 'Confirmando seu acesso…'}</AppText>
      {auth.error ? <AppText tone="danger">{auth.error}</AppText> : <AppText>Se o e-mail já foi confirmado, volte e entre com sua senha.</AppText>}
      <Button title="Voltar para entrar" variant="secondary" onPress={() => router.replace('/entrar')} />
    </Screen>
  );
}
