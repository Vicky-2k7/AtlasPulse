export type ProviderErrorCode =
  | 'BAD_REQUEST'
  | 'NOT_CONFIGURED'
  | 'PROVIDER_BLOCKED'
  | 'UPSTREAM_TIMEOUT'
  | 'UPSTREAM_ERROR'
  | 'INVALID_RESPONSE'
  | 'ABORTED';

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly retryable: boolean;

  constructor(code: ProviderErrorCode, provider: string, message?: string, retryable = false) {
    super(message ?? `${provider} did not return usable data. Please try again.`);
    this.name = 'ProviderError';
    this.code = code;
    this.retryable = retryable;
  }
}

export interface ProviderResponse<T> {
  data: T;
  fetchedAt: Date;
  stale: boolean;
  warning?: string;
  /** True when the payload came from the built-in demo dataset, not a provider. */
  demo?: boolean;
}

interface CacheEntry {
  data: unknown;
  fetchedAt: number;
  expiresAt: number;
}

export interface ProviderRequest<T> {
  provider: string;
  url: string;
  cacheKey?: string;
  ttlMs: number;
  validate: (value: unknown) => value is T;
  signal?: AbortSignal;
  timeoutMs?: number;
  retryDelayMs?: number;
  maxRetries?: number;
  minIntervalMs?: number;
}

const responseCache = new Map<string, CacheEntry>();
const providerNextRequestAt = new Map<string, number>();
const MAX_CACHE_ENTRIES = 100;

function remember(key: string, entry: CacheEntry) {
  // Map insertion order doubles as a small LRU so searches cannot grow the
  // in-memory cache without bound during a long session.
  responseCache.delete(key);
  responseCache.set(key, entry);
  while (responseCache.size > MAX_CACHE_ENTRIES) {
    const oldest = responseCache.keys().next().value;
    if (oldest === undefined) break;
    responseCache.delete(oldest);
  }
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ProviderError('ABORTED', 'Provider request', 'Request cancelled.'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      reject(new ProviderError('ABORTED', 'Provider request', 'Request cancelled.'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function waitForProviderSlot(provider: string, minIntervalMs: number, signal?: AbortSignal) {
  if (minIntervalMs <= 0) return;
  const now = Date.now();
  const scheduledAt = providerNextRequestAt.get(provider) ?? now;
  const nextAllowedAt = Math.max(now, scheduledAt);
  providerNextRequestAt.set(provider, nextAllowedAt + minIntervalMs);
  await wait(nextAllowedAt - now, signal);
}

async function requestJson<T>(
  request: ProviderRequest<T>,
): Promise<{ data: T; fetchedAt: number }> {
  const {
    provider,
    url,
    validate,
    signal,
    timeoutMs = 8_000,
    retryDelayMs = 300,
    maxRetries = 1,
    minIntervalMs = 0,
  } = request;
  if (signal?.aborted) throw new ProviderError('ABORTED', provider, 'Request cancelled.');
  let attempt = 0;

  while (attempt <= maxRetries) {
    await waitForProviderSlot(provider, minIntervalMs, signal);
    const controller = new AbortController();
    const abortFromCaller = () => controller.abort();
    signal?.addEventListener('abort', abortFromCaller, { once: true });
    const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new ProviderError('NOT_CONFIGURED', provider, `${provider} needs a server-side credential.`);
        }
        if (response.status === 403) {
          throw new ProviderError('PROVIDER_BLOCKED', provider, `${provider} refused this request.`);
        }
        throw new ProviderError(
          'UPSTREAM_ERROR',
          provider,
          `${provider} returned HTTP ${response.status}. Please retry.`,
          response.status === 429 || response.status >= 500,
        );
      }

      let value: unknown;
      try {
        value = await response.json();
      } catch {
        throw new ProviderError('INVALID_RESPONSE', provider, `${provider} returned unreadable data.`);
      }
      if (!validate(value)) {
        throw new ProviderError('INVALID_RESPONSE', provider, `${provider} returned data in an unexpected format.`);
      }
      return { data: value, fetchedAt: Date.now() };
    } catch (error) {
      if (signal?.aborted) {
        throw new ProviderError('ABORTED', provider, 'Request cancelled.');
      }
      let normalizedError: unknown = error;
      if (controller.signal.aborted) {
        normalizedError = new ProviderError('UPSTREAM_TIMEOUT', provider, `${provider} timed out. Please retry.`, true);
      }
      const providerError =
        normalizedError instanceof ProviderError
          ? normalizedError
          : new ProviderError('UPSTREAM_ERROR', provider, `${provider} could not be reached. Please retry.`, true);

      if (!providerError.retryable || attempt >= maxRetries) throw providerError;
      const delay = retryDelayMs * 2 ** attempt + Math.floor(Math.random() * Math.min(150, retryDelayMs));
      attempt += 1;
      await wait(delay, signal);
    } finally {
      window.clearTimeout(timeout);
      signal?.removeEventListener('abort', abortFromCaller);
    }
  }

  throw new ProviderError('UPSTREAM_ERROR', provider, `${provider} could not be reached. Please retry.`);
}

/** Fetches validated JSON with an in-memory TTL cache and visibly stale fallback. */
export async function fetchProviderJson<T>(request: ProviderRequest<T>): Promise<ProviderResponse<T>> {
  if (request.signal?.aborted) {
    throw new ProviderError('ABORTED', request.provider, 'Request cancelled.');
  }
  const key = request.cacheKey ?? request.url;
  const cached = responseCache.get(key);
  if (cached && cached.expiresAt > Date.now() && request.signal?.aborted !== true) {
    responseCache.delete(key);
    responseCache.set(key, cached);
    return { data: cached.data as T, fetchedAt: new Date(cached.fetchedAt), stale: false };
  }

  try {
    const response = await requestJson(request);
    remember(key, {
      data: response.data,
      fetchedAt: response.fetchedAt,
      expiresAt: response.fetchedAt + request.ttlMs,
    });
    return { data: response.data, fetchedAt: new Date(response.fetchedAt), stale: false };
  } catch (error) {
    if (cached && error instanceof ProviderError && error.code !== 'ABORTED') {
      return {
        data: cached.data as T,
        fetchedAt: new Date(cached.fetchedAt),
        stale: true,
        warning: error.message,
      };
    }
    throw error;
  }
}

export function clearProviderCache() {
  responseCache.clear();
  providerNextRequestAt.clear();
}
