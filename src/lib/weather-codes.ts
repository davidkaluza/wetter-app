// WMO weather code mapping: emoji + condition family + theme tokens.
// Open-Meteo returns a sparse subset (0-3, 45, 48, 51-57, 61-67, 71-77, 80-82, 85-86, 95-99).

export type ConditionFamily =
  | 'clear'
  | 'cloudy'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'shower'
  | 'thunder';

export interface WeatherCodeMeta {
  family: ConditionFamily;
  dayIcon: string;
  nightIcon: string;
}

const M = (
  family: ConditionFamily,
  dayIcon: string,
  nightIcon: string,
): WeatherCodeMeta => ({ family, dayIcon, nightIcon });

const CODES: Record<number, WeatherCodeMeta> = {
  0: M('clear', '☀️', '🌙'),
  1: M('clear', '🌤️', '🌙'),
  2: M('cloudy', '⛅', '☁️'),
  3: M('overcast', '☁️', '☁️'),
  45: M('fog', '🌫️', '🌫️'),
  48: M('fog', '🌫️', '🌫️'),
  51: M('drizzle', '🌦️', '🌦️'),
  53: M('drizzle', '🌦️', '🌦️'),
  55: M('drizzle', '🌧️', '🌧️'),
  56: M('drizzle', '🌧️', '🌧️'),
  57: M('drizzle', '🌧️', '🌧️'),
  61: M('rain', '🌧️', '🌧️'),
  63: M('rain', '🌧️', '🌧️'),
  65: M('rain', '🌧️', '🌧️'),
  66: M('rain', '🌧️', '🌧️'),
  67: M('rain', '🌧️', '🌧️'),
  71: M('snow', '🌨️', '🌨️'),
  73: M('snow', '🌨️', '🌨️'),
  75: M('snow', '❄️', '❄️'),
  77: M('snow', '❄️', '❄️'),
  80: M('shower', '🌦️', '🌦️'),
  81: M('shower', '🌧️', '🌧️'),
  82: M('shower', '⛈️', '⛈️'),
  85: M('shower', '🌨️', '🌨️'),
  86: M('shower', '🌨️', '🌨️'),
  95: M('thunder', '⛈️', '⛈️'),
  96: M('thunder', '⛈️', '⛈️'),
  99: M('thunder', '⛈️', '⛈️'),
};

const FALLBACK: WeatherCodeMeta = M('overcast', '☁️', '☁️');

export function meta(code: number): WeatherCodeMeta {
  return CODES[code] ?? FALLBACK;
}

export function icon(code: number, isNight: boolean): string {
  const m = meta(code);
  return isNight ? m.nightIcon : m.dayIcon;
}

export function labelKey(code: number): string {
  // All documented codes have translations in wmo.{code}.
  // Fallback: nearest neighbour inside the same family.
  if (CODES[code]) return `wmo.${code}`;
  return 'wmo.3'; // overcast as a safe default
}

// Weather-adaptive theme tokens derived by family + day/night.
// Values are deliberately mid-saturation to keep WCAG AA contrast with the
// foreground tokens the ThemeEngine sets alongside.
export interface ThemeTokens {
  bgStart: string;
  bgEnd: string;
  fg: string;
  fgMuted: string;
  accent: string;
  card: string;
  cardBorder: string;
}

