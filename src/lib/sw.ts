import { registerSW } from 'virtual:pwa-register';

export function registerServiceWorker(): void {
  if (import.meta.env.DEV) return;
  registerSW({
    immediate: true,
    onNeedRefresh() {
      // Auto-update strategy: the next navigation refreshes.
    },
    onOfflineReady() {
      // No-op — the UI shows offline status via navigator.onLine.
    },
  });
}
