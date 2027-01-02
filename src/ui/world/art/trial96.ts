/**
 * The characters that have 96x144 art (three source pixels per logical pixel). The renderer draws the characters on a second canvas at device resolution
 * (the world stays as it is) and places each in the usual 32x48 logical cell, so tiles, camera, input, collision and depth are untouched.
 * The hero (src/art/hero, V8) is the standard. The villager sprites (src/art/trial96) are still a TRIAL, shown only with ?hd=1.
 * ?hd=0 turns the whole layer off and draws the small art.
 */
import marthaUrl from '../../../art/trial96/Martha.png';
import odoUrl from '../../../art/trial96/Odo.png';
import brambleUrl from '../../../art/trial96/Bramble.png';
import wrenUrl from '../../../art/trial96/Wren.png';
import teacherUrl from '../../../art/trial96/Teacher.png';
import curiousUrl from '../../../art/trial96/Curious.png';
import cheerfulUrl from '../../../art/trial96/Cheerful.png';
import type { Villager } from './villagers';
import { hash } from './hash';

type Dir = 's' | 'w' | 'e' | 'n';
type HeroKey = `hero_${Dir}_${'idle' | 'stepA' | 'stepB'}`;
const HERO_FILES = import.meta.glob('../../../art/hero/hero_*.png', { eager: true, import: 'default' }) as Record<string, string>;
const heroUrls = Object.fromEntries(Object.entries(HERO_FILES).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url])) as Record<HeroKey, string>;

/** the logical cell and feet anchor every trial sprite is drawn into */
export const CELL = { w: 32, h: 48, ax: 16, ay: 46 } as const;
const URLS = { martha: marthaUrl, odo: odoUrl, bramble: brambleUrl, wren: wrenUrl, teacher: teacherUrl, curious: curiousUrl, cheerful: cheerfulUrl, ...heroUrls };
export type TrialKey = keyof typeof URLS;
export type TrialArt = Record<TrialKey, CanvasImageSource>;

/** 'layer' (the normal way): only the characters are drawn sharp, on their own canvas. 'full' (?hd=full): the first method, the whole picture at device resolution. */
export type TrialMode = 'layer' | 'full';
const here = () => (typeof location === 'undefined' ? '' : location.search);
export const trialRequested = (search = here()): TrialMode | null => {
  const v = new URLSearchParams(search).get('hd'); return v === '0' ? null : v === 'full' ? 'full' : 'layer';
};
/** The villager sprites are not approved yet: shown only when asked for. */
export const villagerTrial = (search = here()) => ['1', 'full'].includes(new URLSearchParams(search).get('hd') ?? '');

const NAMED: Record<string, TrialKey> = { hl_reeve_hollis: 'martha', hl_miller_odo: 'odo', hl_tamer_bramble: 'bramble', hl_herbalist_wren: 'wren' };
/** Whose sprite a villager takes, by who they are; null keeps the stand-in. Which classmate is which in the story is not sent to the renderer, so the trial picks by id. */
export function trialKey(n: Villager): TrialKey | null {
  if (NAMED[n.id]) return NAMED[n.id];
  if (n.young === true) { let k = 0; for (const c of n.id) k = (k * 31 + c.charCodeAt(0)) | 0; return hash(k, 2, 57) < 0.5 ? 'curious' : 'cheerful'; }
  return n.role === 'scholar' ? 'teacher' : null;
}

/** The hero's frame, in the normal rhythm: one step a tile, a contact frame for the first half of it (alternating feet), then standing. */
export function heroTrialKey(facing: string, walk: { f: number; step: number } | null): TrialKey | null {
  if (facing !== 's' && facing !== 'w' && facing !== 'e' && facing !== 'n') return null;
  return `hero_${facing}_${!walk || walk.f >= 0.5 ? 'idle' : walk.step % 2 ? 'stepB' : 'stepA'}`;
}

export async function loadTrial(): Promise<TrialArt | null> {
  try {
    const list = await Promise.all(Object.entries(URLS).map(([k, url]) => new Promise<[string, HTMLImageElement]>((res, rej) => { const i = new Image(); i.onload = () => res([k, i]); i.onerror = () => rej(new Error(`image failed: ${url}`)); i.src = url; })));
    return Object.fromEntries(list) as unknown as TrialArt;
  } catch (e) { console.warn('trial sprites unavailable:', e); return null; }
}
