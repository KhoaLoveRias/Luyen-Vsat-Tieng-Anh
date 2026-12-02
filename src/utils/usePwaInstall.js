import { useCallback, useEffect, useState } from 'react';

export function usePwaInstall() {
  const [isStandalone, setIsStandalone] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
        window.navigator?.standalone === true
    );
  });
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIosInstallGuide, setShowIosInstallGuide] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const checkStandalone = () => {
      const standalone = Boolean(
        window.matchMedia?.('(display-mode: standalone)')?.matches ||
          window.navigator?.standalone === true
      );
      setIsStandalone(standalone);
      if (standalone) {
        setShowIosInstallGuide(false);
      }
    };

    checkStandalone();

    const mq = window.matchMedia?.('(display-mode: standalone)');
    mq?.addEventListener?.('change', checkStandalone);

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setShowIosInstallGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      mq?.removeEventListener?.('change', checkStandalone);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallAppClick = useCallback(async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          setIsStandalone(true);
        }
      } catch {
        // Fallback to guide if prompt cannot be shown
      } finally {
        setDeferredPrompt(null);
      }
      return;
    }
    setShowIosInstallGuide(true);
  }, [deferredPrompt]);

  return {
    isStandalone,
    canInstallPrompt: Boolean(deferredPrompt),
    showIosInstallGuide,
    openIosInstallGuide: () => setShowIosInstallGuide(true),
    closeIosInstallGuide: () => setShowIosInstallGuide(false),
    handleInstallAppClick,
  };
}
