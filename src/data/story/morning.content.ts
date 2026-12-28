/**
 * P2A-1 "The morning after" (opening-test lives only). Scenes are never drawn at random: the deck `opening:story` is not part of any draw, and the morning system
 * picks the scene from saved state. Nothing here states a talent tier. Effects are plain flags plus one small relationship change per first decision.
 */
import { content } from '../schemas';
import type { Cond } from '../schemas';

type C = { text: string; reply: string; flags?: [string, string | boolean][]; rel?: number; show?: Cond; then?: string };
const scene = (id: string, title: string, text: string, choices: C[]) => ({
  id, title, text, decks: ['opening:story'], kind: 'npc' as const,
  choices: choices.map(c => ({
    text: c.text, ...(c.show ? { show: c.show } : {}),
    outcomes: [{ text: c.reply, effects: [...(c.flags ?? []).map(([f, v]) => ({ op: 'flag' as const, id: f, value: v })), ...(c.rel ? [{ op: 'rel' as const, npc: '$npc', amount: c.rel }] : []), ...(c.then ? [{ op: 'startEvent' as const, event: c.then }] : [])] }],
  })),
});
const UNTOLD = { notFlag: 'morning:told:teacher' };
// S2: ordinary things to say, offered to a child beside whatever the scene already asked
const CHILD = { openingChild: true };
const talkTeacher: C = { text: 'Talk about something else', reply: '"Of course."', show: CHILD, then: 't_talk' };
const atHome: C[] = [
  { text: 'Can I help at home?', reply: 'They look pleased, and try not to.', show: CHILD, then: 'g_help' },
  { text: 'How are things at home?', reply: 'They think before they answer.', show: CHILD, then: 'g_home' },
  { text: 'Let me tell you about my days', reply: 'They sit down to hear it.', show: CHILD, then: 'g_tell' },
  { text: 'May I keep the lamp observance with you?', reply: 'They make room beside the little lamp.', show: { all: [CHILD, { childOpen: 'practice' }] }, then: 'g_observance' },
];
const tellTeacher: C = { text: 'Tell them that you awakened', reply: '"Thank you for telling me. I will enter it in the class record, and nothing you have not said yourself."', flags: [['morning:told:teacher', 'told'], ['morning:met', true]] };

