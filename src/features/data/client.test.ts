import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearProviderCache, fetchProviderJson } from '@/features/data/client';
import type { ProviderError } from '@/features/data/client';

interface Sample {
  value: number;
}

const isSample = (value: unknown): value is Sample =>
  typeof value === 'object' && value !== null && 'value' in value && typeof value.value === 'number';

const request = (overrides: Partial<Parameters<typeof fetchProviderJson<Sample>>[0]> = {}) => ({
  provider: 'Sample API',
  url: 'https://sample.test/data',
  ttlMs: 60_000,
  validate: isSample,
  retryDelayMs: 0,
  ...overrides,
});

describe('provider request layer', () => {
  beforeEach(() => {
    clearProviderCache();
    vi.unstubAllGlobals();
  });

  it('validates and reuses a fresh cached response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ value: 7 }), { headers: { 'Content-Type': 'application/json' } }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const first = await fetchProviderJson(request());
    const second = await fetchProviderJson(request());

    expect(first.data.value).toBe(7);
    expect(first.stale).toBe(false);
    expect(second.fetchedAt).toEqual(first.fetchedAt);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries a transient provider failure once', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ value: 9 }), { headers: { 'Content-Type': 'application/json' } }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await fetchProviderJson(request());

    expect(result.data.value).toBe(9);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('returns cached data with an explicit stale marker after a fetch failure', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ value: 12 }), { headers: { 'Content-Type': 'application/json' } }),
      )
      .mockRejectedValueOnce(new TypeError('network unavailable'));
    vi.stubGlobal('fetch', fetchMock);

    await fetchProviderJson(request({ ttlMs: 0 }));
    const result = await fetchProviderJson(request({ ttlMs: 0, maxRetries: 0 }));

    expect(result.data.value).toBe(12);
    expect(result.stale).toBe(true);
    expect(result.warning).toMatch(/could not be reached/i);
  });

  it('does not retry missing credentials and returns a safe provider error', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('secret provider body', { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchProviderJson(request({ maxRetries: 2 }))).rejects.toMatchObject<Partial<ProviderError>>({
      code: 'NOT_CONFIGURED',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects data that fails runtime validation', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ value: 'not a number' }), { headers: { 'Content-Type': 'application/json' } }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchProviderJson(request())).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it('stops before fetching when the caller has already cancelled', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const controller = new AbortController();
    controller.abort();

    await expect(fetchProviderJson(request({ signal: controller.signal }))).rejects.toMatchObject({ code: 'ABORTED' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('bounds the in-memory cache to the newest 100 entries', async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      new Response(JSON.stringify({ value: 1 }), { headers: { 'Content-Type': 'application/json' } }),
    );
    vi.stubGlobal('fetch', fetchMock);

    for (let index = 0; index <= 100; index += 1) {
      await fetchProviderJson(request({ url: `https://sample.test/data/${index}` }));
    }
    await fetchProviderJson(request({ url: 'https://sample.test/data/0' }));

    expect(fetchMock).toHaveBeenCalledTimes(102);
  });
});
