/**
 * What training lets a grown hero notice around Millbrook (systems/outings/eye.ts). Five trails, three finds each: a find shows only once the hero
 * has the rank for it and the one before it. So learning away from town is a reason to walk it again. Each trail is about somebody who was here before.
 */
export type Discipline = 'magic' | 'martial' | 'bond' | 'smithing' | 'alchemy';
export interface Find { spot: string; title: string; text: string; take: string; reply: string }
export interface Trail { key: Discipline; name: string; who: string; finds: readonly [Find, Find, Find] }

export const TRAILS: readonly Trail[] = [
  { key: 'magic', name: 'The ward ring', who: 'hl_reeve_hollis', finds: [
    { spot: 'marked_stone', title: 'The cut is still warm', text: 'You would have walked past it a hundred times. Now you feel it: the cut in the stone holds a thread of old working, laid down carefully and left running.', take: 'Follow the thread with your finger', reply: 'It runs off towards the old beech. Whoever laid it meant it to be followed by somebody who could.' },
    { spot: 'carved_tree', title: 'A post in the bark', text: 'Among the old names the air is a little thick. The beech is the second post of a fence nobody can see, and it leans.', take: 'Set the lean right', reply: 'Something settles. A few crows that never came near the beech come down on it at once.' },
    { spot: 'stone_east', title: 'What the ward was for', text: 'Under the lean of the far stone somebody has scratched a line, small and hurried: “for when the water comes. M.H.” The ward was a flood wall all along.', take: 'Wake it and tell the Reeve', reply: 'The Reeve reads the initials twice. “That was a relative of mine,” they say quietly, and write it into the town book.' },
  ] },
  { key: 'martial', name: 'The road’s old watch', who: 'hl_miller_odo', finds: [
    { spot: 'mile_two', title: 'A line in the turf', text: 'Your feet know before your eyes do: the ground here was trodden flat by people practising one step, over and over, for years.', take: 'Take the stance they took', reply: 'It is a holding stance, not an attacking one. Somebody here expected to stand still while others got away.' },
    { spot: 'stream_ford', title: 'Where they held', text: 'Notches in three of the flat stones, set where a person braces. Anyone coming over the ford would have had to come one at a time.', take: 'Work through the footing', reply: 'By the third time your legs have it. It is the cleverest bad ground you have ever stood on.' },
    { spot: 'stone_north', title: 'The names on the north stone', text: 'Under the moss, in the order you would stand at a ford: seven names, and a miller’s mark beside the last.', take: 'Scrape it clean and tell the miller', reply: 'The miller stands a long time. “He always said he came home late,” the miller says. “Nobody asked from what.”' },
  ] },
  { key: 'bond', name: 'The keeper of the river', who: 'hl_tamer_bramble', finds: [
    { spot: 'willow_bank', title: 'A gap at knee height', text: 'Not a random gap. Something has used it for a very long time, and something taller once knelt beside it.', take: 'Kneel where they knelt', reply: 'Within a quarter of an hour a water vole comes out and looks you over, without much concern.' },
    { spot: 'heron_reeds', title: 'The heron’s manners', text: 'The heron here does not fly when you come. It steps aside, as if somebody taught its grandmother to.', take: 'Return the courtesy', reply: 'It bows, or you would swear it does, and goes back to its fishing at your feet.' },
    { spot: 'hollow_log', title: 'Who taught them', text: 'Inside the log, wrapped in oilcloth: a child’s notebook of animals, the spelling dreadful and the drawing superb. The last page says “do not let them forget that people are all right.”', take: 'Take it to the goatherd', reply: 'The goatherd turns every page without a word. At the end: “That is my hand. I was eight.”' },
  ] },
  { key: 'smithing', name: 'The first millwright', who: 'hl_miller_odo', finds: [
    { spot: 'mill_wall', title: 'A mark under the lime', text: 'Your eye catches it: one stone was dressed with a different chisel, and the same little double notch is on it as on nothing else here.', take: 'Take a rubbing of it', reply: 'A double notch. You know it now and will know it again.' },
    { spot: 'bridge_shallows', title: 'The same notch, under water', text: 'On the oldest pier, below the waterline, the double notch. The joint is the sort that tightens when it floods.', take: 'Get wet and study it', reply: 'It takes your breath, then your whole afternoon. You will never cut a joint the old way again.' },
    { spot: 'waystation', title: 'The millwright’s last hearth', text: 'One hearthstone lifts. Beneath it a tin of tools, greased, and a note: “For whoever reads my marks. You can have them.”', take: 'Have them', reply: 'They are better than any you own. You keep the note in the tin with them.' },
  ] },
  { key: 'alchemy', name: 'The physic garden', who: 'hl_herbalist_wren', finds: [
    { spot: 'sage_clearing', title: 'Planted, not wild', text: 'The sage grows in a square. Wild things do not. Somebody gardened here, and the garden has been running on by itself.', take: 'Pace out the beds', reply: 'Four beds, and a path between them you can still feel with your heel.' },
    { spot: 'yarrow_meadow', title: 'The second bed', text: 'Among the ordinary yarrow, a few heads tinged pink. That strain was bred for fevers, and you have only read about it.', take: 'Save the seed', reply: 'A careful pinch, dry and folded. It is worth more than it weighs.' },
    { spot: 'orchard_wall', title: 'A recipe in the wall', text: 'A jar cemented into the gap, sealed with wax. Inside, a recipe in a tiny hand, headed “What I gave the children the winter nobody died.”', take: 'Bring it to the gardener', reply: 'The gardener reads it aloud, slowly. By evening three pots are on and every house has been told to come.' },
  ] },
];
