/** S11 recruitment (docs/S11_SPEC.md): word of offers, or of none, and the first day at an academy. No scene gives or takes anything. */
import { content } from '../schemas';

const scene = (id: string, title: string, text: string, choices: [string, string][]) => ({
  id, title, text, decks: ['opening:story'], kind: 'npc' as const,
  choices: choices.map(([c, reply]) => ({ text: c, outcomes: [{ text: reply, effects: [] }] })),
});

export default content('event', [
  scene('rc_letters', 'Letters with seals', 'More than the results came. There are letters offering you a place to study: no examination, nothing to pay, and someone to take you there. An offer stands for two years. When you want one, take it up; if you want none, nothing is lost.', [
    ['I will think about it', '"Think as long as you like. The letters will keep."'],
    ['I want to read them again', 'You read each name twice.']]),
  scene('rc_none', 'No letters this time', 'Your place is on the paper, and no academy has written. Most who sit hear nothing. You may sit again in two years, a grown person may ask an academy for its entrance examination, and there is plenty to learn here.', [
    ['That is all right', '"It is one day\'s work. You have many."'],
    ['I will try again', '"Then keep at what you showed them."']]),
  scene('rc_arrival', 'The gate', 'Two weeks of road, the goodbye still in your ears, and then the gate. Someone takes your name, shows you a bed and tells you when lectures begin. In the break, or with leave, you can be taken home.', [
    ['Put your things away', 'The bed by the wall is yours.'],
    ['Look around first', 'You walk the yard until the lamps are lit.']]),
]);
