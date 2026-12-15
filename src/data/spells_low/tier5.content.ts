/** Low-rank spells (Novice–Adept) for the Tier 5 schools: Time, Void, Fate, Creation.
 *  (Time's `rewind` tag is rank 5+ and lives in src/data/spells_high.) */
import { content } from '../schemas';
import { spells } from './lib';

const time = spells('time', 5), voidS = spells('void', 5), fate = spells('fate', 5), creation = spells('creation', 5);

export default content('spell', [
  // ---------------------------------------------------------------- Time
  time('haste', 1, 'buff', 'Haste', 'The world slows around you; you do not.'),
  time('slow', 1, 'control', 'Slow', 'The foe moves through honey for a few heartbeats.'),
  time('echo_reading', 2, 'utility', 'Echo Reading', 'You touch a wall and watch what happened in this room a year ago.',
    { tag: 'scry', use: 'See the past of a place or object: a crime, a hiding, a broken oath.' }),
  time('age', 2, 'dot', 'Age', 'Years settle on the foe in a breath: rust, gray, frailty.'),
  time('stasis', 3, 'control', 'Stasis', 'The foe stops, mid-swing, mid-breath, mid-thought.', { p: 1.1 }),
  time('mend_by_rewinding', 3, 'heal', 'Unwound Wound', 'You rewind a single wound to before it happened.', { p: 1.1 }),

  // ---------------------------------------------------------------- Void
  voidS('null_bolt', 1, 'damage', 'Null Bolt', 'Not darkness: an absence where the foe used to be whole.'),
  voidS('hollow', 1, 'debuff', 'Hollow', 'Something is taken from the foe and does not come back.'),
  voidS('unseen', 2, 'utility', 'Unseen', 'Eyes slide off you as if you were a gap in the world.',
    { tag: 'veil', use: 'Pass unnoticed by guards, crowds and the borders of realms.' }),
  voidS('devour', 2, 'drain', 'Devour', 'The void in you takes a bite and you feel full for the first time.'),
  voidS('unmake', 3, 'damage', 'Unmake', 'You erase a piece of the enemy from the world.', { p: 1.1, c: 1.1 }),
  voidS('null_field', 3, 'shield', 'Null Field', 'Magic and blows alike vanish into a hush around you.'),

  // ---------------------------------------------------------------- Fate
  fate('lucky_break', 1, 'buff', 'Lucky Break', 'The odds lean your way, just a little.'),
  fate('misfortune', 1, 'debuff', 'Misfortune', 'The foe trips over its own fate.'),
  fate('read_threads', 2, 'utility', 'Read the Threads', 'You see the threads binding people to each other, and which are fraying.',
    { tag: 'scry', use: 'Learn who will betray whom, which road is cursed, which deal will go wrong.' }),
  fate('twist_of_fate', 2, 'shield', 'Twist of Fate', 'The killing blow somehow misses.'),
  fate('fated_meeting', 3, 'utility', 'Fated Meeting', 'You tug a thread, and the person you need walks around the corner.',
    { tag: 'charm', use: 'Arrange a "chance" meeting; find a stranger well disposed to you.' }),
  fate('cut_thread', 3, 'damage', 'Cut Thread', 'You snip a strand of the enemy’s fate, and its luck runs out all at once.', { p: 1.1 }),

  // ---------------------------------------------------------------- Creation
  creation('conjure', 1, 'utility', 'Conjure', 'A rope, a lantern, a loaf of bread: simple things, from nothing.',
    { tag: 'light', use: 'Make a lantern, a rope, a meal or a key blank out of thin air.' }),
  creation('spark_of_making', 1, 'heal', 'Spark of Making', 'You remake torn flesh as if it had never been cut.'),
  creation('living_shield', 2, 'shield', 'Living Shield', 'A shield grows from your arm, warm and breathing.'),
  creation('homunculus', 2, 'summon', 'Homunculus', 'A small clay servant opens its eyes and goes to work.'),
  creation('made_steed', 3, 'utility', 'Made Steed', 'Clay and light shape themselves into a horse that never tires.',
    { tag: 'summon_mount', use: 'Create a mount for fast travel; it crumbles back to dust at season’s end.' }),
  creation('lightforge', 3, 'damage', 'Lightforge', 'You make a spear of pure light, throw it, and make another.', { p: 1.1 }),
]);
