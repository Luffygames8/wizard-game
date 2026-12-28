/**
 * S19 abilities. Values are authored here (the Phase XV tables are not in the repository) and provisional.
 * `requires` is who may prepare one; `beast` ties an entry to a species' combat ability, which had no effect before.
 */
import { content } from '../schemas';

export default content('ability', [
  // ---------------- anyone
  { id: 'strike', name: 'Basic Strike', desc: 'An honest blow. Costs nothing and does nothing clever.', discipline: 'general', delivery: 'contact', scaling: 'physical', power: 0, accuracy: 95 },
  // ---------------- martial
  { id: 'still_guard', name: 'Still Guard', desc: 'Full protection: turn the whole blow aside, if your timing holds.', discipline: 'martial', delivery: 'self', scaling: 'none', power: 0, protect: true, requires: { martial: 1 }, world: 'Stand between two quarrelling people without giving ground.' },
  { id: 'coiled_step', name: 'Coiled Step', desc: 'Slip aside and wind up. Quicker for two rounds.', discipline: 'martial', delivery: 'self', scaling: 'none', power: 0, priority: 1, cost: { vigor: 4 }, requires: { martial: 1 },
    effects: [{ t: 'status', id: 'quickened', turns: 2, on: 'self' }], world: 'Cross a narrow beam or a moving floor.' },
  { id: 'bell_strike', name: 'Bell Strike', desc: 'A slow, ringing blow that shakes a stance to pieces.', discipline: 'martial', delivery: 'contact', scaling: 'physical', power: 8, accuracy: 90, priority: -1, poise: 3, cost: { vigor: 8 }, requires: { martial: 2 }, world: 'Ring a gong that carries across a valley.' },
  { id: 'stone_heel', name: 'Stone Heel', desc: 'A stamping kick that can pin a foe where they stand.', discipline: 'martial', element: 'earth', delivery: 'contact', scaling: 'physical', power: 7, accuracy: 90, cost: { vigor: 7 }, requires: { martial: 2 },
    effects: [{ t: 'status', id: 'bound', turns: 2, chance: 0.5 }], world: 'Break a frozen crust or a rotten board.' },
  { id: 'catch_the_hilt', name: 'Catch the Hilt', desc: 'Wait for their reach and answer it. Only a blow that touches you can be caught.', discipline: 'martial', delivery: 'self', scaling: 'none', power: 0, priority: 1, cost: { vigor: 5 }, requires: { martial: 3 },
    effects: [{ t: 'counter', reduce: 0.5, factor: 0.9 }], world: 'Take a knife out of an unsteady hand.' },
  { id: 'crosswake', name: 'Crosswake', desc: 'Two cuts across one line. Terrible against an opening.', discipline: 'martial', delivery: 'contact', scaling: 'physical', power: 9, accuracy: 90, cost: { vigor: 9 }, requires: { martial: 3 }, glance: true,
    effects: [{ t: 'bonus', status: 'exposed', mult: 1.5, consume: true }] },
  { id: 'lead_line', name: 'Lead Line', desc: 'A long, straight thrust that arrives first and spoils what they were gathering.', discipline: 'martial', delivery: 'contact', scaling: 'physical', power: 5, accuracy: 95, priority: 2, poise: 2, cost: { vigor: 6 }, requires: { martial: 2 }, world: 'Reach a latch across a gap.' },
  { id: 'thread_the_eye', name: 'Thread the Eye', desc: 'A small, quick point into whatever they have left open.', discipline: 'martial', delivery: 'contact', scaling: 'physical', power: 4, priority: 1, cost: { vigor: 4 }, requires: { martial: 1 },
    effects: [{ t: 'bonus', status: 'exposed', mult: 1.4 }, { t: 'status', id: 'bleeding', turns: 2, chance: 0.35 }] },
  { id: 'read_the_stance', name: 'Read the Stance', desc: 'Watch the hips, not the hands. Learns what they favour and finds an opening.', discipline: 'general', delivery: 'self', scaling: 'none', power: 0, priority: 1,
    effects: [{ t: 'reveal' }, { t: 'status', id: 'exposed', turns: 2, on: 'target' }], world: 'Judge a duellist before a wager.' },
  { id: 'second_wind', name: 'Second Wind', desc: 'Once a fight: breathe, and get some of it back.', discipline: 'general', delivery: 'self', scaling: 'none', power: 0,
    effects: [{ t: 'restore', pool: 'vigor', amount: 15 }, { t: 'restore', pool: 'mana', amount: 15 }], tags: ['once'] },
  // ---------------- magic
  { id: 'spark_draw', name: 'Spark Draw', desc: 'A thrown spark, quick off the fingers. Bites hard into anything wet.', discipline: 'magic', school: 'lightning', element: 'lightning', delivery: 'projectile', scaling: 'magical', power: 5, priority: 1, cost: { mana: 4 }, requires: { school: 'lightning', rank: 1 },
    effects: [{ t: 'bonus', status: 'soaked', mult: 1.5 }], world: 'Wake a dead lantern.' },
  { id: 'copper_arc', name: 'Copper Arc', desc: 'A heavy arc that drinks the water off a soaked foe.', discipline: 'magic', school: 'lightning', element: 'lightning', delivery: 'projectile', scaling: 'magical', power: 11, accuracy: 90, poise: 2, cost: { mana: 9 }, requires: { school: 'lightning', rank: 2 },
    effects: [{ t: 'bonus', status: 'soaked', mult: 1.8, consume: true }] },
  { id: 'high_beacon', name: 'High Beacon', desc: 'Call light from above: a round to gather, then it falls and lights the field.', discipline: 'magic', school: 'lightning', element: 'lightning', delivery: 'area', scaling: 'magical', power: 20, accuracy: 90, poise: 3, cost: { mana: 14 }, requires: { school: 'lightning', rank: 3 },
    charge: { interrupt: 'contact', cue: 'The air hums and a bright point gathers overhead.' }, effects: [{ t: 'field', id: 'lit', turns: 3 }], world: 'Signal across leagues.' },
  { id: 'rain_call', name: 'Rain Call', desc: 'A sudden squall. Everyone caught in it is soaked.', discipline: 'magic', school: 'water', element: 'water', delivery: 'area', scaling: 'magical', power: 3, accuracy: 100, cost: { mana: 6 }, requires: { school: 'water', rank: 1 },
    effects: [{ t: 'field', id: 'rain', turns: 3 }, { t: 'status', id: 'soaked', turns: 3 }], world: 'Put out a thatch fire.' },
  { id: 'cinder_script', name: 'Cinder Script', desc: 'Write fire on them. It goes on burning.', discipline: 'magic', school: 'fire', element: 'fire', delivery: 'projectile', scaling: 'magical', power: 6, cost: { mana: 7 }, requires: { school: 'fire', rank: 1 },
    effects: [{ t: 'status', id: 'burning', turns: 3 }], world: 'Burn a seal open.' },
  { id: 'rimehook', name: 'Rimehook', desc: 'A hook of ice that drags at their legs.', discipline: 'magic', school: 'ice', element: 'ice', delivery: 'projectile', scaling: 'magical', power: 6, cost: { mana: 7 }, requires: { school: 'ice', rank: 1 },
    effects: [{ t: 'status', id: 'chilled', turns: 3 }], world: 'Freeze a crossing.' },
  { id: 'hollow_name', name: 'Hollow Name', desc: 'Say the name they answer to, emptied. No spells will come.', discipline: 'magic', school: 'mind', element: 'mind', delivery: 'projectile', scaling: 'magical', power: 2, accuracy: 85, cost: { mana: 8 }, requires: { school: 'mind', rank: 2 },
    effects: [{ t: 'status', id: 'silenced', turns: 2 }], world: 'Unsettle a liar.' },
  { id: 'reed_guard', name: 'Reed Guard', desc: 'Full protection that bends: a ward takes the blow and leaves a thin shield.', discipline: 'magic', school: 'warding', delivery: 'self', scaling: 'magical', power: 6, protect: true, cost: { mana: 6 }, requires: { school: 'warding', rank: 1 },
    effects: [{ t: 'shield', factor: 0.8 }], world: 'Hold back falling stones for a breath.' },
  { id: 'mending_words', name: 'Mending Words', desc: 'Close what can be closed, and wash off what clings.', discipline: 'magic', school: 'healing', element: 'light', delivery: 'self', scaling: 'magical', power: 10, cost: { mana: 9 }, requires: { school: 'healing', rank: 1 },
    effects: [{ t: 'heal', factor: 1.2 }, { t: 'cleanse' }], world: 'Treat a patient.' },
  { id: 'marrow_debt', tags: ['dark'], name: 'Marrow Debt', desc: 'Pay in your own blood; take back part of what you break.', discipline: 'magic', school: 'curse', element: 'shadow', delivery: 'projectile', scaling: 'magical', power: 13, cost: { health: 6, mana: 4 }, requires: { school: 'curse', rank: 1 },
    effects: [{ t: 'drain', factor: 0.4 }, { t: 'status', id: 'weakened', turns: 2, chance: 0.5 }] },
  // ---------------- with a companion
  { id: 'quarry_mark', name: 'Quarry Mark', desc: 'Point, and your companion will know where to go.', discipline: 'beast', delivery: 'self', scaling: 'none', power: 0, priority: 1, requires: { tamer: 1 },
    effects: [{ t: 'status', id: 'exposed', turns: 3, on: 'target' }], world: 'Track a marked animal.' },
  { id: 'heel_and_harry', name: 'Heel and Harry', desc: 'You and the animal from two sides at once.', discipline: 'beast', delivery: 'contact', scaling: 'physical', power: 8, accuracy: 90, poise: 2, cost: { vigor: 6 }, requires: { tamer: 2 }, effects: [{ t: 'status', id: 'bleeding', turns: 2, chance: 0.5 }] },
  { id: 'shoulder_in', name: 'Shoulder In', desc: 'Full protection: the animal throws its weight between.', discipline: 'beast', delivery: 'self', scaling: 'none', power: 0, protect: true, requires: { tamer: 2 }, world: 'Shove a fallen cart clear.' },
  { id: 'cold_nose', name: 'Cold Nose', desc: 'The animal smells them out: what they are, and what hurts them.', discipline: 'beast', delivery: 'self', scaling: 'none', power: 0, priority: 1, requires: { tamer: 1 }, effects: [{ t: 'reveal' }], world: 'Find an ambush before it finds you.' },
]);
