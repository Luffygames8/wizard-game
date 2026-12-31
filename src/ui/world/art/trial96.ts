/**
 * TRIAL, off unless the address has ?hd=1: the 96x144 south-facing idle sprites (src/art/trial96), three source pixels per logical pixel. The renderer
 * draws the characters on a second canvas at device resolution (the world stays as it is) and places each in the usual 32x48 logical cell, so tiles, camera, input, collision and depth are
 * untouched. The hero also has test walk frames in all four directions; villagers facing any other way, or walking, keep the normal art. Not approved for permanent use.
 */
import heroUrl from '../../../art/trial96/Hero.png';
import marthaUrl from '../../../art/trial96/Martha.png';
import odoUrl from '../../../art/trial96/Odo.png';
import brambleUrl from '../../../art/trial96/Bramble.png';
import wrenUrl from '../../../art/trial96/Wren.png';
import teacherUrl from '../../../art/trial96/Teacher.png';
import curiousUrl from '../../../art/trial96/Curious.png';
import cheerfulUrl from '../../../art/trial96/Cheerful.png';
import leftA from '../../../art/trial96/walk/left_stepA.png';
import leftS from '../../../art/trial96/walk/left_stand.png';
import leftB from '../../../art/trial96/walk/left_stepB.png';
import rightA from '../../../art/trial96/walk/right_stepA.png';
import rightS from '../../../art/trial96/walk/right_stand.png';
import rightB from '../../../art/trial96/walk/right_stepB.png';
import frontS from '../../../art/trial96/walk/front_stand.png';
import backS from '../../../art/trial96/walk/back_stand.png';
import type { Villager } from './villagers';
import { hash } from './hash';

type EightKey = `${'front' | 'back'}_${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7}`;
/** the eight-frame front and back walks, one file each: front_0..7 and back_0..7 */
const WALKS = import.meta.glob('../../../art/trial96/walk/{front,back}_[0-7].png', { eager: true, import: 'default' }) as Record<string, string>;
const eight = (Object.fromEntries(Object.entries(WALKS).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]))) as Record<EightKey, string>;

/** the logical cell and feet anchor every trial sprite is drawn into */
export const CELL = { w: 32, h: 48, ax: 16, ay: 46 } as const;
const URLS = { hero: heroUrl, martha: marthaUrl, odo: odoUrl, bramble: brambleUrl, wren: wrenUrl, teacher: teacherUrl, curious: curiousUrl, cheerful: cheerfulUrl,
  heroLeftA: leftA, heroLeft: leftS, heroLeftB: leftB, heroRightA: rightA, heroRight: rightS, heroRightB: rightB, heroBack: backS, heroFront: frontS, ...eight };
export type TrialKey = keyof typeof URLS;
export type TrialArt = Record<TrialKey, CanvasImageSource>;

/** 'layer' (?hd=1): only the characters are drawn sharp, on their own canvas. 'full' (?hd=full): the first method, the whole picture at device resolution. */
export type TrialMode = 'layer' | 'full';
export const trialRequested = (search = typeof location === 'undefined' ? '' : location.search): TrialMode | null => {
  const v = new URLSearchParams(search).get('hd'); return v === '1' ? 'layer' : v === 'full' ? 'full' : null;
};

const NAMED: Record<string, TrialKey> = { hl_reeve_hollis: 'martha', hl_miller_odo: 'odo', hl_tamer_bramble: 'bramble', hl_herbalist_wren: 'wren' };
/** Whose sprite a villager takes, by who they are; null keeps the stand-in. Which classmate is which in the story is not sent to the renderer, so the trial picks by id. */
export function trialKey(n: Villager): TrialKey | null {
  if (NAMED[n.id]) return NAMED[n.id];
  if (n.young === true) { let k = 0; for (const c of n.id) k = (k * 31 + c.charCodeAt(0)) | 0; return hash(k, 2, 57) < 0.5 ? 'curious' : 'cheerful'; }
  return n.role === 'scholar' ? 'teacher' : null;
}

/** Which trial sprite the hero takes, or null for the normal art. The stride rate is the normal hero's: one step a tile, alternating feet. The side
 * walks have a step frame and a standing frame for each tile; the front and back walks have four frames for each tile, eight for the two steps. */
export function heroTrialKey(facing: string, walk: { f: number; step: number } | null): TrialKey | null {
  const side = facing === 'w' ? 'heroLeft' : facing === 'e' ? 'heroRight' : null;
  if (side) return !walk || walk.f >= 0.5 ? side : `${side}${walk.step % 2 ? 'B' : 'A'}`;
  if (facing !== 's' && facing !== 'n') return null;
  if (!walk) return facing === 's' ? 'heroFront' : 'heroBack';
  return `${facing === 's' ? 'front' : 'back'}_${(walk.step % 2) * 4 + Math.min(3, Math.floor(walk.f * 4))}` as EightKey;
}

export async function loadTrial(): Promise<TrialArt | null> {
  try {
    const list = await Promise.all(Object.entries(URLS).map(([k, url]) => new Promise<[string, HTMLImageElement]>((res, rej) => { const i = new Image(); i.onload = () => res([k, i]); i.onerror = () => rej(new Error(`image failed: ${url}`)); i.src = url; })));
    return Object.fromEntries(list) as unknown as TrialArt;
  } catch (e) { console.warn('trial sprites unavailable:', e); return null; }
}
