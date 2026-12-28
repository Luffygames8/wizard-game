/**
 * P2A-1 "The morning after" (opening-test lives only; docs/P2A1_SPEC.md). Saved state is plain `morning:*` flags plus the generated teacher's id in a flag, so there is no
 * migration and nothing here matters if the code is removed. NPC knowledge is only what was witnessed (the awakening record), told by the hero, or relayed with permission.
 * Scenes are chosen from saved state (never drawn); the teacher is generated from a derived stream, so no ordinary life and no random stream is touched.
 */
import {
  actionInFlight, calendar, CLASS_HOURS, isOpeningLife, markPos, SCHOOL, TEACHER_HOURS, minutesUntilHour, registerAction, registerMapArrival, registerPostAction, registerPresenceProvider, registerSeasonHook, registerTalkProvider, rint,
  setNpcAge, startEvent, withDerivedRng, type RunState,
} from '../../core';
import { generateNpc } from '../social/npcs';
import { awakeningState, CEREMONY_SITE } from '../awakening';
import { installOrchard, mentionScene, orchardScene } from './orchard';
import { adultScene, guardianScene, installPeople } from './people';
import { installWeek } from './week';
import { installSmall } from './small';
import { ADULTS } from './people';
import { installNews, newsScene } from './news';
import { installGrown } from './grown';
import { AFTERNOON_SPOTS, afternoonScene, installAfternoons, isAfternoon, isChildTime, type AfternoonVoice } from './afterschool';

export const MORNING_HOURS = TEACHER_HOURS;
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

/** Four classmate voices, chosen by who the classmate already is (personality), one each in cohort order: no randomness, nothing saved. */
export const VOICES: [string, string[]][] = [
  ['curious', ['curious', 'reckless', 'ambitious']], ['careful', ['cautious', 'honest', 'loyal', 'pious']],
  ['cheery', ['cheerful', 'kind', 'greedy']], ['wry', ['grim', 'proud', 'scheming', 'vengeful']],
];
export function voiceOf(s: RunState, npcId: string): string | undefined {
  const taken = new Set<string>();
  for (const id of awakeningState(s)?.peers ?? []) {
    const traits = s.npcs[id]?.personality ?? [];
    const v = (VOICES.find(([n, t]) => !taken.has(n) && traits.some(x => t.includes(x))) ?? VOICES.find(([n]) => !taken.has(n)) ?? VOICES[0])[0];
    if (id === npcId) return v;
    taken.add(v);
  }
  return undefined;
}
/** Ordinary talk with a classmate: it says nothing about the awakening and gives nothing. */
const smallTalk = (s: RunState, npcId: string) => (inTown(s, npcId) && voiceOf(s, npcId) ? `m_mate_${voiceOf(s, npcId)}_${flag(s, 'lesson') ? 'after' : 'new'}` : undefined);

