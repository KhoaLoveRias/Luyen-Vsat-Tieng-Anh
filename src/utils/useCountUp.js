import { useEffect, useRef, useState } from 'react';

export function useCountUp(target, { duration = 450, decimals = 0, enabled = true } = {}) {
  const numericTarget = Number.isFinite(Number(target)) ? Number(target) : 0;
  const [value, setValue] = useState(() => (enabled ? 0 : numericTarget));
  const currentRef = useRef(enabled ? 0 : numericTarget);
  const prevEnabledRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      prevEnabledRef.current = false;
      currentRef.current = numericTarget;
      setValue(numericTarget);
      return undefined;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    if (reducedMotion || duration <= 0) {
      prevEnabledRef.current = true;
      currentRef.current = numericTarget;
      setValue(numericTarget);
      return undefined;
    }

    const justEnabled = !prevEnabledRef.current;
    prevEnabledRef.current = true;
    const startValue = justEnabled ? 0 : currentRef.current;
    const delta = numericTarget - startValue;

    if (Math.abs(delta) < 0.0001) {
      currentRef.current = numericTarget;
      setValue(numericTarget);
      return undefined;
    }

    let frameId = null;
    let startTime = null;
    const factor = 10 ** decimals;

    const tick = (now) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - (1 - progress) ** 3;
      const next = Math.round((startValue + delta * eased) * factor) / factor;

      currentRef.current = next;
      setValue(next);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = numericTarget;
        setValue(numericTarget);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [numericTarget, duration, decimals, enabled]);

  return value;
}
