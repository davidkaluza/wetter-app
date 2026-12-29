import { useDrag } from '@use-gesture/react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWeather } from '../hooks/useWeather';
import { useFavoritesStore, type Location } from '../stores/favorites';
import { useAdaptiveTheme } from '../stores/theme';
import { isNightAt } from '../lib/time';
import { CurrentConditions } from './CurrentConditions';
import { HourlyStrip } from './HourlyStrip';
import { DailyForecast } from './DailyForecast';
import { NowcastStrip } from './NowcastStrip';
import { AirQualityCard } from './AirQualityCard';
import { PullToRefresh } from './PullToRefresh';
import { LastUpdated } from './LastUpdated';

interface Props {
  location: Location;
}

export function ForecastView({ location }: Props) {
  const { t } = useTranslation();
  const favorites = useFavoritesStore((s) => s.favorites);
  const activeIndex = useFavoritesStore((s) => s.activeIndex);
  const setActive = useFavoritesStore((s) => s.setActive);
  const query = useWeather(location);
  const [offset, setOffset] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const current = query.data?.response.current;
  const daily = query.data?.response.daily;
  const sunriseToday = daily?.sunrise[0];
  const sunsetToday = daily?.sunset[0];
  const isNight =
    current && sunriseToday && sunsetToday
      ? isNightAt(new Date(current.time), sunriseToday, sunsetToday)
      : false;

  useAdaptiveTheme(current?.weather_code, isNight);

  // Horizontal swipe to change favorite.
  const bind = useDrag(
    ({ last, movement: [mx], velocity: [vx], direction: [dx], cancel }) => {
      if (favorites.length <= 1) return;
      if (!last) {
        setOffset(mx);
        return;
      }
      const w = containerRef.current?.clientWidth ?? 320;
      const shouldSwitch = Math.abs(mx) > w * 0.25 || vx > 0.4;
      if (shouldSwitch) {
        const dir = dx < 0 ? 1 : -1;
        const next = Math.min(Math.max(activeIndex + dir, 0), favorites.length - 1);
        setActive(next);
      } else {
        cancel?.();
      }
      setOffset(0);
    },
    { axis: 'x', filterTaps: true, pointer: { touch: true } },
  );

  if (query.isLoading && !query.data) {
    return (
      <div className="pt-6 text-center wx-muted" role="status">
        …
      </div>
    );
  }

  if (query.isError && !query.data) {
    return (
      <div className="pt-10 flex flex-col items-center gap-3">
        <p className="wx-muted">{t('app.error')}</p>
        <button
          type="button"
          onClick={() => query.refetch()}
          className="wx-card px-4 py-2 font-medium"
        >
          {t('app.retry')}
        </button>
      </div>
    );
  }

  if (!query.data) return null;
  const { response, fetchedAt, fromCache } = query.data;

  return (
    <PullToRefresh onRefresh={async () => void (await query.refetch())}>
      <div
        {...bind()}
        ref={containerRef}
        className="transition-transform touch-pan-y"
        style={{
          transform: `translateX(${offset * 0.25}px)`,
        }}
      >
        <div className="pt-4 space-y-4">
          <CurrentConditions
            current={response.current}
            hourly={response.hourly}
            isNight={isNight}
            city={location.name}
            sunrise={response.daily.sunrise[0]}
            sunset={response.daily.sunset[0]}
            sunshineSeconds={response.daily.sunshine_duration[0]}
            uvMax={response.daily.uv_index_max[0]}
          />
          <NowcastStrip
            minutely={response.minutely_15}
            now={new Date(response.current.time)}
          />
          <HourlyStrip
            hourly={response.hourly}
            now={new Date(response.current.time)}
            daily={response.daily}
          />
          <DailyForecast daily={response.daily} />
          <AirQualityCard location={location} />
          <LastUpdated fetchedAt={fetchedAt} fromCache={fromCache} />
        </div>
      </div>
    </PullToRefresh>
  );
}

ForecastView.Empty = function ForecastViewEmpty() {
  const { t } = useTranslation();
  return (
    <div className="pt-10 wx-card p-6 text-center">
      <p>{t('app.empty')}</p>
    </div>
  );
};
