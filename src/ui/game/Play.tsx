/**
 * The play shell. A mapped place is a full-screen world with overlay controls and nothing else on screen. Start opens the compact menu
 * (Character, Bag, Map, Journal, Records, Save, Settings); each entry is a themed page with its own Back. The general Actions page is only the
 * temporary compatibility screen for places that have no map yet (and dungeon delves); it is not reachable from a mapped place.
 */
import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import {
  choiceViews, actionMenu, doAction, activitySeq, activitySince, formatDuration, closeEvent, declineEvent, afterChange, find, all, get, getMeter, resMax, seasonName, year, totalMinutes, formatTime, ageYears, COMING_OF_AGE, log, calendar, isOpeningLife,
  SLOTS_PER_SEASON, type RunState, type ActionMenuEntry, type ActionOptionView, ackDebtNotice, debtNotice,
} from '../../core';
import { closeRoom, dismissReport, delveView } from '../../systems/dungeons';
import { hasMap } from '../../systems/spatial';
import { awakeningState, heroPlace } from '../../systems/awakening';
import AwakeningPage from '../rpg/AwakeningPage';
import DebtNotice from '../rpg/DebtNotice';
import WeekPage from '../rpg/WeekPage';
import CampusPage from '../rpg/CampusPage';
import { campusView, campusOf } from '../../systems/institutions';
import { lastRoutine, routineOpen, type RoutinePlan, type WeekPlan } from '../../systems/morning/week';
import { nextHint } from '../onboarding/hints';
import WorldScreen from '../world/WorldScreen';
import { loadSettings, saveSettings, type UiSettings } from '../settings';
import { autosave, ACTION_TABS, CATEGORY_NAMES, slotText, nice } from './engine';
import EventModal, { VictoryCard } from './EventModal';
import { DialogueBox } from '../rpg/dialogue/DialogueBox';
import { knownPlaces, type Place } from '../rpg/places/goTo';
import { passedNotice } from './passed';
import { changes, finished, movedOn, laterLine, leadLine, noteOffered, offeredLeads, planLead, snapshot, type Snapshot, offerTimes, countOffer, stepOf } from '../onboarding/afterPlan';
import { before, consequences } from '../onboarding/consequences';
import { foldRefused } from '../world/Panels';
import { walkFor } from '../rpg/opportunities/walk';
import { firstDaysGoal } from '../onboarding/firstDays';
import { talentLine } from '../rpg/talentLine';
import { progressLines, progressSnap, type ProgressSnap } from '../onboarding/progress';
import { currentGoal, firstTelling } from '../onboarding/goal';
import { replyMemory, soleAnswer } from '../rpg/dialogue/seenReplies';
import Sheet, { Bar } from './Sheet';
import { foldChildRefusals } from './childActions';
import StartMenu, { type StartPage } from '../rpg/StartMenu';
import BagPage from '../rpg/BagPage';
import CharacterPage from '../rpg/char/CharacterPage';
import { SavePage, SettingsPage } from '../rpg/pages';
import { MapPage } from '../rpg/map/MapPage';
import { JournalPage } from '../rpg/journal/JournalPage';
import RecordsPage from '../rpg/RecordsPage';
import OpportunitiesPage from '../rpg/opportunities/OpportunitiesPage';
import { currentOpportunities, rowPerson, type Opportunity } from '../rpg/opportunities/source';
import { installKeyRouting } from '../rpg/input';
import { BottomPanel, ChoiceRows, type MenuEntry } from '../rpg/components';
import { useToast } from './App';
import { command, decide, reopen, type Driven, type FightState } from './fightDriver';
import { FightReport, PrepareScreen, RoundScreen } from '../rpg/FightScreen';
import type { Trigger } from '../../core/commands';

const RES_COLORS: Record<string, string> = {
  health: '#d9485f', stamina: '#e0a030', sanity: '#5fa8e8', mana: '#8a6cff', vigor: '#e0703a', focus: '#3fbf9f', heat: '#ff7a30',
  bond: '#7cdc8a', devotion: '#f0d060', corruption: '#9a3ad0', toxicity: '#6ac040',
};
const LIMITED = ['corruption', 'toxicity'];
const HEADLINE_METERS = ['fame', 'honor', 'morality', 'infamy', 'prestige', 'influence'];

type Page = null | StartPage;
/** Actions big enough to be told back in full rather than as one passing notice. */
const SUMMED_UP = ['end_season', 'come_of_age'];

