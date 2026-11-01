import { useEffect } from 'react';

/** Mantiene la pantalla encendida mientras el componente está montado. */
export function useWakeLock(): void {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let active = true;

    const request = async () => {
      try {
        sentinel = await navigator.wakeLock.request('screen');
      } catch {
        // Batería baja o el navegador no lo permite: la app sigue funcionando igual.
      }
    };
    // iOS suelta el bloqueo al salir de la app; lo pedimos otra vez al volver.
    const onVisible = () => {
      if (active && document.visibilityState === 'visible') void request();
    };

    void request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisible);
      void sentinel?.release();
    };
  }, []);
}
