import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import '../global.css';
import { ContextTransition } from '@/components/context-transition';
import { DatabaseBoundary } from '@/components/database-boundary';
import { DueAlertsScheduler } from '@/components/due-alerts-scheduler';
import { GluestackUIProvider } from '@/components/gluestack/gluestack-ui-provider';
import { AnimatedSplash } from '@/components/splash';
import { KeyboardEnvironment } from '@/components/ui/keyboard';
import { MotionEnvironmentProvider, useMotion } from '@/components/ui/motion';
import { initializeDatabase } from '@/services/database-recovery';
import { cloudEnabled } from '@/services/supabase';
import { AppStateProvider, useApp } from '@/state/app-state';
import { AuthProvider, useAuth } from '@/state/auth-state';
import { BrandPreferenceProvider } from '@/state/brand-preference';
import { ThemePreferenceProvider } from '@/state/theme-preference';
import { useIsDark, usePalette } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemePreferenceProvider>
        <BrandPreferenceProvider>
          <MotionEnvironmentProvider>
            <KeyboardEnvironment>
              <AuthProvider><AppShell /></AuthProvider>
            </KeyboardEnvironment>
          </MotionEnvironmentProvider>
        </BrandPreferenceProvider>
      </ThemePreferenceProvider>
    </GestureHandlerRootView>
  );
}

function AppShell() {
  const auth = useAuth();
  const dark = useIsDark();
  const p = usePalette();
  const [ready, setReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const base = dark ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      primary: p.accent,
      background: p.background,
      card: p.background,
      text: p.text,
      border: p.border,
    },
  };
  const markReady = useCallback(() => setReady(true), []);
  const finishSplash = useCallback(() => setSplashDone(true), []);
  const showDatabaseError = useCallback(() => {
    setReady(true);
    setSplashDone(true);
    SplashScreen.hideAsync().catch(() => {});
  }, []);
  const retryDatabase = useCallback(() => {
    setReady(false);
    setSplashDone(false);
  }, []);

  if (!auth.ready) return <AnimatedSplash ready={false} onDone={finishSplash} />;
  const databaseName = cloudEnabled ? `agrogest-cloud-${auth.session?.user.id ?? 'signed-out'}.db` : 'agrogest-prototipo.db';

  return (
    <GluestackUIProvider mode={dark ? 'dark' : 'light'}>
      <ThemeProvider value={theme}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <DatabaseBoundary key={databaseName} onError={showDatabaseError} onRetry={retryDatabase}>
          <SQLiteProvider databaseName={databaseName} onInit={initializeDatabase}>
            <AppStateProvider onReady={markReady}>
              <RootStack />
              <ContextTransition />
              <DueAlertsScheduler />
            </AppStateProvider>
          </SQLiteProvider>
        </DatabaseBoundary>
        {splashDone ? null : <AnimatedSplash ready={ready} onDone={finishSplash} />}
      </ThemeProvider>
    </GluestackUIProvider>
  );
}

