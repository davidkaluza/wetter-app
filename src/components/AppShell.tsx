import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useFavoritesStore } from '../stores/favorites';
import { ManageFavorites } from './ManageFavorites';

interface Props {
  tab: 'forecast' | 'radar';
  onTabChange: (t: 'forecast' | 'radar') => void;
  children: ReactNode;
}

export function AppShell({ tab, onTabChange, children }: Props) {
  const { t, i18n } = useTranslation();
  const favorites = useFavoritesStore((s) => s.favorites);
  const activeIndex = useFavoritesStore((s) => s.activeIndex);
  const [manageOpen, setManageOpen] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  function toggleLang() {
    const next = i18n.language.startsWith('de') ? 'en' : 'de';
    void i18n.changeLanguage(next);
  }

  const active = favorites[activeIndex];

  return (
    <div className="min-h-dvh flex flex-col overflow-x-clip">
      <header className="wx-header-surface sticky top-0 z-20 px-4 pb-2">
        <div className="wx-header-pill px-4 py-2 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setManageOpen(true)}
            className="font-semibold text-lg flex-1 text-left truncate"
            aria-label={t('app.manageFavorites')}
          >
            {active ? (
              <span key={active.id} className="wx-fade-in">
                {active.name}
                {active.admin1 && active.admin1 !== active.name && (
                  <span className="wx-muted text-sm font-normal ml-2">{active.admin1}</span>
                )}
              </span>
            ) : (
              t('app.name')
            )}
          </button>
          {favorites.length > 1 && (
            <span className="wx-muted text-xs" aria-label="favorite index">
              {activeIndex + 1}/{favorites.length}
            </span>
          )}
          <button
            type="button"
            onClick={toggleLang}
            className="px-2 py-1 text-xs font-medium rounded-md border border-current/20"
            aria-label={t('app.language')}
          >
            {i18n.language.startsWith('de') ? 'EN' : 'DE'}
          </button>
        </div>
        {!online && (
          <div className="mt-2 text-xs text-center wx-muted" role="status">
            {t('app.offline')}
          </div>
        )}
      </header>

      <main className="flex-1 px-4 pb-40 swipe-x">{children}</main>

      <nav
        className="fixed bottom-0 inset-x-0 pb-[env(safe-area-inset-bottom)] px-4"
        aria-label="primary"
      >
        <div className="wx-card px-2 py-2 mx-auto max-w-md flex gap-1">
          <TabButton
            active={tab === 'forecast'}
            onClick={() => onTabChange('forecast')}
            label={t('app.tabForecast')}
          />
          <TabButton
            active={tab === 'radar'}
            onClick={() => onTabChange('radar')}
            label={t('app.tabRadar')}
          />
        </div>
      </nav>

      {manageOpen && <ManageFavorites onClose={() => setManageOpen(false)} />}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        'flex-1 py-2 rounded-xl text-sm font-medium transition-colors ' +
        (active ? 'bg-black/15 dark:bg-white/15' : 'opacity-70')
      }
    >
      {label}
    </button>
  );
}
