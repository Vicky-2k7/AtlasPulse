import { clearProviderCache } from '@/features/data/client';

/**
 * Demo mode is a single, explicit switch. When it is on, every provider
 * adapter returns deterministic sample data from the built-in demo dataset
 * and never calls an external service. The UI labels demo data everywhere.
 */
export const DEMO_MODE_EVENT = 'atlaspulse:demo-mode-changed';

let demoMode = false;

export function isDemoMode(): boolean {
  return demoMode;
}

export function setDemoMode(next: boolean): void {
  if (demoMode === next) return;
  demoMode = next;
  clearProviderCache();
  window.dispatchEvent(new CustomEvent(DEMO_MODE_EVENT));
}
