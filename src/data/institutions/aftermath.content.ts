/**
 * S14 (docs/S14_SPEC.md): life after the academy. What comes of how somebody learned their craft: the people of their year, their teachers, a degree, a dismissal,
 * years of their own work. Served by systems/institutions/alumni.ts, never drawn from the world's decks. Every one has a way out that costs nothing but the chance.
 */
import { content } from '../schemas';
import type { AftermathDef, Cond, Effect, CheckSource } from '../schemas';

const rel = (slot: string, amount: number): Effect => ({ op: 'campusRel', slot, amount });
const edge = (slot: string, amount: number): Effect => ({ op: 'campusEdge', slot, amount });
const npc = (id: string, amount: number): Effect => ({ op: 'rel', npc: id, amount });
const gold = (amount: number): Effect => ({ op: 'gold', amount });
const meter = (id: string, amount: number, key?: string): Effect => ({ op: 'meter', id, amount, ...(key ? { key } : {}) });
const research = (n: number): Effect => ({ op: 'campusTeach', track: 'research', system: 'research', amount: n });
const faith = (n: number): Effect => ({ op: 'campusTeach', track: 'faith:morrowen', system: 'faith', amount: n });
const offer = (contract: string): Effect => ({ op: 'offerContract', contract });
const mark = (id: string): Effect => ({ op: 'aftermark', id });
// a scene may wear somebody down but never ends a life: loss of health or sanity stops short
const res = (id: string, amount: number): Effect => (amount < 0 && (id === 'sanity' || id === 'health') ? { op: 'campusStrain', amount: -amount, res: id } : { op: 'res', id, amount });
const rep = (n: number) => meter('reputation', n, 'underworld');
const craft = (id: string): Cond => ({ craft: id });
/** demonstrated ability, whoever taught it */
const can = (system: string, min: number): Cond => ({ mastery: { system, min } });
const noDegree: Cond = { not: { alumnus: { how: 'degree' } } };
/** the Registry, the stacks and the temple are among the dead: word of this kind only reaches somebody living there */
const below: Cond = { realm: 'underworld' };
const INT: CheckSource[] = [{ attr: 'intellect' }];
const WILL: CheckSource[] = [{ attr: 'willpower' }];
const CHA: CheckSource[] = [{ attr: 'charisma' }];
const OA = 'ossuary_athenaeum';

type Way = [string, string, Effect[]?, Cond?, string?];
type Risk = { text: string; cost?: Effect[]; dc: number; using: CheckSource[]; win: [string, Effect[]]; lose: [string, Effect[]]; show?: Cond; badge?: string };
/** Anything paid out is a cost, so that it cannot be chosen without the money. */
const pays = (e: Effect) => e.op === 'gold' && e.amount < 0;
const way = ([text, result, effects, show, badge]: Way) => {
  const cost = (effects ?? []).filter(pays);
  return { text, ...(show ? { show } : {}), ...(badge ? { badge } : {}), ...(cost.length ? { cost } : {}), outcomes: [{ text: result, effects: (effects ?? []).filter(e => !pays(e)) }] };
};
const risk = (r: Risk) => ({ text: r.text, ...(r.cost ? { cost: r.cost } : {}), ...(r.show ? { show: r.show } : {}), ...(r.badge ? { badge: r.badge } : {}), check: { dc: r.dc, using: r.using, label: 'campus' },
  outcomes: { success: [{ text: r.win[0], effects: r.win[1] }], fail: [{ text: r.lose[0], effects: r.lose[1] }] } });
const scene = (id: string, title: string, text: string, ways: (Way | Risk)[], who?: string) => ({
  id, title, text, decks: ['campus'], kind: (who ? 'npc' : 'social') as 'npc' | 'social', ...(who ? { npc: { id: who } } : {}),
  choices: ways.map(w => (Array.isArray(w) ? way(w) : risk(w))),
});

