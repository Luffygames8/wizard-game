/** `window.__arcane`, installed only when the URL has ?test=1. Reads through the same React state; never a second source of truth. */
export interface ArcaneTestApi {
  snapshot(): unknown;
  step(dir: 'n' | 's' | 'e' | 'w'): string;
  tapTile(x: number, y: number): Promise<boolean>;
  interact(): string;
  fps(): number;
  renderStats(): unknown;
  ready: Promise<void>;
}
export const testMode = () => typeof location !== 'undefined' && new URLSearchParams(location.search).get('test') === '1';

export function installTestHooks(api: ArcaneTestApi): () => void {
  if (!testMode()) return () => undefined;
  (window as unknown as { __arcane?: ArcaneTestApi }).__arcane = api;
  return () => { const w = window as unknown as { __arcane?: ArcaneTestApi }; if (w.__arcane === api) delete w.__arcane; };
}
