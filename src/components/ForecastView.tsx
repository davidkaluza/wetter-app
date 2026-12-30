import { useDrag } from '@use-gesture/react';
import { useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { useWeather, type WeatherData } from '../hooks/useWeather';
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
import { PhotoCredit } from './PhotoCredit';

interface Props {
  location: Location;
}

/** The page being swiped away, frozen at the finger's release point. */
interface LeavingPage {
  location: Location;
  data: WeatherData;
  x: number;
  opacity: number;
  dir: 1 | -1;
}

const REST = { x: 0, opacity: 1 };

export function ForecastView({ location }: Props) {
  const { t } = useTranslation();
  const favorites = useFavoritesStore((s) => s.favorites);
  const activeIndex = useFavoritesStore((s) => s.activeIndex);
  const setActive = useFavoritesStore((s) => s.setActive);
  const query = useWeather(location);
  const [drag, setDrag] = useState(REST);
  const [entering, setEntering] = useState<1 | -1 | null>(null);
  const [leaving, setLeaving] = useState<LeavingPage | null>(null);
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

  // Horizontal swipe to change favorite: the page fades while it follows the
  // finger, then cross-fades with the next one on release.
  const bind = useDrag(
    ({ first, last, canceled, movement: [mx], velocity: [vx] }) => {
      if (favorites.length <= 1) return;
      if (first) {
        // A running animation would override the inline drag styles.
        setLeaving(null);
        setEntering(null);
      }
      const w = containerRef.current?.clientWidth || 320;
      // Use the total movement, not the last direction: that one is 0 when the
      // finger rests before release.
      const dir = mx < 0 ? 1 : -1;
      const next = activeIndex + dir;
      const hasNext = next >= 0 && next < favorites.length;
      const pos = hasNext
        ? { x: mx, opacity: 1 - Math.min(1, Math.abs(mx) / w) * 0.7 }
        : { x: mx * 0.25, opacity: 1 };

      if (!last) {
        setDrag(pos);
        return;
      }
      setDrag(REST);
      const shouldSwitch = Math.abs(mx) > w * 0.25 || vx > 0.4;
      if (canceled || !shouldSwitch || !hasNext) return;
      if (query.data) setLeaving({ location, data: query.data, ...pos, dir });
      setEntering(dir);
      setActive(next);
    },
    { axis: 'x', filterTaps: true, pointer: { touch: true } },
  );

  const data = query.data;
  if (!data && !query.isLoading && !query.isError) return null;

  // Pages are keyed by location, so the outgoing one keeps its DOM node (and
  // the scroll position of its hourly strip) while it fades out.
  const pages = [
    leaving && leaving.location.id !== location.id && (
      <div
        key={leaving.location.id}
        aria-hidden="true"
        className="wx-leave absolute inset-x-0 top-0 pointer-events-none"
        style={
          {
            '--wx-leave-x': `${leaving.x}px`,
            '--wx-leave-opacity': leaving.opacity,
            '--wx-leave-to': `${leaving.x - leaving.dir * 80}px`,
          } as CSSProperties
        }
        onAnimationEnd={() => setLeaving(null)}
      >
        <ForecastPage location={leaving.location} data={leaving.data} />
      </div>
    ),
    <div
      key={data ? location.id : `${location.id}:pending`}
      className={entering ? 'wx-enter' : undefined}
      style={
        {
          '--wx-enter-from': `${(entering ?? 0) * 48}px`,
          transform: drag.x ? `translateX(${drag.x}px)` : undefined,
          opacity: drag.opacity,
          transition: drag.x
            ? 'none'
            : 'transform 260ms cubic-bezier(0.22, 0.61, 0.36, 1), opacity 260ms ease-out',
        } as CSSProperties
      }
      // While still loading, keep the flag so the real content fades in too.
      onAnimationEnd={() => data && setEntering(null)}
    >
      {data ? (
        <ForecastPage location={location} data={data} />
      ) : query.isError ? (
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
      ) : (
        <div className="pt-6 text-center wx-muted" role="status">
          …
        </div>
      )}
    </div>,
  ];

  return (
    <PullToRefresh onRefresh={async () => void (await query.refetch())}>
      <div {...bind()} ref={containerRef} className="relative touch-pan-y">
        {pages}
      </div>
    </PullToRefresh>
  );
}

function ForecastPage({ location, data }: { location: Location; data: WeatherData }) {
  const { response, fetchedAt, fromCache } = data;
  const { current, hourly, daily } = response;
  const now = new Date(current.time);
  const sunrise = daily.sunrise[0];
  const sunset = daily.sunset[0];
  const isNight = sunrise && sunset ? isNightAt(now, sunrise, sunset) : false;

  return (
    <div className="pt-4 space-y-4">
      <CurrentConditions
        current={current}
        hourly={hourly}
        isNight={isNight}
        city={location.name}
        sunrise={sunrise}
        sunset={sunset}
        sunshineSeconds={daily.sunshine_duration[0]}
        uvMax={daily.uv_index_max[0]}
      />
      <NowcastStrip minutely={response.minutely_15} now={now} />
      <HourlyStrip hourly={hourly} now={now} daily={daily} />
      <DailyForecast daily={daily} />
      <AirQualityCard location={location} />
      <LastUpdated fetchedAt={fetchedAt} fromCache={fromCache}>
        <PhotoCredit location={location} />
      </LastUpdated>
    </div>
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
