import { useTranslation } from 'react-i18next';
import type { Location } from '../stores/favorites';
import { useAirQuality } from '../hooks/useAirQuality';

interface Props {
  location: Location;
}

// EU AQI thresholds (0–20 good, 21–40 fair, 41–60 moderate, 61–80 poor, 81–100 very poor, >100 extremely poor)
function aqiLevel(aqi: number): {
  labelKey:
    | 'air.aqiGood'
    | 'air.aqiFair'
    | 'air.aqiModerate'
    | 'air.aqiPoor'
    | 'air.aqiVeryPoor'
    | 'air.aqiExtremelyPoor';
  color: string;
  pct: number;
} {
  const pct = Math.min(100, Math.round((aqi / 150) * 100));
  if (aqi <= 20) return { labelKey: 'air.aqiGood', color: '#5aa44c', pct };
  if (aqi <= 40) return { labelKey: 'air.aqiFair', color: '#a3c242', pct };
  if (aqi <= 60) return { labelKey: 'air.aqiModerate', color: '#e5b73a', pct };
  if (aqi <= 80) return { labelKey: 'air.aqiPoor', color: '#e07c3a', pct };
  if (aqi <= 100) return { labelKey: 'air.aqiVeryPoor', color: '#d94a4a', pct };
  return { labelKey: 'air.aqiExtremelyPoor', color: '#8e2b6a', pct };
}

// Open-Meteo pollen values are grains/m³. Thresholds borrowed from German DWD guidance.
function pollenLevel(v: number): {
  labelKey: 'air.pollenLow' | 'air.pollenMedium' | 'air.pollenHigh' | 'air.pollenVeryHigh';
  dots: number;
} {
  if (v <= 10) return { labelKey: 'air.pollenLow', dots: 1 };
  if (v <= 50) return { labelKey: 'air.pollenMedium', dots: 2 };
  if (v <= 100) return { labelKey: 'air.pollenHigh', dots: 3 };
  return { labelKey: 'air.pollenVeryHigh', dots: 4 };
}

export function AirQualityCard({ location }: Props) {
  const { t } = useTranslation();
  const query = useAirQuality(location);

  if (query.isError && !query.data) return null;
  if (!query.data) return null;
  const c = query.data.response.current;
  if (c == null) return null;

  const aqi = c.european_aqi;
  const pollens = [
    { key: 'alder', label: t('air.pollenAlder'), value: c.alder_pollen },
    { key: 'birch', label: t('air.pollenBirch'), value: c.birch_pollen },
    { key: 'grass', label: t('air.pollenGrass'), value: c.grass_pollen },
    { key: 'mugwort', label: t('air.pollenMugwort'), value: c.mugwort_pollen },
    { key: 'olive', label: t('air.pollenOlive'), value: c.olive_pollen },
    { key: 'ragweed', label: t('air.pollenRagweed'), value: c.ragweed_pollen },
  ]
    .filter((p): p is { key: string; label: string; value: number } => typeof p.value === 'number' && p.value > 0)
    .sort((a, b) => b.value - a.value);

  const hasAqi = typeof aqi === 'number';
  const hasPollen = pollens.length > 0;
  if (!hasAqi && !hasPollen) return null;

  const level = hasAqi ? aqiLevel(aqi!) : null;

  return (
    <section className="wx-card p-4" aria-label={t('air.title')}>
      <h2 className="text-sm uppercase tracking-wide wx-muted mb-2">{t('air.title')}</h2>

      {hasAqi && level && (
        <div className="mb-3">
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-xs wx-muted">{t('air.aqi')}</span>
            <span className="text-sm font-medium">
              {Math.round(aqi!)}
              <span className="ml-2 opacity-80">{t(level.labelKey)}</span>
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-current/10 overflow-hidden" aria-hidden="true">
            <div
              className="h-1.5 rounded-full"
              style={{ width: `${level.pct}%`, backgroundColor: level.color }}
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs wx-muted tabular-nums">
            {typeof c.pm2_5 === 'number' && (
              <span>
                {t('air.pm25')}: <span className="font-medium">{c.pm2_5.toFixed(1)}</span> µg/m³
              </span>
            )}
            {typeof c.pm10 === 'number' && (
              <span>
                {t('air.pm10')}: <span className="font-medium">{c.pm10.toFixed(1)}</span> µg/m³
              </span>
            )}
            {typeof c.ozone === 'number' && (
              <span>
                {t('air.ozone')}: <span className="font-medium">{Math.round(c.ozone)}</span> µg/m³
              </span>
            )}
          </div>
        </div>
      )}

      {hasPollen && (
        <div className={hasAqi ? 'pt-3 border-t border-current/10' : ''}>
          <div className="text-xs wx-muted mb-1">{t('air.pollen')}</div>
          <ul className="grid grid-cols-2 gap-y-1 text-sm">
            {pollens.map((p) => {
              const lvl = pollenLevel(p.value);
              return (
                <li key={p.key} className="flex items-center gap-2">
                  <span className="flex-1">{p.label}</span>
                  <span className="wx-muted text-xs tabular-nums">
                    {Math.round(p.value)}
                  </span>
                  <PollenDots count={lvl.dots} />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

function PollenDots({ count }: { count: number }) {
  return (
    <span className="flex gap-0.5" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, i) => (
        <span
          key={i}
          className={
            'w-1.5 h-1.5 rounded-full ' + (i < count ? 'bg-current/80' : 'bg-current/20')
          }
        />
      ))}
    </span>
  );
}