/** Start-menu entries that run an ordinary action, for opening-test lives in the walking world. */
const FROM_MENU = { apply: 'academy_send_application', trial: 'academy_trial', accept_offer: 'academy_set_out', decline: 'academy_decline', travel_back: 'academy_travel_back', calling: 'come_of_age', deliver: 'career_deliver', visit: 'career_visit', lead: 'career_lead', conclude: 'career_conclude', drop: 'career_drop', rest: 'rest', season: 'end_season', repay: 'repay_debt', spar: 'child_spar', apprentice: 'appr_take' } as const;
const FROM_MENU_LABELS: Record<keyof typeof FROM_MENU, string> = { apply: 'Apply to an academy', trial: 'Sit an academy’s trial', decline: 'Turn down an offer', accept_offer: 'Accept an offer of a place', travel_back: 'Travel back to the academy', calling: 'Take up a calling', deliver: 'Deliver work you were asked for', visit: 'Work with the animal in your care', lead: 'Follow a lead', conclude: 'Give your answer', drop: 'Give up a piece of work', rest: 'Rest', season: 'Let the season pass', repay: 'Repay what you owe', spar: 'Spar under watch', apprentice: 'Take a promising youngster as apprentice' };

export default function Play({ run: s, onEnd, onQuit, onLoadRun }: { run: RunState; onEnd: (s: RunState) => void; onQuit: () => void; onLoadRun: (run: RunState) => void }) {
  const [, force] = useReducer((x: number) => x + 1, 0);
  const { toast } = useToast();
  // the year-end awakening (opening-test lives): say what happened, once, when it happens during play (not again when a saved life is loaded after it)
  /** the season the awakening was noticed in: the chip is news for that season only */
  const [freshlyAwake, setFreshlyAwake] = useState<number>();
  const awakened = awakeningState(s)?.people.hero; const awakenedSeen = useRef(!!awakened);
  useEffect(() => {
    if (!awakened || awakenedSeen.current) return; awakenedSeen.current = true; setFreshlyAwake(s.clock.turn);
    const how = awakened.ceremony === 'attended' ? 'in the square' : awakened.ceremony === 'transit' ? 'on the road' : 'away from the square';
    const who = awakened.witnesses.length ? `${awakened.witnesses.length} with you` : 'no one with you';
    toast(`You awaken ${how}, ${who}. Your gifts are now known to you (see Character). Open Start to go home and sleep.`, 'good');
  }, [awakened, toast]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openHint, setOpenHint] = useState<string>();
  const [page, setPage] = useState<Page>(null);
  const [settings, setSettings] = useState<UiSettings>(() => loadSettings());
  const [actTab, setActTab] = useState('main');
  const [picker, setPicker] = useState<ActionMenuEntry | null>(null);
  const [replies] = useState(() => replyMemory());
  // the player asked to look at something: its words are what they came for, so they are never passed over
  const looking = useRef(false);
  const [walkTo, setWalkTo] = useState<Place | null>(null);
  const walked = useCallback(() => setWalkTo(null), []);
  /** the card after planned time or a finished outing: what changed, and the lead offered. It goes with the next action or a tap */
  const [planned, setPlanned] = useState<{ title?: string; lines: string[]; leadId?: string }>();
  const [summary, setSummary] = useState<{ title: string; lines: string[] } | null>(null);

  /** Run an engine call safely, then save and re-render. */
  // the highest Activity Log entry already announced: one consolidated notice per decision, for milestones only, never while an event card is open
  const announced = useRef(activitySeq(s));
  const act = (f: () => void) => {
    try { f(); } catch (e) { console.error(e); toast(`Error: ${(e as Error).message}`, 'bad'); }
    try { autosave(s); } catch { /* ignore */ }
    if (!s.pending) {
      const fresh = activitySince(s, announced.current).filter(e => e.i === 2);
      announced.current = activitySeq(s);
      if (fresh.length) toast(`${fresh[fresh.length - 1].x}${fresh.length > 1 ? ` (and ${fresh.length - 1} more in Records)` : ''}`, fresh[fresh.length - 1].tone === 'bad' ? 'bad' : 'good');
    }
    force();
    if (s.status === 'ended' && !reportDue.current) setTimeout(() => onEnd(s), 50);
  };
  // a fight that is waiting for the player (or has just ended) takes over the screen
  const [fight, setFightState] = useState<FightState | null>(null);
  const read = useRef(0);            // how many of this decision's results have been read
  const reportDue = useRef(false);   // a result is waiting to be read: the end screen waits for it
  const setFight = (f: FightState | null) => { if (!f) read.current = 0; reportDue.current = !!f?.report && f.report.length > read.current; setFightState(f); };
  const unread = fight?.report?.slice(read.current) ?? [];
  /** how things stood when the fight on screen began, to say at the end what it brought */
  const fightStart = useRef<{ state: Snapshot; progress: ProgressSnap }>();
  useEffect(() => { const was = { state: snapshot(s), progress: progressSnap(s) }; const r = reopen(s); if (r) { fightStart.current ??= was; setFight(r.fight); if (r.done && !r.done.ok) toast(r.done.msg ?? 'That fight could not be restored.', 'bad'); try { autosave(s); } catch { /* ignore */ } force(); } }, [s, toast]);
  /** Every decision that may lead to a fight goes through here. Undefined means a fight has begun and will finish it. */
  const drive = (t: Trigger): (Driven & { stored: boolean }) | undefined => {
    const was = { state: snapshot(s), progress: progressSnap(s) };
    const r = decide(s, t); if (r.fight) { fightStart.current ??= was; setFight(r.fight); }
    return r.done && { ...r.done, stored: r.stored };
  };
  const send = (c: Parameters<typeof command>[2]) => act(() => {
    if (!fight) return;
    const r = command(s, fight.index, c, () => { try { autosave(s); } catch { /* ignore */ } });
    if (!r) return;
    setFight(r.fight);
    if (r.done && !r.done.ok) toast(r.done.msg ?? 'That cannot be done now.', 'bad');
  });
  const told = (r: Driven | undefined) => { if (r && !r.ok) toast(r.msg ?? 'That cannot be done now.', 'bad'); };
  const perform = (id: string, params?: unknown) => act(() => {
    looking.current = id === 'spatial_look';
    setPlanned(undefined);
    // learnt by doing: the hint about getting about has nothing left to say once someone or something has been walked up to
    if ((id === 'spatial_talk' || id === 'spatial_look') && !settings.seenHints.includes('move')) changeSettings({ ...settings, seenHints: [...settings.seenHints, 'move'] });
    const before = activitySeq(s); const earlier = id === 'end_season' ? snapshot(s) : undefined; const from = { minutes: totalMinutes(s), season: calendar(s).season };
    const had = safe(() => currentOpportunities(s)) ?? [];
    const grew = progressSnap(s);
    const r = drive({ kind: 'action', args: [id, params] });
    if (!r) { setPicker(null); return; }
    if (!r.ok) { toast(r.msg ?? 'You cannot do that now.', 'bad'); return; }
    if (r.msg && !r.stored) log(s, r.msg, 'info');    // the engine log keeps it; the player-facing Activity Log and its one notice come from the decision's outcomes
    // a conversation that opens no scene still answers on screen ("has nothing new to say")
    if (id === 'spatial_talk' && r.msg && !s.pending) toast(r.msg, 'info');
    if (SUMMED_UP.includes(id)) {
      const lines = activitySince(s, before).map(e => e.x);
      if (lines.length) { setSummary({ title: id === 'end_season' ? 'The season passed' : 'Your calling', lines }); announced.current = activitySeq(s); }
      else { const said = passedNotice({ msg: r.msg, stored: false, minutes: totalMinutes(s) - from.minutes, seasonBefore: from.season, season: calendar(s).season }); if (said) toast(said, 'info'); }
    } else {
      // days can go by inside one action (tales, drill, a week of study): say what came of it and how long it took
      const said = passedNotice({ msg: r.msg, notes: r.notes, stored: r.stored || !!s.pending, minutes: totalMinutes(s) - from.minutes, seasonBefore: from.season, season: calendar(s).season });
      // what the practice did for the discipline behind it, so effort is seen to count
      const gained = s.pending ? [] : progressLines(grew, s);
      if (said || gained.length) toast([said, ...gained].filter(Boolean).join(' '), 'info');
    }
    if (earlier) afterTime(earlier, grew);
    else if (!s.pending) offerNext(had, (params as { npc?: string } | undefined)?.npc);
    setPicker(null);
  });
  const onAction = (a: ActionMenuEntry) => {
    if (!a.ok) { toast(a.why ?? 'Not available', 'bad'); return; }
    if (a.hasOptions && a.options && a.options.length) { setPicker(a); return; }
    perform(a.id);
  };

  let menuList: ActionMenuEntry[] = [];
  const loc = find('location', s.location);
  const region = loc ? find('region', loc.region) : undefined;
  const delve = s.sys.dungeons ? safe(() => delveView(s)) : undefined;
  const mapped = hasMap(s.location);
  const inWorld = mapped && !delve;
  // the action list costs some 10 ms on a desktop and several times that on a phone, so a walking world works it out only when something shows it
  if (!inWorld || menuOpen || page || picker || debtNotice(s)) { try { menuList = actionMenu(s); } catch (e) { console.error(e); } }
  // read once, by any way in, the news is old
  useEffect(() => { if (page === 'awakening') setFreshlyAwake(undefined); }, [page]);
  // arriving somewhere new (travel by any route) returns to the game itself
  useEffect(() => { setPage(null); setMenuOpen(false); }, [s.location]);
  useEffect(() => installKeyRouting(), []);
  const changeSettings = (next: UiSettings) => { setSettings(next); saveSettings(next); };
  // the opening test's two contextual entries: the result (always, for review) and waiting for midnight (only while the awakening is still to come)
  const can = (id: string) => menuList.some(a => a.id === id && a.ok);
  // a successor keeps the opening rules but has no awakening of the opening's own
  const openingEntries = isOpeningLife(s) ? [
    ...(can('opening_go_home') ? [{ id: 'go_home' as const, label: 'Go home and sleep until morning', icon: 'star' }] : []),
    ...(safe(() => routineOpen(s)) ? [{ id: 'week' as const, label: 'Plan your time', icon: 'star' }] : []),
    // the walking world has no action list, so these appear here when they can be done
    ...Object.entries(FROM_MENU).filter(([id, action]) => (can(action) || (id === 'repay' && s.debt.amount > 0)) && (!['rest', 'end_season'].includes(action) || ageYears(s) >= COMING_OF_AGE)).map(([id]) => ({ id: id as keyof typeof FROM_MENU, label: id === 'repay' ? `Repay what you owe (${s.debt.amount} gold)` : FROM_MENU_LABELS[id as keyof typeof FROM_MENU], icon: 'star' })),
    ...(awakeningState(s)?.opening ? [{ id: 'awakening' as const, label: 'Awakening', icon: 'journal' }] : []),
    // skipping the evening comes after everything else, so it is never the first thing under a finger
    ...(!awakened && can('opening_wait_awakening') ? [{ id: 'wait_awakening' as const, label: 'Wait until the awakening', icon: 'star', hint: heroPlace(s).kind === 'plaza' ? 'Here: you will be at the ceremony' : 'Here: you will be away from the ceremony' }] : []),
  ] : [];
  // S13: the Academy page, for any life that studies (or studied) at a campus
  const campus = safe(() => campusView(s));
  const opportunities = safe(() => currentOpportunities(s)) ?? [];
  const startEntries = [...(opportunities.length ? [{ id: 'opportunities' as const, label: 'Opportunities', icon: 'map' }] : []), ...(campus ? [{ id: 'campus' as const, label: 'Academy', icon: 'journal' }] : []), ...openingEntries];
  // after a scene is closed a running term goes on by itself; it never answers anything
  const resumeTerm = () => { if (campusOf(s)?.term && !debtNotice(s) && !s.pending && !s.queue.length && s.status === 'active') { const r = drive({ kind: 'action', args: ['campus_term', {}] }); if (r?.ok && r.msg && !s.pending) toast(r.msg, 'info'); } };
  const owing = fight ? undefined : debtNotice(s);   // the notice waits for the fight to end
  const pausedWorld = !!summary || menuOpen || !!page || !!picker || !!owing || !!fight;
  const covered = !!owing || !!fight;   // nothing else is on screen to be reached by a tap or a key
  const sole = () => {
    if (!s.pending || s.pending.result || s.sys.fight) return null;
    const only = soleAnswer(choiceViews(s), get('event', s.pending.id).text);
    return only && { ...only, event: `scene:${s.pending.id}` };
  };
  const [changed, setChanged] = useState<{ scene: string; lines: string[] }>();
  const answer = (i: number) => act(() => {
    const scene = s.pending?.id; const npc = s.pending?.npc ? s.npcs[s.pending.npc] : undefined;
    const was = before(s);
    told(drive({ kind: 'choice', args: [i] }));
    const r = s.pending?.result;
    // the engine's own notes are not said twice
    const lines = r && scene ? consequences(was, s, npc?.name, r.notes) : [];
    setChanged(lines.length ? { scene: scene!, lines } : undefined);
    // a reply already read, with nothing to report, does not need its page again
    if (scene && r && s.pending?.id === scene && replies.passes(scene, r) && settings.quickReplies) {
      closeEvent(s); toast(`${npc?.name ?? get('event', scene).title}: ${[r.text, ...lines].join(' ')}`, 'info'); resumeTerm();
    }
  });
  // a scene with one possible answer, read and answered before in the same words, answers itself
  useEffect(() => {
    if (!s.pending) looking.current = false;
    if (!settings.quickReplies || covered || looking.current) return;
    const only = sole();
    if (only && replies.has(only.event, only.key)) answer(only.index);
  });
  // while the first days are still being found, skipping time and leaving for an academy are not the first things offered
  const later = (id: string) => (id === 'week' || id === 'apply') && !!safe(() => firstDaysGoal(s));
  // an outing is finished inside its scenes: compare the list before the first of them with the list once they are all closed
  const scene = useRef<{ before: Snapshot; rows: Opportunity[]; npc?: string }>();
  useEffect(() => {
    if (s.pending) { scene.current ??= { before: snapshot(s), rows: safe(() => currentOpportunities(s)) ?? [], npc: s.pending.npc }; return; }
    const was = scene.current; scene.current = undefined;
    const done = was && finished(was.rows, safe(() => currentOpportunities(s)) ?? [])[0];
    if (was && !done) offerNext(was.rows, was.npc);
    if (was && done) { const after = laterLine(done); setPlanned({ title: `${done.state === 'done' ? 'Finished' : 'Done for now'}: ${done.title}`, lines: [...changes(was.before, s), ...(after ? [after] : [])] }); }
  }, [s.pending, s]);
  // a new goal is announced once, when the screen is free; the Start menu keeps it in view
  const goal = safe(() => currentGoal(s, opportunities));
  const told_goal = useRef<string | undefined>(undefined);
  /** set while a card offering the next walk is up */
  const offering = useRef(false);
  useEffect(() => {
    // not over an open menu or page, where it would sit on the way out (the menu shows the goal itself)
    if (s.pending || covered || menuOpen || page || picker || goal === told_goal.current) return;
    told_goal.current = goal;
    if (goal && !offering.current && firstTelling(s.runId, goal)) toast(`Next: ${goal}`, 'info');   // not said twice: the card with its walk button says it
  }, [goal, s.pending, covered, menuOpen, page, picker, s, toast]);
  const hint = settings.hints && !covered && !s.pending && !s.queue.length && !menuOpen && !page && !picker ? safe(() => nextHint(s, settings.seenHints)) : undefined;
  /** work just taken on, or moved to its next step, offers the walk where the hero stands (not back to whoever they are with) */
  function offerNext(had: Opportunity[], with_?: string) {
    const next = movedOn(had, safe(() => currentOpportunities(s)) ?? []);
    offering.current = !!next && !!walkTarget(next) && rowPerson(s, next)?.id !== with_;
    if (offering.current) setPlanned({ title: 'Next', lines: [], leadId: next!.id });
  }
  // one tap to go on with the routine last chosen; it stops for the same things and answers nothing
  const carry = !covered && !s.pending && !s.queue.length && !menuOpen && !page && !picker && !s.flags['plan:held'] && safe(() => routineOpen(s)) ? safe(() => lastRoutine(s)) : undefined;
  /** the card after time has been let pass: a child's plan, or a grown character's season */
  const afterTime = (before: Snapshot, grew?: ProgressSnap) => {
    const lead = planLead(safe(() => currentOpportunities(s)) ?? [], s.location, offeredLeads(s.runId), offerTimes(s.runId));
    if (lead) { noteOffered(s.runId, lead.id); countOffer(s.runId, stepOf(lead)); }
    setPlanned({ lines: [...changes(before, s), ...(grew ? progressLines(grew, s) : [])], leadId: lead?.id });
  };
  const live = (id: 'child_week' | 'child_routine', p: WeekPlan | RoutinePlan) => act(() => {
    const before = snapshot(s), grew = progressSnap(s); setPlanned(undefined);
    const r = drive({ kind: 'action', args: [id, p] }); if (r) toast(r.msg ?? 'You cannot do that now.', r.ok ? 'good' : 'bad');
    if (r?.ok) afterTime(before, grew);
  });
  // looked up afresh each time, so it never points at something that has since closed
  const lead = planned ? opportunities.find(o => o.id === planned.leadId && (o.state === 'open' || o.state === 'active')) : undefined;
  const knowsWhere = (id: string) => knownPlaces(s.runId).some(k => k.kind === 'npc' && k.id === id);
  const target = lead ? walkTarget(lead) : undefined;
  /** set off for a place, waiting out the small hours first where the walk is meant for the morning */
  const setOff = (place: Place, until?: number) => { if (until !== undefined) perform('spatial_wait', { until }); setWalkTo(place); };
  /** where one tap takes them, if going would do something now */
  function walkTarget(row: Opportunity): { place: Place; label: string; until?: number } | undefined {
    const walk = inWorld ? walkFor(s, row, knowsWhere) : undefined;
    return walk && 'place' in walk ? walk : undefined;
  }
  // over the walkable town the card floats to one side; on a listed place it sits in the page, so it never covers a button
  const afterCard = planned && (planned.lines.length > 0 || planned.title || lead) && !covered && !summary && !s.pending && !s.queue.length && !menuOpen && !page && !picker && (
    <aside className={`lead-card${inWorld ? '' : ' inline'}`} aria-label="After your time">
      <button className="lead-close" aria-label="Dismiss" onClick={() => setPlanned(undefined)}>×</button>
      {planned.title && <p><b>{planned.title}</b></p>}
      {planned.lines.map(line => <p key={line}>{line}</p>)}
      {lead && <>
        <p><b>{lead.title}</b>{leadLine(lead) ?? lead.hint ? `: ${leadLine(lead) ?? lead.hint}` : ''}</p>
        <button className="btn small" onClick={() => { setPlanned(undefined); if (target) setOff(target.place, target.until); else setPage('opportunities'); }}>{target ? target.label : 'See where'}</button>
      </>}
    </aside>
  );
  const closeAll = () => { setMenuOpen(false); setPage(null); };
  const backToMenu = () => { setPage(null); setMenuOpen(true); };

  return (
    <div className={`app play${inWorld ? ' is-world' : ''}`} data-text={settings.textSize}>
      {covered && !inWorld ? null : inWorld
        ? <WorldScreen walkTo={walkTo} onWalked={walked} s={s} perform={perform} onAction={onAction} act={act} paused={pausedWorld} settings={settings} onStart={() => setMenuOpen(true)} onShowActions={() => setMenuOpen(true)} />
        : (
          <div className="fullpage transitional rpg rpg-front">
            <div className="fullpage-bar"><b className="grow">{delve ? delve.dungeon.name : loc?.name ?? s.location}</b><button className="btn small" onClick={() => setMenuOpen(true)}>Start</button></div>
            <div className="fullpage-body stack-s">
              {!inWorld && afterCard}
              {delve && <DelveCard delve={delve} />}
              {campus?.studying && <button className="btn" onClick={() => setPage('campus')}>Academy life</button>}
              <section className="bars">
                {Object.entries(s.res).filter(([id, r]) => !LIMITED.includes(id) || r.cur > 0).map(([id, r]) => {
                  const max = LIMITED.includes(id) ? r.max : resMax(s, id);
                  const ps = all('powerSystem').find(p => p.resource.id === id);
                  return <div key={id} className="bar-row"><span className="bar-name cap">{ps?.resource.name ?? nice(id)}</span><Bar cur={r.cur} max={max} color={RES_COLORS[id] ?? ps?.resource.color ?? '#8a6cff'} /></div>;
                })}
              </section>
              <section className="meters row wrap gap">
                {HEADLINE_METERS.filter(m => find('meter', m)).map(m => <span key={m} className="tag meter-tag">{find('meter', m)!.name} {Math.round(getMeter(s, m))}</span>)}
              </section>
              {!mapped && <p className="muted small">{loc?.name ?? 'This place'} cannot be walked yet. What you can do here is listed below.</p>}
              <button className="btn" onClick={() => setPage('map')}>Open the map to travel</button>
              {!s.pending && <ActionsPanel list={menuList} actTab={actTab} setActTab={setActTab} onAction={onAction} />}
            </div>
          </div>
        )}

      {/* a small chip until tapped: a hint never hides the town somebody is trying to read */}
      {hint && openHint !== hint.id && <button className="hint-chip" onClick={() => setOpenHint(hint.id)}>Hint: {hint.title}</button>}
      {hint && openHint === hint.id && (
        <aside className="hint-card" role="note" aria-label="Hint">
          <b>{hint.title}</b>
          <p>{hint.text}</p>
          <div className="row gap">
            <button className="btn small" onClick={() => changeSettings({ ...settings, seenHints: [...settings.seenHints, hint.id] })}>Got it</button>
            <button className="btn small" onClick={() => changeSettings({ ...settings, hints: false })}>No more hints</button>
          </div>
        </aside>
      )}

      {!unread.length && fight?.view?.kind === 'prepare' && <PrepareScreen key={fight.index} view={fight.view} send={send} />}
      {!unread.length && fight?.view?.kind === 'fight' && <RoundScreen view={fight.view} send={send} />}
      {unread.length > 0 && <FightReport fights={unread} gains={fightStart.current && [...changes(fightStart.current.state, s), ...progressLines(fightStart.current.progress, s)]} onClose={() => {
        if (fight!.view) { read.current = fight!.report!.length; reportDue.current = false; force(); return; }
        setFight(null); fightStart.current = undefined;
        if (s.status === 'ended') onEnd(s); else act(() => resumeTerm());
      }} />}
      {freshlyAwake === s.clock.turn && !covered && !s.pending && !menuOpen && !page && <button className="carry-chip awake-chip" onClick={() => { setFreshlyAwake(undefined); setPage('awakening'); }}>You have awakened. See what woke</button>}
      {!covered && summary && !s.pending && !s.queue.length && (
        <DialogueBox kind="report" title={summary.title} text={[]} aside={summary.lines} rows={[{ id: 'continue', label: 'Continue' }]} onPick={() => setSummary(null)} onCancel={() => setSummary(null)} />
      )}
      <div className="left-chips">
        {carry && <button className="carry-chip" onClick={() => live('child_routine', carry)}>Carry on as before</button>}
        {inWorld && afterCard}
      </div>
      {owing && <DebtNotice s={s} kind={owing} canRepay={can('repay_debt')} onRepay={() => act(() => {
        // paying takes time, which can bring a season's end and what comes with it: so it goes the same way as any other decision
        const r = drive({ kind: 'action', args: ['repay_debt'] });
        if (!r) return;
        if (!r.ok) { toast(r.msg ?? 'You cannot do that now.', 'bad'); return; }
        ackDebtNotice(s);
      })} onSeen={() => act(() => ackDebtNotice(s))} />}

      {!covered && menuOpen && !page && <StartMenu goal={goal} onClose={closeAll} extra={startEntries.filter(e => !later(e.id))} later={startEntries.filter(e => later(e.id))} onPage={p => { setMenuOpen(false); if (p === 'wait_awakening') { perform('opening_wait_awakening'); return; } if (p === 'go_home') { perform('opening_go_home'); return; } if (p in FROM_MENU) { const a = menuList.find(x => x.id === FROM_MENU[p as keyof typeof FROM_MENU]); if (a) onAction(a); return; } setPage(p); }} />}
      {!covered && page === 'campus' && <CampusPage s={s} onBack={backToMenu} onAct={(id, p) => { closeAll(); perform(id, p); }} />}
      {!covered && page === 'week' && <WeekPage s={s} onBack={backToMenu} onLive={(id, p) => { closeAll(); live(id, p); }} />}
      {!covered && page === 'awakening' && <AwakeningPage s={s} onBack={backToMenu} />}
      {!covered && page === 'character' && <CharacterPage s={s} onBack={backToMenu} perform={perform} />}
      {!covered && page === 'bag' && <BagPage s={s} onBack={backToMenu} perform={perform} view={settings.bagView} onView={v => { const next = { ...settings, bagView: v }; setSettings(next); saveSettings(next); }} />}
      {!covered && page === 'map' && <MapPage s={s} menu={menuList} mapped={inWorld} onTravel={(id, p) => perform(id, p)} onBack={backToMenu} />}
      {!covered && page === 'opportunities' && <OpportunitiesPage s={s} list={opportunities} onBack={backToMenu} met={new Set(knownPlaces(s.runId).flatMap(k => (k.kind === 'npc' ? [k.id] : [])))} onWalk={inWorld ? (place, until) => { closeAll(); setOff(place, until); } : undefined} />}
      {!covered && page === 'journal' && <JournalPage s={s} onBack={backToMenu} />}
      {!covered && page === 'records' && <RecordsPage s={s} onBack={backToMenu} />}
      {!covered && page === 'save' && <SavePage s={s} onBack={backToMenu}
        onLoad={run => onLoadRun(run)}
        onTitle={() => { autosave(s); onQuit(); }}
        onGiveUp={() => { closeAll(); act(() => { s.res.health && (s.res.health.cur = 0); afterChange(s); }); }} />}
      {!covered && page === 'settings' && <SettingsPage settings={settings} onChange={changeSettings} onBack={backToMenu} />}

      {!covered && picker && <Picker entry={picker.id === 'come_of_age' ? { ...picker, desc: [picker.desc, talentLine(s)].filter(Boolean).join(' ') } : picker} onPick={o => perform(picker.id, o.params)} onBare={() => perform(picker.id)} onClose={() => setPicker(null)} />}
      {!covered && s.victoryChoice && !s.pending && s.victory && <VictoryCard text={s.victory.text} onEnd={() => perform('victory_end')} onContinue={() => perform('victory_continue')} />}
      {!covered && <EventModal s={s} changed={changed && s.pending?.result && s.pending.id === changed.scene ? changed.lines : undefined}
        onChoose={i => { const only = sole(); if (only) replies.passes(only.event, { text: only.key, notes: [] }); answer(i); }}
        onClose={() => act(() => { closeEvent(s); resumeTerm(); })}
        onDecline={() => act(() => declineEvent(s))}
        onRoom={k => act(() => { told(drive({ kind: 'room', args: [k] })); })}
        onRoomClose={() => act(() => closeRoom(s))}
        onReport={() => act(() => dismissReport(s))} />}
    </div>
  );
}

