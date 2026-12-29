/** The den under the willow (src/systems/outings/den.ts): a childhood friendship, one chapter at a time. */
import { content } from '../schemas';
import type { Effect } from '../schemas';

type Choice = [say: string, reply: string, step?: string];
const out = (step: string): Effect => ({ op: 'outing', step } as unknown as Effect);
const scene = (id: string, title: string, text: string, choices: Choice[]) => ({
  id, title, text, decks: ['outing:scene'], kind: 'npc' as const,
  choices: choices.map(([say, reply, step]) => ({ text: say, outcomes: [{ text: reply, effects: step ? [out(step)] : [] }] })),
});
const last = (id: 'in' | 'out', text: string) => scene(`ou_den_last_${id}`, 'Whose den now', text, [
  ['Give it to someone smaller', 'You show them where the dry corner is, and which root is the seat. Your classmate pretends to have something in one eye. Then they hand you the thing you saved.', 'den.last.give'],
  ['Close it up together', 'You weave the willow shut across the door. Nobody will find it who does not need one badly. Your classmate hands you the thing you saved.', 'den.last.close']]);

export default content('event', [
  scene('ou_den_found', 'Under the willow', 'Your classmate is already there, knees up, in a hollow under the roots. "Nobody knows. So. What is it for? It has to be for something."', [
    ['"For watching"', 'From here you can see the bridge, the mill and everyone who thinks they are alone. You agree to say nothing about most of it.', 'den.found.watch'],
    ['"For keeping things"', 'A tin goes into the back wall. The first thing in it is a button neither of you can account for.', 'den.found.keep'],
    ['"For making things"', 'A flat stone becomes the bench. The first thing made on it is a boat, which sinks.', 'den.found.make']]),
  scene('ou_den_leak', 'It leaks', 'It has rained. Your classmate sits in the one dry spot looking wronged. "Odo throws out sacking. Ask him. He likes you better."', [['"He does not."', '"Ask him anyway."']]),
  scene('ou_den_sack', 'Old sacking', 'Odo does not ask what it is for. He looks at the mud on your knees, then over at the willow, and takes a long time choosing the least holed one.', [['Take it', '"I never saw you," he says. "I had one behind the lime kiln."', 'den.sack']]),
  scene('ou_den_roof', 'A roof', 'It takes both of you, a lot of willow twigs and one argument about which way rain goes.', [['Peg it down', 'When the next drops come, you sit underneath listening to them fail to get in.', 'den.roof']]),
  scene('ou_den_small', 'Somebody has been in', 'A much smaller child is asleep in the dry corner with their thumb in. Your classmate is outraged, in a whisper. "That is it. It is ruined. Unless you say."', [
    ['"They can come"', 'Rules are made: no crying, no telling, shoes off. The little one breaks all three that afternoon and is kept anyway.', 'den.small.in'],
    ['"It is ours. Walk them home"', 'You walk them back the long way, so they cannot find it twice. Your classmate is very pleased and slightly quiet.', 'den.small.out']]),
  scene('ou_den_flood', 'High water', 'The river is brown and already over the lower root. There is time to carry out one thing before it has the rest.', [
    ['The watching bead', 'You come out wet to the thighs with a green bead in your fist. The roof sails past you.', 'den.flood.watch'],
    ['The tin', 'You come out wet to the thighs hugging the tin. The roof sails past you.', 'den.flood.keep'],
    ['The awl you made it with', 'You come out wet to the thighs holding the awl. "We can do a better roof," says your classmate, who is crying a little about the old one.', 'den.flood.make']]),
  scene('ou_den_names', 'Names in the beech', 'Your classmate has not had much time lately; there is work, and new people. But they have come, with a knife, to the old tree. Most of the names on it are grown over. "Ours will be too."', [['Cut them deep anyway', 'It takes all evening. Neither of you mentions that it is getting hard to fit both of you in the den.', 'den.names']]),
  last('in', 'You have both outgrown it. The little one you let in is not so little, and has brought a littler one, who is looking at your den with naked greed.'),
  last('out', 'You have both outgrown it. You stand looking at a hole under a tree that was once the size of the world. A small child is watching you from the bridge.'),
  scene('ou_den_left', 'Left on the root', 'On the seat root, weighted with a pebble: one coin, and a drawing of two very tall people with enormous hands.', [['Take the coin and leave the drawing', 'It would be rude not to take it.', 'den.left']]),
  scene('ou_den_found_grown', 'Under the willow', 'You walked past the hollow under the roots for years. Your classmate, far too big for it, is wedged in it anyway. "I kept meaning to show you. Do not laugh. What is it for?"', [
    ['"For watching"', 'There is still a fine view of everyone who thinks they are alone.', 'den.found.watch'],
    ['"For keeping things"', 'A tin goes into the back wall, where it should have gone years ago.', 'den.found.keep'],
    ['"For making things"', 'A flat stone becomes the bench. You are both better at boats now. This one also sinks.', 'den.found.make']]),
]);
