/** S5 "Small Events" (opening-test lives only; docs/S5_SPEC.md). Never drawn from a pool: the morning system chooses one, at most weekly. A warm choice brings that person closer; every choice also leans the child one way (temper.ts). */
import { content } from '../schemas';
import type { Effect } from '../schemas';
import { leanOf } from './temper';

type Way = [say: string, reply: string, warm?: boolean];
const WARM: Effect = { op: 'routineRel', amount: 3 };
/** every choice leans one way (temper.ts); a warm one leaves one mark and brings them closer, any other leaves two */
const lean = (id: string, i: number, warm?: boolean): Effect[] => { const way = leanOf(id, i); return way ? [{ op: 'temper', way, step: warm ? 1 : 2 } as unknown as Effect] : []; };
const moment = (id: string, title: string, text: string, ways: Way[]) => ({
  id, title, text, decks: ['opening:story'], kind: 'npc' as const,
  choices: ways.map(([say, reply, warm], i) => ({ text: say, outcomes: [{ text: reply, effects: [...(warm ? [WARM] : []), ...lean(id, i, warm)] }] })),
});

export default content('event', [
  moment('sm_loaf', 'The last of the loaf', 'There is one heel of bread. Your guardian pushes it across the table and says they ate earlier.', [
    ['Break it in two', 'They look at the half for a while, and then eat it.', true], ['Eat it slowly', '"Good," they say, and seem to mean it.'], ['Say you are not hungry either', '"Liar," they say, fondly, and it stays on the table until you both give in.']]),
  moment('sm_boots', 'The boots', 'Your guardian holds up your old boots against your foot and sighs at what they find.', [
    ['Offer to make them last', 'You grease them together and stuff the toes. They will do a while longer.', true], ['Ask about the new ones', '"After the dues," they say. It is not a no.'], ['Walk about to show they still fit', 'You limp. They are not fooled, but they laugh.']]),
  moment('sm_roof', 'A drip', 'It rains in the night. In the morning there is a bowl on the floor and your guardian is looking up.', [
    ['Hold the ladder', 'They patch it and come down muddy and pleased.', true], ['Count the drips for them', 'You reach two hundred and report it with great seriousness.'], ['Move your bed', '"Sensible," they say, and move theirs too.']]),
  moment('sm_ink', 'Spilt ink', 'The teacher, carrying an open inkpot across the square, stumbles. Their only clean page takes all of it.', [
    ['Help blot it', '"Thank you. It was only a list of who owes me chalk."', true], ['Say it looks like a map', 'The teacher tilts the page. "So it does," they say, and keeps it.', true], ['Stay very still', 'It passes. It usually does.']]),
  moment('sm_goose', 'The goose', 'The goose has cornered your classmate against the baker\'s wall.', [
    ['Flap your coat at it', 'The goose considers you, and leaves with its dignity.', true], ['Fetch a crust', 'It takes the crust and your classmate is free.', true], ['Watch a moment first', '"You could have helped sooner!" But they are laughing.']]),
  moment('sm_mitten', 'The lucky stone', 'Your classmate has lost their lucky stone and is pretending not to mind.', [
    ['Look for it together', 'It is in the well-bucket. Nobody knows how.', true], ['Offer to find a new one', 'You try nine. The tenth will do, they decide, on trial.', true], ['Tell them to ask at the inn', '"Oh. I had not thought of the inn."']]),
  moment('sm_wheel', 'The wheel stops', 'The mill wheel stops in the middle of the morning. Odo is shouting at nobody in particular.', [
    ['Fish out the branch', 'You hook it out from the bank. The wheel groans back to life.', true], ['Ask what you can hold', '"That. Do not move." You do not move for a long time.', true], ['Keep out of the way', 'Wisest, says Odo afterwards, and means it.']]),
  moment('sm_neighbours', 'Two neighbours', 'Two neighbours have brought Reeve Hollis a quarrel about a fence, and she has seen you listening.', [
    ['Say where the old stone is', 'She checks, and you were right about where it stands.', true], ['Say nothing', '"A rare skill," she says when they have gone.'], ['Ask who built the fence', 'Both neighbours answer at once, and differently. Hollis nearly smiles.', true]]),
  moment('sm_swarm', 'A swarm', 'Wren\'s bees have gone up into the pear tree in one humming lump.', [
    ['Hold the basket very steady', 'They drop in. Wren breathes out. So do you.', true], ['Fetch the smoke pot', 'You bring it at a walk, as told, never a run.', true], ['Admire them from the gate', '"Sensible distance," says Wren.']]),
  moment('sm_stray', 'A stray kid', 'A young goat has followed you halfway home and will not be told.', [
    ['Lead it back to Bramble', '"It chose you," he says, and takes it back anyway.', true], ['Sit until it gets bored', 'It falls asleep against your knees. Bramble finds you both.', true], ['Shoo it gently', 'It goes, looking back twice.']]),
  moment('sm_oil', 'Low oil', 'The lamp oil is nearly gone, and your guardian is measuring what is left against the week.', [
    ['Suggest a shorter flame', 'It burns small and lasts. "Still counts," they say.', true], ['Offer to sit in the dark with them', 'You do, and it is not bad at all.', true], ['Ask if it matters', '"It matters to me," they say, and that is that.']]),
  moment('sm_asked', 'A question back', 'The teacher stops you on the step. "You have been spending your days on something. What is the hardest part?"', [
    ['Starting', '"It is, for nearly everyone. You start anyway."', true], ['Stopping', '"A better fault than most."', true], ['I am not sure yet', '"Then you are still inside it. Good."']]),
  moment('sm_rain', 'Under the eaves', 'A sudden downpour puts you and your classmate under the same narrow eaves.', [
    ['Trade riddles', 'Theirs have no answers. You tell them so, at length.', true], ['Run for it', 'You arrive soaked and victorious.'], ['Wait it out quietly', 'They are quiet too, for almost a minute.', true]]),
]);
