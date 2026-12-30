import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatRelative } from '../lib/time';

const STALE_THRESHOLD_MS = 60 * 60 * 1000;

interface Props {
  fetchedAt: number;
  fromCache: boolean;
  children?: ReactNode;
}

export function LastUpdated({ fetchedAt, fromCache, children }: Props) {
  const { t, i18n } = useTranslation();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const stale = now - fetchedAt > STALE_THRESHOLD_MS;
  const rel = formatRelative(fetchedAt, now, i18n.language);

  return (
    <footer className="wx-card text-center text-xs wx-muted px-4 py-2">
      <div role="status">{t('app.lastUpdated', { time: rel })}</div>
      {(stale || fromCache) && (
        <div className="mt-1 wx-accent">
          {t('app.staleWarning')}
        </div>
      )}
      {children}
    </footer>
  );
}
