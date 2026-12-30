import { useEffect, useState } from 'react';
import { usePlaceImage } from '../hooks/usePlaceImage';
import type { Location } from '../stores/favorites';

/**
 * Full-screen photo of the active location behind the cards. Falls back to the
 * gray gradient on <body> while loading, offline, or when no photo exists.
 */
export function PlaceBackground({ location }: { location: Location }) {
  const { data } = usePlaceImage(location);
  const url = data?.url;
  // Every photo shown so far stays mounted, so both directions cross-fade.
  const [loaded, setLoaded] = useState<string[]>([]);
  const visible = url !== undefined && loaded.includes(url);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    // Fade in only once decoded; a failed download keeps the gradient.
    img.decode().then(
      () => {
        if (!cancelled) setLoaded((l) => (l.includes(url) ? l : [...l.slice(-2), url]));
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [url]);

  useEffect(() => {
    document.documentElement.classList.toggle('wx-has-photo', visible);
    return () => document.documentElement.classList.remove('wx-has-photo');
  }, [visible]);

  return (
    <div aria-hidden="true" className="wx-photo">
      {loaded.map((src) => (
        <img key={src} src={src} alt="" crossOrigin="anonymous" data-active={src === url} />
      ))}
    </div>
  );
}
