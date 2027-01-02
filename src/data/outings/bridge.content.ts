/** What the two jobs of bridge day leave behind (custom.table.ts, 'bridge'): mended boards show an old mark, and lit lamps bring the moths. Each once. */
import { content } from '../schemas';
import type { Effect } from '../schemas';

const step = (id: string) => [{ op: 'outing', step: id } as unknown as Effect];
const later = { text: 'Not today', outcomes: [{ text: 'It will keep.', effects: [] }] };
const scene = (id: string, title: string, text: string, ways: [string, string, string][]) => ({
  id, title, text, decks: ['outing:scene'], kind: 'mystery' as const,
  choices: [...ways.map(([say, reply, s]) => ({ text: say, outcomes: [{ text: reply, effects: step(s) }] })), later],
});
export default content('event', [
  scene('ou_bridge_moths', 'Moths at the lamps', 'The lamps on the bridge are lit and the air round them is thick with moths. Wren has got there first, with a jar and no hat. “Hold the light,” she says, without looking to see who it is.', [
    ['Hold it and learn the sorts', 'Nine kinds by midnight. One she cannot name, and you draw it for her on the back of your hand.', 'bridge.moths.learn'],
    ['Let them be, and just watch together', 'She puts the jar down. You watch until the oil is gone, and she says she had forgotten to do that.', 'bridge.moths.watch']]),
  scene('ou_bridge_mark', 'Under the third board', 'Where the new pegs went in, the old board has turned over. Underneath is a carpenter’s mark and a date, older than anyone’s grandmother.', [
    ['Show it to the Reeve', 'Hollis copies it with enormous care. “So that is who,” she says, and enters a name nobody has said aloud in ninety years.', 'bridge.mark.show'],
    ['Cut your own beside it, and turn it back', 'Nobody will see it for another ninety years, if the pegs are any good.', 'bridge.mark.own']]),
]);