const LIGHT: Record<ConditionFamily, ThemeTokens> = {
  clear: {
    bgStart: '#7dc8f7',
    bgEnd: '#3a8fd1',
    fg: '#0b1324',
    fgMuted: '#1f2937',
    accent: '#0369a1',
    card: 'rgba(255,255,255,0.55)',
    cardBorder: 'rgba(255,255,255,0.7)',
  },
  cloudy: {
    bgStart: '#a7bed3',
    bgEnd: '#6c8aa6',
    fg: '#0f172a',
    fgMuted: '#1f2937',
    accent: '#0f4c81',
    card: 'rgba(255,255,255,0.55)',
    cardBorder: 'rgba(255,255,255,0.65)',
  },
  overcast: {
    bgStart: '#8fa0b3',
    bgEnd: '#54697e',
    fg: '#0b1220',
    fgMuted: '#1e293b',
    accent: '#334155',
    card: 'rgba(255,255,255,0.5)',
    cardBorder: 'rgba(255,255,255,0.6)',
  },
  fog: {
    bgStart: '#c9d1d8',
    bgEnd: '#8d99a4',
    fg: '#0b1324',
    fgMuted: '#334155',
    accent: '#475569',
    card: 'rgba(255,255,255,0.6)',
    cardBorder: 'rgba(255,255,255,0.75)',
  },
  drizzle: {
    bgStart: '#88a8bf',
    bgEnd: '#4a6b86',
    fg: '#0b1324',
    fgMuted: '#1f2937',
    accent: '#0e7490',
    card: 'rgba(255,255,255,0.55)',
    cardBorder: 'rgba(255,255,255,0.65)',
  },
  rain: {
    bgStart: '#5f7f9b',
    bgEnd: '#2f4a65',
    fg: '#f8fafc',
    fgMuted: '#cbd5e1',
    accent: '#38bdf8',
    card: 'rgba(15,23,42,0.4)',
    cardBorder: 'rgba(255,255,255,0.25)',
  },
  snow: {
    bgStart: '#e6ecf3',
    bgEnd: '#b5c3d3',
    fg: '#0b1324',
    fgMuted: '#334155',
    accent: '#0369a1',
    card: 'rgba(255,255,255,0.65)',
    cardBorder: 'rgba(255,255,255,0.8)',
  },
  shower: {
    bgStart: '#6a8aa4',
    bgEnd: '#3b5771',
    fg: '#f8fafc',
    fgMuted: '#e2e8f0',
    accent: '#38bdf8',
    card: 'rgba(15,23,42,0.4)',
    cardBorder: 'rgba(255,255,255,0.25)',
  },
  thunder: {
    bgStart: '#3a3e55',
    bgEnd: '#1c1f31',
    fg: '#f8fafc',
    fgMuted: '#cbd5e1',
    accent: '#fde68a',
    card: 'rgba(15,23,42,0.5)',
    cardBorder: 'rgba(255,255,255,0.25)',
  },
};

const DARK: Record<ConditionFamily, ThemeTokens> = {
  clear: {
    bgStart: '#0b1736',
    bgEnd: '#050a1b',
    fg: '#f8fafc',
    fgMuted: '#cbd5e1',
    accent: '#38bdf8',
    card: 'rgba(15,23,42,0.55)',
    cardBorder: 'rgba(148,163,184,0.3)',
  },
  cloudy: {
    bgStart: '#121a2f',
    bgEnd: '#0b1324',
    fg: '#f8fafc',
    fgMuted: '#cbd5e1',
    accent: '#7dd3fc',
    card: 'rgba(15,23,42,0.55)',
    cardBorder: 'rgba(148,163,184,0.3)',
  },
  overcast: {
    bgStart: '#13192a',
    bgEnd: '#0a0f1c',
    fg: '#e2e8f0',
    fgMuted: '#94a3b8',
    accent: '#94a3b8',
    card: 'rgba(15,23,42,0.6)',
    cardBorder: 'rgba(148,163,184,0.3)',
  },
  fog: {
    bgStart: '#1a2130',
    bgEnd: '#0d131e',
    fg: '#e2e8f0',
    fgMuted: '#94a3b8',
    accent: '#cbd5e1',
    card: 'rgba(15,23,42,0.55)',
    cardBorder: 'rgba(148,163,184,0.3)',
  },
  drizzle: {
    bgStart: '#0f1f33',
    bgEnd: '#06101f',
    fg: '#f8fafc',
    fgMuted: '#cbd5e1',
    accent: '#7dd3fc',
    card: 'rgba(15,23,42,0.55)',
    cardBorder: 'rgba(148,163,184,0.3)',
  },
  rain: {
    bgStart: '#0a2238',
    bgEnd: '#030c1b',
    fg: '#f8fafc',
    fgMuted: '#cbd5e1',
    accent: '#38bdf8',
    card: 'rgba(15,23,42,0.55)',
    cardBorder: 'rgba(148,163,184,0.3)',
  },
  snow: {
    bgStart: '#1b263b',
    bgEnd: '#0e1623',
    fg: '#f8fafc',
    fgMuted: '#cbd5e1',
    accent: '#bae6fd',
    card: 'rgba(15,23,42,0.55)',
    cardBorder: 'rgba(148,163,184,0.3)',
  },
  shower: {
    bgStart: '#0a1f34',
    bgEnd: '#030b1a',
    fg: '#f8fafc',
    fgMuted: '#cbd5e1',
    accent: '#38bdf8',
    card: 'rgba(15,23,42,0.55)',
    cardBorder: 'rgba(148,163,184,0.3)',
  },
  thunder: {
    bgStart: '#15152a',
    bgEnd: '#06060f',
    fg: '#f8fafc',
    fgMuted: '#e2e8f0',
    accent: '#fde68a',
    card: 'rgba(15,23,42,0.6)',
    cardBorder: 'rgba(148,163,184,0.3)',
  },
};

export function tokensFor(code: number, isNight: boolean, darkTheme: boolean): ThemeTokens {
  const family = meta(code).family;
  const palette = darkTheme || isNight ? DARK : LIGHT;
  return palette[family];
}