export default [
  content('event', [
    // ---------------------------------------------------------------- other roads: work that finds people for what they can do
    scene('alm_ind_claim', 'Somebody Said You Could Tell', 'A widow has two papers that cannot both be true, and no money for a chancery. "They say in the market you read these things properly. Whoever taught you."', [
      ['Say the Registry should hear it, and that you will carry it', 'The Registry takes it because you are standing there, and asks if you want the matter yourself.', [rep(3), offer('oss_c_registry'), mark('ind_work')]],
      ['Read them for her at the table', 'One is a copy of a copy. She cries, and pays what she has.', [gold(20), meter('morality', 3), research(6), mark('ind_work')]],
      ['It is not your business', 'She folds them very small.', []],
    ]),
    scene('alm_ind_index', 'An Index Nobody Finished', 'A bookbinder has an unfinished index of a dead scholar’s papers and a buyer who wants it complete. "I was told to ask someone who does not need telling twice."', [
      ['Ask who else needs such a thing done', 'The archive does. It has a volume that has been wrong for longer than you have been alive.', [offer('oss_c_catalogue'), rep(2), mark('ind_work')]],
      ['Finish the bookbinder’s index', 'Three dull weeks and an honest sum.', [gold(45), research(10), mark('ind_work')]],
      ['Decline', 'He goes to ask someone with letters after their name.', []],
    ]),
    scene('alm_ind_stacks', 'Sent Down From the Stacks', 'A young archivist finds you in an inn. The stacks cannot lay hands on a record and someone, grudgingly, gave your name. "Not a member. I did say."', [
      ['Go and look', 'They give you a lamp and a day’s grace, and the job if you can do it.', [offer('oss_c_record'), research(5), mark('ind_work')]],
      ['Tell them where you would look, for a fee', 'You are right about the second place.', [gold(30), rep(2)]],
      ['Tell them to ask a member', 'She looks as though that had been her idea too.', []],
    ]),
    scene('alm_ind_vigil', 'No One Else Will Sit', 'A death the temple will not hurry to and a family who have heard you can do what is owed. "We do not care who certified it."', [
      ['Sit with them, and send word to the temple after', 'The temple hears how it went, and asks for you by name for a harder one.', [meter('piety', 4, 'morrowen'), rep(3), res('stamina', -12), offer('oss_c_vigil'), mark('ind_work')]],
      ['Do it and take nothing', 'They will tell everyone, which you cannot stop.', [meter('morality', 5), rep(4), res('sanity', -4), mark('ind_work')]],
      ['It is for the temple', 'They nod, and wait for the temple.', [rep(-1)]],
    ]),
    scene('alm_ind_again', 'Asked For Again', 'Someone you once did a piece of work for has sent a cousin, with a bigger problem and a better purse.', [
      { text: 'Take it on', dc: 15, using: INT, win: ['It is harder than they said and you manage it. The cousin has friends.', [gold(60), rep(5), meter('fame', 2), mark('ind_known')]], lose: ['It is harder than they said. You say so, and keep half.', [gold(20), rep(-1)]] },
      ['Teach the cousin to do it themselves', 'It takes a month of evenings. They are slow and grateful.', [meter('morality', 4), rep(3), research(5)]],
      ['You are busy', 'They understand, or say they do.', []],
    ]),
    scene('alm_ind_master', 'Word Among Practitioners', 'An old hand at your own work, who has never once acknowledged you, stops in the road. "I saw the thing you did. I would have done it differently. Not better."', [
      ['Ask how they would have done it', 'You talk until the light goes. Some of it you will steal.', [research(12), rep(4), meter('prestige', 4)]],
      ['Invite them to watch the next one', 'They come, sit on a barrel and say nothing for an hour, which is praise.', [rep(6), meter('fame', 3)]],
      ['Thank them and walk on', 'They seem to respect that too.', [meter('prestige', 2)]],
    ]),
    scene('alm_left_recall', 'The Lecture Hall From Outside', 'Passing the Athenaeum you hear a lesson you sat through once, being given wrongly. You know better now, and by a route they do not teach.', [
      ['Send a polite correction', 'A week later a note: you are right, and would you say how you came to know it.', [rep(4), research(8), mark('ind_known')]],
      ['Wait outside and tell the student who looks lost', 'She writes it on her hand.', [meter('morality', 4), rep(2)]],
      ['Walk on', 'It is not your hall.', [res('sanity', 3)]],
    ]),
    scene('alm_left_hire', 'No Seal Required', 'A merchant has tried two graduates. "They told me why it could not be done. I would like to meet somebody who was never told that."', [
      { text: 'Try it', dc: 14, using: [{ school: '*' }, { martial: true }, { attr: 'intellect' }], win: ['It can be done. He pays the graduates’ fee and then some.', [gold(70), rep(4), mark('ind_known')]], lose: ['They may have had a point.', [res('stamina', -10), rep(-1)]] },
      ['Ask for the materials first and study it', 'He grumbles and sends them. You learn more than you sell.', [gold(25), research(10)]],
      ['Decline', 'He goes to find a third graduate.', []],
    ]),
    scene('alm_heir_work', 'Their Work, Your Hands', 'Someone arrives with a job your predecessor promised and never did. "I know you are not them. Can you do it anyway?"', [
      { text: 'Do it your own way', dc: 14, using: [{ school: '*' }, { martial: true }, { attr: 'willpower' }], win: ['It is done, differently. They will ask for you now, by your name.', [gold(45), rep(5), mark('ind_known')]], lose: ['Not yet. You tell them so before they pay.', [rep(-1), meter('morality', 2)]] },
      ['Return the deposit from the estate and owe nothing', 'It costs you, and it is clean.', [gold(-30), rep(3), meter('honor', 3)]],
      ['It was never your promise', 'True. They leave without arguing.', []],
    ]),
    scene('alm_heir_notes', 'The Margin Notes', 'Among what came to you is a working notebook full of half-proofs in a hand you knew. The last page says: "Somebody should finish this. Not necessarily as I would."', [
      ['Set out to finish it', 'You will need years, and will probably disagree with page four.', [research(10), mark('heir_notes')]],
      ['Give it to the archive under their name', 'The archivist takes it in both hands.', [rep(3), meter('honor', 3)]],
      ['Keep it shut', 'It is theirs, and it can stay theirs.', [res('sanity', 3)]],
    ]),
    scene('alm_heir_finished', 'Page Four', 'You have finished it, and page four was wrong. What you made in its place is yours, and there is no honest way to say otherwise.', [
      ['Publish it, naming what you built on', 'Both names are read out. Yours is the one they write to afterwards.', [rep(6), meter('fame', 4), meter('honor', 4), research(12)]],
      ['Publish it under theirs', 'A generous thing that no one will ever know was generous.', [meter('morality', 6), rep(2)]],
      ['Leave it in the drawer', 'Finished is finished.', []],
    ]),
    scene('alm_never_neighbour', 'The Neighbour’s Knack', 'A neighbour has watched you for months. "You taught yourself that. Could a person teach somebody else?"', [
      ['Show them on rest days', 'They are bad at it for a long time, and then suddenly not.', [meter('morality', 4), rep(3), mark('ind_pupil')]],
      ['Charge a little for it', 'They pay in coin and vegetables.', [gold(20), mark('ind_pupil')]],
      ['You would not know how', 'They go on watching.', []],
    ]),
    scene('alm_never_pupil', 'They Kept At It', 'The neighbour you once showed is earning by it, and has come to ask your opinion on something you never got as far as.', [
      ['Work it out together', 'For an afternoon nobody is the teacher.', [research(10), rep(3), meter('prestige', 3)]],
      ['Tell them they have passed you', 'They are appalled, then very pleased.', [meter('morality', 4), rep(2)]],
      ['Send them to someone better', 'They go, and say who sent them.', [rep(3)]],
    ]),
    // ---------------------------------------------------------------- the year, early
    scene('oss_new_letter', 'A Letter, Later', 'A letter from someone who once slept across the room from you. They are doing well enough, and want to know whether you are.', [
      ['Answer at length', 'It takes an evening and you are glad of it.', [rel('wen', 6), res('sanity', 5)]],
      ['Send a line', '"Well. Busy. You?" It is something.', [rel('wen', 2)]],
      ['Let it lie', 'It stays on the table for a long time.', [rel('wen', -4)]],
    ]),
    scene('oss_after_wen', 'Wen Again', 'A letter in a remembered hand, spelling unimproved. Wen keeps the vigil now, and there is a family with no one to sing. "Would you come?"', [
      ['Go', 'You stand together and she is still flat.', [rel('wen', 6), meter('piety', 4, 'morrowen'), rep(2), mark('wen_vigil')]],
      ['Bring the long note with you', 'Where she is flat you hold under her, and the family never knows there was a gap.', [rel('wen', 8), faith(8), rep(3), mark('wen_vigil')], craft('the_long_note'), 'The Long Note'],
      ['Send something for the family', 'She writes that they cried, and that she did too.', [rel('wen', 2), meter('morality', 2)]],
      ['Let it lie', 'Another letter will come, or not.', [rel('wen', -4)]],
    ]),
    scene('oss_after_ilse', 'A Rival’s Offer', 'Ilse has a commission too large for one. "I asked three others first," she says, which you both know is untrue.', [
      ['Work it with her', 'You argue the whole way and do the best work either of you has done.', [rel('ilse', 8), meter('prestige', 3), gold(60)]],
      ['Bid against her', 'You meet across a table, delighted to hate it.', [edge('ilse', 20), rep(2), gold(35), mark('ilse_bid')]],
      ['Decline', '"Pity," she says, fondly or not.'],
    ]),
    scene('oss_after_tobar', 'A Query', 'Tobar writes, on a numbered slip: a date in your own old notes does not agree with a register. He cannot sleep, being able to.', [
      ['Look it up with him', 'You were right. He is delighted and appalled.', [rel('tobar', 6), research(8)]],
      ['Send him your notes to keep', 'He files them, with a cross-reference to friendship, which is not a heading.', [rel('tobar', 8)]],
      ['Tell him it does not matter', 'You will receive three more slips.', [rel('tobar', -3)]],
    ]),
    scene('oss_after_sefa', 'The Masons’ Hall', 'Sefa has a door that shuts, and behind it a dispute about whose great-grandfather carved what. She would value a second reader. She will pay.', [
      ['Read for her', 'A good day’s work and a better supper.', [rel('sefa', 6), gold(30), research(5)]],
      ['Refuse the fee', 'She argues until you take half.', [rel('sefa', 8), gold(15)]],
      ['Send your regrets', 'She understands work.', [rel('sefa', -1)]],
    ]),
    scene('alm_maud_bread', 'Still Hungry', 'Maudlin turns up with a loaf under each arm. She washes the dead for a living now, and wants to tell someone who knew her before that she has not fainted since spring.', [
      ['Eat both loaves with her', 'She talks until the crumbs are gone and then a little longer.', [rel('maud', 7), res('sanity', 6), mark('maud_bread')]],
      ['Ask to see her work', 'She is slow and very good, and pleased that you can tell.', [rel('maud', 6), faith(6), mark('maud_bread')]],
      ['Say you are busy', '"Of course," she says, and leaves one loaf.', [rel('maud', -3)]],
    ]),
    scene('alm_corin_page', 'A Very Old Page', 'Corin has a leaf from a court register to sell, and offers you first look before "someone with more money and less sense". The ink is either two hundred years old or two weeks.', [
      { text: 'Vouch for it', dc: 14, using: INT, win: ['You find nothing wrong with it, and say so in writing.', [rel('corin', 5), gold(30), mark('corin_vouched')]], lose: ['You are not sure, but you say you are. He thanks you warmly.', [rel('corin', 4), gold(30), mark('corin_vouched'), mark('corin_bad')]] },
      ['Read the hand properly, and tell him what it is', '"Two weeks," you say. He looks at it a long time. "Then somebody has cheated me as well."', [rel('corin', 6), research(6), meter('morality', 2)], craft('reading_a_hand'), 'Reading a Hand'],
      ['Buy nothing and sign nothing', '"Sensible," he says, as if it were an illness.', [rel('corin', -1)]],
    ]),
    scene('alm_corin_trouble', 'The Page Comes Back', 'The registry has opinions about a certain leaf, and your name is under the opinion that it was sound.', [
      ['Say you were wrong, in public', 'It costs you something. It is remembered, later, as costing you something.', [rep(-4), meter('morality', 4), rel('corin', -2)]],
      { text: 'Defend what you wrote', dc: 16, using: CHA, win: ['Your reading holds, this week.', [rep(3), rel('corin', 6)]], lose: ['It does not hold.', [rep(-8), meter('prestige', -3)]] },
      ['Make Corin take it back and refund the buyer', 'He does, eventually, and does not forgive you for being the one who made him.', [rel('corin', -8), edge('corin', 30), meter('morality', 3)]],
      ['Say nothing either way', 'The registry draws its own conclusion, slowly, and files it.', []],
    ]),
    scene('alm_dell_salts', 'Grave Salts', 'Dell smells strongly of them. He runs a bench of his own now, and has spoiled a whole week’s batch and cannot see why.', [
      ['Work through it with him', 'It was the water. He writes it on the wall so nobody will have to ask again.', [rel('dell', 8), research(5), mark('dell_bench')]],
      ['Lend him the money to start again', 'He counts it twice and promises it back with something extra.', [gold(-25), rel('dell', 10), mark('dell_lent')]],
      ['Tell him to ask an older hand', '"I know," says Dell. He does not look as though he will.', [rel('dell', -2)]],
    ]),
    scene('alm_dell_repaid', 'With Something Extra', 'A parcel: your money, a jar of very good salts, and a note saying that he has an apprentice now who asks worse questions than he did.', [
      ['Write back', 'You find you have a great deal to say about apprentices.', [gold(40), rel('dell', 6)]],
      ['Keep the jar, send the money back', 'He will not have it. It arrives again, with a second jar.', [gold(20), rel('dell', 8)]],
    ]),
    // ---------------------------------------------------------------- the year, years later
    scene('alm_wen_years', 'The Register of Names', 'Wen has been keeping every name of the Lower Ossuary she can find. The temple would like to know by whose authority. She asks you to stand with her.', [
      ['Stand with her', 'Two of you are harder to send away than one.', [rel('wen', 10), meter('piety', -3, 'morrowen'), rep(4)]],
      ['Help her make it official', 'It takes a season of evenings. The names are safe, and now other people may add to them.', [rel('wen', 8), research(8), rep(2)]],
      ['Tell her to let the temple have it', 'She does not. She does not ask you for that again.', [rel('wen', -10)]],
    ]),
    scene('alm_ilse_chair', 'The Senior Chair', 'The senior chair is vacant. Ilse wants it. So, it turns out, does the board’s idea of who else might be suitable, and your name has been spoken.', [
      ['Stand against her', 'Neither of you gets it. She sends a single line: "Good. Again sometime."', [edge('ilse', 25), meter('prestige', 4), mark('ilse_stood')]],
      ['Withdraw and speak for her', 'She gets it, and is insufferable, and grateful in a way she will never put in writing.', [rel('ilse', 12), rep(3), mark('ilse_chair')]],
      ['Stay out of it entirely', 'Somebody else gets it. Ilse believes you could have helped, which is true.', [rel('ilse', -4)]],
    ]),
    scene('alm_ilse_founder', 'The Founder’s Door', 'Ilse holds the chair now, and with it the right to open what has stayed shut. "I meant to do this alone," she says. "I am not going to."', [
      ['Go down with her', 'The founder does not wake. Something older turns over, and you both write down exactly what you heard.', [rel('ilse', 8), research(12), meter('fame', 3)]],
      ['Persuade her not to', 'She shuts the door and is angry for a month, and alive for it.', [rel('ilse', -3), meter('morality', 3)]],
      ['Wish her well', 'She goes with two juniors. You hear about it afterwards, in pieces.', [rel('ilse', -2)]],
    ]),
    scene('alm_tobar_catalogue', 'Volume Nine', 'Tobar has found that the Great Catalogue has been wrong about one family for ninety years. Correcting it will take a property from people who are alive and fond of it.', [
      ['Help him publish', 'It is true. It is also very unwelcome.', [rel('tobar', 10), research(10), rep(-4)]],
      ['Ask him to wait until the family is told', 'He agrees to wait, with a date. He will hold you to the date.', [rel('tobar', 3), meter('morality', 3)]],
      ['Take the job of checking every line yourself', 'There is real work in it, and someone will pay for it.', [rel('tobar', 6), offer('oss_c_catalogue')], { any: [{ alumnus: { academy: OA, how: 'degree' } }, craft('finding_anything'), craft('catching_a_lie'), can('research', 2)] }],
    ]),
    scene('alm_sefa_stone', 'A Name Cut Wrong', 'Sefa’s family cut a name wrong on a stone a generation ago, and the one it belongs to has begun to notice. She would not ask. Her mother did.', [
      ['Go to the stone', 'You help them make it right, properly, which takes all night.', [rel('sefa', 12), faith(8), rep(3)]],
      ['Ask the dead one how it should read', 'It reads it out to you letter by letter, with some feeling.', [rel('sefa', 12), research(8), rep(4)], craft('question_the_dead'), 'Question the Dead'],
      ['Send her to the temple', 'She goes. It costs her a month’s wage.', [rel('sefa', -4)]],
    ]),
    scene('alm_maud_rite', 'One Rite Standing Up', 'Maudlin is to lead a full rite for the first time. She has asked whether you will be at the back, where she can see you.', [
      ['Stand where she can see you', 'She gets through it on her feet, and looks for you at the end of every line.', [rel('maud', 12), res('sanity', 8)]],
      ['Send word that she does not need you', 'It is true. She would still have liked it.', [rel('maud', -2)]],
    ]),
    // ---------------------------------------------------------------- teachers
    scene('alm_orvane_letter', 'A Letter of Introduction', 'Magister Orvane does not praise. He has, however, written three lines to the Registry of the Pale Court about you, and sends you the copy.', [
      ['Present it', 'The Registry has a small matter it does not wish to give its own clerks.', [npc('uw_magister_orvane', 5), rep(3), offer('oss_c_registry')]],
      ['Ask him to write for someone else from your year instead', 'He looks at you for a long while, and does.', [npc('uw_magister_orvane', 8), meter('morality', 3)]],
      ['File it with your degree', 'It will keep.', []],
    ], 'uw_magister_orvane'),
    scene('alm_orvane_lecture', 'The Skulls Take Notes', 'Orvane would like you to give one lecture to the second year. "Something you have found out since. I assume there is something."', [
      { text: 'Lecture on your own work', dc: 14, using: INT, win: ['A student stays behind with a question you cannot answer. It is the best part.', [gold(35), research(10), meter('fame', 2), npc('uw_magister_orvane', 6), mark('lectured')]], lose: ['It runs long. The skulls are kinder than the students.', [gold(35), research(4)]] },
      ['Teach them what nobody taught you', 'You give an hour on what the work is like outside. The room is silent in a new way.', [gold(35), meter('reputation', 3, 'underworld'), npc('uw_magister_orvane', 3), mark('lectured')]],
      ['Decline', '"Pity," he says, and apparently means it.', []],
    ], 'uw_magister_orvane'),
    scene('alm_orvane_student', 'The One Who Stayed Behind', 'The student with the question has found something, and has brought it to you rather than to the faculty. It is either nothing or a great deal.', [
      ['Sit down and look', 'It is a great deal. You put the student’s name first.', [research(14), rep(5), meter('morality', 2)]],
      ['Send them to Orvane', 'Quite proper. You will read about it.', [npc('uw_magister_orvane', 4)]],
    ], 'uw_magister_orvane'),
    scene('alm_orvane_dispute', 'A Disagreement', 'Orvane has published a reading of an old compact that is, as far as you can see, wrong. His friends are many. He has asked whether you agree.', [
      ['Say that you agree', 'He thanks you. You will both remember that you did not look very hard.', [npc('uw_magister_orvane', 10), meter('prestige', 3), mark('backed_orvane')]],
      { text: 'Say where it is wrong, with the evidence', dc: 15, using: INT, win: ['He reads it twice. "Yes," he says at last, coldly, and then: "Good."', [npc('uw_magister_orvane', -4), research(12), rep(5), meter('morality', 3)]], lose: ['Your evidence is thinner than you thought, and he is not gentle about it.', [npc('uw_magister_orvane', -8), rep(-3)]] },
      ['Say you have not read it', 'He does not believe you. It is a polite lie, and accepted as one.', [npc('uw_magister_orvane', -2)]],
    ], 'uw_magister_orvane'),
    scene('alm_orvane_after', 'The Compact, Again', 'The old compact has come to law. The reading you put your name beside is the one at issue.', [
      ['Withdraw your support, late as it is', 'It is noticed that it is late.', [npc('uw_magister_orvane', -10), rep(-2), meter('morality', 3)]],
      ['Hold to it', 'It carries the day. Somebody below loses something they were owed.', [npc('uw_magister_orvane', 6), gold(40), meter('morality', -4)]],
      ['Stay out of it', 'It is decided without you.', []],
    ], 'uw_magister_orvane'),
    scene('alm_ashveil_call', 'Too Many for One Night', 'Sister Ashveil has more dead than hands this week, and sends for those she taught to do it properly.', [
      ['Go to her', 'You work until the lamps are dry. She sings you your own name at the end, which she does not do for the living.', [npc('uw_sister_ashveil', 8), faith(10), rep(3), res('stamina', -15), offer('oss_c_vigil')]],
      ['Send what you can afford', 'She takes it, and lights more lamps.', [gold(-20), meter('piety', 3, 'morrowen'), npc('uw_sister_ashveil', 3)]],
      ['Stay where you are', 'Somebody else washes them.', []],
    ], 'uw_sister_ashveil'),
    scene('alm_archive_call', 'A Record Nobody Can Find', 'The stacks have been asked for something that was misfiled before you were born. The librarians ask for people who were taught how the old clerks thought.', [
      ['Take it on', 'It is paid work, of the slow kind.', [offer('oss_c_record'), research(5)]],
      ['Tell them where you would start, and leave them to it', 'Two of the three places are right.', [rep(2), research(4)]],
      ['Not this season', 'It has waited this long.', []],
    ]),
    scene('alm_expedition', 'An Invitation Below', 'A party is going down to a sealed gallery and wants one person who understands what they may meet. Your year’s name came up with your degree beside it.', [
      ['Join them', 'Two days down, one very bad hour, and notes that nobody else alive has.', [gold(55), research(10), meter('fame', 3), res('sanity', -10)]],
      ['Advise from above', 'You tell them what not to touch. They touch one of the things.', [gold(20), rep(2)]],
      ['Decline', 'They go without.', []],
    ]),
    scene('alm_honours', 'The Honours Table', 'Once a year the Athenaeum seats those who left it with honours at one long table with those who can give work. You have been sent a chair.', [
      ['Attend and listen', 'By the second course two people want you, for different things.', [meter('prestige', 4), offer('oss_c_registry'), offer('oss_c_catalogue')]],
      ['Attend and argue', 'You are remembered. Not universally with pleasure.', [meter('fame', 3), rep(2)]],
      ['Stay away', 'The chair is filled.', []],
    ]),
    // ---------------------------------------------------------------- what was learned, put to use
    scene('alm_dead_witness', 'Ask Him Yourself', 'A body, a quarrelling family and a will that may or may not be his. The watch wants somebody who can tell them something that will stand.', [
      ['Ask him', 'He answers one question. You have chosen it well, and the house goes to the daughter.', [gold(45), rep(5)], craft('question_the_dead'), 'Question the Dead'],
      ['Read what his bones say', 'He could not have held a pen for a year before he died. That settles the will.', [gold(40), rep(4), research(4)], craft('reading_the_bones'), 'Reading the Bones'],
      ['Listen to the family until one of them knows too much', 'The nephew describes a room he says he never entered.', [gold(40), rep(4), meter('morality', 2)], craft('catching_a_lie'), 'The Loose Thread'],
      { text: 'Work it from the plain evidence', dc: 16, using: INT, win: ['It takes a week, and holds.', [gold(35), rep(3)]], lose: ['You cannot make it stand. The family divides the house with a saw, very nearly.', [rep(-2)]] },
      ['Leave it to the watch', 'They are still looking at it in spring.', []],
    ]),
    scene('alm_old_letters', 'Letters in a Wall', 'Masons opening a wall have found a bundle of letters and, before they had finished reading the first, two claimants to it.', [
      ['Say who wrote them, and when', 'One claimant’s ancestor could not write. That is the end of that.', [gold(30), rep(3), research(5)], craft('reading_a_hand'), 'Reading a Hand'],
      ['Read them aloud in the voice they were written in', 'Something in the wall sighs, and tells you where the rest are.', [gold(25), research(8), rep(2)], craft('old_tongues'), 'Speaking Old'],
      ['Find the register that names the house', 'Other people gave up on it twice. It was under a different saint.', [gold(35), rep(3)], craft('finding_anything'), 'The Clerk’s Road'],
      { text: 'Puzzle them out', dc: 15, using: INT, win: ['Most of it comes clear.', [gold(20), research(4)]], lose: ['You get one name, and it is the wrong one.', [rep(-1)]] },
      ['Leave them to argue', 'They are still at it when you go.', []],
      ['Buy the bundle and say nothing', 'They may be worth something one day.', [gold(-10), mark('kept_letters')]],
    ]),
    scene('alm_kept_letters', 'What Was in the Wall', 'On a quiet evening you read the last of the bundle. It is a confession, naming a family that still holds land on the strength of the opposite.', [
      ['Take it to the Registry', 'They are not pleased to have it, which is how you know it matters.', [rep(5), meter('morality', 4), offer('oss_c_registry')]],
      ['Take it to the family', 'They pay well for an heirloom.', [gold(90), meter('morality', -5)]],
      ['Put it back in the dark', 'Some things have waited long enough to wait longer.', []],
    ]),
    scene('alm_restless_house', 'Knocking', 'A house where something knocks all night, politely at first. The landlord has tried shouting.', [
      ['Sit the vigil', 'Toward morning it tells you what it wants, which is its boots.', [gold(30), rep(3), faith(5)], craft('holding_the_vigil'), 'Holding the Vigil'],
      ['Offer it terms', 'Thursdays and feast days only. It is delighted to be asked.', [gold(35), rep(3)], craft('binding_courtesy'), 'The Courteous Binding'],
      ['Give it its name back', 'It stops knocking to listen, and does not start again.', [gold(30), rep(4), meter('piety', 3, 'morrowen')], craft('calling_a_name'), 'Calling a Name True'],
      ['Sing', 'The knocking keeps time, slows, and stops.', [gold(30), rep(3)], craft('the_long_note'), 'The Long Note'],
      { text: 'Order it out', dc: 17, using: WILL, win: ['It goes, sulking.', [gold(25), rep(2)]], lose: ['It does not. It is now also offended.', [res('sanity', -8), rep(-2)]] },
      ['Recommend that the landlord move', 'He considers it.', []],
    ]),
    scene('alm_tied_curse', 'A Wedding Chest', 'Every bride who has opened it has been widowed within the year. The newest bride would like to keep the chest.', [
      ['Find where it was tied off, and untie it', 'A single hair, under the lining. She keeps the chest and, so far, the husband.', [gold(45), rep(5)], craft('unpicking'), 'Unpicking'],
      ['Ask whatever holds it what it is owed', 'An apology, from a family that can still give one.', [gold(35), rep(4), meter('morality', 2)], craft('binding_courtesy'), 'The Courteous Binding'],
      { text: 'Burn it', dc: 13, using: WILL, win: ['It goes up cleanly. She weeps for the chest.', [gold(15)]], lose: ['It burns badly, and some of it gets into you.', [res('sanity', -12), res('health', -8)]] },
      ['Tell her not to open it', 'She nods, in the manner of someone who will.', []],
    ]),
    scene('alm_shut_door', 'Behind a Listened-At Door', 'A friend of the house is sure she is being watched by the Court’s listeners, and wants to know what they have heard.', [
      ['Go where you are not heard', 'You hear them agreeing that she is very dull. She is so relieved she pays double.', [gold(45), rep(2)], craft('quiet_step'), 'The Quiet Step'],
      ['Call on the right name', 'One name, said at the right door, and the listeners remember an engagement elsewhere.', [gold(30), rep(4)], craft('court_memory'), 'The Court’s Memory'],
      { text: 'Watch the watchers', dc: 16, using: INT, win: ['You learn which window, and she moves her chair.', [gold(20)]], lose: ['They notice you noticing.', [rep(-3)]] },
      ['Tell her she imagines it', 'She does not.', [meter('morality', -1)]],
    ]),
    scene('alm_grief_door', 'Nobody Can Go In', 'A mother has not let anyone past the door since the child died. A neighbour has heard that you are someone who can.', [
      ['Sit with her', 'You say almost nothing for three hours. Then she asks if you are hungry.', [meter('morality', 6), rep(3), res('sanity', -4)], craft('sitting_with'), 'Sitting With'],
      ['Tell her the child’s true name is kept', 'She asks you to say it again.', [meter('morality', 5), meter('piety', 3, 'morrowen')], craft('calling_a_name'), 'Calling a Name True'],
      { text: 'Knock, and try', dc: 14, using: CHA, win: ['She opens the door a hand’s width, which is a start.', [meter('morality', 4)]], lose: ['The door stays shut. You leave bread.', [meter('morality', 2)]] },
      ['It is not your place', 'Perhaps not.', []],
    ]),
    // ---------------------------------------------------------------- those who left without a degree
    scene('alm_expelled_name', 'Put Out', 'At a table where you are being considered for work, somebody says it pleasantly: "Weren’t you the one the Athenaeum put out?"', [
      ['Yes. Say what you have done since', 'The pleasant one has no reply. The one paying leans in.', [rep(4), meter('morality', 2), mark('owned_it')]],
      { text: 'Turn it into a story', dc: 14, using: CHA, win: ['By the end they are laughing with you.', [rep(3), gold(20)]], lose: ['It comes out sour.', [rep(-3)]] },
      ['Deny it', 'It holds, for now.', [mark('denied_it')]],
    ]),
    scene('alm_expelled_found', 'It Comes Out', 'The one you told otherwise has since dined with a registrar.', [
      ['Own it now', 'It would have cost less the first time.', [rep(-3)]],
      ['Leave town talk to itself', 'It talks.', [rep(-6), meter('prestige', -2)]],
      ['Let it pass without a word', 'It is talked over, and then something else is.', []],
    ]),
    scene('alm_expelled_tutor', 'A Back Room', 'A woman who was also put out, a long time ago, teaches what she learned afterwards to those she judges will use it. There is no certificate.', [
      ['Take the lessons', 'She teaches like someone with nothing to protect.', [gold(-20), research(14), mark('back_room')]],
      ['Ask what it cost her', 'She tells you, which is a lesson of its own.', [meter('morality', 3), research(5)]],
      ['No more teachers', 'She shrugs. She has heard it.', []],
    ]),
    scene('alm_back_room_work', 'Her Kind of Work', 'The woman from the back room has a job the Athenaeum would not touch, and nobody to do it but you.', [
      ['Do it', 'It is careful, decent, unlicensed work.', [gold(70), rep(3), research(8)]],
      ['Do it, and ask for no names to be written down', 'Wise.', [gold(50), research(8)]],
      ['Refuse', '"Then you learned something there after all," she says.', []],
    ]),
    scene('alm_withdrew_notebook', 'The Notebook', 'You find your own notebook from the Athenaeum. It stops in the middle of a line.', [
      ['Finish the line', 'You know more now than the person who began it.', [research(12), res('sanity', 5)]],
      ['Sell it to a student', 'They are thrilled. You keep the last page.', [gold(18)]],
      ['Shut it', 'Another year.', []],
    ]),
    scene('alm_withdrew_asked', 'Why Did You Leave?', 'Someone young, holding an Athenaeum letter, has heard that you went and came away again, and wants to know the truth of it.', [
      ['Tell them everything, good and bad', 'They go anyway, better prepared.', [meter('morality', 3), meter('reputation', 2, 'underworld')]],
      ['Tell them to go', 'You hear yourself and are surprised.', [meter('morality', 1)]],
      ['Tell them there are other ways', 'You are the proof of one.', [rep(2)]],
    ]),
    // ---------------------------------------------------------------- those who taught themselves
    scene('alm_self_noticed', 'Who Taught You?', 'A scholar watches you work and cannot place the method. "That is not how it is taught," he says, and then, after a moment: "Show me again."', [
      ['Show him', 'He writes it down and, to his credit, writes your name above it.', [rep(5), meter('fame', 3), research(8), mark('method_seen')]],
      ['Charge for the showing', 'He pays.', [gold(50), mark('method_seen')]],
      ['It is not for showing', 'He will think about it for years.', [meter('prestige', 1)]],
    ]),
    scene('alm_self_method', 'Your Method', 'The Athenaeum, which you never attended, would like you to explain your method to people it did admit.', [
      ['Explain it', 'Two of them understand. It is two more than you expected.', [gold(45), meter('prestige', 4), rep(4), research(8)]],
      ['Invite them to come and watch you work instead', 'One does, and stays a month, carrying things.', [rep(4), meter('morality', 2)]],
      ['No', 'There is some satisfaction in it.', [meter('fame', 2)]],
    ]),
    scene('alm_self_odd_job', 'The Job Nobody Trained For', 'It is not in any syllabus: a thing in a cellar that answers to none of the proper forms. Those with letters after their names have been and gone.', [
      { text: 'Go at it your own way', dc: 15, using: [{ martial: true }, { school: '*' }, { attr: 'willpower' }], win: ['It had simply never met anyone who did not stand on ceremony.', [gold(80), rep(5), meter('fame', 3)]], lose: ['It is beyond you too, today.', [res('health', -10)]] },
      ['Wait and watch it for a week first', 'You learn its habits and nothing else, and that is enough to sell.', [gold(30), research(8)]],
      ['Leave it in the cellar', 'The owner bricks it up.', []],
    ]),
    scene('alm_self_guild', 'No Letters Needed', 'A master in your own line of work has heard of you, not of any school, and has a place at her bench for one season’s hard job.', [
      ['Take it', 'Her people do not ask where you learned. By the end they ask you how.', [gold(65), rep(5), meter('prestige', 3)]],
      ['Recommend someone who needs it more', 'She takes your word for them, which tells you what your word is worth.', [rep(4), meter('morality', 4)]],
      ['You work alone', 'She respects that.', []],
    ]),
    scene('alm_self_challenge', 'Credentials', 'A graduate says, loudly, that the untaught are a danger to their clients, and looks at you while saying it.', [
      { text: 'Invite a test of the work', dc: 15, using: [{ martial: true }, { school: '*' }, { attr: 'intellect' }], win: ['He declines, after watching you begin.', [rep(6), meter('fame', 3)]], lose: ['He has read something you have not. It shows.', [rep(-3), research(8)]] },
      ['Agree that some are, and name the taught ones who were', 'The room enjoys this far more than he does.', [rep(3), meter('infamy', 1)]],
      ['Let the work answer', 'It does, slowly.', [meter('prestige', 2)]],
    ]),
    scene('alm_mentor_line', 'Who Do You Come From?', 'An old practitioner asks who taught you, and at the name is quiet for a while. "Then you will have had the thing about the second door," she says.', [
      ['Say that you did', 'She has a student’s student’s problem for you.', [gold(40), rep(4), research(8)]],
      ['Admit that you did not', 'She teaches it to you on the spot, out of pure irritation.', [research(12)]],
    ]),
    // ---------------------------------------------------------------- a successor
    scene('alm_family_name', 'They Knew the Name', 'A registrar below reads your name, and then the note under it. "There was somebody before you at the Athenaeum, whose work you took up," she says. "We still have the file."', [
      ['Ask to read it', 'Somebody else’s marks, and a hand you know. Some of it is very good.', [research(8), res('sanity', 4), mark('family_file')]],
      ['Say that was them and this is you', '"Quite," she says, and writes a new heading.', [rep(3)]],
      ['Leave it closed', 'She puts it back.', []],
    ]),
    scene('alm_family_debt', 'Something Left Owing', 'The file had a loose end: a promise your predecessor made to read a family’s records, never kept. The family is still here.', [
      ['Keep it, though it was not your promise', 'It takes a season of evenings. They feed you the whole time.', [rep(5), meter('morality', 4), research(8)]],
      ['Tell them honestly that it lapsed with the one who made it', 'They had supposed so. It was kind to be told.', [meter('morality', 2)]],
      ['Say nothing', 'They will never know you knew.', []],
    ]),
    // ---------------------------------------------------------------- close friends, and unfinished rivalries
    scene('alm_friend_wake', 'Come and Sit', 'Wen’s aunt has died, the one who sent the tinned pears. "You do not have to do anything," the note says, which from Wen means come.', [
      ['Go, and do nothing', 'You sit on an upturned crate until morning while people tell lies about the aunt to make each other laugh.', [rel('wen', 10), res('sanity', 8)]],
      ['Go, and take the night’s watch for the family', 'Wen sleeps for the first time in three days.', [rel('wen', 14), faith(8), res('stamina', -12)]],
      ['Write instead', 'The letter is kept.', [rel('wen', 3)]],
    ]),
    scene('alm_friend_room', 'A Spare Bed', 'Dell has a second room now, and a household that has been told a great many things about you, not all true.', [
      ['Stay a week', 'You are fed past reason and asked to settle an argument about porridge.', [rel('dell', 10), res('sanity', 10), res('health', 8)]],
      ['Stay a night and correct the stories', 'They are disappointed by the truth and like you anyway.', [rel('dell', 6)]],
      ['Another time', '"There will be," says Dell.', []],
    ]),
    scene('alm_friend_stake', 'Ask Anyone Else', 'Sefa needs sixty gold by the end of the week and has plainly gone through everyone else first.', [
      { text: 'Lend it', cost: [gold(-60)], dc: 8, using: CHA, win: ['She writes down the date she will repay it, and underlines it.', [rel('sefa', 14), mark('sefa_loan')]], lose: ['She takes it badly and takes it anyway.', [rel('sefa', 8), mark('sefa_loan')]] },
      ['Give her a week’s work instead of coin', 'She argues, then hands you a ledger.', [rel('sefa', 10), research(6)]],
      ['Say you cannot', 'She nods as though she had expected it of everyone.', [rel('sefa', -6)]],
    ]),
    scene('alm_friend_repaid', 'On the Underlined Day', 'Sefa arrives with the money, to the coin, and a small carved stone with your name on it, correctly spelt.', [
      ['Take both', 'The stone goes on the sill.', [gold(60), rel('sefa', 6), meter('morality', 2)]],
      ['Take the stone and refuse the money', 'She leaves it on the table and runs, which for a dwarf is a statement.', [gold(60), rel('sefa', 4)]],
    ]),
    scene('alm_rival_paper', 'In Print', 'Ilse has published an answer to something you said years ago. It is very good, and it is wrong in one place.', [
      { text: 'Answer it', dc: 15, using: INT, win: ['She concedes the point in a footnote so small it can only have cost her dearly.', [edge('ilse', 15), rep(6), research(10), mark('answered_ilse')]], lose: ['Your answer has a hole in it, and she finds it before anyone.', [edge('ilse', 10), rep(-4), mark('answered_ilse')]] },
      ['Write to her privately', 'What follows is the longest letter either of you has written to anyone.', [rel('ilse', 8), research(6)]],
      ['Let her have it', 'She had hoped you would not.', [edge('ilse', -20)]],
    ]),
    scene('alm_rival_end', 'Enough', 'Ilse sits down across from you without being asked. "I have been thinking," she says, "that one of us is going to die first, and I would hate it to go unsettled."', [
      ['Call it even', '"It is not even," she says, and shakes your hand.', [rel('ilse', 20), edge('ilse', -40), res('sanity', 8)]],
      ['Refuse to stop', 'She looks, for a moment, extraordinarily happy.', [edge('ilse', 20), meter('prestige', 3)]],
    ]),
    scene('alm_rival_client', 'The Same Client', 'Corin has been courting the same patron you have, with your name in his mouth and not kindly.', [
      { text: 'Meet him in front of the patron', dc: 14, using: CHA, win: ['The patron chooses you, and Corin buys the drinks.', [gold(50), edge('corin', 10), rep(3)]], lose: ['He is very charming. You are not, today.', [rep(-3), rel('corin', -4)]] },
      ['Offer to split it', 'He is so surprised that he agrees.', [gold(25), rel('corin', 12)]],
      ['Let him have the patron', 'The patron is, it turns out, a bad payer.', [rel('corin', 2)]],
    ]),
    // ---------------------------------------------------------------- more of the other roads
    scene('alm_expelled_years', 'The Registrar’s Offer', 'A new registrar is going through old dismissals. Yours, she says, could be marked as a departure, for a consideration.', [
      ['Pay to have it softened', 'It is still true. It is now also spelt differently.', [gold(-45), meter('prestige', 4)]],
      ['Ask that it stand as written', 'She looks up properly for the first time, and writes a second line beneath it in your favour.', [rep(5), meter('morality', 4)]],
      ['Do not answer', 'The file closes as it was.', []],
    ]),
    scene('alm_expelled_student', 'Someone About to Be Put Out', 'A second-year has found you, having heard. They have a week before the hearing and no idea what to say.', [
      ['Tell them what you would say now', 'You do not hear the outcome for a month. It goes their way.', [meter('morality', 5), rep(3)]],
      ['Tell them life goes on', 'They look at yours, to check.', [meter('morality', 2)]],
      ['You are not the person for this', 'Perhaps you are the only one.', []],
    ]),
    scene('alm_withdrew_offer', 'The Door Held Open', 'A former teacher writes that there are rooms in the reading hall for those who left of their own accord. No enrolment. No fees. A desk on certain evenings.', [
      ['Take the desk', 'You read what you meant to read, at your own pace.', [research(14), res('sanity', 5), mark('desk')]],
      ['Thank them and decline', 'The offer is not withdrawn.', [rep(1)]],
    ]),
    scene('alm_desk_find', 'At the Desk', 'Somebody has left a half-worked problem at your desk, with a note: "You used to be good at this."', [
      ['Work it', 'It takes several evenings and it was worth every one.', [research(14), meter('fame', 2), rep(3)]],
      ['Leave a note back: "Used to?"', 'The next one is harder, and signed.', [research(8), rep(2)]],
    ]),
    scene('alm_self_apprentice', 'Somebody Else Untaught', 'A young person who could not get an examination has watched you work from across the lane for a month.', [
      ['Teach them an afternoon a week', 'Explaining it, you understand it for the first time.', [research(10), meter('morality', 5), rep(3)]],
      ['Send them to sit the examination again, with a letter', 'Your letter is read. That is new.', [meter('morality', 3), meter('prestige', 2)]],
      ['Send them away', 'They go.', []],
    ]),
    scene('alm_self_book', 'Write It Down', 'A printer of small means thinks there are people who would pay to learn how you do what you do.', [
      { text: 'Write it honestly', dc: 14, using: INT, win: ['It sells slowly, for years. Strangers argue with it.', [gold(60), meter('fame', 5), research(8)]], lose: ['It is not good on paper. Some things are not.', [gold(10)]] },
      ['Write it, leaving out the dangerous part', 'Nobody will know what is missing, except you.', [gold(35), meter('fame', 3), meter('morality', 2)]],
      ['No', 'It stays in your hands.', []],
    ]),
    scene('alm_mentor_passed', 'What Was Handed On', 'Word reaches you that an old practitioner has left you her working notes. You never met. She had heard who taught you.', [
      ['Read them through', 'Half of it you knew. The other half changes the first.', [research(16), res('sanity', 4)]],
      ['Take them to someone who knew her', 'You hear stories until the fire is out.', [meter('morality', 3), rep(4)]],
    ]),
    scene('alm_family_portrait', 'On the Wall', 'In a corridor you have no business in there is a small likeness of your predecessor’s year. Someone asks if you are all right.', [
      ['Look as long as you like', 'They were very young. All of them were.', [res('sanity', 5)]],
      ['Ask who the others were', 'You get seven names and three endings.', [research(6), meter('morality', 2)]],
      ['Walk on', 'It is not your memory.', []],
    ]),
    scene('alm_family_claim', 'Trading on a Name', 'A patron assumes you have the same training your predecessor had, and offers accordingly.', [
      ['Put them right', 'They offer less. They also offer again.', [gold(20), rep(4), meter('morality', 3)]],
      { text: 'Let them believe it', dc: 15, using: CHA, win: ['You carry it off.', [gold(70), meter('morality', -4)]], lose: ['They ask you something your predecessor would have known.', [rep(-6)]] },
    ]),
  ]),
  content('aftermath', [
    // the year
    { id: 'wen_newcomer', event: 'oss_new_letter', person: 'wen', newcomer: true, years: [1, 30], weight: 3 },
    { id: 'wen_early', event: 'oss_after_wen', person: 'wen', when: { not: { campusParted: { slot: 'wen', max: -5 } } }, years: [0, 6], weight: 3 },
    { id: 'ilse_early', event: 'oss_after_ilse', person: 'ilse', years: [1, 8], weight: 2 },
    { id: 'tobar_early', event: 'oss_after_tobar', person: 'tobar', when: { not: { campusParted: { slot: 'tobar', max: -5 } } }, years: [1, 8], weight: 2 },
    { id: 'sefa_early', event: 'oss_after_sefa', person: 'sefa', when: { not: { campusParted: { slot: 'sefa', max: -5 } } }, years: [1, 8], weight: 2 },
    { id: 'maud_early', event: 'alm_maud_bread', person: 'maud', when: { not: { campusParted: { slot: 'maud', max: -5 } } }, years: [0, 6], weight: 2 },
    { id: 'corin_page', event: 'alm_corin_page', person: 'corin', years: [1, 10], weight: 2 },
    { id: 'corin_trouble', event: 'alm_corin_trouble', person: 'corin', bond: false, since: { mark: 'corin_bad', seasons: [6, 24] }, weight: 6 },
    { id: 'dell_early', event: 'alm_dell_salts', person: 'dell', when: { not: { any: [{ campusParted: { slot: 'dell', max: -5 } }, { campusFate: { slot: 'dell', is: 'rising' } }] } }, years: [0, 8], weight: 2 },
    { id: 'dell_repaid', event: 'alm_dell_repaid', person: 'dell', bond: false, since: { mark: 'dell_lent', seasons: [8, 24] }, weight: 6 },
    { id: 'wen_years', event: 'alm_wen_years', person: 'wen', bond: false, when: { campusParted: { slot: 'wen', min: 15 } }, years: [5, 30] },
    { id: 'ilse_chair', event: 'alm_ilse_chair', person: 'ilse', bond: false, when: { alumnus: { academy: OA, how: 'degree' }, not: { campusFate: { slot: 'ilse', is: 'struggling' } }, any: [{ campusParted: { slot: 'ilse', min: 15 } }, { campusEdge: { slot: 'ilse', min: 20 } }] }, years: [6, 30], weight: 2 },
    { id: 'ilse_founder', event: 'alm_ilse_founder', person: 'ilse', bond: false, since: { mark: 'ilse_chair', seasons: [12, 48] }, weight: 4 },
    { id: 'tobar_years', event: 'alm_tobar_catalogue', person: 'tobar', bond: false, when: { campusParted: { slot: 'tobar', min: 10 } }, years: [5, 30] },
    { id: 'sefa_years', event: 'alm_sefa_stone', person: 'sefa', bond: false, when: { campusParted: { slot: 'sefa', min: 15 } }, years: [5, 30] },
    { id: 'maud_years', event: 'alm_maud_rite', person: 'maud', bond: false, since: { mark: 'maud_bread', seasons: [8, 40] }, weight: 3 },
    // teachers and the institution
    { id: 'orvane_letter', event: 'alm_orvane_letter', when: { alumnus: { academy: OA, how: 'degree' } }, years: [0, 4], weight: 3 },
    { id: 'orvane_lecture', event: 'alm_orvane_lecture', when: { alumnus: { academy: OA, how: 'degree', rank: 'merit' } }, years: [3, 25] },
    { id: 'orvane_student', event: 'alm_orvane_student', since: { mark: 'lectured', seasons: [4, 20] }, weight: 3 },
    { id: 'orvane_dispute', event: 'alm_orvane_dispute', when: { alumnus: { academy: OA, how: 'degree' } }, years: [6, 30] },
    { id: 'orvane_after', event: 'alm_orvane_after', since: { mark: 'backed_orvane', seasons: [10, 32] }, weight: 4 },
    { id: 'ashveil_call', event: 'alm_ashveil_call', when: { alumnus: { academy: OA, path: 'remembrancers' } }, years: [1, 25], weight: 2 },
    { id: 'archive_call', event: 'alm_archive_call', when: { alumnus: { academy: OA, path: 'archivists' } }, years: [1, 25], weight: 2 },
    { id: 'expedition', event: 'alm_expedition', when: { alumnus: { academy: OA, how: 'degree', path: 'scholarship' } }, years: [2, 25], weight: 2 },
    { id: 'honours_table', event: 'alm_honours', when: { alumnus: { academy: OA, how: 'degree', rank: 'honours' } }, years: [1, 8], weight: 2 },
    // what was learned
    { id: 'dead_witness', event: 'alm_dead_witness', when: { any: [craft('question_the_dead'), craft('reading_the_bones'), craft('catching_a_lie')] }, years: [0, 40] },
    { id: 'old_letters', event: 'alm_old_letters', when: { any: [craft('reading_a_hand'), craft('old_tongues'), craft('finding_anything')] }, years: [0, 40] },
    { id: 'kept_letters', event: 'alm_kept_letters', since: { mark: 'kept_letters', seasons: [6, 30] }, weight: 4 },
    { id: 'restless_house', event: 'alm_restless_house', when: { any: [craft('holding_the_vigil'), craft('binding_courtesy'), craft('calling_a_name'), craft('the_long_note')] }, years: [0, 40] },
    { id: 'tied_curse', event: 'alm_tied_curse', when: { any: [craft('unpicking'), craft('binding_courtesy')] }, years: [1, 40] },
    { id: 'shut_door', event: 'alm_shut_door', when: { any: [craft('quiet_step'), craft('court_memory')] }, years: [1, 40] },
    { id: 'grief_door', event: 'alm_grief_door', when: { any: [craft('sitting_with'), craft('calling_a_name')] }, years: [0, 40] },
    // without a degree
    { id: 'expelled_name', event: 'alm_expelled_name', when: { alumnus: { academy: OA, how: 'expelled' } }, years: [1, 20], weight: 2 },
    { id: 'expelled_found', event: 'alm_expelled_found', since: { mark: 'denied_it', seasons: [4, 24] }, weight: 4 },
    { id: 'expelled_tutor', event: 'alm_expelled_tutor', when: { alumnus: { academy: OA, how: 'expelled' } }, years: [2, 30] },
    { id: 'back_room_work', event: 'alm_back_room_work', since: { mark: 'back_room', seasons: [6, 30] }, weight: 3 },
    { id: 'withdrew_notebook', event: 'alm_withdrew_notebook', when: { alumnus: { academy: OA, how: 'withdrew' } }, years: [1, 20] },
    { id: 'withdrew_asked', event: 'alm_withdrew_asked', when: { alumnus: { academy: OA, how: 'withdrew' } }, years: [4, 40] },
    // self-taught and mentor-taught: only for real mastery
    { id: 'self_noticed', event: 'alm_self_noticed', when: { neverSchooled: true, all: [{ any: [{ openingLife: false }, { mentored: false }] }], any: [{ martialLevel: { min: 8 } }, { anySchool: { rank: 4 } }, { alchemyRank: { min: 3 } }, { smithRank: { min: 3 } }] }, years: [2, 60], weight: 2 },
    { id: 'self_method', event: 'alm_self_method', when: { neverSchooled: true, all: [{ any: [{ openingLife: false }, { mentored: false }] }] }, since: { mark: 'method_seen', seasons: [8, 40] }, weight: 3 },
    { id: 'self_odd_job', event: 'alm_self_odd_job', when: { neverSchooled: true, all: [{ any: [{ openingLife: false }, { mentored: false }] }], any: [{ martialLevel: { min: 6 } }, { anySchool: { rank: 3 } }] }, years: [3, 60] },
    { id: 'self_guild', event: 'alm_self_guild', when: { neverSchooled: true, all: [{ any: [{ openingLife: false }, { mentored: false }] }], any: [{ alchemyRank: { min: 3 } }, { smithRank: { min: 3 } }, { martialLevel: { min: 8 } }] }, years: [4, 60] },
    { id: 'self_challenge', event: 'alm_self_challenge', when: { neverSchooled: true, all: [{ any: [{ openingLife: false }, { mentored: false }] }], any: [{ martialLevel: { min: 6 } }, { anySchool: { rank: 3 } }, { alchemyRank: { min: 3 } }] }, years: [4, 60] },
    { id: 'mentor_line', event: 'alm_mentor_line', when: { mentored: true, any: [{ martialLevel: { min: 4 } }, { anySchool: { rank: 3 } }, { alchemyRank: { min: 2 } }, { smithRank: { min: 2 } }] }, years: [2, 60], weight: 2 },
    // other roads: offered for what somebody can do, never for a seal
    { id: 'ind_claim', event: 'alm_ind_claim', when: { all: [{ openingLife: true }, { all: [noDegree, below, { any: [can('research', 3), { all: [can('research', 2), can('magic', 3)] }] }] }] }, years: [2, 60], weight: 2 },
    { id: 'ind_index', event: 'alm_ind_index', when: { all: [{ openingLife: true }, { all: [noDegree, below, can('research', 3)] }] }, years: [2, 60], weight: 2 },
    { id: 'ind_stacks', event: 'alm_ind_stacks', when: { all: [{ openingLife: true }, { all: [noDegree, below, { any: [can('research', 3), can('exploration', 4)] }] }] }, years: [4, 60], weight: 2 },
    { id: 'ind_vigil', event: 'alm_ind_vigil', when: { all: [{ openingLife: true }, { all: [noDegree, below, { any: [can('faith', 3), can('magic', 3)] }] }] }, years: [3, 60], weight: 2 },
    { id: 'ind_again', event: 'alm_ind_again', when: { all: [{ openingLife: true }, noDegree] }, since: { mark: 'ind_work', seasons: [6, 40] }, weight: 3 },
    { id: 'ind_master', event: 'alm_ind_master', when: { all: [{ openingLife: true }, { all: [noDegree, { mastery: { min: 4 } }] }] }, since: { mark: 'ind_known', seasons: [8, 60] }, weight: 3 },
    { id: 'left_recall', event: 'alm_left_recall', when: { all: [{ openingLife: true }, { all: [{ any: [{ alumnus: { academy: OA, how: 'withdrew' } }, { alumnus: { academy: OA, how: 'expelled' } }] }, { any: [can('research', 2), can('magic', 3)] }] }] }, years: [3, 40] },
    { id: 'left_hire', event: 'alm_left_hire', when: { all: [{ openingLife: true }, { all: [{ any: [{ alumnus: { academy: OA, how: 'withdrew' } }, { alumnus: { academy: OA, how: 'expelled' } }] }, { mastery: { min: 3 } }] }] }, years: [4, 40] },
    { id: 'heir_work', event: 'alm_heir_work', when: { all: [{ openingLife: true }, { all: [{ flag: 'successor_of' }, { mastery: { min: 2 } }] }] }, years: [0, 60] },
    { id: 'heir_notes', event: 'alm_heir_notes', when: { all: [{ openingLife: true }, { flag: 'successor_of' }] }, years: [0, 60] },
    { id: 'heir_finished', event: 'alm_heir_finished', when: { all: [{ openingLife: true }, { all: [{ flag: 'successor_of' }, { mastery: { min: 2 } }] }] }, since: { mark: 'heir_notes', seasons: [12, 80] }, weight: 3 },
    { id: 'never_neighbour', event: 'alm_never_neighbour', when: { all: [{ openingLife: true }, { all: [{ neverSchooled: true }, { mastery: { min: 3 } }] }] }, years: [4, 60] },
    { id: 'never_pupil', event: 'alm_never_pupil', when: { all: [{ openingLife: true }, noDegree] }, since: { mark: 'ind_pupil', seasons: [10, 60] }, weight: 3 },
    // a successor
    { id: 'family_name', event: 'alm_family_name', when: { familySchooled: true }, weight: 2 },
    { id: 'family_debt', event: 'alm_family_debt', since: { mark: 'family_file', seasons: [3, 24] }, weight: 3 },
    // close friends and unfinished rivalries, by how things stood when the year went its ways
    { id: 'friend_wake', event: 'alm_friend_wake', person: 'wen', bond: false, when: { campusParted: { slot: 'wen', min: 40 } }, years: [2, 30], weight: 2 },
    { id: 'friend_room', event: 'alm_friend_room', person: 'dell', bond: false, when: { campusParted: { slot: 'dell', min: 40 } }, years: [3, 30], weight: 2 },
    { id: 'friend_stake', event: 'alm_friend_stake', person: 'sefa', bond: false, when: { campusParted: { slot: 'sefa', min: 40 }, gold: { min: 60 }, not: { campusFate: { slot: 'sefa', is: 'rising' } } }, years: [3, 30], weight: 2 },
    { id: 'friend_repaid', event: 'alm_friend_repaid', person: 'sefa', bond: false, since: { mark: 'sefa_loan', seasons: [4, 16] }, weight: 6 },
    { id: 'rival_paper', event: 'alm_rival_paper', person: 'ilse', bond: false, when: { any: [{ campusParted: { slot: 'ilse', max: -5 } }, { campusEdge: { slot: 'ilse', min: 40 } }] }, years: [2, 30], weight: 2 },
    { id: 'rival_end', event: 'alm_rival_end', person: 'ilse', bond: false, since: { mark: 'answered_ilse', seasons: [16, 80] }, weight: 3 },
    { id: 'rival_client', event: 'alm_rival_client', person: 'corin', bond: false, when: { any: [{ campusParted: { slot: 'corin', max: -5 } }, { campusEdge: { slot: 'corin', min: 40 } }] }, years: [2, 30], weight: 2 },
    // more of the other roads
    { id: 'expelled_years', event: 'alm_expelled_years', when: { alumnus: { academy: OA, how: 'expelled' } }, years: [6, 40] },
    { id: 'expelled_student', event: 'alm_expelled_student', when: { alumnus: { academy: OA, how: 'expelled' } }, years: [8, 50] },
    { id: 'withdrew_offer', event: 'alm_withdrew_offer', when: { alumnus: { academy: OA, how: 'withdrew' } }, years: [2, 30] },
    { id: 'desk_find', event: 'alm_desk_find', since: { mark: 'desk', seasons: [6, 30] }, weight: 3 },
    { id: 'self_apprentice', event: 'alm_self_apprentice', when: { neverSchooled: true, all: [{ any: [{ openingLife: false }, { mentored: false }] }], any: [{ martialLevel: { min: 8 } }, { anySchool: { rank: 4 } }, { alchemyRank: { min: 3 } }, { smithRank: { min: 3 } }] }, years: [8, 60] },
    { id: 'self_book', event: 'alm_self_book', when: { neverSchooled: true, all: [{ any: [{ openingLife: false }, { mentored: false }] }], any: [{ martialLevel: { min: 8 } }, { anySchool: { rank: 4 } }, { alchemyRank: { min: 3 } }, { smithRank: { min: 3 } }] }, years: [10, 60] },
    { id: 'mentor_passed', event: 'alm_mentor_passed', when: { mentored: true, any: [{ martialLevel: { min: 6 } }, { anySchool: { rank: 4 } }, { alchemyRank: { min: 3 } }, { smithRank: { min: 3 } }] }, years: [10, 60] },
    { id: 'family_portrait', event: 'alm_family_portrait', when: { familySchooled: true }, years: [0, 60] },
    { id: 'family_claim', event: 'alm_family_claim', when: { familySchooled: true }, years: [0, 60] },
  ] satisfies AftermathDef[]),
  content('contract', [
    {
      id: 'oss_c_registry', title: 'A Matter for the Registry', type: 'investigate', byOffer: true,
      desc: 'Two claims on one vault, and a Registry that would rather not be seen to choose.',
      requirements: [{ id: 'proof', label: 'Establish which claim is good', anyOf: [{ degree: OA, minRank: 'merit' }, { craft: 'reading_a_hand' }, { craft: 'court_memory' }, { discipline: 'research', rank: 3 }] }],
      dc: 13, slots: 2, pay: 70, risk: 0, outcomes: { success: [rep(4)], fail: [rep(-2)] },
    },
    {
      id: 'oss_c_catalogue', title: 'Check Volume Nine', type: 'investigate', byOffer: true,
      desc: 'Ninety years of one family, line by line, against the registers.',
      requirements: [{ id: 'eye', label: 'Catch what was copied wrong', anyOf: [{ craft: 'finding_anything' }, { craft: 'catching_a_lie' }, { degree: OA }, { discipline: 'research', rank: 2 }] }],
      dc: 12, slots: 3, pay: 75, risk: 0, outcomes: { success: [research(10)], fail: [] },
    },
    {
      id: 'oss_c_record', title: 'The Misfiled Record', type: 'investigate', byOffer: true,
      desc: 'A flood year, a disputed boundary and a document that was put somewhere sensible by someone who is dead.',
      requirements: [{ id: 'find', label: 'Find it', anyOf: [{ craft: 'finding_anything' }, { craft: 'court_memory' }, { craft: 'question_the_dead' }, { discipline: 'research', rank: 3 }, { attrMin: 'intellect', min: 12 }] }],
      dc: 14, slots: 2, pay: 65, risk: 0, outcomes: { success: [rep(3)], fail: [] },
    },
    {
      id: 'oss_c_vigil', title: 'Keep the Long Watch', type: 'diplomacy', byOffer: true,
      desc: 'Seven nights with the dead of a fever house, and their families at the door.',
      requirements: [
        { id: 'watch', label: 'Do what is owed', anyOf: [{ discipline: 'faith', rank: 2 }, { craft: 'holding_the_vigil' }, { craft: 'calling_a_name' }, { craft: 'the_long_note' }, { school: '*', rank: 3 }, { attrMin: 'willpower', min: 11 }] },
        { id: 'living', label: 'Look after the living (optional)', optional: true, anyOf: [{ craft: 'sitting_with' }, { attrMin: 'charisma', min: 9 }] },
      ],
      dc: 13, slots: 3, pay: 60, risk: 1, outcomes: { success: [meter('piety', 5, 'morrowen'), rep(4)], fail: [rep(-2)] },
    },
  ]),
];