export default content('event', [
  // ---------------------------------------------------------------- the classmate who saw it
  scene('m_peer_ask', 'What I saw', '"I was standing right there when it happened to you. The teacher always asks. May I tell them?"', [
    { text: 'Yes, tell them', reply: '"All right. I will say what I saw, and only that."', flags: [['morning:permission', 'allowed'], ['morning:told:teacher', 'relayed']], rel: 1 },
    { text: 'No. Keep it between us', reply: '"Then it stays with me." They look pleased to be trusted with it.', flags: [['morning:permission', 'confidential']], rel: 2 },
    { text: 'Let me think about it', reply: '"Of course. Ask me to, or not, whenever you like."' },
  ]),
  scene('m_peer_allowed', 'Said and done', '"I told the teacher, just as you said I could."', [{ text: 'Thank you', reply: 'They grin, pleased with themselves.' }]),
  scene('m_peer_confidential', 'Our secret', '"Not a word from me. Promise."', [{ text: 'Good', reply: 'They tap the side of their nose.' }]),
  // asked after the hero has already told the teacher: the classmate does not know that, so the hero supplies it
  scene('m_peer_ask_told', 'What I saw', '"I was standing right there when it happened to you. The teacher always asks. May I tell them?"', [
    { text: 'I told them myself already', reply: '"Oh. Good. Then it was yours to tell."', flags: [['morning:permission', 'self']], rel: 1 },
    { text: 'Yes, you can say you saw it', reply: '"I will, and only that."', flags: [['morning:permission', 'allowed']], rel: 1 },
    { text: 'Better not. Leave it with me', reply: '"All right."', flags: [['morning:permission', 'confidential']], rel: 1 },
  ]),
  scene('m_peer_self', 'Your own news', '"You said you told the teacher yourself. I will leave it there."', [{ text: 'Nod', reply: 'They nod back.' }]),
  // ---------------------------------------------------------------- the guardian
  scene('m_guard_saw', 'By the fire of morning', '"I saw it take you in the square. You do not have to explain a thing. How do you feel?"', [
    { text: 'Strange. Good strange', reply: '"Strange is honest. We will take it a day at a time."', flags: [['morning:guardian', 'talked']], rel: 1 },
    { text: 'I want to keep it to myself for now', reply: '"Then keep it as long as you like. I am here."', flags: [['morning:guardian', 'talked']], rel: 1 },
  ]),
  scene('m_guard_unknown', 'Early riser', '"There you are. How have you been since the turn of the year?"', [
    { text: 'I awakened', reply: 'They go very still, then hold you. "Then I am glad you told me."', flags: [['morning:told:guardian', 'told'], ['morning:guardian', 'talked']], rel: 1 },
    { text: 'Quiet. Nothing to tell', reply: '"Quiet nights are good ones too." They do not press.', flags: [['morning:guardian', 'talked']], rel: 1 },
  ]),
  scene('m_guard_again', 'If there is anything', '"You know you can tell me anything, whenever you like."', [
    { text: 'Actually, I have awakened', reply: '"Oh." A long breath. "Thank you for telling me."', flags: [['morning:told:guardian', 'told']] },
    { text: 'Not today', reply: '"Not today, then."' }, ...atHome,
  ]),
  scene('m_guard_known', 'At home', '"Have you eaten?" they ask, and push the bread your way without waiting to hear.', [{ text: 'I will', reply: '"See that you do."' }, ...atHome]),
  // ---------------------------------------------------------------- the teacher: first meeting
  scene('m_teach_first', 'The teacher', '"Hello there. I hold a free lesson for anyone who wants it, once a day: no fee, no examination. The seat in the middle of the room is yours when you want it."', [
    { ...tellTeacher, rel: 1 },
    { text: 'Just say hello', reply: '"Hello to you. When you want a lesson, sit at the middle seat and we will begin."', flags: [['morning:met', true]], rel: 1 },
    { text: 'Not now', reply: '"The lesson keeps."' },
  ]),
  scene('m_teach_first_relayed', 'The teacher', '"Hello there. A classmate told me, with your leave, that you awakened. There is a free lesson once a day, at the middle seat."', [
    { text: 'It is true', reply: '"Then the class record has it, and nothing more than you let be said."', flags: [['morning:met', true], ['morning:ack', true]], rel: 1 },
    { text: 'I would rather not talk about it', reply: '"Then we will not. The record holds only that you awakened."', flags: [['morning:met', true], ['morning:ack', true]], rel: 1 },
  ]),
  // ---------------------------------------------------------------- the teacher: later visits
  scene('m_teach_relayed_later', 'Word from a classmate', '"A classmate told me, with your leave, that you awakened. I wanted you to know that I know."', [
    { text: 'It is true', reply: '"Thank you. It is in the class record."', flags: [['morning:ack', true]], rel: 1 },
    { text: 'I would rather not talk about it', reply: '"Of course."', flags: [['morning:ack', true]], rel: 1 },
  ]),
  scene('m_teach_wait', 'The lesson keeps', '"Your seat is the one in the middle of the room. Sit there when you are ready, and we will begin."', [
    { text: 'I will be there', reply: '"Good."' }, { ...tellTeacher, show: UNTOLD }, talkTeacher,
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
    { ...tellTeacher, show: UNTOLD }, talkTeacher,
  ]),
  // P2B-1: the promised materials. The copy is a flag and this description, not an item.
  scene('m_teach_accepted', 'Orchard business', '"I have not forgotten: you said you would look into the orchard road. I have what you will need, when you want it."', [
    { text: 'I am ready when you are', reply: 'They hand you a classroom copy of an old cave painting: a tall rock split into two prongs, and rows of wavy blue lines around its foot. "It shows this country as someone saw it long ago. The orchard gate is in the far south-west of town. Look before you decide anything."', flags: [['orchard:materials', true]] },
    { text: 'Not just yet', reply: '"It will wait."' }, { ...tellTeacher, show: UNTOLD }, talkTeacher,
  ]),
  // ---------------------------------------------------------------- classmates: ordinary talk, no effects, nothing about the awakening
  scene('m_mate_curious_new', 'Questions', '"Have you seen the slate? I want to know what goes on it next."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('m_mate_curious_after', 'Questions', '"I keep a list of questions. It is getting longer than my arm."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('m_mate_careful_new', 'Steady', '"I like to hear how a thing is done before I try it."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('m_mate_careful_after', 'Steady', '"Same seat tomorrow, I expect. It helps to have a habit."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('m_mate_cheery_new', 'Good company', '"There you are! It is good to see a face."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('m_mate_cheery_after', 'Good company', '"I nearly dozed off yesterday. Do not tell anyone."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('m_mate_wry_new', 'Unimpressed', '"Free lessons. Somebody is paying for the chalk, you know."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('m_mate_wry_after', 'Unimpressed', '"Another day, another stick of chalk used up."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  // ---- the first evening, before anyone knows anything
  scene('eve_guard', 'Before the bell', '"Stand still, your collar is inside out." A tug, a pat. "When they call your year, stand where I can see you. Whatever comes of it, you are walking home with me."', [{ text: "\"I am a bit afraid.\"", reply: '"So was I. It is over before you have finished being afraid."' }, { text: "\"I cannot wait.\"", reply: '"I can tell. You have been hopping since noon."' }]),
  scene('eve_mate_curious', 'Waiting', '"Do you think it hurts? My cousin says it tickles. My cousin says a lot of things."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('eve_mate_careful', 'Waiting', '"I have been watching where the bell-ringer stands. When he moves, it is time."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('eve_mate_cheery', 'Waiting', '"There are honey cakes after. Whatever happens, there are honey cakes."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('eve_mate_wry', 'Waiting', '"All this standing about for something that happens anyway."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  // ---- grown: the things childhood asked about are long past
  scene('grown_guard', 'At home in the square', '"Look at the height of you. You still have not fixed that collar."', [{ text: 'Stay and talk a while', reply: 'You talk about nothing much. It is good to.' }]),
  scene('grown_mate_curious', 'Grown', '"I still keep the list of questions. You were on it once, you know."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('grown_mate_careful', 'Grown', '"Same road to work every day. I like knowing where the puddles are."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('grown_mate_cheery', 'Grown', '"There you are! You owe me a honey cake from a long time ago."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
  scene('grown_mate_wry', 'Grown', '"Look at us. Taller, and still standing in the same square."', [{ text: 'Nod', reply: 'You leave them to it.' }]),
]);
