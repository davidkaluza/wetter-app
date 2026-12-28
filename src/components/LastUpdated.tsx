import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatRelative } from '../lib/time';

const STALE_THRESHOLD_MS = 60 * 60 * 1000;

interface Props {
  fetchedAt: number;
  fromCache: boolean;
}

export function LastUpdated({ fetchedAt, fromCache }: Props) {
  const { t, i18n } = useTranslation();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const stale = now - fetchedAt > STALE_THRESHOLD_MS;
  const rel = formatRelative(fetchedAt, now, i18n.language);

  return (
    <footer className="text-center text-xs wx-muted py-2" role="status">
      <div>{t('app.lastUpdated', { time: rel })}</div>
      {(stale || fromCache) && (
        <div className="mt-1 wx-accent">
          {t('app.staleWarning')}
        </div>
      )}
    </footer>
  );
}