function DelveCard({ delve }: { delve: NonNullable<ReturnType<typeof delveView>> }) {
  return (
    // the dedicated dungeon screen (roadmap §6.14): the world map and log give way to the delve itself
    <section className={`card delve-screen theme-${delve.dungeon.theme} cat-${delve.dungeon.category}`}>
      <div className="row between"><b>{delve.dungeon.name}</b><span className="small cap">{delve.dungeon.category} · tier {delve.dungeon.tier}</span></div>
      <p className="small muted">{delve.dungeon.desc}</p>
      <div className="row between small"><span>Floor {delve.floor} of {delve.floors}</span><span>Room {Math.min(delve.room, delve.roomsOnFloor)} of {delve.roomsOnFloor}</span></div>
      <div className="delve-map">{delve.map.map((k, i) => <span key={i} className={`room-dot ${i < delve.room ? 'seen' : ''}`} title={k}>{k === '?' ? '?' : k.slice(0, 2)}</span>)}</div>
      {delve.dungeon.modifiers.length > 0 && <div className="small">Conditions: <span className="cap">{delve.dungeon.modifiers.join(', ').replace(/_/g, ' ')}</span></div>}
      <div className="small">Supplies: torches {delve.supplies.torches}, food {delve.supplies.food}, potions {delve.supplies.potions}{delve.light ? ' · you carry light' : ''}</div>
      <div className="small">Carrying {delve.carried.gold} gold{delve.carried.items.length ? `, ${delve.carried.items.join('; ')}` : ''}</div>
      {delve.party.length > 0 && <div className="small">With you: {delve.party.map(p => p.name).join(', ')}</div>}
      <div className="small muted">{delve.dungeon.reset === 'once' ? 'What you take from here will not come back.' : delve.dungeon.reset === 'seasonal' ? 'This place refills each year.' : 'This place refills, and changes, every time.'}{delve.clears ? ` Cleared ${delve.clears} time(s).` : ''}</div>
    </section>
  );
}

