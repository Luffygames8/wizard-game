/** Henna and the east road (henna.ts), and the little one at the den (little.ts). */
import { content } from '../schemas';
import type { Effect } from '../schemas';

type Choice = [say: string, reply: string, step?: string];
const out = (step: string): Effect => ({ op: 'outing', step } as unknown as Effect);
const scene = (id: string, title: string, text: string, choices: Choice[], kind: 'npc' | 'mystery') => ({
  id, title, text, decks: ['outing:scene'], kind,
  choices: choices.map(([say, reply, step]) => ({ text: say, outcomes: [{ text: reply, effects: step ? [out(step)] : [] }] })),
});

export default content('event', [
  scene('ou_talk_henna_back', 'Henna', '"Nobody ever scratched my own road at me before. I still go and look at it."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_henna_stayed', 'Henna', '"You told me to stop here. I have been asked to move on from better places."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_little_watch', 'By the den', '"I watched the miller all morning. He talks to the wheel. Is that normal?"', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_little_keep', 'By the den', '"There is a new thing in the tin. I am not saying. It is a tooth."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_little_make', 'By the den', '"I made a boat. It sinks. My friend says yours did too."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_henna_spring', 'Henna', '"Roads are all mud and everybody wants to be somewhere else. I stop here and feel very superior."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_henna_summer', 'Henna', '"Too hot to walk at noon. That is what a hearth is for: sitting beside and not lighting."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_henna_autumn', 'Henna', '"Everyone is moving cheese. I have smelled of nothing else since the harvest."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_henna_winter', 'Henna', '"Snow on the second hill. I will stay an extra day and call it business."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_little_spring', 'By the den', '"We have a rule about frogs now. You would not understand it. You are too tall."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_little_summer', 'By the den', '"It is cooler inside. You cannot come in. Well. You cannot fit."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_little_autumn', 'By the den', '"We are keeping conkers. Forty. Do not count them, you will get it wrong."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_little_winter', 'By the den', '"The roof held. Did you make the roof? It is a good roof."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_little_help', 'By the den', '"It still floats. The big ones asked how. I said a tall person, and I did not say which."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_talk_little_sink', 'By the den', '"Next raft will not sink. I have thought about why the first one did. Mostly."', [['Nod', 'You leave them to it.']], 'npc'),
  scene('ou_henna_ask', 'The carter', 'A square-built woman is checking your wedge. "That is better than I would have done. I am Henna. I pass here every season and never stop, because there is nothing to stop for. Is there?"',
    [['Make the waystation your halt', '"A fire and somebody to nod at. All right. I will try it."', 'henna.stop'],
     ['Carry Millbrook\'s goods downriver', '"Flour, cheese, whatever Wren dries. I take a tenth. Ask me next season what it fetched."', 'henna.town'],
     ['Just pay me for the wheel', 'She counts it out without any offence at all, and takes the other road from the ford.', 'henna.fee']], 'npc'),
  scene('ou_henna_stop', 'A fire at the waystation', 'The hearth is lit. "Three carters now," says Henna. "They blame you. Here: one of them pays in leaves."',
    [['Take the leaves', 'Silverleaf, well dried, more than one peddler could honestly own.', 'henna.after']], 'npc'),
  scene('ou_henna_town', 'What it fetched', 'A chalk tally on the waystation wall, with your initial on it. "Cheese did well. Wren\'s bundles did better. Nobody downriver knows what they are for and they all want one."',
    [['Take your share', 'It is real money, and half the town is pretending not to have noticed.', 'henna.after'], ['Put your share to the town', 'Hollis enters it without comment and looks at you for rather a long time.', 'henna.after.give']], 'mystery'),
  scene('ou_henna_fee', 'A cold hearth', 'Nobody has swept the hearth since the season turned. Scratched beside it: OTHER ROAD. H.',
    [['Scratch a reply: COME BACK THIS WAY', 'It takes a while with a nail. A fortnight later there is ash in the hearth again, and a twist of leaves for whoever wrote it.', 'henna.back'], ['Leave it', 'Some roads are quieter than others.', 'henna.after']], 'mystery'),
  scene('ou_den_little', 'Their den now', 'The little one is hauling a plank twice their size. "It is a raft. The big ones say it will sink and they want the den when it does. Do not tell me if it will sink."',
    [['Show them how to lash it properly', 'It floats. It floats for nearly the whole width of the river, and the big ones are very quiet on the bank.', 'little.help'],
     ['Let them find out', 'It sinks magnificently. They come up spluttering with a freshwater pearl in one fist and no interest in the big ones at all.', 'little.sink']], 'mystery'),
]);
