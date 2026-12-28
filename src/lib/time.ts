/**
 * Format an ISO8601 timestamp as "HH:mm" in the user's locale.
 * Open-Meteo returns sunrise/sunset as `YYYY-MM-DDTHH:mm` strings in the
 * requested timezone (no trailing Z). We parse them as local wall-clock.
 */
export function formatHM(iso: string, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(d);
}

export function formatHour(iso: string, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--';
  return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(d);
}

export function formatWeekday(iso: string, locale: string, short = true): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(locale, { weekday: short ? 'short' : 'long' }).format(d);
}

export function formatRelative(from: number, now: number, locale: string): string {
  const diffMin = Math.round((now - from) / 60_000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  if (Math.abs(diffMin) < 1) return rtf.format(0, 'minute');
  if (Math.abs(diffMin) < 60) return rtf.format(-diffMin, 'minute');
  const diffHr = Math.round(diffMin / 60);
  if (Math.abs(diffHr) < 24) return rtf.format(-diffHr, 'hour');
  return rtf.format(-Math.round(diffHr / 24), 'day');
}

/**
 * Given `sunrise`/`sunset` ISO strings for a given day and a reference moment,
 * return true when the reference falls between sunset and sunrise (inclusive).
 */
export function isNightAt(at: Date, sunrise: string, sunset: string): boolean {
  const sr = new Date(sunrise).getTime();
  const ss = new Date(sunset).getTime();
  const t = at.getTime();
  if (Number.isNaN(sr) || Number.isNaN(ss)) return false;
  return t < sr || t >= ss;
}

/** Seconds of sunshine -> hours, rounded to one decimal. */
export function sunshineHours(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0.0 h';
  return `${(seconds / 3600).toFixed(1)} h`;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
