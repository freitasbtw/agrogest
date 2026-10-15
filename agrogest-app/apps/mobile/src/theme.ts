import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

/**
 * Base neutra (branco no claro, carvão no escuro). As cores da marca
 * (verde #0C502F / #00BF63 e laranja #FF6F1E) entram só como realce.
 * Textos secundários com contraste alto (uso ao sol): muted ≥ 6:1; faint só para o que é acessório.
 */
const light = {
  scheme: 'light' as 'light' | 'dark',
  background: '#FFFFFF',
  surface: '#FFFFFF',
  fill: '#F4F4F5',
  fillStrong: '#E9E9EC',
  border: '#ECECEF',
  text: '#0A0A0B',
  textMuted: '#5E5E66',
  textFaint: '#8C8C94',
  accent: '#0C502F',
  onAccent: '#FFFFFF',
  accentSoft: '#EDF5F0',
  highlight: '#FF6F1E',
  inverse: '#0A0A0B',
  onInverse: '#FFFFFF',
  success: '#15803D',
  warning: '#B45309',
  info: '#2563EB',
  danger: '#DC2626',
  conflict: '#A21CAF',
  disabledBackground: '#E9E9EC',
  disabledText: '#66666F',
};

export type Palette = typeof light;

const dark: Palette = {
  scheme: 'dark',
  background: '#101512',
  surface: '#19211C',
  fill: '#232D26',
  fillStrong: '#323E35',
  border: '#344138',
  text: '#F1F4F0',
  textMuted: '#B3BEB5',
  textFaint: '#8F9E93',
  accent: '#61D28C',
  onAccent: '#102B1A',
  accentSoft: '#203C2B',
  highlight: '#FF7A2E',
  inverse: '#F4F4F5',
  onInverse: '#0A0A0B',
  success: '#4ADE80',
  warning: '#FBBF24',
  info: '#60A5FA',
  danger: '#F87171',
  conflict: '#E879F9',
  disabledBackground: '#303B33',
  disabledText: '#A6B3A9',
};

export const palettes = { light, dark };

export type ThemePreference = 'system' | 'light' | 'dark';

/** Esquema efetivo escolhido pelo usuário; null = seguir o sistema. */
export const ColorSchemeContext = createContext<'light' | 'dark' | null>(null);

export function useIsDark(): boolean {
  const chosen = useContext(ColorSchemeContext);
  const system = useColorScheme();
  return (chosen ?? system) === 'dark';
}

export function usePalette(): Palette {
  return useIsDark() ? dark : light;
}

export type Tone = 'neutral' | 'accent' | 'highlight' | 'success' | 'warning' | 'info' | 'danger' | 'conflict';

export function toneColor(p: Palette, tone: Tone): string {
  switch (tone) {
    case 'accent':
      return p.accent;
    case 'highlight':
      return p.highlight;
    case 'success':
      return p.success;
    case 'warning':
      return p.warning;
    case 'info':
      return p.info;
    case 'danger':
      return p.danger;
    case 'conflict':
      return p.conflict;
    default:
      return p.textMuted;
  }
}

/** Fundo bem suave a partir de uma cor (10% de opacidade). */
export function soft(color: string): string {
  return `${color}1A`;
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;
