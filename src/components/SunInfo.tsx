import { useTranslation } from 'react-i18next';
import type { DailyWeather } from '../services/open-meteo';
import { formatHM, sunshineHours } from '../lib/time';

interface Props {
  daily: DailyWeather;
}

export function SunInfo({ daily }: Props) {
  const { t, i18n } = useTranslation();
  const sunrise = daily.sunrise[0];
  const sunset = daily.sunset[0];
  const sunshine = daily.sunshine_duration[0] ?? 0;
  const uvMax = daily.uv_index_max[0];

  if (!sunrise || !sunset) return null;

  return (
    <section className="wx-card p-4 grid grid-cols-3 gap-3" aria-label={t('forecast.sunrise')}>
      <SunItem label={t('forecast.sunrise')} value={formatHM(sunrise, i18n.language)} icon="🌅" />
      <SunItem label={t('forecast.sunset')} value={formatHM(sunset, i18n.language)} icon="🌇" />
      <SunItem label={t('forecast.sunshine')} value={sunshineHours(sunshine)} icon="☀️" />
      {typeof uvMax === 'number' && !Number.isNaN(uvMax) && (
        <SunItem
          label={t('forecast.uv')}
          value={uvMax.toFixed(1)}
          icon="🧴"
          colspan
        />
      )}
    </section>
  );
}

function SunItem({
  label,
  value,
  icon,
  colspan,
}: {
  label: string;
  value: string;
  icon: string;
  colspan?: boolean;
}) {
  return (
    <div
      className={
        'flex flex-col items-center text-center ' + (colspan ? 'col-span-3' : '')
      }
    >
      <span className="text-2xl" role="img" aria-hidden="true">
        {icon}
      </span>
      <span className="wx-muted text-xs uppercase tracking-wide mt-1">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  );
}