function ActionsPanel({ list, actTab, setActTab, onAction }: { list: ActionMenuEntry[]; actTab: string; setActTab: (t: string) => void; onAction: (a: ActionMenuEntry) => void }) {
  const { shown: usable, folded } = foldChildRefusals(list);
  const known = new Set(ACTION_TABS.flatMap(t => t.cats));
  const tabOf = (cat: string) => ACTION_TABS.find(t => t.cats.includes(cat))?.id ?? 'main';
  const visible = usable.filter(a => tabOf(a.category) === actTab || (!known.has(a.category) && actTab === 'main'));
  const order = (a: ActionMenuEntry) => (a.ok ? 0 : 1);
  const [allOf, setAllOf] = useState<string>();
  const refused = visible.filter(a => !a.ok);
  const fold = allOf !== actTab && refused.length >= 3 && refused.length < visible.length;
  const cats = [...new Set(visible.filter(a => !fold || a.ok).map(a => a.category))];
  return (
    <section className="stack-s">
      <div className="seg small-seg">
        {ACTION_TABS.map(t => {
          const n = list.filter(a => tabOf(a.category) === t.id && a.ok).length;
          return <button key={t.id} className={actTab === t.id ? 'on' : ''} onClick={() => setActTab(t.id)}>{t.name}{n ? ` ${n}` : ''}</button>;
        })}
      </div>
      {!visible.length && <p className="muted small pad">Nothing to do here yet.</p>}
      {folded > 0 && <p className="muted small">{folded} things here are for when you are older.</p>}
      {cats.map(cat => (
        <div key={cat} className="stack-s">
          <h3 className="cat-head">{CATEGORY_NAMES[cat] ?? nice(cat)}</h3>
          {visible.filter(a => a.category === cat && (!fold || a.ok)).sort((a, b) => order(a) - order(b)).map(a => (
            <button key={a.id} className={`action-row ${a.ok ? '' : 'blocked'}`} onClick={() => onAction(a)} aria-disabled={!a.ok}>
              <div className="row between gap">
                <b>{a.name}{a.hasOptions && a.options?.length ? '...' : ''}</b>
                <span className="tag">{slotText(a.slots)}</span>
              </div>
              {a.ok ? (a.desc && <span className="small muted">{a.desc}</span>) : <span className="small bad">{a.why}</span>}
              {a.ok && a.repeatMult < 1 && <span className="small warn">Repetition: {Math.round(a.repeatMult * 100)}% gains</span>}
            </button>
          ))}
        </div>
      ))}
      {fold && <button className="btn" onClick={() => setAllOf(actTab)}>Show {refused.length} you cannot do yet</button>}
    </section>
  );
}

