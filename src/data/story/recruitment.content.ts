/** S11 recruitment (docs/S11_SPEC.md): word of offers, or of none, and the first day at an academy. No scene gives or takes anything. */
import { content } from '../schemas';

const scene = (id: string, title: string, text: string, choices: [string, string][]) => ({
  id, title, text, decks: ['opening:story'], kind: 'npc' as const,
  choices: choices.map(([c, reply]) => ({ text: c, outcomes: [{ text: reply, effects: [] }] })),
});

export default content('event', [
  scene('rc_letters', 'A letter with a seal', 'A letter offering you a place to study. There is nothing to pay, and someone will take you there. The offer stands for two years. Take it up when you want, turn it down, or let it lie.', [
    ['I will think about it', '"Think as long as you like. The letter will keep."'],
    ['I want to read it again', 'You read your name twice.']]),
  scene('rc_none', 'Not this year', 'An academy has answered, and there is no place for you this time. It says why: the places were filled, the standard was not met, or they want to see more work of your own, or a second rank, in what they chiefly teach. You may apply again, there or elsewhere, and nothing is lost by asking.', [
    ['That is all right', '"It is one answer. There are others."'],
    ['I will try again', '"Then keep at what you showed them."']]),
  scene('rc_invite', 'They have written first', 'An academy that takes no applications from strangers has asked for yours. Nothing is promised: answer it, and they decide when they next choose.', [
    ['I will answer them', 'You may apply to them now.'],
    ['Not yet', 'The invitation will keep for two years.']]),
  scene('rc_arrival', 'The gate', 'Two weeks of road, the goodbye still in your ears, and then the gate. Someone takes your name, shows you a bed and tells you when lectures begin. In the break, or with leave, you can be taken home.', [
    ['Put your things away', 'The bed by the wall is yours.'],
    ['Look around first', 'You walk the yard until the lamps are lit.']]),
]);
