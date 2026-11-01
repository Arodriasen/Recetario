import { useCallback, useEffect, useRef, useState } from 'react';

export type CountdownState = 'idle' | 'running' | 'paused' | 'finished';

/**
 * Temporizador basado en la hora de fin (no en contar ticks), para que siga siendo
 * exacto aunque iOS congele la página un rato.
 */
export function useCountdown(totalSeconds: number, onFinish: () => void) {
  const [state, setState] = useState<CountdownState>('idle');
  const [remaining, setRemaining] = useState(totalSeconds);
  const endsAt = useRef(0);
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    if (state !== 'running') return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) {
        setState('finished');
        onFinishRef.current();
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [state]);

  const start = useCallback(() => {
    const from = state === 'paused' ? remaining : totalSeconds;
    endsAt.current = Date.now() + from * 1000;
    setRemaining(from);
    setState('running');
  }, [state, remaining, totalSeconds]);

  const pause = useCallback(() => setState('paused'), []);

  const reset = useCallback(() => {
    setState('idle');
    setRemaining(totalSeconds);
  }, [totalSeconds]);

  return { state, remaining, start, pause, reset };
}
