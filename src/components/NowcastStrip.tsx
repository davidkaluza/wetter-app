import { useTranslation } from 'react-i18next';
import type { MinutelyWeather } from '../services/open-meteo';

interface Props {
  minutely?: MinutelyWeather;
  now: Date;
}

interface Slot {
  minuteOffset: number;
  mm: number;
  isSnow: boolean;
}

const WINDOW_MIN = 120;
const PRECIP_THRESHOLD = 0.05; // mm per 15-min slot

/**
 * Pick the 8 slots covering the next 2 h (120 min / 15 min).
 * Skip past slots so the display always starts at the current moment.
 */
function nextSlots(minutely: MinutelyWeather, now: Date): Slot[] {
  const t0 = now.getTime();
  const slots: Slot[] = [];
  for (let i = 0; i < minutely.time.length && slots.length < 8; i++) {
    const t = new Date(minutely.time[i]!).getTime();
    const offset = Math.round((t - t0) / 60_000);
    if (offset < -7) continue; // skip slots fully in the past
    if (offset > WINDOW_MIN) break;
    const rain = minutely.rain[i] ?? 0;
    const snow = minutely.snowfall[i] ?? 0;
    const total = minutely.precipitation[i] ?? rain + snow;
    slots.push({
      minuteOffset: Math.max(0, offset),
      mm: total,
      isSnow: snow > rain,
    });
  }
  return slots;
}

export function NowcastStrip({ minutely, now }: Props) {
  const { t } = useTranslation();
  if (!minutely || minutely.time.length === 0) return null;

  const slots = nextSlots(minutely, now);
  if (slots.length === 0) return null;

  const wet = slots.map((s) => s.mm >= PRECIP_THRESHOLD);
  const anyWet = wet.some(Boolean);
  const anySnow = slots.some((s) => s.mm >= PRECIP_THRESHOLD && s.isSnow);

  // Hide entirely when nothing of note happens — the hourly strip already covers that.
  if (!anyWet) return null;

  // Headline: compute the leading phrase that explains the 2h window.
  const nowWet = wet[0];
  let headline: string;
  if (nowWet) {
    // Already raining — find the first dry slot.
    const dryIdx = wet.findIndex((w, idx) => !w && idx > 0);
    if (dryIdx === -1) {
      headline = anySnow
        ? t('nowcast.rainContinues', { min: WINDOW_MIN })
        : t('nowcast.rainContinues', { min: WINDOW_MIN });
    } else {
      const min = slots[dryIdx]?.minuteOffset ?? WINDOW_MIN;
      headline = anySnow
        ? t('nowcast.snowEndsIn', { min })
        : t('nowcast.rainEndsIn', { min });
    }
  } else {
    // Dry now — find the first wet slot.
    const wetIdx = wet.findIndex((w) => w);
    const min = wetIdx > 0 ? (slots[wetIdx]?.minuteOffset ?? 0) : 0;
    headline = anySnow
      ? t('nowcast.snowStartsIn', { min })
      : t('nowcast.rainStartsIn', { min });
  }

  // Find max for bar scaling; clamp so trace rain still looks visible.
  const maxMm = Math.max(0.3, ...slots.map((s) => s.mm));

  return (
    <section className="wx-card p-4" aria-label={t('nowcast.title')}>
      <div className="flex items-baseline justify-between mb-2">
        <h2 className="text-sm uppercase tracking-wide wx-muted">{t('nowcast.title')}</h2>
        <span className="text-sm font-medium">{headline}</span>
      </div>
      <ol className="flex items-end gap-1 h-12">
        {slots.map((s, idx) => {
          const h = s.mm >= PRECIP_THRESHOLD ? Math.max(6, (s.mm / maxMm) * 100) : 2;
          return (
            <li
              key={idx}
              className="flex-1 h-full flex items-end"
              aria-label={`+${s.minuteOffset}min ${s.mm.toFixed(1)}mm`}
            >
              <div
                className="w-full rounded-sm bg-current/60"
                style={{ height: `${h}%`, opacity: s.mm >= PRECIP_THRESHOLD ? 1 : 0.25 }}
              />
            </li>
          );
        })}
      </ol>
      <div className="flex justify-between mt-1 text-[10px] wx-muted tabular-nums">
        <span>{t('forecast.now')}</span>
        <span>+{WINDOW_MIN} {t('nowcast.minutes')}</span>
      </div>
    </section>
  );
}
