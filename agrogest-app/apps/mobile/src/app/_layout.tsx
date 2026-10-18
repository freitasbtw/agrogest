import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';

import '../global.css';
import { ContextTransition } from '@/components/context-transition';
import { GluestackUIProvider } from '@/components/gluestack/gluestack-ui-provider';
import { AnimatedSplash } from '@/components/splash';
import { KeyboardEnvironment } from '@/components/ui/keyboard';
import { MotionEnvironmentProvider, useMotion } from '@/components/ui/motion';
import { migrate } from '@/db/schema';
import { AppStateProvider, useApp } from '@/state/app-state';
import { BrandPreferenceProvider } from '@/state/brand-preference';
import { ThemePreferenceProvider } from '@/state/theme-preference';
import { useIsDark, usePalette } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <ThemePreferenceProvider>
      <BrandPreferenceProvider>
        <MotionEnvironmentProvider>
          <KeyboardEnvironment>
            <AppShell />
          </KeyboardEnvironment>
        </MotionEnvironmentProvider>
      </BrandPreferenceProvider>
    </ThemePreferenceProvider>
  );
}

function AppShell() {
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

  return (
    <GluestackUIProvider mode={dark ? 'dark' : 'light'}>
      <ThemeProvider value={theme}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <SQLiteProvider databaseName="agrogest-prototipo.db" onInit={migrate}>
          <AppStateProvider onReady={markReady}>
            <RootStack />
            <ContextTransition />
          </AppStateProvider>
        </SQLiteProvider>
        {splashDone ? null : <AnimatedSplash ready={ready} onDone={finishSplash} />}
      </ThemeProvider>
    </GluestackUIProvider>
  );
}

/** Sem sessão, só as telas de entrada; com sessão, o app. A troca acontece sob a transição. */
function RootStack() {
  const { signedIn } = useApp();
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
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="boas-vindas" options={{ headerShown: false, animation: motion ? 'fade' : 'none' }} />
        <Stack.Screen name="entrar" options={{ title: '' }} />
        <Stack.Screen name="cadastro" options={{ title: '' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: motion ? 'fade' : 'none' }} />
        <Stack.Screen name="contexto" options={{ presentation: 'card', animation: motion ? 'fade' : 'none', animationDuration: 160, title: 'Onde você está' }} />
        <Stack.Screen name="fazendas" options={{ title: 'Fazendas' }} />
        <Stack.Screen name="fazenda/nova" options={{ presentation: 'modal', title: 'Fazenda' }} />
        <Stack.Screen name="pessoas/index" options={{ title: 'Pessoas' }} />
        <Stack.Screen name="pessoas/nova" options={{ presentation: 'modal', title: 'Convidar pessoa' }} />
        <Stack.Screen name="pessoas/convite/[id]" options={{ title: 'Convite' }} />
        <Stack.Screen name="preferencias" options={{ title: 'Preferências' }} />
        <Stack.Screen name="prototipo" options={{ title: 'Ferramentas do protótipo' }} />
        <Stack.Screen name="animacoes" options={{ title: 'Ilustrações do aplicativo' }} />
        <Stack.Screen name="historico" options={{ title: 'Histórico' }} />
        <Stack.Screen name="lote/novo" options={{ title: 'Novo lote' }} />
        <Stack.Screen name="lote/[id]" options={{ title: '' }} />
        <Stack.Screen name="lancamento/[id]" options={{ title: '' }} />
        <Stack.Screen name="novo/pesagem" options={{ title: 'Pesagem' }} />
        <Stack.Screen name="novo/despesa" options={{ title: 'Despesa' }} />
        <Stack.Screen name="novo/mortalidade" options={{ title: 'Mortalidade' }} />
        <Stack.Screen name="novo/venda" options={{ title: 'Venda' }} />
        <Stack.Screen name="novo/nota-fiscal" options={{ title: 'Nota fiscal' }} />
      </Stack.Protected>
    </Stack>
  );
}
