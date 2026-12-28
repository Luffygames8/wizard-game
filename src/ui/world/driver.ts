/**
 * Turns taps, D-pad holds and keys into engine steps, one tile per interval. It holds no game state: every step is a call
 * into the spatial layer (through `deps.step`), and any lock or open panel stops it. Not a React module: testable with fake deps.
 */
import type { Facing, StepResult, TapFailure, TapPlan } from '../../systems/spatial';
import type { TapIntent } from './tapResolve';
import { abortFollow, afterStep, nextAction, startFollow, type Follow } from './follower';

export interface DriverDeps {
  step(dir: Facing): StepResult;
  plan(x: number, y: number): TapPlan | null;
  face(dir: Facing): void;
  /** true while input must be ignored: an event, picker, sheet, menu or panel is open, or the view is locked */
  blocked(): boolean;
  interact(): void;
  /** why a tap could not be planned (for feedback); optional */
  why?(x: number, y: number): TapFailure | null;
  /** on arrival, before interacting: is the thing the player tapped still what is in front of the hero? If a person moved, `replan` is where they are now */
  validate?(intent: TapIntent, facing: Facing | undefined): { ok: true } | { ok: false; reason: 'gone' | 'moved'; replan?: { x: number; y: number } };
  /** brief feedback for the player: a tap on something that cannot be walked to or acted on, or a target that is no longer there */
  feedback?(e: DriverFeedback): void;
  /** the walk or hold ended (for hints) */
  onIdle?(): void;
  stepMs: number;
  now?(): number;
}

/** What the driver tells the player. `blocked`: the tapped tile is a wall, water or plain decoration (no reason is claimed). `unreachable`: a person or thing, or a walkable tile, with no way to it. `gone`: the target is no longer there on arrival. */
export type DriverFeedback = { kind: 'blocked'; x: number; y: number } | { kind: 'unreachable'; x: number; y: number } | { kind: 'gone' };

export const MAX_REPLANS = 2;

export class MoveDriver {
  private follow: Follow | null = null; private intent: TapIntent | null = null; private replans = 0;
  private held: Facing | null = null;
  /** a press that has not stepped yet (`fresh`), and one that was released while still waiting its turn (`queued`): a quick tap is never lost */
  private fresh = false; private queued: Facing | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private lastAt = -1e9;
  private waiters: (() => void)[] = [];
  constructor(private deps: DriverDeps) {}

  private now() { return this.deps.now ? this.deps.now() : Date.now(); }
  get busy() { return !!this.follow || this.held !== null || this.queued !== null; }

  /** Tap a tile: replaces any walk in progress. Returns false when there is no way there. */
  tap(x: number, y: number, intent?: TapIntent): boolean {
    this.cancel();
    if (this.deps.blocked()) return false;
    const plan = this.deps.plan(x, y);
    if (!plan) { const why = this.deps.why?.(x, y); if (why === 'inert') this.deps.feedback?.({ kind: 'blocked', x, y }); else if (why === 'boxed' || why === 'unreachable') this.deps.feedback?.({ kind: 'unreachable', x, y }); return false; }
    this.intent = intent ?? null; this.replans = 0;
    this.follow = startFollow(plan);
    this.kick();
    return true;
  }

  /** Hold a direction (D-pad, keyboard). null releases it. A new hold replaces any tap walk. */
  hold(dir: Facing | null) {
    if (dir) { this.intent = null; if (this.follow) this.follow = abortFollow(this.follow); this.follow = null; }
    if (dir) { this.fresh = dir !== this.held || this.fresh; this.queued = null; }
    else if (this.held && this.fresh) this.queued = this.held;
    this.held = dir;
    if (dir) this.kick(); else if (!this.follow) this.finish();
  }

  cancel() {
    if (this.follow) this.follow = abortFollow(this.follow);
    this.follow = null; this.held = null; this.queued = null; this.fresh = false; this.intent = null;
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
    const dir = this.held ?? this.queued;
    if (dir) {
      this.queued = null; this.fresh = false;
      const r = this.deps.step(dir); this.lastAt = this.now();
      if (r.kind === 'warped' || r.kind === 'gate' || r.kind === 'locked') { this.held = null; this.finish(); return; }
      if (this.held) this.kick(); else this.finish();
      return;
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
    if (a.type === 'interact' && (a.face || f.path.length === 0)) {
      // revalidate on arrival: the person may have walked off, so only act on what is really in front of the hero now
      if (this.intent && this.deps.validate) {
        const v = this.deps.validate(this.intent, a.face);
        if (!v.ok) {
          if (v.replan && this.replans < MAX_REPLANS) { const plan = this.deps.plan(v.replan.x, v.replan.y); if (plan) { this.replans++; this.follow = startFollow(plan); this.kick(); return; } }
          this.intent = null; this.deps.feedback?.({ kind: 'gone' }); this.finish(); return;
        }
      }
      if (a.face) this.deps.face(a.face); this.deps.interact();
    }
    this.intent = null; this.finish();
  }

  /** The A button: act on what is in front, now. */
  press() {
    if (this.deps.blocked()) return;
    this.cancel();
    this.deps.interact();
  }
}
