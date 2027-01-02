/**
 * What the town does with who a child became: at fourteen, whoever has noticed a leaning asks something of it (here), and once the child is grown, that
 * person comes back to it (data/outings/temper.grown.content.ts). Only a leaning that has already shown itself (temper.ts) opens either.
 */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import type { Temper } from './temper';

export const ASKED: Record<Temper, { adult: 'wren' | 'odo' | 'hollis' | 'teacher'; title: string; text: string; yes: [string, string]; no: [string, string] }> = {
  kind: { adult: 'wren', title: 'The sick house', text: '“Old Tamsin will not let me in,” says Wren, who is not used to it. “She asked for you. Twice. I do not ask why. I ask whether you will carry the broth.”',
    yes: ['Carry the broth', 'You go each morning for a fortnight. Wren starts leaving the instructions with you and not with the neighbours.'], no: ['Say you would not know what to do', '“Nobody does,” says Wren. She takes the pot and goes to be shouted at.'] },
  bold: { adult: 'odo', title: 'The boards in flood', text: 'The water is up and a weir board has jammed. Odo looks at the board, then at you. “You are the one who goes first,” he says. “Rope round you. Yes or no, and no is allowed.”',
    yes: ['Tie the rope on', 'Cold to the chest, three heaves, and it comes. Odo does not let go of the rope once, and afterwards cannot unclench his hands.'], no: ['Say no', 'He nods as if you had said something sensible, and goes in up to his own waist.'] },
  careful: { adult: 'hollis', title: 'The seal', text: '“I need someone to sit with the town seal while I am at Aldermere,” says the Reeve. “Not use it. Sit with it. I have gone through the names and I keep arriving at yours.”',
    yes: ['Sit with it', 'Three people ask you to stamp something. You say no three times, politely. She hears about all three.'], no: ['Say it is too much', '“That is the right worry,” she says, and takes it with her in a sock.'] },
  curious: { adult: 'teacher', title: 'The locked box', text: 'The teacher sets a box on the desk. “It came with the schoolroom. Nobody has opened it. I have stopped trying, which I am ashamed of. You have not stopped trying anything yet.”',
    yes: ['Take it home', 'It is nine evenings and one splinter. Inside: the first register of the school, with your guardian’s name in it, spelled wrong.'], no: ['Leave it shut', '“Some things keep,” they say, and look slightly relieved, and slightly not.'] },
};
const did = (way: Temper): Effect => ({ op: 'temperPath', way } as unknown as Effect);

export default content('event', (Object.entries(ASKED) as [Temper, typeof ASKED[Temper]][]).map(([way, a]) => ({
  id: `asked_${way}`, title: a.title, text: a.text, decks: ['opening:story'], kind: 'npc' as const,
  choices: [
    { text: a.yes[0], outcomes: [{ text: a.yes[1], effects: [did(way), { op: 'routineRel', amount: 8 } as Effect] }] },
    { text: a.no[0], outcomes: [{ text: a.no[1], effects: [] }] },
  ],
})));
