import { createClient } from '@supabase/supabase-js';

import { authStorage } from './auth-storage';
import type { Database } from './database.types';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const cloudEnabled = Boolean(url && key);

const boundedFetch: typeof fetch = async (input, init) => {
  const controller = new AbortController();
  const abort = () => controller.abort();
  init?.signal?.addEventListener('abort', abort, { once: true });
  if (init?.signal?.aborted) controller.abort();
  const timer = setTimeout(abort, 15000);
  try { return await fetch(input, { ...init, signal: controller.signal }); }
  finally { clearTimeout(timer); init?.signal?.removeEventListener('abort', abort); }
};

// Only the publishable key belongs in the mobile bundle. Privileged credentials
// are never used by this application, including for RPCs and invitations.
export const supabase = cloudEnabled ? createClient<Database>(url!, key!, {
  global: { fetch: boundedFetch },
  auth: {
    storage: authStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
    // auth-js 2.118 coordinates refreshes internally; the legacy process lock
    // can hold startup behind another auth operation and is deprecated.
  },
}) : null;

export function requireSupabase() {
  if (!supabase) throw new Error('A conexão com o AgroGest ainda não foi configurada.');
  return supabase;
}

/** Bind every data request to the account that owns its SQLite database. */
export async function cloudToken(expectedUserId: string) {
  const { data, error } = await requireSupabase().auth.getSession();
  if (error || !data.session || data.session.user.id !== expectedUserId) {
    throw new Error('A conta mudou. Os registros pendentes foram preservados para a conta de origem.');
  }
  return data.session.access_token;
}

export function authError(error: { message: string; code?: string }) {
  const messages: Record<string, string> = {
    invalid_credentials: 'E-mail ou senha incorretos.',
    email_not_confirmed: 'Confirme seu e-mail antes de entrar.',
    user_already_exists: 'Já existe uma conta com este e-mail. Use Entrar.',
    weak_password: 'Escolha uma senha com pelo menos 8 caracteres.',
    over_email_send_rate_limit: 'Aguarde alguns minutos antes de pedir outro e-mail.',
    over_request_rate_limit: 'Muitas tentativas. Aguarde um pouco e tente novamente.',
  };
  return new Error(messages[error.code ?? ''] ?? 'Não foi possível concluir. Confira sua conexão e tente novamente.');
}