/** The scene a conversation with this person opens now, or nothing (ordinary small talk). Pure: reads saved state only. */
export function sceneFor(s: RunState, npcId: string): string | undefined {
  const scene = dueScene(s, npcId);
  if (isOpeningLife(s) && inTown(s, npcId)) {
    if (!record(s)) return isChildTime(s) ? eveScene(s, npcId) : undefined;
    // nobody asks a grown person the questions of the morning after
    if (!isChildTime(s)) { const grown = grownScene(s, npcId, scene); if (grown) return grown; }
  }
  if (!isOpeningLife(s) || !record(s) || !inTown(s, npcId)) return scene;
  const adult = adultScene(s, npcId); if (adult) return adult;
  // a classmate who heard the orchard mention says so once, but never in place of the question about the awakening
  const mention = scene?.startsWith('m_peer_ask') ? undefined : mentionScene(s, npcId);
  return mention ?? newsScene(s, npcId, scene) ?? afternoonScene(s, npcId, voiceOf(s, npcId), scene);
}
/** The final evening, before the awakening: the guardian and the classmates are not silent. */
function eveScene(s: RunState, npcId: string) {
  if (npcId === guardianId(s)) return 'eve_guard';
  const v = voiceOf(s, npcId); return v ? `eve_mate_${v}` : undefined;
}
/** Past childhood: stale questions give way to grown lines. The assessment and the teacher keep their own. */
function grownScene(s: RunState, npcId: string, scene: string | undefined) {
  if (newsScene(s, npcId, scene)) return undefined;
  if (npcId === guardianId(s)) return 'grown_guard';
  const v = voiceOf(s, npcId); return v ? `grown_mate_${v}` : undefined;
}
function dueScene(s: RunState, npcId: string): string | undefined {
  if (!isOpeningLife(s) || !record(s)) return undefined;
  if (npcId === teacherId(s)) {
    if (!flag(s, 'met')) return knowledgeOf(s, npcId) === 'relayed' ? 'm_teach_first_relayed' : 'm_teach_first';
    if (knowledgeOf(s, npcId) === 'relayed' && !flag(s, 'ack')) return 'm_teach_relayed_later';
    const o = flag(s, 'orchard');
    if (o === 'accepted') return orchardScene(s);
    if (o === 'declined' || o === 'later') return 'm_teach_reconsider';
    return flag(s, 'lesson') ? 'm_orchard' : 'm_teach_wait';
  }
  if (npcId === guardianId(s)) {
    if (!flag(s, 'guardian')) return knowledgeOf(s, npcId) === 'witnessed' ? 'm_guard_saw' : 'm_guard_unknown';
    return guardianScene(s, npcId, knowledgeOf(s, npcId) === 'unknown' ? 'm_guard_again' : 'm_guard_known');
  }
  if (npcId === witnessPeerId(s)) {
    // an answer belongs to the classmate who was asked: a different witness never claims it
    const p = flag(s, 'asked') === npcId ? flag(s, 'permission') : undefined;
    if (p === 'allowed') return 'm_peer_allowed';
    if (p === 'confidential') return 'm_peer_confidential';
    if (p === 'self') return 'm_peer_self';
    if (flag(s, 'asked') !== npcId && flag(s, 'told:teacher') === 'relayed') return smallTalk(s, npcId);   // someone else already told the teacher with leave
    return flag(s, 'told:teacher') === 'told' ? 'm_peer_ask_told' : 'm_peer_ask';
  }
  return awakeningState(s)!.peers.includes(npcId) ? smallTalk(s, npcId) : undefined;
}

