import { useTranslation } from 'react-i18next';
import type {
  CurrentWeather,
  HourlyWeather,
} from '../services/open-meteo';
import { icon, labelKey } from '../lib/weather-codes';
import {
  formatHM,
  formatVisibility,
  pressureTrend,
  sunshineHours,
  trendArrow,
} from '../lib/time';

interface Props {
  current: CurrentWeather;
  hourly: HourlyWeather;
  isNight: boolean;
  city: string;
  sunrise?: string;
  sunset?: string;
  sunshineSeconds?: number;
  uvMax?: number;
}

/** Find the hourly index whose timestamp matches (or just precedes) the current observation. */
function currentHourIndex(current: CurrentWeather, hourly: HourlyWeather): number {
  const now = new Date(current.time).getTime();
  let best = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < hourly.time.length; i++) {
    const t = new Date(hourly.time[i]!).getTime();
    const d = Math.abs(t - now);
    if (d < bestDiff) {
      bestDiff = d;
      best = i;
    }
  }
  return best;
}

export function CurrentConditions({
  current,
  hourly,
  isNight,
  sunrise,
  sunset,
  sunshineSeconds,
  uvMax,
}: Props) {
  const { t, i18n } = useTranslation();
  const i = currentHourIndex(current, hourly);

  const dewPoint = hourly.dew_point_2m[i];
  const visibility = hourly.visibility[i];
  const snowDepth = hourly.snow_depth[i];
  const freezingLevel = hourly.freezing_level_height[i];
  const cape = hourly.cape[i];

  const pastIdx = Math.max(0, i - 3);
  const trend = pressureTrend(current.pressure_msl, hourly.pressure_msl[pastIdx] ?? current.pressure_msl);

  const lowVisibility = typeof visibility === 'number' && visibility < 5000;
  // Open-Meteo reports snow depth in metres; show from 1 cm.
  const hasSnow = typeof snowDepth === 'number' && snowDepth >= 0.01;
  const showFreezing =
    typeof freezingLevel === 'number' && freezingLevel > 0 && freezingLevel < 2500;
  const thunderRisk = typeof cape === 'number' && cape > 500;

  return (
    <section className="wx-card p-5" aria-label={t('forecast.now')}>
      <SunStrip
        sunrise={sunrise}
        sunset={sunset}
        sunshineSeconds={sunshineSeconds}
        uvMax={uvMax}
        locale={i18n.language}
        labels={{
          sunrise: t('forecast.sunrise'),
          sunset: t('forecast.sunset'),
          sunshine: t('forecast.sunshine'),
          uv: t('forecast.uv'),
        }}
      />

      <div className="flex items-start gap-4 mt-3">
        <div className="text-7xl leading-none select-none" role="img" aria-hidden="true">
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

      <dl className="grid grid-cols-3 gap-x-3 gap-y-3 mt-5 text-sm">
        <Metric
          label={t('forecast.wind')}
          value={`${Math.round(current.wind_speed_10m)} km/h`}
        />
        <Metric
          label={t('forecast.gusts')}
          value={`${Math.round(current.wind_gusts_10m)} km/h`}
        />
        <Metric
          label={t('forecast.pressure')}
          value={`${Math.round(current.pressure_msl)} hPa`}
          suffix={trendArrow(trend)}
        />
        <Metric
          label={t('forecast.humidity')}
          value={`${Math.round(current.relative_humidity_2m)}%`}
        />
        <Metric
          label={t('forecast.dewPoint')}
          value={typeof dewPoint === 'number' ? `${Math.round(dewPoint)}°` : '—'}
        />
        <Metric
          label={t('forecast.cloudCover')}
          value={`${Math.round(current.cloud_cover)}%`}
        />
      </dl>

      {(lowVisibility || hasSnow || showFreezing || thunderRisk) && (
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {lowVisibility && (
            <Pill
              label={`${t('forecast.visibility')} ${formatVisibility(visibility!, i18n.language)}`}
            />
          )}
          {hasSnow && (
            <Pill
              label={`${t('forecast.snowDepth')} ${Math.round(snowDepth! * 100)} cm`}
            />
          )}
          {showFreezing && (
            <Pill
              label={`${t('forecast.freezingLevel')} ${Math.round(freezingLevel!)} m`}
            />
          )}
          {thunderRisk && (
            <Pill label={`⚡ ${t('forecast.thunder')}`} />
          )}
        </div>
      )}
    </section>
  );
}

