import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { Location } from '../stores/favorites';

interface RVFrame {
  time: number;
  path: string;
}

interface RainViewerIndex {
  version: string;
  host: string;
  radar: {
    past: RVFrame[];
    nowcast: RVFrame[];
  };
}

interface Props {
  location: Location;
}

const RV_INDEX_URL = 'https://api.rainviewer.com/public/weather-maps.json';

export function RadarView({ location }: Props) {
  const { t } = useTranslation();
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayRef = useRef<L.TileLayer | null>(null);
  const [frames, setFrames] = useState<RVFrame[]>([]);
  const [hostBase, setHostBase] = useState<string>('');
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const timerRef = useRef<number | null>(null);

  // Initialize the Leaflet map once.
  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const map = L.map(mapEl.current, {
      center: [location.latitude, location.longitude],
      zoom: 7,
      zoomControl: false,
      attributionControl: true,
    });
    // OpenTopoMap: free, no key, topographic contour lines + shaded relief.
    L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      maxZoom: 17,
      subdomains: 'abc',
      attribution:
        'Map data: © OpenStreetMap, SRTM | Map style: © OpenTopoMap (CC-BY-SA)',
    }).addTo(map);
    L.marker([location.latitude, location.longitude]).addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-center when the location changes.
  useEffect(() => {
    mapRef.current?.setView([location.latitude, location.longitude], 7);
  }, [location.latitude, location.longitude]);

  // Fetch the RainViewer frame index.
  useEffect(() => {
    const ac = new AbortController();
    void (async () => {
      try {
        const res = await fetch(RV_INDEX_URL, { signal: ac.signal });
        if (!res.ok) return;
        const data = (await res.json()) as RainViewerIndex;
        const all = [...data.radar.past, ...data.radar.nowcast];
        setFrames(all);
        setHostBase(data.host);
        setFrameIdx(Math.max(0, all.length - data.radar.nowcast.length - 1));
      } catch {
        // offline — keep base map
      }
    })();
    return () => ac.abort();
  }, []);

  // Render the current frame as a tile overlay.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || frames.length === 0 || !hostBase) return;
    const frame = frames[frameIdx];
    if (!frame) return;
    const url = `${hostBase}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`;
    const layer = L.tileLayer(url, {
      opacity: 0.6,
      attribution: '© RainViewer',
    });
    layer.addTo(map);
    if (overlayRef.current) {
      const prev = overlayRef.current;
      window.setTimeout(() => prev.remove(), 150);
    }
    overlayRef.current = layer;
  }, [frames, frameIdx, hostBase]);

  // Animation loop.
  useEffect(() => {
    if (!playing || frames.length === 0) return;
    timerRef.current = window.setInterval(() => {
      setFrameIdx((i) => (i + 1) % frames.length);
    }, 500);
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [playing, frames.length]);

  const frame = frames[frameIdx];
  const frameTime = frame
    ? new Date(frame.time * 1000).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <div className="pt-4 space-y-3">
      <section className="wx-card overflow-hidden">
        <div
          ref={mapEl}
          className="w-full h-[55vh]"
          role="region"
          aria-label={t('radar.title')}
        />
      </section>
      <div className="wx-card px-4 py-2 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="px-3 py-1.5 rounded-lg bg-current/10 text-sm font-medium"
          aria-pressed={playing}
          aria-label={playing ? t('radar.pause') : t('radar.play')}
        >
          {playing ? '❚❚' : '▶'}
        </button>
        <div className="text-sm tabular-nums wx-muted flex-1">
          {frameTime || '—'}{' '}
          <span className="opacity-60">
            ({frames.length > 0 ? frameIdx + 1 : 0}/{frames.length})
          </span>
        </div>
      </div>
      <div className="text-xs wx-muted text-center">{t('radar.source')}</div>
    </div>
  );
}
