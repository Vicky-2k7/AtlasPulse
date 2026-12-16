import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useProviderData } from '@/features/data/useProviderData';
import type { ProviderResponse } from '@/features/data/client';

function response(value: string): ProviderResponse<string> {
  return { data: value, fetchedAt: new Date('2026-12-14T00:00:00Z'), stale: false };
}

describe('useProviderData', () => {
  it('clears the old query result as soon as its key changes', async () => {
    const resolveFirst = vi.fn((_signal: AbortSignal) => Promise.resolve(response('first result')));
    const resolveSecond = vi.fn((_signal: AbortSignal) => Promise.resolve(response('second result')));
    const loaders = { first: resolveFirst, second: resolveSecond };
    const { result, rerender } = renderHook(
      ({ key }) => useProviderData(key, (signal) => loaders[key as keyof typeof loaders](signal)),
      { initialProps: { key: 'first' } },
    );

    await waitFor(() => expect(result.current.data).toBe('first result'));
    rerender({ key: 'second' });

    expect(result.current.status).toBe('loading');
    expect(result.current.data).toBeNull();
    await waitFor(() => expect(result.current.data).toBe('second result'));
  });

  it('does not let an aborted request overwrite the active key', async () => {
    let finishFirst: ((value: ProviderResponse<string>) => void) | undefined;
    const firstLoader = vi.fn((_signal: AbortSignal) => new Promise<ProviderResponse<string>>((resolve) => { finishFirst = resolve; }));
    const secondLoader = vi.fn((_signal: AbortSignal) => Promise.resolve(response('active result')));
    const loaders = { first: firstLoader, second: secondLoader };
    const { result, rerender } = renderHook(
      ({ key }) => useProviderData(key, (signal) => loaders[key as keyof typeof loaders](signal)),
      { initialProps: { key: 'first' } },
    );

    rerender({ key: 'second' });
    await waitFor(() => expect(result.current.data).toBe('active result'));
    act(() => { finishFirst?.(response('late first result')); });

    expect(result.current.data).toBe('active result');
  });
});
