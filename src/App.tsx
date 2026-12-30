import { Suspense, lazy, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppShell } from './components/AppShell';
import { ForecastView } from './components/ForecastView';
import { PlaceBackground } from './components/PlaceBackground';
import { InstallHint } from './components/InstallHint';
import { useFavoritesStore } from './stores/favorites';
import { useThemeEngine } from './stores/theme';
import { registerServiceWorker } from './lib/sw';

const RadarView = lazy(() =>
  import('./components/RadarView').then((m) => ({ default: m.RadarView })),
);

type Tab = 'forecast' | 'radar';

export default function App() {
  const { i18n } = useTranslation();
  const hydrate = useFavoritesStore((s) => s.hydrate);
  const active = useFavoritesStore((s) => s.getActive());
  const [tab, setTab] = useState<Tab>('forecast');

  useThemeEngine();

  useEffect(() => {
    hydrate();
    document.documentElement.lang = i18n.language.startsWith('de') ? 'de' : 'en';
    registerServiceWorker();
  }, [hydrate, i18n.language]);

  return (
    <AppShell tab={tab} onTabChange={setTab}>
      {active && <PlaceBackground location={active} />}
      {tab === 'forecast' && active && <ForecastView location={active} />}
      {tab === 'forecast' && !active && <ForecastView.Empty />}
      {tab === 'radar' && active && (
        <Suspense fallback={<div className="p-6 wx-muted">…</div>}>
          <RadarView location={active} />
        </Suspense>
      )}
      <InstallHint />
    </AppShell>
  );
}
