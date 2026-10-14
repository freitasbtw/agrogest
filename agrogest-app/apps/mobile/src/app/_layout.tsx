import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';

import { ContextTransition } from '@/components/context-transition';
import { AnimatedSplash } from '@/components/splash';
import { migrate } from '@/db/schema';
import { AppStateProvider } from '@/state/app-state';
import { BrandPreferenceProvider } from '@/state/brand-preference';
import { ThemePreferenceProvider } from '@/state/theme-preference';
import { useIsDark, usePalette } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <ThemePreferenceProvider>
      <BrandPreferenceProvider>
        <AppShell />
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
  const markReady = () => setReady(true);
  const finishSplash = () => setSplashDone(true);

  return (
    <ThemeProvider value={theme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <SQLiteProvider databaseName="agrogest-prototipo.db" onInit={migrate}>
        <AppStateProvider onReady={markReady}>
          <Stack
            screenOptions={{
              headerTintColor: p.text,
              headerTitleStyle: { color: p.text, fontWeight: '600' },
              headerStyle: { backgroundColor: p.background },
              headerShadowVisible: false,
              headerBackButtonDisplayMode: 'minimal',
              contentStyle: { backgroundColor: p.background },
              animation: 'slide_from_right',
            }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="contexto" options={{ presentation: 'modal', title: 'Onde você está' }} />
            <Stack.Screen name="lote/[id]" options={{ title: '' }} />
            <Stack.Screen name="lancamento/[id]" options={{ title: '' }} />
            <Stack.Screen name="novo/pesagem" options={{ title: 'Pesagem' }} />
            <Stack.Screen name="novo/despesa" options={{ title: 'Despesa' }} />
            <Stack.Screen name="novo/mortalidade" options={{ title: 'Mortalidade' }} />
            <Stack.Screen name="novo/venda" options={{ title: 'Venda' }} />
            <Stack.Screen name="novo/nota-fiscal" options={{ title: 'Nota fiscal' }} />
          </Stack>
          <ContextTransition />
        </AppStateProvider>
      </SQLiteProvider>
      {splashDone ? null : <AnimatedSplash ready={ready} onDone={finishSplash} />}
    </ThemeProvider>
  );
}
