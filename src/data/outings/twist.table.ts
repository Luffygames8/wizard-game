/**
 * Complications in the jobs that come round every season (systems/outings/twist.ts). One takes the place of the plain scene, so it costs no extra tap.
 * `needs` shows a way only to a hero who has that in them: a skill at rank 1, or help once given to someone. A `solves` way settles it for good.
 */
export interface Way {
  say: string; reply: string; needs?: { skill?: string; helped?: 'odo' | 'wren' | 'hollis' | 'bramble' };
  gold?: number; rel?: Record<string, number>; draught?: true; flag?: string; hint?: string; solves?: true; hours?: number;
}
export interface Twist { key: string; title: string; text: string; ways: readonly Way[] }
const O = 'hl_miller_odo', H = 'hl_reeve_hollis', W = 'hl_herbalist_wren', B = 'hl_tamer_bramble';

export const TWISTS: readonly Twist[] = [
  { key: 'round_wren', title: 'Weevils', text: 'Wren opens the neck of the sack, looks, and holds it out so you can look too. The bran is walking.',
    ways: [
      { say: 'Carry it back and fetch another', reply: 'Two trips. Odo goes scarlet and gives you the good sack, and Wren notices who went.', rel: { [W]: 3, [O]: 2 }, hours: 3 },
      { say: 'Sieve it and dry it on her step', reply: '“Who taught you that?” She presses a bottle on you to stop herself saying anything nicer.', needs: { skill: 'alchemy' }, draught: true, rel: { [W]: 4 }, solves: true, hours: 2 },
      { say: 'Hand it over and look at the sky', reply: '“Hens are not particular,” says Wren, who is.', rel: { [W]: -2 } }] },
  { key: 'round_hollis', title: 'Short weight', text: 'Hollis hangs the sack on her steelyard. It is four pounds under what the tag says. She waits to see what you do with your face.',
    ways: [
      { say: 'Tell her you will take it up with Odo', reply: 'Odo finds the torn corner and thanks you for not calling it anything else.', rel: { [O]: 4 } },
      { say: 'Make it up out of your own purse', reply: 'She writes it down, with your name, in ink.', gold: -4, rel: { [H]: 5 } },
      { say: 'Ask to see the last year of tags', reply: 'Her scale hangs crooked. It has cheated Odo all year. He pays you something out of what comes back.', needs: { skill: 'research' }, gold: 12, rel: { [H]: 3, [O]: 4 }, solves: true, hours: 2 }] },
  { key: 'round_bramble', title: 'Hers first', text: 'The goat has the sack off you before the gate is shut, and most of it is gone by the time Bramble gets there.',
    ways: [
      { say: 'Pay for a second measure', reply: '“Did not have to,” says Bramble, which from him is an embrace.', gold: -3, rel: { [B]: 5 } },
      { say: 'Look at why she is so hungry', reply: 'She is carrying. Two, by the feel. Bramble says nothing for a long moment and then tells you where the herons have gone.', needs: { skill: 'bond' }, rel: { [B]: 6 }, hint: 'heron', solves: true },
      { say: 'Hand him what is left', reply: '“She saw you try,” says Bramble. He did too.' }] },
  { key: 'pick_sage', title: 'Somebody has been cutting', text: 'Half the clump is gone, hacked low with something blunt. It will not come back from much more of that.',
    ways: [
      { say: 'Take only a little', reply: 'Thin pickings, fairly taken.' },
      { say: 'Follow the trodden grass', reply: 'A tinker’s fire, still warm, and in the ash a few coins he will not be back for.', needs: { skill: 'exploration' }, gold: 9, solves: true, hours: 2 },
      { say: 'Stake it round and tell Wren', reply: '“You put a fence on my weeds,” says Wren, and is silent for some way down the path.', rel: { [W]: 4 }, hours: 1 }] },
  { key: 'pick_yarrow', title: 'Something else in the yarrow', text: 'One stem in the stand has purple blotches. Then you see that a good many of them do.',
    ways: [
      { say: 'Pick around them with great care', reply: 'Slow work. You wash your hands twice.', hours: 1 },
      { say: 'Root out the hemlock and burn it', reply: 'The meadow is safe for whoever comes next, including children. Wren will not stop talking about it.', needs: { skill: 'alchemy' }, rel: { [W]: 5, [H]: 3 }, solves: true, hours: 3 },
      { say: 'Fetch Bramble before his goats find it', reply: 'He moves the herd without a word and leaves milk on your step.', needs: { helped: 'bramble' }, rel: { [B]: 5 }, hours: 1 }] },
  { key: 'pick_willow', title: 'The leaning willow', text: 'The bank under the willow has slumped since anyone looked, and the branch you want now hangs over deep water.',
    ways: [
      { say: 'Wade for it', reply: 'Cold to the ribs. The bark is very good.', hours: 1 },
      { say: 'Peg the bank before it takes the tree', reply: 'Six stakes and a withy. Next year’s fevers have somewhere to go.', needs: { skill: 'smithing' }, rel: { [W]: 5 }, gold: 5, solves: true, hours: 3 },
      { say: 'Ask Odo for the long hook', reply: '“Bring it back,” says Odo, who has never seen it come back.', needs: { helped: 'odo' }, rel: { [O]: 2 } }] },
  { key: 'work_stone', title: 'The marker', text: 'The fallen marker has writing on the side that has been face down.',
    ways: [
      { say: 'Set it as it was', reply: 'Upright, writing inward, as somebody meant.' },
      { say: 'Copy the writing first', reply: 'A toll, a date, and the name of a ford nobody uses. Hollis finds the old right of way and pays you for it.', needs: { skill: 'research' }, gold: 10, rel: { [H]: 4 }, solves: true, hours: 2 },
      { say: 'Look where it points', reply: 'An arrow, almost worn off, toward the water. Something stands there when it thinks it is alone.', needs: { skill: 'exploration' }, hint: 'heron', solves: true }] },
  { key: 'work_coop', title: 'What is getting at the hens', text: 'It is a fox, thin, with a torn pad, and she has not yet seen you.',
    ways: [
      { say: 'Run her off', reply: 'She goes. She will think about coming back.' },
      { say: 'Dress the foot and move her on', reply: 'She lets you, just. Bramble hears of it and shows you his good knife.', needs: { skill: 'bond' }, rel: { [B]: 6, [W]: 2 }, solves: true, hours: 2 },
      { say: 'Build the coop properly', reply: 'No gap left that a fox could argue with. The owner pays for the wood and some over.', needs: { skill: 'smithing' }, gold: 10, solves: true, hours: 3 }] },
  { key: 'work_plank', title: 'Under the bridge', text: 'One beam is soft right through. Your thumb goes into it.',
    ways: [
      { say: 'Report it and wedge it', reply: 'It will do until somebody decides it will not.' },
      { say: 'Cut it out and pin a new one', reply: 'A day in the spray. When the pegs go in, an old board turns over with something cut under it.', needs: { skill: 'smithing' }, flag: 'scenery:bridge_mended', rel: { [H]: 5, [O]: 3 }, gold: 8, solves: true, hours: 5 },
      { say: 'Get Odo’s spare beam', reply: '“My spare. My one spare.” He brings the other end himself.', needs: { helped: 'odo' }, rel: { [H]: 4, [O]: 2 }, solves: true, hours: 3 }] },
  { key: 'work_sluice', title: 'What is in the sluice', text: 'It is not weed. It is a strongbox, rusted shut, with the mill’s old mark on the lid.',
    ways: [
      { say: 'Carry it to Odo unopened', reply: 'He opens it alone and comes out blowing his nose. He will not say what was in it. He holds on to your hand for longer than a handshake needs.', rel: { [O]: 7 } },
      { say: 'Open it and count with a witness', reply: 'Old wage tokens. The Reeve redeems them, to everyone’s surprise, at par.', gold: 14, rel: { [H]: 3 }, solves: true, hours: 1 },
      { say: 'Clear round it and leave it', reply: 'Some things are doing no harm where they are.' }] },
  { key: 'work_sage', title: 'The schoolroom sage', text: 'Two children have got there first and are making a very poor job of it.',
    ways: [
      { say: 'Do it yourself and send them home', reply: 'Quick and quiet.' },
      { say: 'Show them how it is cut', reply: 'It takes three times as long. The smaller one now corrects her mother.', rel: { [W]: 4, [H]: 2 }, hours: 2 },
      { say: 'Make a sweet smoke of the offcuts', reply: 'The schoolroom smells of it until spring and nobody coughs.', needs: { skill: 'alchemy' }, draught: true, rel: { [H]: 4 }, solves: true, hours: 1 }] },
  { key: 'work_lamps', title: 'A lamp out', text: 'The last lamp is cold, and there is someone sitting under it in the dark who did not mean to be found.',
    ways: [
      { say: 'Light it and walk on', reply: '“Thank you,” says the dark, after you have passed.' },
      { say: 'Sit down beside them', reply: 'A carter with nowhere for the night. The inn owes you one, and now so does he: his coins are on your step at dawn.', gold: 7, rel: { [H]: 2 }, hours: 2 },
      { say: 'Make the light with your own hand', reply: 'It is the first he has seen. He tells it in every inn down the road, and something comes to the orchard wall to look.', needs: { skill: 'magic' }, hint: 'fireflies', gold: 5, solves: true }] },
];
