/**
 * Turns taps, D-pad holds and keys into engine steps, one tile per interval. It holds no game state: every step is a call
 * into the spatial layer (through `deps.step`), and any lock or open panel stops it. Not a React module: testable with fake deps.
 */
import type { Facing, StepResult, TapPlan } from '../../systems/spatial';
import { abortFollow, afterStep, nextAction, startFollow, type Follow } from './follower';

export interface DriverDeps {
  step(dir: Facing): StepResult;
  plan(x: number, y: number): TapPlan | null;
  face(dir: Facing): void;
  /** true while input must be ignored: an event, picker, sheet, menu or panel is open, or the view is locked */
  blocked(): boolean;
  interact(): void;
  /** the walk or hold ended (for hints) */
  onIdle?(): void;
  stepMs: number;
  now?(): number;
}

export class MoveDriver {
  private follow: Follow | null = null;
  private held: Facing | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private lastAt = -1e9;
  private waiters: (() => void)[] = [];
  constructor(private deps: DriverDeps) {}

  private now() { return this.deps.now ? this.deps.now() : Date.now(); }
  get busy() { return !!this.follow || this.held !== null; }

  /** Tap a tile: replaces any walk in progress. Returns false when there is no way there. */
  tap(x: number, y: number): boolean {
    this.cancel();
    if (this.deps.blocked()) return false;
    const plan = this.deps.plan(x, y);
    if (!plan) return false;
    this.follow = startFollow(plan);
    this.kick();
    return true;
  }

  /** Hold a direction (D-pad, keyboard). null releases it. A new hold replaces any tap walk. */
  hold(dir: Facing | null) {
    if (dir) { if (this.follow) this.follow = abortFollow(this.follow); this.follow = null; }
    this.held = dir;
    if (dir) this.kick(); else if (!this.follow) this.finish();
  }

  cancel() {
    if (this.follow) this.follow = abortFollow(this.follow);
    this.follow = null; this.held = null;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this.finish();
  }

  /** Resolves when nothing is walking. */
  idle(): Promise<void> { return this.busy ? new Promise(r => this.waiters.push(r)) : Promise.resolve(); }

  destroy() { this.cancel(); this.waiters = []; }

  private finish() {
    if (this.busy) return;
    const w = this.waiters; this.waiters = [];
    w.forEach(r => r());
    this.deps.onIdle?.();
  }

  private kick() {
    if (this.timer) return;
    const wait = Math.max(0, this.lastAt + this.deps.stepMs - this.now());
    this.timer = setTimeout(() => this.run(), wait);
  }

  private run() {
    this.timer = null;
    if (this.deps.blocked()) { this.cancel(); return; }
    if (this.held) {
      const r = this.deps.step(this.held); this.lastAt = this.now();
      if (r.kind === 'warped' || r.kind === 'gate' || r.kind === 'locked') { this.held = null; this.finish(); return; }
      this.kick(); return;
    }
    const f = this.follow;
    if (!f) return;
    const a = nextAction(f);
    if (a.type === 'step') {
      const r = this.deps.step(a.dir); this.lastAt = this.now();
      this.follow = afterStep(f, r.kind);
      if (this.follow.phase === 'aborted') { this.follow = null; this.finish(); return; }
      this.kick(); // 'arrived' still needs one more tick to interact
      return;
    }
    this.follow = null;
    // a plain walk just ends; a tap on a thing (a `then` facing) or on your own tile interacts
    if (a.type === 'interact' && (a.face || f.path.length === 0)) { if (a.face) this.deps.face(a.face); this.deps.interact(); }
    this.finish();
  }

  /** The A button: act on what is in front, now. */
  press() {
    if (this.deps.blocked()) return;
    this.cancel();
    this.deps.interact();
  }
}
