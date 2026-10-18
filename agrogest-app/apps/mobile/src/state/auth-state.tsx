import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { supabase } from '@/services/supabase';

interface AuthState {
  ready: boolean;
  session: Session | null;
  recovering: boolean;
  finishRecovery: () => void;
  error: string | null;
}

const AuthContext = createContext<AuthState | null>(null);
export const authRedirect = () => Linking.createURL('/auth/callback');

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth precisa estar dentro de AuthProvider');
  return value;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!supabase);
  const [session, setSession] = useState<Session | null>(null);
  const [recovering, setRecovering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    const { data: listener } = client.auth.onAuthStateChange((event, next) => {
      if (!active) return;
      setSession(next);
      setReady(true);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      if (event === 'SIGNED_OUT') setRecovering(false);
    });
    void client.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError('Não foi possível recuperar sua sessão. Entre novamente.');
      setSession(data.session);
      setReady(true);
    }).catch(() => {
      if (active) { setError('Não foi possível recuperar sua sessão. Tente entrar novamente.'); setReady(true); }
    });

    // PKCE callbacks are consumed once. Never accept arbitrary tokens from a URL.
    let lastCode = '';
    const handleURL = async (url: string) => {
      const parsed = Linking.parse(url);
      if (!parsed.path?.endsWith('auth/callback') && parsed.hostname !== 'auth') return;
      const code = typeof parsed.queryParams?.code === 'string' ? parsed.queryParams.code : null;
      if (!code || code === lastCode) return;
      lastCode = code;
      const { error: callbackError } = await client.auth.exchangeCodeForSession(code);
      if (active && callbackError) setError('Este link expirou ou foi aberto em outro aparelho. Solicite um novo link.');
    };
    void Linking.getInitialURL().then((url) => { if (url) void handleURL(url); }).catch(() => {});
    const links = Linking.addEventListener('url', ({ url }) => { void handleURL(url); });
    if (AppState.currentState === 'active') client.auth.startAutoRefresh();
    const lifecycle = AppState.addEventListener('change', (state) => {
      if (state === 'active') client.auth.startAutoRefresh();
      else client.auth.stopAutoRefresh();
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
      links.remove();
      lifecycle.remove();
      client.auth.stopAutoRefresh();
    };
  }, []);

  return <AuthContext.Provider value={{ ready, session, recovering, finishRecovery: () => setRecovering(false), error }}>{children}</AuthContext.Provider>;
}
