/** Types for `burn-app.js`, which stays plain JavaScript (see its module comment). */
export function mountBurnTracker(
  host: HTMLElement,
  signal: AbortSignal,
  labels: { showAll: string; showLatest: string }
): void
