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

// Gray-forward palettes: a darker gray at the top (header + iOS status bar)
// fading into a lighter gray at the bottom. Never pure black, no bright top.
// Each family nudges the grays a few points to signal the condition.
const LIGHT: Record<ConditionFamily, ThemeTokens> = {
  clear: {
    bgStart: '#40444a',
    bgEnd: '#52575d',
    fg: '#f4f4f5',
    fgMuted: '#e4e4e7',
    accent: '#e4e4e7',
    card: 'rgba(255,255,255,0.08)',
    cardBorder: 'rgba(255,255,255,0.14)',
  },
  cloudy: {
    bgStart: '#3a3d42',
    bgEnd: '#4b4e54',
    fg: '#f4f4f5',
    fgMuted: '#e4e4e7',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.08)',
    cardBorder: 'rgba(255,255,255,0.14)',
  },
  overcast: {
    bgStart: '#34373b',
    bgEnd: '#4c4f54',
    fg: '#f4f4f5',
    fgMuted: '#e4e4e7',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.07)',
    cardBorder: 'rgba(255,255,255,0.12)',
  },
  fog: {
    bgStart: '#4a4d53',
    bgEnd: '#585b62',
    fg: '#f4f4f5',
    fgMuted: '#e4e4e7',
    accent: '#e4e4e7',
    card: 'rgba(255,255,255,0.08)',
    cardBorder: 'rgba(255,255,255,0.14)',
  },
  drizzle: {
    bgStart: '#32353a',
    bgEnd: '#494d53',
    fg: '#f4f4f5',
    fgMuted: '#e4e4e7',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.07)',
    cardBorder: 'rgba(255,255,255,0.12)',
  },
  rain: {
    bgStart: '#2c2f33',
    bgEnd: '#43464b',
    fg: '#f4f4f5',
    fgMuted: '#e4e4e7',
    accent: '#e4e4e7',
    card: 'rgba(255,255,255,0.07)',
    cardBorder: 'rgba(255,255,255,0.12)',
  },
  snow: {
    bgStart: '#53565c',
    bgEnd: '#5a5d63',
    fg: '#f4f4f5',
    fgMuted: '#e4e4e7',
    accent: '#f4f4f5',
    card: 'rgba(255,255,255,0.1)',
    cardBorder: 'rgba(255,255,255,0.16)',
  },
  shower: {
    bgStart: '#2e3135',
    bgEnd: '#45484d',
    fg: '#f4f4f5',
    fgMuted: '#e4e4e7',
    accent: '#e4e4e7',
    card: 'rgba(255,255,255,0.07)',
    cardBorder: 'rgba(255,255,255,0.12)',
  },
  thunder: {
    bgStart: '#25272a',
    bgEnd: '#3a3d42',
    fg: '#f4f4f5',
    fgMuted: '#e4e4e7',
    accent: '#fde68a',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.12)',
  },
};

const DARK: Record<ConditionFamily, ThemeTokens> = {
  clear: {
    bgStart: '#2a2c30',
    bgEnd: '#44474d',
    fg: '#f4f4f5',
    fgMuted: '#c8c8ce',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  cloudy: {
    bgStart: '#282a2e',
    bgEnd: '#414449',
    fg: '#f4f4f5',
    fgMuted: '#c8c8ce',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  overcast: {
    bgStart: '#26282b',
    bgEnd: '#3e4146',
    fg: '#f4f4f5',
    fgMuted: '#c8c8ce',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.05)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  fog: {
    bgStart: '#2c2e32',
    bgEnd: '#46494f',
    fg: '#f4f4f5',
    fgMuted: '#c8c8ce',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  drizzle: {
    bgStart: '#25272a',
    bgEnd: '#3c3f44',
    fg: '#f4f4f5',
    fgMuted: '#c8c8ce',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  rain: {
    bgStart: '#232528',
    bgEnd: '#3a3d42',
    fg: '#f4f4f5',
    fgMuted: '#c8c8ce',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  snow: {
    bgStart: '#2e3034',
    bgEnd: '#484b51',
    fg: '#f4f4f5',
    fgMuted: '#d4d4d8',
    accent: '#f4f4f5',
    card: 'rgba(255,255,255,0.07)',
    cardBorder: 'rgba(255,255,255,0.12)',
  },
  shower: {
    bgStart: '#242629',
    bgEnd: '#3b3e43',
    fg: '#f4f4f5',
    fgMuted: '#c8c8ce',
    accent: '#d4d4d8',
    card: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(255,255,255,0.1)',
  },
  thunder: {
    bgStart: '#1f2023',
    bgEnd: '#35373c',
    fg: '#f4f4f5',
    fgMuted: '#c8c8ce',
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
