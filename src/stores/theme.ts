import { useEffect, useState } from 'react';
import { tokensFor } from '../lib/weather-codes';

function applyTokens(code: number, isNight: boolean, darkTheme: boolean): void {
  const t = tokensFor(code, isNight, darkTheme);
  const root = document.documentElement.style;
  root.setProperty('--color-wx-bg-start', t.bgStart);
  root.setProperty('--color-wx-bg-end', t.bgEnd);
  root.setProperty('--color-wx-fg', t.fg);
  root.setProperty('--color-wx-fg-muted', t.fgMuted);
  root.setProperty('--color-wx-accent', t.accent);
  root.setProperty('--color-wx-card', t.card);
  root.setProperty('--color-wx-card-border', t.cardBorder);

  const metas = document.querySelectorAll('meta[name="theme-color"]');
  metas.forEach((m) => m.setAttribute('content', darkTheme || isNight ? t.bgEnd : t.bgStart));
}

/** Install the engine on mount: track system theme and expose setters. */
export function useThemeEngine(): void {
  const [darkTheme, setDarkTheme] = useState(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches,
  );

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setDarkTheme(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    // Default theme — until weather comes in.
    applyTokens(1, false, darkTheme);
  }, [darkTheme]);
}

/** Apply weather-derived tokens whenever the current observation changes. */
export function useAdaptiveTheme(
  weatherCode: number | undefined,
  isNight: boolean,
): void {
  useEffect(() => {
    if (weatherCode === undefined) return;
    const darkTheme = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTokens(weatherCode, isNight, darkTheme);
  }, [weatherCode, isNight]);
}
