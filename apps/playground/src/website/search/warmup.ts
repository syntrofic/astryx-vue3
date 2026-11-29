/** Client-side equivalent of the upstream /api/search warm-up. */

const STORAGE_KEY = 'astryx-docsite:search-warmed-at';
const WARMUP_THROTTLE_MS = 4 * 60 * 1000;
let running: Promise<void> | null = null;

function whenIdle(work: () => void): void {
  if (typeof window === 'undefined') return;
  const idle = (window as Window & {requestIdleCallback?: (cb: () => void, options?: {timeout: number}) => number}).requestIdleCallback;
  if (idle) idle.call(window, work, {timeout: 2000});
  else window.setTimeout(work, 2000);
}

export function runningSearchWarmup(): Promise<void> | null {
  return running;
}

/** Load and exercise the vendored ranker once, throttled per tab. */
export function startSearchWarmup(): Promise<void> | null {
  if (typeof window === 'undefined' || running) return running;
  try {
    const warmedAt = Number(window.sessionStorage.getItem(STORAGE_KEY) ?? 0);
    if (Number.isFinite(warmedAt) && Date.now() - warmedAt < WARMUP_THROTTLE_MS) return null;
    window.sessionStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    // Private-mode storage failure must never block search.
  }
  running = import('./cliSearch')
    .then(({rankSiteSearch}) => rankSiteSearch('button'))
    .then(() => undefined)
    .catch(error => {
      console.error(error);
    })
    .finally(() => {
      running = null;
    });
  return running;
}

/** Upstream behavior: warm after idle time, not during first paint. */
export function scheduleSearchWarmup(): void {
  whenIdle(() => {
    void startSearchWarmup();
  });
}
