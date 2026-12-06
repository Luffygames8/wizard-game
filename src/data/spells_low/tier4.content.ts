/** Low-rank spells (Novice–Adept) for the Tier 4 schools: Gravity, Space, Spirit, Curse, Runecraft, Dragon. */
import { content } from '../schemas';
import { spells } from './lib';

const gravity = spells('gravity', 4), space = spells('space', 4), spirit = spells('spirit', 4);
const curse = spells('curse', 4), runecraft = spells('runecraft', 4), dragon = spells('dragon', 4);

export default content('spell', [
  // ---------------------------------------------------------------- Gravity
  gravity('lighten', 1, 'utility', 'Lighten', 'Your weight drains away until you drift like thistledown.',
    { tag: 'featherfall', use: 'Fall any distance unharmed; carry loads that would break a mule.' }),
  gravity('crush', 1, 'damage', 'Crush', 'The air above the foe becomes as heavy as a millstone.'),
  gravity('pull_of_the_deep', 2, 'utility', 'Pull of the Deep', 'You lean on the weight of a sealed stone until the world helps you lift it.',
    { tag: 'gravity_open', use: 'Open sealed ruins, vault doors and tomb slabs that no hand could move.' }),
  gravity('heavy_chains', 2, 'control', 'Heavy Chains', 'The enemy’s limbs weigh ten times what they should.'),
  gravity('orbit', 3, 'shield', 'Orbit', 'Stones and debris circle you and catch every blow.', { p: 1.05 }),
  gravity('crater', 3, 'damage', 'Crater', 'You drop the foe into the earth from a height it never left.', { p: 1.1, c: 1.1 }),
  gravity('skyward', 3, 'utility', 'Skyward', 'You fall upward, then sideways, then wherever you like.',
    { tag: 'fly', use: 'Fly over walls, chasms and rivers; reach a tower window or a cliff nest.' }),

  // ---------------------------------------------------------------- Space
  space('flicker', 1, 'utility', 'Flicker', 'You are here, and then a few steps over there.',
    { tag: 'blink', use: 'Escape a prison cell, a locked room or a tightening ambush.' }),
  space('reach_through', 1, 'damage', 'Reach Through', 'Your punch lands on the far side of the room.'),
  space('displace', 2, 'control', 'Displace', 'You move the foe a few paces to the left, into the wall.'),
  space('pocket', 2, 'utility', 'Pocket Space', 'A fold in the air where things can be hidden.',
    { tag: 'veil', use: 'Hide contraband, a stolen letter or a weapon where no search can find it.' }),
  space('rift_tear', 3, 'damage', 'Rift Tear', 'A thin black line opens across the foe and snaps shut.', { p: 1.1 }),
  space('long_step', 3, 'utility', 'Long Step', 'You take one stride and the floor ten paces ahead meets your foot.',
    { tag: 'blink', use: 'Leap out of any cell or cage; vanish from a crowd; cross a gap in one step.' }),

  // ---------------------------------------------------------------- Spirit
  spirit('medium', 1, 'utility', 'Medium', 'You let a ghost borrow your voice for a little while.',
    { tag: 'speak_dead', use: 'Speak with ghosts and lingering souls; carry their last words.' }),
  spirit('soul_bolt', 1, 'damage', 'Soul Bolt', 'You strike at the soul, not the body. Armor does not help.'),
  spirit('ghost_ward', 2, 'shield', 'Ghost Ward', 'Pale light around your soul that spirits cannot cross.',
    { tag: 'ward', use: 'Turn away hauntings, possession and soul-thieves.' }),
  spirit('spirit_mend', 2, 'heal', 'Spirit Mend', 'You mend the soul first; the body follows.'),
  spirit('astral_walk', 3, 'utility', 'Astral Walk', 'You slip out of your body and look around.',
    { tag: 'scry', use: 'Scout a place unseen, pass through walls as a spirit, find a soul you know.' }),
  spirit('soul_rend', 3, 'drain', 'Soul Rend', 'You pull a strand of the enemy’s soul loose and wind it into your own.', { p: 1.1 }),

  // ---------------------------------------------------------------- Curse
  curse('evil_eye', 1, 'debuff', 'Evil Eye', 'One look, and the foe’s luck curdles.'),
  curse('blight_touch', 1, 'dot', 'Blight Touch', 'Black veins spread from where your fingers brushed.'),
  curse('jinx', 2, 'utility', 'Jinx', 'A muttered word on a rival: the wheel cracks, the deal sours.',
    { tag: 'charm', use: 'Spoil a rival’s bargain, a judge’s mood or a contest; nothing traces back to you.' }),
  curse('hex_of_weakness', 2, 'debuff', 'Hex of Weakness', 'Strength runs out of the foe like water from a cracked jug.', { p: 1.1 }),
  curse('withering_word', 3, 'dot', 'Withering Word', 'You speak the foe’s ending and it begins.', { p: 1.1 }),
  curse('doom_mark', 3, 'damage', 'Doom Mark', 'A black sigil on the brow; every blow finds it.'),

  // ---------------------------------------------------------------- Runecraft
  runecraft('fire_rune', 1, 'damage', 'Rune of Fire', 'A glyph scratched on the ground that bursts when stepped on.'),
  runecraft('rune_of_light', 1, 'utility', 'Rune of Light', 'A glyph that glows for a season, on a wall, a coin or a shield.',
    { tag: 'light', use: 'Light a whole dungeon floor with glowing marks; never lose your way back.' }),
  runecraft('rune_of_stone', 2, 'shield', 'Rune of Stone', 'A glyph on your chest that makes your skin turn blades.', { p: 1.1 }),
  runecraft('rune_of_binding', 2, 'control', 'Rune of Binding', 'A circle of runes snaps shut beneath the foe.'),
  runecraft('rune_of_warding', 3, 'utility', 'Rune of Warding', 'A permanent ward, cut into a lintel.',
    { tag: 'ward', use: 'Ward a home, a shrine or a gate for years; read and break old wards.' }),
  runecraft('rune_of_might', 3, 'buff', 'Rune of Might', 'Glyphs climb your arms and every strike lands like a hammer.', { p: 1.1 }),

  // ---------------------------------------------------------------- Dragon (dragonkin and the dragon-bonded only)
  dragon('ember_breath', 1, 'damage', 'Ember Breath', 'A gout of dragonfire from your own throat.', { p: 1.05 }),
  dragon('scale_hide', 1, 'shield', 'Scale Hide', 'Scales rise along your arms and neck.'),
  dragon('dragon_fear', 2, 'control', 'Dragon Fear', 'You let the old terror of dragons show in your eyes.', { p: 1.1 }),
  dragon('hoard_sense', 2, 'utility', 'Hoard Sense', 'Gold sings to you from behind walls and under floors.',
    { tag: 'scry', use: 'Find hidden treasure, buried caches and the richest vault in a city.' }),
  dragon('wings', 3, 'utility', 'Dragon Wings', 'Leathery wings tear from your shoulders, and hold.',
    { tag: 'fly', use: 'Fly across regions, mountain passes and the sea; no wall stops you.' }),
  dragon('flame_roar', 3, 'damage', 'Flame Roar', 'A roar that is half fire, half fury.', { p: 1.15, c: 1.1 }),
]);
