/**
 * P2A-1 "The morning after" (opening-test lives only). Scenes are never drawn at random: the deck `opening:story` is not part of any draw, and the morning system
 * picks the scene from saved state. Nothing here states a talent tier. Effects are plain flags plus one small relationship change per first decision.
 */
import { content } from '../schemas';

type C = { text: string; reply: string; flags?: [string, string | boolean][]; rel?: number; show?: { notFlag: string } };
const scene = (id: string, title: string, text: string, choices: C[]) => ({
  id, title, text, decks: ['opening:story'], kind: 'npc' as const,
  choices: choices.map(c => ({
    text: c.text, ...(c.show ? { show: c.show } : {}),
    outcomes: [{ text: c.reply, effects: [...(c.flags ?? []).map(([f, v]) => ({ op: 'flag' as const, id: f, value: v })), ...(c.rel ? [{ op: 'rel' as const, npc: '$npc', amount: c.rel }] : [])] }],
  })),
});
const UNTOLD = { notFlag: 'morning:told:teacher' };
const tellTeacher: C = { text: 'Tell them you awakened last night', reply: '"Thank you for telling me. I will enter it in the class record, and nothing you have not said yourself."', flags: [['morning:told:teacher', 'told'], ['morning:met', true]] };

export default content('event', [
  // ---------------------------------------------------------------- the classmate who saw it
  scene('m_peer_ask', 'What I saw', '"I was standing right there when it happened to you. The teacher always asks. May I tell them?"', [
    { text: 'Yes, tell them', reply: '"All right. I will say what I saw, and only that."', flags: [['morning:permission', 'allowed'], ['morning:told:teacher', 'relayed']], rel: 1 },
    { text: 'No. Keep it between us', reply: '"Then it stays with me." They look pleased to be trusted with it.', flags: [['morning:permission', 'confidential']], rel: 2 },
    { text: 'Let me think about it', reply: '"Of course. Ask me to, or not, whenever you like."' },
  ]),
  scene('m_peer_allowed', 'Said and done', '"I told the teacher, just as you said I could."', [{ text: 'Thank you', reply: 'They grin and go back to watching the square.' }]),
  scene('m_peer_confidential', 'Our secret', '"Not a word from me. Promise."', [{ text: 'Good', reply: 'They tap the side of their nose.' }]),
  scene('m_peer_teacher_knows', 'Already known', '"I hear you told the teacher yourself. Good. It was yours to tell."', [{ text: 'Nod', reply: 'They nod back.' }]),
  // ---------------------------------------------------------------- the guardian
  scene('m_guard_saw', 'By the fire of morning', '"I saw it take you in the square. You do not have to explain a thing. How do you feel?"', [
    { text: 'Strange. Good strange', reply: '"Strange is honest. We will take it a day at a time."', flags: [['morning:guardian', 'talked']], rel: 1 },
    { text: 'I want to keep it to myself for now', reply: '"Then keep it as long as you like. I am here."', flags: [['morning:guardian', 'talked']], rel: 1 },
  ]),
  scene('m_guard_unknown', 'Early riser', '"You are up early. How was your night?"', [
    { text: 'I awakened', reply: 'They go very still, then hold you. "Then I am glad you told me."', flags: [['morning:told:guardian', 'told'], ['morning:guardian', 'talked']], rel: 1 },
    { text: 'Quiet. Nothing to tell', reply: '"Quiet nights are good ones too." They do not press.', flags: [['morning:guardian', 'talked']], rel: 1 },
  ]),
  scene('m_guard_again', 'If there is anything', '"You know you can tell me anything, whenever you like."', [
    { text: 'Actually, I awakened last night', reply: '"Oh." A long breath. "Thank you for telling me."', flags: [['morning:told:guardian', 'told']] },
    { text: 'Not today', reply: '"Not today, then."' },
  ]),
  scene('m_guard_known', 'Breakfast talk', '"Eat something before you run off. Big nights leave a person hungry."', [{ text: 'I will', reply: '"See that you do."' }]),
  // ---------------------------------------------------------------- the teacher: first meeting
  scene('m_teach_first', 'A teacher outdoors', '"Good morning. I hold a free lesson for anyone who wants it, this morning and every morning after. No fee, no examination."', [
    { ...tellTeacher, rel: 1 },
    { text: 'Just say good morning', reply: '"Good morning to you. Come to the lesson whenever you are ready."', flags: [['morning:met', true]], rel: 1 },
    { text: 'Not now', reply: '"The lesson keeps."' },
  ]),
  scene('m_teach_first_relayed', 'A teacher outdoors', '"Good morning. A classmate told me, with your leave, that you awakened last night. I hold a free lesson for anyone who wants it."', [
    { text: 'It is true', reply: '"Then the class record has it, and nothing more than you let be said."', flags: [['morning:met', true], ['morning:ack', true]], rel: 1 },
    { text: 'I would rather not talk about it', reply: '"Then we will not. The record holds only that you awakened."', flags: [['morning:met', true], ['morning:ack', true]], rel: 1 },
  ]),
  // ---------------------------------------------------------------- the teacher: later visits
  scene('m_teach_relayed_later', 'Word from a classmate', '"A classmate told me, with your leave, that you awakened last night. I wanted you to know that I know."', [
    { text: 'It is true', reply: '"Thank you. It is in the class record."', flags: [['morning:ack', true]], rel: 1 },
    { text: 'I would rather not talk about it', reply: '"Of course."', flags: [['morning:ack', true]], rel: 1 },
  ]),
  scene('m_teach_wait', 'The lesson keeps', '"The lesson is ready whenever you are. (Open the menu and choose Attend the lesson.)"', [
    { text: 'I will be there', reply: '"Good."' }, { ...tellTeacher, show: UNTOLD },
  ]),
  scene('m_orchard', 'Why does the road end there?', 'After the lesson the teacher draws the orchard road on a slate. "It runs straight, and then it simply stops among the trees. Why would a road do that? Would you like to find out?"', [
    { text: 'Yes, I would like to', reply: '"Good. Look before you decide anything. We will begin when I can bring what you will need."', flags: [['morning:orchard', 'accepted']] },
    { text: 'No, not me', reply: '"That is a fair answer. The question will not go anywhere."', flags: [['morning:orchard', 'declined']] },
    { text: 'Let me think about it', reply: '"Think as long as you like."', flags: [['morning:orchard', 'later']] },
  ]),
  scene('m_teach_reconsider', 'The orchard road again', '"The road still ends in the trees. Has your answer changed?"', [
    { text: 'I want to find out', reply: '"Then we will. I am glad."', flags: [['morning:orchard', 'accepted']] },
    { text: 'Not for me', reply: '"Understood."', flags: [['morning:orchard', 'declined']] },
    { text: 'Still thinking', reply: '"No hurry."', flags: [['morning:orchard', 'later']] },
    { ...tellTeacher, show: UNTOLD },
  ]),
  scene('m_teach_accepted', 'Orchard business', '"I have not forgotten: you said you would look into the orchard road. I am putting together what you will need."', [
    { text: 'I am ready when you are', reply: '"Soon."' }, { ...tellTeacher, show: UNTOLD },
  ]),
]);
