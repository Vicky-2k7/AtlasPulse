/**
 * Typed access to Vite environment variables. Vite types the env bag as `any`
 * for unknown keys, so read through this helper to keep the type checker strict.
 */
export function readEnv(key: string, fallback: string): string {
  const raw: unknown = import.meta.env[key];
  return typeof raw === 'string' && raw.length > 0 ? raw : fallback;
}
