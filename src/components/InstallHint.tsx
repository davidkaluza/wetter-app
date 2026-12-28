import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const DISMISS_KEY = 'wx.installHint.dismissed';

function isIos(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) && !('MSStream' in window);
}

function isStandalone(): boolean {
  // iOS exposes navigator.standalone; other browsers use the display-mode media query.
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    nav.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches
  );
}

export function InstallHint() {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem(DISMISS_KEY) === '1';
    if (!dismissed && isIos() && !isStandalone()) {
      setShow(true);
    }
  }, []);

  if (!show) return null;

  return (
    <div
      role="dialog"
      aria-label="install hint"
      className="fixed left-4 right-4 bottom-24 z-20 wx-card p-3 text-sm flex items-center gap-3"
    >
      <span role="img" aria-hidden="true" className="text-xl">
        📲
      </span>
      <span className="flex-1">{t('app.installHintIos')}</span>
      <button
        type="button"
        onClick={() => {
          localStorage.setItem(DISMISS_KEY, '1');
          setShow(false);
        }}
        className="px-2 py-1 text-xs font-medium rounded-md border border-current/20"
      >
        {t('app.dismiss')}
      </button>
    </div>
  );
}
