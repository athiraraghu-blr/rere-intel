import { useEffect, useRef } from 'react';

/**
 * Call `callback` immediately and then on an interval.
 * Return `false` from the callback to stop polling (e.g. when a job finishes).
 *
 * @param {() => any | Promise<any>} callback
 * @param {number} intervalMs
 * @param {{enabled?: boolean, immediate?: boolean}} [options]
 */
export function usePolling(callback, intervalMs, options = {}) {
  const { enabled = true, immediate = true } = options;
  const callbackRef = useRef(callback);
  callbackRef.current = callback;
  const runningRef = useRef(false);

  useEffect(() => {
    if (!enabled) return undefined;
    let stopped = false;
    let timer = null;

    const tick = async () => {
      if (stopped || runningRef.current) return;
      runningRef.current = true;
      try {
        const result = await callbackRef.current();
        if (result === false) {
          stopped = true;
          if (timer) clearInterval(timer);
        }
      } catch {
        // errors are surfaced by the callback itself
      } finally {
        runningRef.current = false;
      }
    };

    if (immediate) tick();
    timer = setInterval(tick, intervalMs);

    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
    };
  }, [enabled, immediate, intervalMs]);
}

export default usePolling;