interface SunStripProps {
  sunrise?: string;
  sunset?: string;
  sunshineSeconds?: number;
  uvMax?: number;
  locale: string;
  labels: { sunrise: string; sunset: string; sunshine: string; uv: string };
}

function SunStrip({
  sunrise,
  sunset,
  sunshineSeconds,
  uvMax,
  locale,
  labels,
}: SunStripProps) {
  if (
    !sunrise &&
    !sunset &&
    sunshineSeconds === undefined &&
    uvMax === undefined
  ) {
    return null;
  }
  return (
    <div className="flex items-center justify-between gap-3 text-sm wx-muted border-b border-current/10 pb-3">
      {sunrise && (
        <SunItem
          icon={<SunriseIcon />}
          value={formatHM(sunrise, locale)}
          label={labels.sunrise}
        />
      )}
      {sunset && (
        <SunItem
          icon={<SunsetIcon />}
          value={formatHM(sunset, locale)}
          label={labels.sunset}
        />
      )}
      {typeof sunshineSeconds === 'number' && Number.isFinite(sunshineSeconds) && (
        <SunItem
          icon={<SunshineIcon />}
          value={sunshineHours(sunshineSeconds)}
          label={labels.sunshine}
        />
      )}
      {typeof uvMax === 'number' && !Number.isNaN(uvMax) && (
        <SunItem
          icon={<UVIcon />}
          value={uvMax.toFixed(1)}
          label={`${labels.uv} ${uvMax.toFixed(1)}`}
          prefix={labels.uv}
        />
      )}
    </div>
  );
}

function SunItem({
  icon,
  value,
  label,
  prefix,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  prefix?: string;
}) {
  return (
    <div className="flex items-center gap-1.5 tabular-nums" aria-label={label}>
      <span aria-hidden="true" className="opacity-80">
        {icon}
      </span>
      {prefix && <span className="text-xs opacity-70">{prefix}</span>}
      <span className="font-medium">{value}</span>
    </div>
  );
}

function SunriseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v3" />
      <path d="M5.5 9.5l1.6 1.6" />
      <path d="M18.5 9.5l-1.6 1.6" />
      <circle cx="12" cy="15" r="3.2" />
      <path d="M3 19h18" />
      <path d="M10 6l2-2 2 2" />
    </svg>
  );
}

function SunsetIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v3" />
      <path d="M5.5 9.5l1.6 1.6" />
      <path d="M18.5 9.5l-1.6 1.6" />
      <circle cx="12" cy="15" r="3.2" />
      <path d="M3 19h18" />
      <path d="M10 4l2 2 2-2" />
    </svg>
  );
}

function SunshineIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 4v1.8" />
      <path d="M12 18.2V20" />
      <path d="M4 12h1.8" />
      <path d="M18.2 12H20" />
      <path d="M6.2 6.2l1.3 1.3" />
      <path d="M16.5 16.5l1.3 1.3" />
      <path d="M6.2 17.8l1.3-1.3" />
      <path d="M16.5 7.5l1.3-1.3" />
    </svg>
  );
}

function UVIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 3v2" />
      <path d="M12 19v2" />
      <path d="M3 12h2" />
      <path d="M19 12h2" />
      <path d="M5.6 5.6l1.4 1.4" />
      <path d="M17 17l1.4 1.4" />
      <path d="M5.6 18.4l1.4-1.4" />
      <path d="M17 7l1.4-1.4" />
    </svg>
  );
}

function Metric({ label, value, suffix }: { label: string; value: string; suffix?: string }) {
  return (
    <div className="flex flex-col items-start">
      <dt className="wx-muted text-xs uppercase tracking-wide">{label}</dt>
      <dd className="font-medium tabular-nums">
        {value}
        {suffix && <span className="ml-1 opacity-70">{suffix}</span>}
      </dd>
    </div>
  );
}

function Pill({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-1 bg-current/10 wx-muted">
      {label}
    </span>
  );
}