/** Choose one of an action's options. Same cursor list as every in-world panel (pad, keys, touch); the engine supplies labels, times and reasons. */
function Picker({ entry, onPick, onBare, onClose }: { entry: ActionMenuEntry; onPick: (o: ActionOptionView) => void; onBare: () => void; onClose: () => void }) {
  const opts = entry.options ?? [];
  const hasBare = entry.bareOk && !opts.some(o => o.params === undefined || (typeof o.params === 'object' && o.params && !Object.keys(o.params).length));
  const [filter, setFilter] = useState('');
  const shown = opts.filter(o => !filter || o.label.toLowerCase().includes(filter.toLowerCase()));
  type Row = MenuEntry & { opt?: ActionOptionView };
  const [all, setAll] = useState(false);
  const listed: Row[] = [
    ...(hasBare ? [{ id: 'bare', label: 'Just do it', hint: 'Let the game pick sensible defaults' } as Row] : []),
    ...[...shown].sort((a, b) => Number(b.ok) - Number(a.ok)).map((o, i): Row => ({ id: `${i}:${o.label}`, label: o.label, hint: [o.group, o.hint].filter(Boolean).join(' · ') || undefined, meta: o.minutes > 0 ? formatDuration(o.minutes) : undefined, disabled: !o.ok, why: o.why, opt: o })),
  ];
  const rows = foldRefused<Row & { go: () => void }>(listed.map(r => ({ ...r, go: () => undefined })), all || !!filter, () => setAll(true));
  return (
    <BottomPanel title={entry.name} onClose={onClose}>
      {entry.desc && <p className="rpg-sub">{entry.desc}</p>}
      {opts.length > 12 && <input className="filter" placeholder="Filter" value={filter} onChange={e => setFilter(e.target.value)} />}
      <ChoiceRows key={filter} items={rows} onCancel={onClose} onPick={e => { const r = e as Row; if (r.id === 'show-refused') setAll(true); else if (r.opt) onPick(r.opt); else onBare(); }} />
      {!opts.length && !hasBare && <p className="rpg-info">No choices right now.</p>}
    </BottomPanel>
  );
}

function safe<T>(f: () => T): T | undefined { try { return f(); } catch { return undefined; } }
export type { ReactNode };
void get;
