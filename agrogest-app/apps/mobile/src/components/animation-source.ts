import type { AnimationObject } from 'lottie-react-native';

import posters from '@/assets/animations/posters.json';
import type { Palette } from '@/theme';

// Metro inclui os arquivos locais; o JSON só é avaliado quando a cena é usada.
const SOURCES = {
  success: () => require('@/assets/animations/success.json'),
  pending: () => require('@/assets/animations/pending.json'),
  scan: () => require('@/assets/animations/scan.json'),
  farm: () => require('@/assets/animations/farm.json'),
  herd: () => require('@/assets/animations/herd.json'),
  sale: () => require('@/assets/animations/sale.json'),
  expense: () => require('@/assets/animations/expense.json'),
  weighing: () => require('@/assets/animations/weighing.json'),
  invoice: () => require('@/assets/animations/invoice.json'),
  loss: () => require('@/assets/animations/loss.json'),
  team: () => require('@/assets/animations/team.json'),
};

export type AnimationName = keyof typeof SOURCES;
export type IllustrationName = keyof typeof posters;

interface Shape {
  ty: string;
  nm?: string;
  c?: { a: number; k: number[] };
  it?: Shape[];
}

const STATUS_ROLES: Record<string, string> = {
  circle: 'accent', check: 'accent', glow: 'accent', arc: 'accent', dot: 'accent',
  track: 'faint', beam: 'accent', doc: 'text',
  line0: 'faint', line1: 'faint', line2: 'faint', line3: 'faint', line4: 'faint',
};

// Cache limitado a 11 cenas × 2 temas, compartilhado entre cabeçalhos e atalhos.
const animations = new Map<string, AnimationObject>();
const images = new Map<string, string>();
const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** O SVG gerado usa apenas ASCII; o loader de data URI no Android exige Base64. */
function encodeSvg(svg: string): string {
  let encoded = '';
  for (let i = 0; i < svg.length; i += 3) {
    const value = (svg.charCodeAt(i) << 16) | ((svg.charCodeAt(i + 1) || 0) << 8) | (svg.charCodeAt(i + 2) || 0);
    encoded += BASE64[(value >> 18) & 63] + BASE64[(value >> 12) & 63];
    encoded += i + 1 < svg.length ? BASE64[(value >> 6) & 63] : '=';
    encoded += i + 2 < svg.length ? BASE64[value & 63] : '=';
  }
  return encoded;
}

// Ilustrações são pequenos cenários: papel, pelagem e rostos preservam suas cores.
// Usar os tokens de superfície/texto aqui invertia o desenho no tema escuro.
const SCENE_COLORS = {
  light: {
    accent: '#0C502F', soft: '#EDF5F0', ink: '#315444', paper: '#FFFFFF',
    muted: '#8C8C94', highlight: '#FF6F1E', warm: '#FFE2CC', ground: '#D6E8DC',
  },
  dark: {
    accent: '#28704A', soft: '#DDE9DF', ink: '#315444', paper: '#F6F4EA',
    muted: '#7E8C83', highlight: '#ECA06B', warm: '#F1CCAA', ground: '#B3CDBB',
  },
};

function colors(name: AnimationName, p: Palette): Record<string, string> {
  return {
    ...SCENE_COLORS[p.scheme],
    ...(!isIllustration(name) ? { accent: p.accent } : {}),
    text: p.text, faint: p.textFaint,
  };
}

function rgba(hex: string): number[] {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255).concat(1);
}

function tint(shapes: Shape[], palette: Record<string, string>, inherited?: string): Shape[] {
  return shapes.map((shape) => {
    const role = shape.nm?.startsWith('color:') ? shape.nm.slice(6) : inherited;
    return {
      ...shape,
      ...(shape.c && role && palette[role] ? { c: { ...shape.c, k: rgba(palette[role]) } } : {}),
      ...(shape.it ? { it: tint(shape.it, palette, role) } : {}),
    };
  });
}

export function animationSource(name: AnimationName, p: Palette): AnimationObject {
  const key = `${name}:${p.scheme}`;
  const cached = animations.get(key);
  if (cached) return cached;
  const source: AnimationObject = SOURCES[name]();
  const palette = colors(name, p);
  const themed = {
    ...source,
    layers: source.layers.map((layer: { nm: string; shapes?: Shape[] }) => ({
      ...layer,
      ...(layer.shapes ? { shapes: tint(layer.shapes, palette, STATUS_ROLES[layer.nm]) } : {}),
    })),
  };
  animations.set(key, themed);
  return themed;
}

/** O mesmo quadro final em SVG, sem inicializar um motor de animação. */
export function animationPoster(name: AnimationName, p: Palette): string | undefined {
  if (!(name in posters)) return undefined;
  const key = `${name}:${p.scheme}`;
  const cached = images.get(key);
  if (cached) return cached;
  const palette = colors(name, p);
  const svg = posters[name as IllustrationName].replace(/\$(\w+)/g, (_, role: string) => palette[role]);
  const uri = `data:image/svg+xml;base64,${encodeSvg(svg)}`;
  images.set(key, uri);
  return uri;
}

export function isIllustration(name: AnimationName): boolean {
  return name in posters;
}
