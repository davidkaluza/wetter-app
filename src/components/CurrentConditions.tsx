import { useTranslation } from 'react-i18next';
import type { CurrentWeather } from '../services/open-meteo';
import { icon, labelKey } from '../lib/weather-codes';

interface Props {
  current: CurrentWeather;
  isNight: boolean;
  city: string;
}

export function CurrentConditions({ current, isNight }: Props) {
  const { t } = useTranslation();
  return (
    <section className="wx-card p-5" aria-label={t('forecast.now')}>
      <div className="flex items-start gap-4">
        <div
          className="text-7xl leading-none select-none"
          role="img"
          aria-hidden="true"
        >
          {icon(current.weather_code, isNight)}
        </div>
        <div className="flex-1">
          <div className="text-5xl font-semibold tabular-nums">
            {Math.round(current.temperature_2m)}°
          </div>
          <div className="wx-muted text-sm">
            {t('forecast.feelsLike', { temp: Math.round(current.apparent_temperature) })}
          </div>
          <div className="mt-2 text-base">{t(labelKey(current.weather_code))}</div>
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-2 mt-5 text-sm">
        <Metric label={t('forecast.wind')} value={`${Math.round(current.wind_speed_10m)} km/h`} />
        <Metric
          label={t('forecast.humidity')}
          value={`${Math.round(current.relative_humidity_2m)}%`}
        />
        <Metric
          label={t('forecast.feelsLike', { temp: '' }).replace(/[\s\d°]+$/, '')}
          value={`${Math.round(current.apparent_temperature)}°`}
        />
      </dl>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-start">
      <dt className="wx-muted text-xs uppercase tracking-wide">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
