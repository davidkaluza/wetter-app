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

// Gray-forward palettes: start === end (no visible gradient, no bright top).
// Each family nudges the gray a few points to signal the condition without
// turning the background into a colored wash.
const LIGHT: Record<ConditionFamily, ThemeTokens> = {
  clear: {
    bgStart: '#52575d',
    bgEnd: '#52575d',
    fg: '#f4f4f5',
    fgMuted: '#d4d4d8',
    accent: '#e4e4e7',
    card: 'rgba(255,255,255,0.08)',
    cardBorder: 'rgba(255,255,255,0.14)',
  },
  cloudy: {
    bgStart: '#4b4e54',
    bgEnd: '#4b4e54',
    fg: '#f4f4f5',
    fgMuted: '#d4d4d8',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.08)',
    cardBorder: 'rgba(255,255,255,0.14)',
  },
  overcast: {
    bgStart: '#424549',
    bgEnd: '#424549',
    fg: '#f4f4f5',
    fgMuted: '#d4d4d8',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.07)',
    cardBorder: 'rgba(255,255,255,0.12)',
  },
  fog: {
    bgStart: '#60636a',
    bgEnd: '#60636a',
    fg: '#f4f4f5',
    fgMuted: '#e4e4e7',
    accent: '#e4e4e7',
    card: 'rgba(255,255,255,0.08)',
    cardBorder: 'rgba(255,255,255,0.14)',
  },
  drizzle: {
    bgStart: '#3f4348',
    bgEnd: '#3f4348',
    fg: '#f4f4f5',
    fgMuted: '#d4d4d8',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.07)',
    cardBorder: 'rgba(255,255,255,0.12)',
  },
  rain: {
    bgStart: '#36393d',
    bgEnd: '#36393d',
    fg: '#f4f4f5',
    fgMuted: '#d4d4d8',
    accent: '#e4e4e7',
    card: 'rgba(255,255,255,0.07)',
    cardBorder: 'rgba(255,255,255,0.12)',
  },
  snow: {
    bgStart: '#6a6d73',
    bgEnd: '#6a6d73',
    fg: '#f4f4f5',
    fgMuted: '#e4e4e7',
    accent: '#f4f4f5',
    card: 'rgba(255,255,255,0.1)',
    cardBorder: 'rgba(255,255,255,0.16)',
  },
  shower: {
    bgStart: '#393c40',
    bgEnd: '#393c40',
    fg: '#f4f4f5',
    fgMuted: '#d4d4d8',
    accent: '#e4e4e7',
    card: 'rgba(255,255,255,0.07)',
    cardBorder: 'rgba(255,255,255,0.12)',
  },
  thunder: {
    bgStart: '#2c2e32',
    bgEnd: '#2c2e32',
    fg: '#f4f4f5',
    fgMuted: '#d4d4d8',
    accent: '#fde68a',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.12)',
  },
};

const DARK: Record<ConditionFamily, ThemeTokens> = {
  clear: {
    bgStart: '#1b1c1f',
    bgEnd: '#1b1c1f',
    fg: '#f4f4f5',
    fgMuted: '#a1a1aa',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  cloudy: {
    bgStart: '#17181b',
    bgEnd: '#17181b',
    fg: '#f4f4f5',
    fgMuted: '#a1a1aa',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  overcast: {
    bgStart: '#141518',
    bgEnd: '#141518',
    fg: '#f4f4f5',
    fgMuted: '#a1a1aa',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.05)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  fog: {
    bgStart: '#1e1f22',
    bgEnd: '#1e1f22',
    fg: '#f4f4f5',
    fgMuted: '#a1a1aa',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  drizzle: {
    bgStart: '#131416',
    bgEnd: '#131416',
    fg: '#f4f4f5',
    fgMuted: '#a1a1aa',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  rain: {
    bgStart: '#101113',
    bgEnd: '#101113',
    fg: '#f4f4f5',
    fgMuted: '#a1a1aa',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  snow: {
    bgStart: '#202125',
    bgEnd: '#202125',
    fg: '#f4f4f5',
    fgMuted: '#d4d4d8',
    accent: '#f4f4f5',
    card: 'rgba(255,255,255,0.07)',
    cardBorder: 'rgba(255,255,255,0.12)',
  },
  shower: {
    bgStart: '#121315',
    bgEnd: '#121315',
    fg: '#f4f4f5',
    fgMuted: '#a1a1aa',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  thunder: {
    bgStart: '#0b0b0d',
    bgEnd: '#0b0b0d',
    fg: '#f4f4f5',
    fgMuted: '#a1a1aa',
    accent: '#fde68a',
    card: 'rgba(255,255,255,0.05)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
};

export function tokensFor(code: number, isNight: boolean, darkTheme: boolean): ThemeTokens {
  const family = meta(code).family;
  const palette = darkTheme || isNight ? DARK : LIGHT;
  return palette[family];
}
