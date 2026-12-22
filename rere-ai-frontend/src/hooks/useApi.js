import { useCallback, useEffect, useRef, useState } from 'react';
import { toApiError } from '../api/errors.js';

/**
 * Run an API call and expose the three states every data view needs:
 * loading, error (with retry) and data.
 *
 * @param {() => Promise<any>} fetcher called on mount and on reload()
 * @param {any[]} deps re-run the call when these change (e.g. filters)
 * @param {{enabled?: boolean, immediate?: boolean, keepPreviousData?: boolean}} [options]
 */
export function useApi(fetcher, deps = [], options = {}) {
  const { enabled = true, immediate = true, keepPreviousData = false } = options;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled && immediate);
  const [error, setError] = useState(null);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!enabled) return null;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const result = await fetcherRef.current();
        if (aliveRef.current) {
          setData(result);
          if (!silent) setLoading(false);
        }
        return result;
      } catch (err) {
        if (aliveRef.current) {
          setError(toApiError(err));
          if (!silent) setLoading(false);
        }
        return null;
      }
    },
    [enabled]
  );

  const reload = useCallback(() => load({ silent: false }), [load]);

  const refresh = useCallback(() => load({ silent: true }), [load]);

  useEffect(() => {
    if (!enabled || !immediate) return;
    let cancelled = false;
    (async () => {
      // ignore cancellation flag here; aliveRef guards state updates
      if (cancelled) return;
      await load();
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, immediate, load, ...deps]);

  const setDataPublic = useCallback((updater) => {
    setData((prev) => (typeof updater === 'function' ? updater(prev) : updater));
  }, []);

  return {
    data,
    loading: loading && (!keepPreviousData || data === null),
    error,
    reload,
    refresh,
    setData: setDataPublic,
  };
}

export default useApi;
