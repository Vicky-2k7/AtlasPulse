import { useCallback, useEffect, useRef, useState } from 'react';
import { ProviderError, type ProviderResponse } from '@/features/data/client';
import { DEMO_MODE_EVENT } from '@/features/demo/mode';

export type ProviderResourceStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface ProviderResource<T> {
  status: ProviderResourceStatus;
  data: T | null;
  fetchedAt: Date | null;
  stale: boolean;
  demo: boolean;
  warning: string | null;
  error: ProviderError | null;
  refresh: () => void;
}

type ProviderSnapshot<T> = Omit<ProviderResource<T>, 'refresh'> & { key: string | null; refreshVersion: number };

export function useProviderData<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<ProviderResponse<T>>,
): ProviderResource<T> {
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  }, [load]);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [snapshot, setSnapshot] = useState<ProviderSnapshot<T>>({
    key,
    refreshVersion: 0,
    status: key ? 'loading' : 'idle',
    data: null,
    fetchedAt: null,
    stale: false,
    demo: false,
    warning: null,
    error: null,
  });

  // Switching between live and demo mode invalidates every visible resource.
  useEffect(() => {
    const onModeChange = () => setRefreshVersion((version) => version + 1);
    window.addEventListener(DEMO_MODE_EVENT, onModeChange);
    return () => window.removeEventListener(DEMO_MODE_EVENT, onModeChange);
  }, []);

  useEffect(() => {
    if (!key) {
      return;
    }

    const controller = new AbortController();
    void Promise.resolve().then(() => loader.current(controller.signal)).then(
      (response) => {
        if (controller.signal.aborted) return;
        setSnapshot({
          key,
          refreshVersion,
          status: 'ready',
          data: response.data,
          fetchedAt: response.fetchedAt,
          stale: response.stale,
          demo: response.demo ?? false,
          warning: response.warning ?? null,
          error: null,
        });
      },
      (cause: unknown) => {
        if (controller.signal.aborted) return;
        const error =
          cause instanceof ProviderError
            ? cause
            : new ProviderError('UPSTREAM_ERROR', 'Data provider', 'The request failed. Please retry.');
        if (error.code === 'ABORTED') return;
        setSnapshot({ key, refreshVersion, status: 'error', data: null, fetchedAt: null, stale: false, demo: false, warning: null, error });
      },
    );

    return () => controller.abort();
  }, [key, refreshVersion]);

  const refresh = useCallback(() => setRefreshVersion((version) => version + 1), []);
  const visibleSnapshot: Omit<ProviderResource<T>, 'refresh'> = snapshot.key === key && snapshot.refreshVersion === refreshVersion
    ? snapshot
    : { status: key ? 'loading' : 'idle', data: null, fetchedAt: null, stale: false, demo: false, warning: null, error: null };
  return { ...visibleSnapshot, refresh };
}
