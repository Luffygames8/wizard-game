/**
 * P2A-1 "The morning after" (opening-test lives only; docs/P2A1_SPEC.md). Saved state is plain `morning:*` flags plus the generated teacher's id in a flag, so there is no
 * migration and nothing here matters if the code is removed. NPC knowledge is only what was witnessed (the awakening record), told by the hero, or relayed with permission.
 * Scenes are chosen from saved state (never drawn); the teacher is generated from a derived stream, so no ordinary life and no random stream is touched.
 */
import {
  actionInFlight, calendar, isOpeningLife, minutesUntilHour, registerAction, registerPostAction, registerPresenceProvider, registerSeasonHook, registerTalkProvider, rint,
  setNpcAge, startEvent, withDerivedRng, type RunState,
} from '../../core';
import { generateNpc } from '../social/npcs';
import { awakeningState, CEREMONY_SITE } from '../awakening';

export const MORNING_HOURS = [6, 20] as const;
const flag = (s: RunState, k: string) => s.flags[`morning:${k}`];
const inTown = (s: RunState, id: string | undefined) => !!id && !!s.npcs[id]?.alive && s.npcs[id].location === CEREMONY_SITE.location;
const record = (s: RunState) => awakeningState(s)?.people.hero;

export const teacherId = (s: RunState) => flag(s, 'teacher') as string | undefined;
export const guardianId = (s: RunState) => awakeningState(s)?.household[0];
/** The classmate who saw it: the first living peer still in town who is on the witness list. None means no one can be asked or quoted. */
export function witnessPeerId(s: RunState): string | undefined {
  const r = record(s), st = awakeningState(s); if (!r || !st) return undefined;
  return st.peers.find(id => r.witnesses.includes(id) && inTown(s, id));
}
export type Knowledge = 'witnessed' | 'told' | 'relayed' | 'unknown';
/** What a person knows about the awakening. Never the talents: no one learns those from this. */
export function knowledgeOf(s: RunState, npcId: string): Knowledge {
  if (record(s)?.witnesses.includes(npcId)) return 'witnessed';
  const role = npcId === teacherId(s) ? 'teacher' : npcId === guardianId(s) ? 'guardian' : undefined;
  const v = role ? flag(s, `told:${role}`) : undefined; return v === 'told' || v === 'relayed' ? v : 'unknown';
}

/** The scene a conversation with this person opens now, or nothing (ordinary small talk). Pure: reads saved state only. */
export function sceneFor(s: RunState, npcId: string): string | undefined {
  if (!isOpeningLife(s) || !record(s)) return undefined;
  if (npcId === teacherId(s)) {
    if (!flag(s, 'met')) return knowledgeOf(s, npcId) === 'relayed' ? 'm_teach_first_relayed' : 'm_teach_first';
    if (knowledgeOf(s, npcId) === 'relayed' && !flag(s, 'ack')) return 'm_teach_relayed_later';
    const o = flag(s, 'orchard');
    if (o === 'accepted') return 'm_teach_accepted';
    if (o === 'declined' || o === 'later') return 'm_teach_reconsider';
    return flag(s, 'lesson') ? 'm_orchard' : 'm_teach_wait';
  }
  if (npcId === guardianId(s)) {
    if (!flag(s, 'guardian')) return knowledgeOf(s, npcId) === 'witnessed' ? 'm_guard_saw' : 'm_guard_unknown';
    return knowledgeOf(s, npcId) === 'unknown' ? 'm_guard_again' : 'm_guard_known';
  }
  if (npcId === witnessPeerId(s)) {
    // an answer belongs to the classmate who was asked: a different witness never claims it
    const p = flag(s, 'asked') === npcId ? flag(s, 'permission') : undefined;
    if (p === 'allowed') return 'm_peer_allowed';
    if (p === 'confidential') return 'm_peer_confidential';
    if (p === 'self') return 'm_peer_self';
    if (flag(s, 'asked') !== npcId && flag(s, 'told:teacher') === 'relayed') return undefined;   // someone else already told the teacher with leave
    return flag(s, 'told:teacher') === 'told' ? 'm_peer_ask_told' : 'm_peer_ask';
  }
  return undefined;
}

/** Where the morning's people stand (paving tiles off the main paths), with a neighbouring tile to use if the hero is standing there. */
const SPOTS = { guardian: [[19, 8], [20, 8]], peer: [[13, 13], [12, 13]], teacher: [[18, 13], [19, 13]] } as const;
const morningHours = (s: RunState) => { const h = calendar(s).hour; return h >= MORNING_HOURS[0] && h < MORNING_HOURS[1]; };

function ensureTeacher(s: RunState) {
  if (!isOpeningLife(s) || !record(s) || teacherId(s)) return;
  const id = withDerivedRng(s, 'opening:teacher', () => { const t = generateNpc(s, { location: CEREMONY_SITE.location, role: 'scholar' }); setNpcAge(s, t, 30 + rint(s, 0, 25)); t.young = false; return t.id; });
  s.flags['morning:teacher'] = id;
}

export function install() {
  registerAction({
    id: 'opening_go_home', name: 'Go home and sleep until morning', category: 'self', slots: 0,
    desc: 'Go home, sleep, and come back out at six. It costs nothing.',
    minutes: s => minutesUntilHour(s, MORNING_HOURS[0]),
    available: s => {
      if (!isOpeningLife(s) || !record(s)) return 'hidden';
      const h = calendar(s).hour; return h >= MORNING_HOURS[1] || h < MORNING_HOURS[0] ? true : 'It is not night.';
    },
    run: () => ({ ok: true, msg: 'You go home and sleep. It is morning.' }),
  });
  // after the awakening hook (55): the teacher exists from the first morning
  registerSeasonHook('morning', 56, ensureTeacher);
  registerPostAction('morning', s => {
    ensureTeacher(s);   // opening saves made before this system existed get their teacher at the next action
    // remember who is asking permission: a fresh question to a new classmate starts without the old answer
    if (actionInFlight()?.id === 'spatial_talk' && s.pending?.npc && /^m_peer_ask/.test(s.pending.id) && flag(s, 'asked') !== s.pending.npc) { s.flags['morning:asked'] = s.pending.npc; delete s.flags['morning:permission']; }
    // the existing free lesson, once, after meeting the teacher: then the orchard question
    if (actionInFlight()?.id === 'child_lessons' && isOpeningLife(s) && flag(s, 'met') && !flag(s, 'lesson') && !s.pending && s.location === CEREMONY_SITE.location && inTown(s, teacherId(s))) {
      s.flags['morning:lesson'] = true; startEvent(s, 'm_orchard', teacherId(s));
    }
  });
  registerTalkProvider('morning', sceneFor);
  registerPresenceProvider('morning', (s, mapId) => {
    if (mapId !== 'millbrook' || s.location !== CEREMONY_SITE.location || !isOpeningLife(s) || !record(s) || !morningHours(s)) return [];
    const sp = s.sys.spatial as { map?: string; x?: number; y?: number } | undefined;
    const who = [['guardian', guardianId(s)], ['peer', witnessPeerId(s)], ['teacher', teacherId(s)]] as const;
    return who.filter(([, id]) => inTown(s, id)).map(([role, id]) => {
      const [a, b] = SPOTS[role]; const [x, y] = sp?.map === mapId && sp.x === a[0] && sp.y === a[1] ? b : a; const n = s.npcs[id!];
      return { id: n.id, name: n.name, role: n.role, x, y, facing: 's' as const };
    });
  });
}
