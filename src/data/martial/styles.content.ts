/**
 * The eight martial styles of v1 (§6). Owner: martial content agent. Rules: src/systems/martial/NOTES.md.
 *  - Weapon types match the smithing weapons in docs/WORLD.md: iron_sword/steel_sword (sword), greatsword, battle_axe (axe),
 *    dagger, iron_spear (spear), hunting_bow (bow); open_palm is unarmed.
 *  - Iron Mountain / Open Palm have honorMin 0 so a fresh Swordsman (Honor 0) can start in them, but anyone with negative
 *    Honor or the `martial_dishonored` flag is refused. Dawnblade (extra, knightly) needs Honor 40 ("Honorable").
 *  - honorMin styles teach at half speed below the threshold and cannot be learned there; Moonless Edge is dishonorable
 *    (faster style XP, and most of its techniques cost Honor and mark you `martial_dishonored`).
 *  - Techniques: techniques.content.ts (3 per rank). Utility tags for events (`show: { techniqueTag }`):
 *    outrun, hold_gate, intimidate, disarm, climb, stealth, scout, force, endure, calm.
 */
import { content } from '../schemas';

export default content('martialStyle', [
  { id: 'flowing_river', name: 'Flowing River', weapon: 'sword', focus: 'counter',
    desc: 'A sword style of yielding and returning. You let the blow pass like water around a stone, then answer it twice as hard. Patient, precise, and maddening to fight.' },
  { id: 'iron_mountain', name: 'Iron Mountain', weapon: 'greatsword', focus: 'defense', honorMin: 0,
    desc: 'Plant your feet and become the mountain. A greatsword style of guard walls and crushing returns, taught only to those whose word holds as firm as their stance (Honor 0+, never to the dishonored).' },
  { id: 'gale_step', name: 'Gale Step', weapon: 'sword', focus: 'speed',
    desc: 'Light blade, lighter feet. Gale Step strikes three times before the enemy finishes one, and leaves pursuers eating dust on every road and rooftop.' },
  { id: 'red_ember', name: 'Red Ember', weapon: 'axe', focus: 'aggression',
    desc: 'A northern axe style that burns the body for fuel. Its fighters bleed to hit harder and howl to break nerve. Few practitioners grow old; fewer lose.' },
  { id: 'moonless_edge', name: 'Moonless Edge', weapon: 'dagger', focus: 'assassination', dishonorable: true,
    desc: 'The knife in the dark. Moonless Edge learns fast and kills faster, but its finest cuts are the kind honorable masters never forgive.' },
  { id: 'thunder_spear', name: 'Thunder Spear', weapon: 'spear', focus: 'power',
    desc: 'Reach and force. Thunder Spear turns the whole body into the thrust, and a line of its spears can stop a charge cold.' },
  { id: 'hawk_eye', name: 'Hawk Eye', weapon: 'bow', focus: 'ranged',
    desc: 'The hunter\'s discipline: breath, distance, and the one arrow that matters. Hawk Eye archers see the fight before it starts.' },
  { id: 'open_palm', name: 'Open Palm', weapon: 'unarmed', focus: 'balanced', honorMin: 0,
    desc: 'The empty hand of the mountain monasteries. Breath, balance and restraint; it heals as readily as it strikes, and asks its students to spare whom they can (Honor 0+).' },
  { id: 'dawnblade', name: 'Dawnblade', weapon: 'sword', focus: 'balanced', honorMin: 40,
    desc: 'The knightly sword of the Order of Dawn: open guards, fair challenges and light in the blade. It is taught only to the Honorable, and it fades in the hands of those who stop being so.' },
]);
