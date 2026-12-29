import { useTranslation } from 'react-i18next';
import type { HourlyWeather, DailyWeather } from '../services/open-meteo';
import { icon } from '../lib/weather-codes';
import { formatHour, isNightAt } from '../lib/time';

interface Props {
  hourly: HourlyWeather;
  now: Date;
  daily: DailyWeather;
}

export function HourlyStrip({ hourly, now, daily }: Props) {
  const { t, i18n } = useTranslation();

  // Find the starting index: first hour >= current time.
  const nowMs = now.getTime();
  let startIdx = hourly.time.findIndex((iso) => new Date(iso).getTime() >= nowMs);
  if (startIdx < 0) startIdx = 0;
  const endIdx = Math.min(startIdx + 24, hourly.time.length);

  // Pick the right sunrise/sunset per hour to flip the icon night/day.
  const sunriseByDay = new Map<string, string>();
  const sunsetByDay = new Map<string, string>();
  daily.time.forEach((day, i) => {
    const sr = daily.sunrise[i];
    const ss = daily.sunset[i];
    if (sr) sunriseByDay.set(day, sr);
    if (ss) sunsetByDay.set(day, ss);
  });

  return (
    <section className="wx-card p-4" aria-label={t('forecast.hourly')}>
      <h2 className="text-sm uppercase tracking-wide wx-muted mb-2">{t('forecast.hourly')}</h2>
      <div className="overflow-x-auto no-scrollbar -mx-4 px-4">
        <ol className="flex gap-3 min-w-max">
          {Array.from({ length: endIdx - startIdx }).map((_, k) => {
            const i = startIdx + k;
            const iso = hourly.time[i]!;
            const date = new Date(iso);
            const dayKey = iso.slice(0, 10);
            const sr = sunriseByDay.get(dayKey) ?? daily.sunrise[0]!;
            const ss = sunsetByDay.get(dayKey) ?? daily.sunset[0]!;
            const night = isNightAt(date, sr, ss);
            const temp = hourly.temperature_2m[i]!;
            const code = hourly.weather_code[i]!;
            const pop = hourly.precipitation_probability[i] ?? 0;
            const mm = hourly.precipitation[i] ?? 0;
            const showPop = pop >= 20;
            const showMm = mm >= 0.1;
            return (
              <li
                key={iso}
                className="flex flex-col items-center min-w-[3.25rem]"
                aria-label={`${formatHour(iso, i18n.language)} ${Math.round(temp)}°`}
              >
                <span className="text-xs wx-muted">
                  {k === 0 ? t('forecast.now') : formatHour(iso, i18n.language)}
                </span>
                <span className="text-2xl my-0.5" role="img" aria-hidden="true">
                  {icon(code, night)}
                </span>
                <span className="text-sm font-medium tabular-nums">{Math.round(temp)}°</span>
                {(showPop || showMm) && (
                  <span className="text-[10px] wx-accent tabular-nums">
                    {showPop && `${Math.round(pop)}%`}
                    {showPop && showMm && ' · '}
                    {showMm && `${mm.toFixed(1)}mm`}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
