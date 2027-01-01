/**
 * People a finished matter leaves in town (systems/outings/folk.ts). Each stands at a spot by day and can be spoken to; two seasons on they ask one thing,
 * and what is answered changes what they say afterwards. Nothing here claims who settled the matter, so an apprentice who takes over hears the same (D21).
 */
export interface Folk {
  key: string; thread: string; endings: readonly string[]; name: string; role: string;
  /** endings for which they are only home in summer */
  summers?: readonly string[];
  at: readonly [readonly [number, number], readonly [number, number]];
  seasons: Record<'spring' | 'summer' | 'autumn' | 'winter', string>;
  endingLine: Record<string, string>;
  ask: { title: string; text: string; choices: readonly { id: string; say: string; reply: string; also: readonly [string, number]; after: string }[] };
}
const O = 'hl_miller_odo', H = 'hl_reeve_hollis', W = 'hl_herbalist_wren', B = 'hl_tamer_bramble';

export const FOLK: readonly Folk[] = [
  { key: 'nan', thread: 'friend', endings: ['here', 'buy', 'wren'], name: 'Nan', role: 'dyer', at: [[30, 38], [30, 35]],
    seasons: {
      spring: '“Everything is mud,” says Nan, stirring. “Mud is a colour. Nobody will pay for it.”',
      summer: 'Nan talks without looking up from the vat. “If it drips on you, that is a free sample.”',
      autumn: '“Onion skins, walnut husks, the last of the elder. Autumn gives it away if you bend down.”',
      winter: '“The water is cold enough to take your fingers. I am keeping mine in my armpits between cloths.”' },
    endingLine: {
      here: '“Downwind,” says Nan, pointing at the sky with her spoon, “is a matter of opinion, and the bridge has one every time the wind turns.”',
      buy: '“I tell everyone about my first sale,” says Nan. “It gets larger each time. It was a very great bolt by now.”',
      wren: '“Wren says my green is luck. It is not luck. I wrote it down, and she has been trying to read my writing for a week.”' },
    ask: { title: 'A spare pot', text: '“I have more orders than arms,” says Nan. “There are two children on this bank every day watching me. Peter says take one on. Do I?”',
      choices: [
        { id: 'one', say: 'Take one, and teach properly', reply: '“One,” she agrees, and then, looking at the other, “and a half.”', also: [H, 3], after: '“My half-apprentice can tell madder from beet by the smell. The whole one cannot yet. It is very awkward.”' },
        { id: 'both', say: 'Take both', reply: 'She shuts her eyes. “Both,” she says, in the voice of someone agreeing to geese.', also: [W, 3], after: '“There were two,” says Nan, purple to the ears. “There are now four. I do not know where they come from.”' },
        { id: 'none', say: 'Keep the pot your own a while', reply: '“Yes.” She breathes out. “I only wanted someone to say it was allowed.”', also: [O, 3], after: '“Just me and the pot,” says Nan. “It is slow. I sleep.”' },
      ] } },
  { key: 'joss', thread: 'joss', endings: ['home'], name: 'Joss', role: 'miller', at: [[22, 12], [21, 12]],
    seasons: {
      spring: 'Joss is greasing the sluice. “It sticks every spring. It sticks at me personally.”',
      summer: '“Low water. I am grinding by the spoonful and being asked why it is slow.”',
      autumn: '“Every field in the parish at once,” says Joss from somewhere inside a sack.',
      winter: '“Ice on the wheel. I go out with a pole at dawn and say things to it.”' },
    endingLine: { home: '“Somebody called me flour boy this morning,” says Joss. “I charged him the full rate. We are both content.”' },
    ask: { title: 'Flour on the slate', text: '“There is a family that cannot pay till harvest,” says Joss quietly. “I know what it is to need it. The mill also needs paying for. What do I write?”',
      choices: [
        { id: 'slate', say: 'Write it on the slate', reply: 'Joss chalks it small, low down, where nobody queuing can read it.', also: [O, 3], after: '“The slate is longer,” says Joss. “So is the list of people who bring me eggs.”' },
        { id: 'work', say: 'Let them work it off', reply: '“Same as was done with me,” says Joss, and does not sound sure whether that is a complaint.', also: [H, 3], after: '“Their eldest sweeps for me now. Sweeps badly. I am not telling him yet.”' },
        { id: 'town', say: 'Take it to the Reeve as a town matter', reply: '“Out loud?” Joss considers. “Without the name, then.”', also: [H, 4], after: '“There is a town sack now, for whoever is short. Nobody asks who. I fill it Fridays.”' },
      ] } },
  { key: 'aldous', thread: 'cures', endings: ['nurse', 'work'], name: 'Aldous', role: 'apothecary', at: [[3, 18], [3, 20]],
    seasons: {
      spring: '“This is for a spring cough,” says Aldous. “It may help. I am obliged, these days, to say may.”',
      summer: '“Stings, sunburn, too much cider. I have something honest for two of those.”',
      autumn: 'Aldous is sorting roots and muttering their real names like a penance.',
      winter: '“Nobody buys in the cold. They are all at Wren’s. Quite right. I send them there myself.”' },
    endingLine: {
      nurse: '“She nursed me and insulted me for eight days,” says Aldous. “I have been insulted by experts. That was care.”',
      work: '“I have read the Reeve’s conditions every morning. There are thirty-one. I break none of them before noon.”' },
    ask: { title: 'One old bottle', text: 'Aldous holds up a blue bottle. “The last of the old stock. River water and courage. A man has offered a silver piece for it and he knows what it is. Do I sell?”',
      choices: [
        { id: 'pour', say: 'Pour it out', reply: 'He watches it go into the grass and looks a little lighter, and a little poorer.', also: [W, 4], after: '“I keep the blue bottle empty on the shelf,” says Aldous. “People ask. I tell them.”' },
        { id: 'sell', say: 'Sell it, since he knows', reply: '“An honest fraud,” says Aldous. “I did not know there was such a thing.”', also: [O, 3], after: '“He came back for another,” says Aldous, troubled. “There is no other. I would not make it. I think.”' },
        { id: 'keep', say: 'Keep it where you can see it', reply: 'He sets it on the top shelf, label outward.', also: [H, 3], after: '“Some mornings I talk to the bottle,” says Aldous. “It has not talked me round yet.”' },
      ] } },
  { key: 'hazel', thread: 'school', endings: ['stand', 'name', 'send'], summers: ['send'], name: 'Hazel', role: 'clerk', at: [[6, 44], [2, 44]],
    seasons: {
      spring: '“The roll is coming,” says Hazel. “I have practised the hard names on a cow.”',
      summer: 'Hazel is ruling lines in a book against the wall. “Do not lean. Please. It is very nearly straight.”',
      autumn: '“I count the sacks for the Reeve. My father pretends he cannot see me doing it.”',
      winter: '“My ink froze. I wrote with it anyway, in lumps.”' },
    endingLine: {
      stand: '“I still look for a face by the wall when I read,” says Hazel. “It is a habit. It works with whoever is there.”',
      name: '“There is one name I save,” says Hazel. “Do not ask which. You will only want it to be yours.”',
      send: '“Home till harvest,” says Hazel. “In the city they say my vowels are rural. I have been making them worse.”' },
    ask: { title: 'Her father’s paper', text: 'Hazel holds a folded paper. “My father wants a letter read. He will not ask. I could read it to him, or teach him, and he is very proud.”',
      choices: [
        { id: 'read', say: 'Just read it to him', reply: '“Just read it,” she says. “Yes. It is only a letter.” It is from his brother.', also: [O, 3], after: '“He brings me the letters now and looks at the hills while I read.”' },
        { id: 'teach', say: 'Teach him, out of sight', reply: 'She glances at the hayloft, the only private place he owns.', also: [W, 3], after: '“He can read his own name, and hay, and my name. In that order. I checked twice.”' },
        { id: 'ask', say: 'Let him come to it himself', reply: 'She puts the paper back where he left it, precisely.', also: [B, 3], after: '“He asked,” says Hazel. “It took till the first frost. I did not look pleased until he had gone.”' },
      ] } },
];