/** The classmates in the schoolroom at this hour (empty outside class hours). */
const inClassroom = (s: RunState, hour = calendar(s).hour) => (hour >= CLASS_HOURS[0] && hour < CLASS_HOURS[1] ? (awakeningState(s)?.peers ?? []).slice(0, 4).filter(id => inTown(s, id)) : []);
/** Where people stand outdoors (paving off the main paths), with a neighbouring tile to use if the hero is standing there. */
const SPOTS = { guardian: [[7, 18], [8, 18]], peer: [[14, 25], [13, 25]] } as const;
const within = (s: RunState, [from, to]: readonly [number, number]) => { const h = calendar(s).hour; return h >= from && h < to; };
/** A schoolroom anchor, or the tile beside it (towards the wall) when the hero is standing on it. */
function roomSpot(anchor: string): [readonly [number, number], readonly [number, number]] {
  const p = markPos(SCHOOL.map, anchor)!; const left = !anchor.startsWith('teacher') && p.x < 5;
  return [[p.x, p.y], [left ? p.x - 1 : p.x + 1, p.y]];
}
/** Everyone this system draws on a map now: each person is on exactly one map at any hour. */
function placed(s: RunState, mapId: string): [string | undefined, readonly [readonly [number, number], readonly [number, number]]][] {
  if (!within(s, TEACHER_HOURS)) return [];
  const inClass = within(s, CLASS_HOURS); const peers = awakeningState(s)!.peers;
  if (mapId === 'millbrook') {
    // S1: in the afternoon the curious and the cheery classmate have places of their own (a witness among them is there, not at the witness's spot)
    const after = isAfternoon(s) ? (Object.keys(AFTERNOON_SPOTS) as AfternoonVoice[]).map(v => [peers.find(id => voiceOf(s, id) === v), AFTERNOON_SPOTS[v]] as const) : [];
    const witness = witnessPeerId(s);
    return [[guardianId(s), SPOTS.guardian], ...(inClass || after.some(([id]) => id === witness) ? [] : [[witness, SPOTS.peer] as [string | undefined, typeof SPOTS.peer]]), ...after.map(([id, p]) => [id, p] as [string | undefined, typeof p])];
  }
  if (mapId === SCHOOL.map) return [[teacherId(s), roomSpot('teacher')], ...inClassroom(s).map(id => [id, roomSpot(`pupil${peers.indexOf(id) + 1}`)] as [string, ReturnType<typeof roomSpot>])];
  return [];
}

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
      if (!isOpeningLife(s) || !record(s) || s.location !== CEREMONY_SITE.location) return 'hidden';
      const h = calendar(s).hour; return h >= MORNING_HOURS[1] || h < MORNING_HOURS[0] ? true : 'It is not night.';
    },
    run: () => ({ ok: true, msg: 'You go home and sleep. It is morning.' }),
  });
  // after the awakening hook (55): the teacher exists from the first morning
  registerSeasonHook('morning', 56, ensureTeacher);
  registerMapArrival('morning', (s, mapId) => { if (mapId === SCHOOL.map) ensureTeacher(s); });
  registerPostAction('morning', s => {
    ensureTeacher(s);   // opening saves made before this system existed get their teacher at the next action
    // remember who is asking permission: a fresh question to a new classmate starts without the old answer
    if (actionInFlight()?.id === 'spatial_talk' && s.pending?.npc && /^m_peer_ask/.test(s.pending.id) && flag(s, 'asked') !== s.pending.npc) { s.flags['morning:asked'] = s.pending.npc; delete s.flags['morning:permission']; }
    // S2: the teacher knows the lessons they themselves taught
    if (actionInFlight()?.id === 'child_lessons' && isOpeningLife(s) && inTown(s, teacherId(s))) { const k = `know:${teacherId(s)}:lessons`; s.flags[k] = ((s.flags[k] as number | undefined) ?? 0) + 1; }
    // the existing free lesson, once, after meeting the teacher: then the orchard question
    if (actionInFlight()?.id === 'child_lessons' && isOpeningLife(s) && flag(s, 'met') && !flag(s, 'lesson') && !s.pending && s.location === CEREMONY_SITE.location && inTown(s, teacherId(s))) {
      s.flags['morning:lesson'] = true; startEvent(s, 'm_orchard', teacherId(s));
    }
  });
  registerTalkProvider('morning', sceneFor);
  installPeople();
  installOrchard(teacherId, s => inTown(s, teacherId(s)), inClassroom);
  installAfternoons();
  installWeek(teacherId, s => inTown(s, teacherId(s)));
  // before the small moments, so a morning that brings the notice brings nothing else
  installNews(teacherId, guardianId);
  installGrown(guardianId);
  installSmall((s, who) => (who === 'guardian' ? guardianId(s) : who === 'teacher' ? teacherId(s) : who === 'classmate' ? awakeningState(s)?.peers.find(id => inTown(s, id)) : Object.keys(ADULTS).find(id => `adult:${id}` === who)));
  registerPresenceProvider('morning', (s, mapId) => {
    if (s.location !== CEREMONY_SITE.location || !isOpeningLife(s) || !record(s)) return [];
    const sp = s.sys.spatial as { map?: string; x?: number; y?: number } | undefined;
    return placed(s, mapId).filter(([id]) => inTown(s, id)).map(([id, [a, b]]) => {
      const [x, y] = sp?.map === mapId && sp.x === a[0] && sp.y === a[1] ? b : a; const n = s.npcs[id!];
      return { id: n.id, name: n.name, role: n.role, young: n.young, x, y, facing: 's' as const };
    });
  });
}