/** Sem sessão, só as telas de entrada; com sessão, o app. A troca acontece sob a transição. */
function RootStack() {
  const { signedIn } = useApp();
  const { recovering } = useAuth();
  const p = usePalette();
  const motion = useMotion();
  return (
    <Stack
      screenOptions={{
        headerTintColor: p.text,
        headerTitleStyle: { color: p.text, fontWeight: '600' },
        headerStyle: { backgroundColor: p.background },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: p.background },
        animation: motion ? 'fade_from_bottom' : 'none',
        animationDuration: 200,
      }}>
      <Stack.Protected guard={!signedIn && !recovering}>
        <Stack.Screen name="boas-vindas" options={{ headerShown: false, animation: motion ? 'fade' : 'none' }} />
        <Stack.Screen name="entrar" options={{ title: '' }} />
        <Stack.Screen name="cadastro" options={{ title: '' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !recovering}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: motion ? 'fade' : 'none' }} />
        <Stack.Screen name="contexto" options={{ presentation: 'card', animation: motion ? 'fade' : 'none', animationDuration: 160, title: 'Onde você está' }} />
        <Stack.Screen name="fazendas" options={{ title: 'Fazendas' }} />
        <Stack.Screen name="fazenda/nova" options={{ presentation: 'modal', title: 'Fazenda' }} />
        <Stack.Screen name="fazenda/mapa/[id]" options={{ title: 'Mapa da fazenda' }} />
        <Stack.Screen name="pastos/index" options={{ title: 'Pastos' }} />
        <Stack.Screen name="pastos/[id]" options={{ title: '' }} />
        <Stack.Screen name="pastos/editar" options={{ presentation: 'modal', title: 'Pasto' }} />
        <Stack.Screen name="pastos/relatorio" options={{ title: 'Relatório de pastos' }} />
        <Stack.Screen name="pessoas/index" options={{ title: 'Pessoas' }} />
        <Stack.Screen name="pessoas/nova" options={{ presentation: 'modal', title: 'Convidar pessoa' }} />
        <Stack.Screen name="pessoas/convite/[id]" options={{ title: 'Convite' }} />
        <Stack.Screen name="pessoas/editar/[id]" options={{ title: 'Editar pessoa' }} />
        <Stack.Screen name="preferencias" options={{ title: 'Preferências' }} />
        <Stack.Screen name="prototipo" options={{ title: 'Ferramentas do protótipo' }} />
        <Stack.Screen name="animacoes" options={{ title: 'Ilustrações do aplicativo' }} />
        <Stack.Screen name="notificacoes" options={{ title: 'Notificações' }} />
        <Stack.Screen name="atividade" options={{ title: 'Atividade' }} />
        <Stack.Screen name="historico" options={{ title: 'Histórico' }} />
        <Stack.Screen name="sincronizacao" options={{ title: 'Sincronização' }} />
        <Stack.Screen name="lote/novo" options={{ title: 'Novo lote' }} />
        <Stack.Screen name="lote/[id]" options={{ title: '' }} />
        <Stack.Screen name="lote/transferir/[id]" options={{ title: 'Transferir lote' }} />
        <Stack.Screen name="lote/editar/[id]" options={{ title: 'Editar lote' }} />
        <Stack.Screen name="lote/pagamento/[id]" options={{ title: 'Pagamento da compra' }} />
        <Stack.Screen name="lancamento/[id]" options={{ title: '' }} />
        <Stack.Screen name="novo/pesagem" options={{ title: 'Pesagem' }} />
        <Stack.Screen name="novo/manejo" options={{ title: 'Mudança de pasto' }} />
        <Stack.Screen name="novo/despesa" options={{ title: 'Despesa' }} />
        <Stack.Screen name="novo/mortalidade" options={{ title: 'Mortalidade' }} />
        <Stack.Screen name="novo/venda" options={{ title: 'Venda' }} />
        <Stack.Screen name="novo/nota-fiscal" options={{ title: 'Nota fiscal' }} />
        <Stack.Screen name="novo/consumo" options={{ title: 'Consumo de insumo' }} />
        <Stack.Screen name="novo/ajuste-estoque" options={{ title: 'Ajuste de estoque' }} />
        <Stack.Screen name="novo/transferencia-estoque" options={{ title: 'Transferir estoque' }} />
        <Stack.Screen name="novo/receita" options={{ title: 'Receita' }} />
        <Stack.Screen name="financeiro/index" options={{ title: 'Financeiro' }} />
        <Stack.Screen name="financeiro/parcela/[id]" options={{ title: 'Parcela' }} />
        <Stack.Screen name="financeiro/baixa" options={{ presentation: 'modal', title: 'Registrar baixa' }} />
        <Stack.Screen name="financeiro/contas" options={{ title: 'Contas e saldos' }} />
        <Stack.Screen name="financeiro/conta/[id]" options={{ title: 'Extrato' }} />
        <Stack.Screen name="financeiro/conta/editar" options={{ presentation: 'modal', title: 'Conta' }} />
        <Stack.Screen name="financeiro/categorias" options={{ title: 'Plano de contas' }} />
        <Stack.Screen name="financeiro/contatos" options={{ title: 'Fornecedores e clientes' }} />
        <Stack.Screen name="financeiro/contato" options={{ presentation: 'modal', title: 'Contato' }} />
        <Stack.Screen name="financeiro/movimentar" options={{ presentation: 'modal', title: 'Movimentar' }} />
        <Stack.Screen name="financeiro/movimento/[id]" options={{ title: 'Movimentação' }} />
        <Stack.Screen name="financeiro/renegociar" options={{ presentation: 'modal', title: 'Renegociar' }} />
        <Stack.Screen name="financeiro/socios" options={{ title: 'Sócios' }} />
        <Stack.Screen name="financeiro/financiamentos" options={{ title: 'Financiamentos' }} />
        <Stack.Screen name="financeiro/financiamento/novo" options={{ presentation: 'modal', title: 'Novo financiamento' }} />
        <Stack.Screen name="financeiro/financiamento/[id]" options={{ title: 'Financiamento' }} />
        <Stack.Screen name="financeiro/recorrencias" options={{ title: 'Despesas recorrentes' }} />
        <Stack.Screen name="financeiro/recorrencia" options={{ presentation: 'modal', title: 'Despesa recorrente' }} />
        <Stack.Screen name="financeiro/fluxo" options={{ title: 'Fluxo de caixa' }} />
        <Stack.Screen name="financeiro/relatorios" options={{ title: 'Relatórios' }} />
        <Stack.Screen name="financeiro/orcamento" options={{ title: 'Orçamento' }} />
        <Stack.Screen name="financeiro/conciliacao" options={{ title: 'Conciliação bancária' }} />
        <Stack.Screen name="financeiro/importar" options={{ title: 'Importar planilha' }} />
        <Stack.Screen name="estoque/index" options={{ title: 'Estoque de insumos' }} />
        <Stack.Screen name="estoque/[id]" options={{ title: '' }} />
        <Stack.Screen name="estoque/insumo" options={{ presentation: 'modal', title: 'Insumo' }} />
      </Stack.Protected>
      <Stack.Screen name="auth/callback" options={{ title: 'Confirmar acesso' }} />
      <Stack.Screen name="recuperar-senha" options={{ title: 'Recuperar senha' }} />
    </Stack>
  );
}
