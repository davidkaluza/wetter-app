import { useTranslation } from 'react-i18next';
import type { DailyWeather } from '../services/open-meteo';
import { icon, labelKey } from '../lib/weather-codes';
import { formatWeekday } from '../lib/time';

interface Props {
  daily: DailyWeather;
}

export function DailyForecast({ daily }: Props) {
  const { t, i18n } = useTranslation();

  const mins = daily.temperature_2m_min;
  const maxs = daily.temperature_2m_max;
  const globalMin = Math.min(...mins);
  const globalMax = Math.max(...maxs);
  const range = Math.max(1, globalMax - globalMin);

  return (
    <section className="wx-card p-4" aria-label={t('forecast.daily')}>
      <h2 className="text-sm uppercase tracking-wide wx-muted mb-2">{t('forecast.daily')}</h2>
      <ol className="divide-y divide-current/10">
        {daily.time.map((day, i) => {
          const min = mins[i]!;
          const max = maxs[i]!;
          const pop = daily.precipitation_probability_max[i] ?? 0;
          const code = daily.weather_code[i]!;
          const left = ((min - globalMin) / range) * 100;
          const width = ((max - min) / range) * 100;
          const label =
            i === 0
              ? t('forecast.today')
              : i === 1
                ? t('forecast.tomorrow')
                : formatWeekday(day, i18n.language);
          return (
            <li key={day} className="flex items-center gap-3 py-2">
              <div className="w-14 text-sm">{label}</div>
              <div className="text-xl w-8 text-center" role="img" aria-hidden="true">
                {icon(code, false)}
              </div>
              <div className="sr-only">{t(labelKey(code))}</div>
              <div className="text-xs wx-muted w-10 tabular-nums text-right">
                {pop >= 20 ? `${Math.round(pop)}%` : ''}
              </div>
              <div className="flex-1 flex items-center gap-2">
                <span className="w-8 text-right wx-muted text-sm tabular-nums">
                  {Math.round(min)}°
                </span>
                <div
                  className="relative flex-1 h-2 rounded-full bg-current/10"
                  aria-hidden="true"
                >
                  <div
                    className="absolute h-2 rounded-full bg-current/40"
                    style={{ left: `${left}%`, width: `${width}%` }}
                  />
                </div>
                <span className="w-8 text-sm font-medium tabular-nums">{Math.round(max)}°</span>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
