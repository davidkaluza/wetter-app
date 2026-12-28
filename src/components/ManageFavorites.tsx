import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useFavoritesStore } from '../stores/favorites';
import { geocode, reverseGeocode, type GeoResult } from '../services/open-meteo';

interface Props {
  onClose: () => void;
}

export function ManageFavorites({ onClose }: Props) {
  const { t, i18n } = useTranslation();
  const favorites = useFavoritesStore((s) => s.favorites);
  const activeIndex = useFavoritesStore((s) => s.activeIndex);
  const setActive = useFavoritesStore((s) => s.setActive);
  const remove = useFavoritesStore((s) => s.remove);
  const move = useFavoritesStore((s) => s.move);
  const add = useFavoritesStore((s) => s.add);
  const addRaw = useFavoritesStore((s) => s.addRaw);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setSearching(true);
    const t = window.setTimeout(async () => {
      try {
        const list = await geocode(query, i18n.language, ac.signal);
        if (!ac.signal.aborted) setResults(list);
      } catch {
        // ignore — likely aborted
      } finally {
        if (!ac.signal.aborted) setSearching(false);
      }
    }, 250);
    return () => {
      window.clearTimeout(t);
      ac.abort();
    };
  }, [query, i18n.language]);

  function handleAdd(geo: GeoResult) {
    add(geo);
    setQuery('');
    setResults([]);
    onClose();
  }

  function handleUseLocation() {
    if (!('geolocation' in navigator)) {
      setError(t('app.locationError'));
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const geo = await reverseGeocode(
            { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
            i18n.language,
          );
          if (geo) {
            addRaw({
              id: `geo-${Date.now()}`,
              name: geo.name,
              latitude: geo.latitude,
              longitude: geo.longitude,
              country: geo.country,
              admin1: geo.admin1,
            });
            onClose();
          }
        } catch {
          setError(t('app.locationError'));
        } finally {
          setLocating(false);
        }
      },
      () => {
        setError(t('app.locationError'));
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300_000 },
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('app.manageFavorites')}
    >
      <div
        className="w-full sm:max-w-md wx-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] rounded-t-3xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">{t('app.manageFavorites')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('app.close')}
            className="px-2 py-1 text-sm"
          >
            ✕
          </button>
        </div>

        <input
          type="search"
          autoFocus
          placeholder={t('app.searchPlaceholder')}
          aria-label={t('app.search')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-xl bg-white/70 dark:bg-black/30 px-3 py-2 outline-none border border-current/10 focus:border-current/40"
        />

        <button
          type="button"
          onClick={handleUseLocation}
          className="w-full mt-2 rounded-xl py-2 text-sm font-medium bg-current/10 hover:bg-current/15 transition-colors"
          disabled={locating}
        >
          📍 {locating ? t('app.locating') : t('app.useMyLocation')}
        </button>

        {error && (
          <div role="alert" className="mt-2 text-sm wx-accent">
            {error}
          </div>
        )}

        {searching && (
          <div className="pt-3 text-sm wx-muted" role="status">
            …
          </div>
        )}

        {!searching && results.length > 0 && (
          <ul className="mt-3 max-h-64 overflow-y-auto divide-y divide-current/10">
            {results.map((r) => (
              <li key={`${r.id}-${r.latitude}-${r.longitude}`} className="py-2">
                <button
                  type="button"
                  onClick={() => handleAdd(r)}
                  className="w-full text-left"
                  aria-label={`${t('app.add')}: ${r.name}`}
                >
                  <div className="font-medium">{r.name}</div>
                  <div className="text-xs wx-muted">
                    {[r.admin1, r.country].filter(Boolean).join(', ')}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}

        {!searching && query.trim().length >= 2 && results.length === 0 && (
          <div className="pt-3 text-sm wx-muted">{t('app.noResults')}</div>
        )}

        {favorites.length > 0 && (
          <>
            <div className="mt-4 border-t border-current/10 pt-3">
              <div className="text-xs uppercase tracking-wide wx-muted mb-2">
                {t('app.manageFavorites')}
              </div>
              <ul className="space-y-1">
                {favorites.map((f, i) => (
                  <li
                    key={f.id}
                    className={
                      'flex items-center gap-2 rounded-lg px-2 py-1 ' +
                      (i === activeIndex ? 'bg-current/15' : '')
                    }
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActive(i);
                        onClose();
                      }}
                      className="flex-1 text-left"
                    >
                      <div className="text-sm font-medium">{f.name}</div>
                      <div className="text-xs wx-muted">
                        {[f.admin1, f.country].filter(Boolean).join(', ')}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, Math.max(0, i - 1))}
                      aria-label={t('app.moveUp')}
                      disabled={i === 0}
                      className="px-1.5 py-0.5 text-xs disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, Math.min(favorites.length - 1, i + 1))}
                      aria-label={t('app.moveDown')}
                      disabled={i === favorites.length - 1}
                      className="px-1.5 py-0.5 text-xs disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(f.id)}
                      aria-label={t('app.remove')}
                      className="px-1.5 py-0.5 text-xs"
                    >
                      🗑
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
