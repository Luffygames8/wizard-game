/**
 * S13 (docs/S13_SPEC.md): student life at the Ossuary Athenaeum. The courses, the year's students, the scenes and the examinations.
 * Scenes are served by the term (systems/institutions/term.ts), never drawn from the world's decks. Every scene has a way through that needs nothing.
 */
import { content } from '../schemas';
import type { Effect, Cond, CheckSource } from '../schemas';

const rel = (slot: string, amount: number): Effect => ({ op: 'campusRel', slot, amount });
const edge = (slot: string, amount: number): Effect => ({ op: 'campusEdge', slot, amount });
const tie = (a: string, b: string, amount: number): Effect => ({ op: 'campusTie', a, b, amount });
const keep = (id: string): Effect => ({ op: 'campusKeep', id });
const prep = (amount: number): Effect => ({ op: 'campusPrep', amount });
const teach = (track: string, system: string, amount: number): Effect => ({ op: 'campusTeach', track, system, amount });
const research = (n: number) => teach('research', 'research', n);
const faith = (n: number) => teach('faith:morrowen', 'faith', n);
const res = (id: string, amount: number): Effect => ({ op: 'res', id, amount });
const strain = (amount: number): Effect => ({ op: 'campusStrain', amount });
const gold = (amount: number): Effect => ({ op: 'gold', amount });
const meter = (id: string, amount: number, key?: string): Effect => ({ op: 'meter', id, amount, ...(key ? { key } : {}) });

/** [what you do, what follows, effects, shown only if] */
type Way = [string, string, Effect[]?, Cond?, string?];
type Risk = { text: string; dc: number; using: CheckSource[]; win: [string, Effect[]]; lose: [string, Effect[]]; show?: Cond; badge?: string };
const way = ([text, result, effects, show, badge]: Way) => ({ text, ...(show ? { show } : {}), ...(badge ? { badge } : {}), outcomes: [{ text: result, effects: effects ?? [] }] });
const risk = (r: Risk) => ({ text: r.text, ...(r.show ? { show: r.show } : {}), ...(r.badge ? { badge: r.badge } : {}), check: { dc: r.dc, using: r.using, label: 'campus' },
  outcomes: { success: [{ text: r.win[0], effects: r.win[1] }], fail: [{ text: r.lose[0], effects: r.lose[1] }] } });
const scene = (id: string, title: string, text: string, ways: (Way | Risk)[], kind: 'class' | 'npc' | 'social' | 'mystery' = 'social') =>
  ({ id, title, text, decks: ['campus'], kind, choices: ways.map(w => (Array.isArray(w) ? way(w) : risk(w))) });
const craft = (id: string): Cond => ({ craft: id });
const INT: CheckSource[] = [{ attr: 'intellect' }];
const WILL: CheckSource[] = [{ attr: 'willpower' }];
const CHA: CheckSource[] = [{ attr: 'charisma' }];

// ---------------------------------------------------------------- examinations
/** A played examination. The plain sitting is always there; the others are different ways of showing what you know. */
type X = { id: string; title: string; text: string; plain: [string, CheckSource[]]; other: [string, CheckSource[]]; known: [string, string, CheckSource[]] };
const tiers = (w: [string, string, string, string]) => ({
  crit: [{ text: w[0], effects: [{ op: 'campusExam', tier: 'merit' } as const] }],
  success: [{ text: w[1], effects: [{ op: 'campusExam', tier: 'pass' } as const] }],
  partial: [{ text: w[2], effects: [{ op: 'campusExam', tier: 'scrape' } as const, strain(4)] }],
  fail: [{ text: w[3], effects: [{ op: 'campusExam', tier: 'fail' } as const, strain(6)] }],
});
const WORDS: [string, string, string, string] = [
  'The examiner is silent for a long moment, then writes something and underlines it twice.',
  '"Sound," says the examiner, which here is a great deal.',
  'It is very close. At a first sitting close is not enough; at a resit it is.',
  'The examiner lets you finish, which is kind. It is not enough.',
];
const exam = (x: X) => ({
  id: x.id, title: x.title, text: x.text, decks: ['campus'], kind: 'class' as const,
  choices: [
    { text: x.plain[0], check: { dc: 17, using: x.plain[1], label: 'campus_exam' }, outcomes: tiers(WORDS) },
    { text: x.other[0], check: { dc: 18, using: x.other[1], label: 'campus_exam' }, outcomes: tiers(WORDS) },
    { text: x.known[1], show: craft(x.known[0]), badge: 'Practised', check: { dc: 15, using: x.known[2], label: 'campus_exam' }, outcomes: tiers(WORDS) },
  ],
});

const EXAMS: X[] = [
  { id: 'oss_ex_grammar', title: 'Examination: Grammar of the Dead', text: 'A skull on a velvet cushion speaks a sentence in a dialect nobody living uses, and waits. You are to answer it correctly and politely.',
    plain: ['Construe it word by word', INT], other: ['Answer the meaning, not the words', CHA], known: ['reading_a_hand', 'Picture it written, and parse the hand', INT] },
  { id: 'oss_ex_rites', title: 'Examination: Mortuary Rites', text: 'A figure of straw lies on the slab, labelled "a cooper, much loved". Perform what is owed to him, in order.',
    plain: ['Follow the order of the book', INT], other: ['Do it as you would for someone you knew', WILL], known: ['the_long_note', 'Sing the rite through without the book', WILL] },
  { id: 'oss_ex_court', title: 'Examination: Histories of the Pale Court', text: '"Who held the Grey Seal after the second vacancy," says the examiner, "and why does nobody say so aloud?"',
    plain: ['Give the dates and the succession', INT], other: ['Explain who gained by it', CHA], known: ['finding_anything', 'Cite the catalogue mark for every claim', INT] },
  { id: 'oss_ex_bones', title: 'Examination: Bones and How They Lie', text: 'A tray of bones from one grave, or possibly two. Say who lies there and how you know.',
    plain: ['Measure and compare, one by one', INT], other: ['Sit with them until the pattern shows', WILL], known: ['question_the_dead', 'Ask the oldest of them, politely', WILL] },
  { id: 'oss_ex_necro', title: 'Examination: Principles of Necromancy', text: 'The examiner sets a dead sparrow before you. "Not alive," she says. "Merely willing to answer. Proceed."',
    plain: ['Work it by the principles', [{ school: 'necromancy' }, { attr: 'intellect' }]], other: ['Coax it, gently', WILL], known: ['reading_the_bones', 'Take its history from the bones first', [{ school: 'necromancy' }, { attr: 'willpower' }]] },
  { id: 'oss_ex_spirit', title: 'Examination: Spirit Binding', text: 'A shade who has volunteered for examinations for ninety years steps into the circle and yawns.',
    plain: ['Draw the binding as taught', [{ school: 'spirit' }, { attr: 'willpower' }]], other: ['Persuade it to stay of its own accord', CHA], known: ['holding_the_vigil', 'Sit the vigil with it until it names its terms', [{ school: 'spirit' }, { attr: 'charisma' }]] },
  { id: 'oss_ex_curse', title: 'Examination: Curse Theory', text: 'A teacup on a lead tray. It has a curse on it. Name the maker’s intent without touching it, ideally without drinking from it.',
    plain: ['Analyse its structure', [{ school: 'curse' }, { attr: 'intellect' }]], other: ['Ask who would hate a teacup this much', CHA], known: ['old_tongues', 'Read what the maker scratched under the glaze', [{ school: 'curse' }, { attr: 'intellect' }]] },
  { id: 'oss_ex_shadow', title: 'Examination: Shadow Seminar', text: 'The room is put out. Somewhere in it is the examiner. You have until the candle would have burned down, had there been one.',
    plain: ['Listen, and shape the dark as taught', [{ school: 'shadow' }, { attr: 'willpower' }]], other: ['Reason out where a tired examiner would sit', INT], known: ['court_memory', 'Remember where the Court’s listeners always stood', [{ school: 'shadow' }, { attr: 'willpower' }]] },
  { id: 'oss_ex_naming', title: 'Examination: Rites of Naming', text: 'A small shade who has forgotten everything sits on the bench, swinging its feet. Find its name.',
    plain: ['Work through the registers with it', INT], other: ['Sing names until one is kept', WILL], known: ['holding_the_vigil', 'Keep watch beside it until the name surfaces', WILL] },
  { id: 'oss_ex_hymnal', title: 'Examination: The Hymnal', text: 'Sister Ashveil closes her eyes. "The hymn for one who died far from home. From the second verse, please."',
    plain: ['Sing it exactly', WILL], other: ['Sing it for someone you miss', CHA], known: ['calling_a_name', 'Set a true name into the verse where it belongs', WILL] },
  { id: 'oss_ex_comfort', title: 'Examination: Comfort of the Living', text: 'A widower from the upper town has agreed to be examined upon. He is not acting. "She only went on Saturday," he says.',
    plain: ['Listen, and say little', WILL], other: ['Tell him what happens now, clearly and kindly', CHA], known: ['the_long_note', 'Hum very low, and let him come to it', CHA] },
  { id: 'oss_ex_hands', title: 'Examination: Hands and Seals', text: 'Three letters claim to be from the same abbess. Two of them are.',
    plain: ['Compare the letter forms', INT], other: ['Ask which one says something worth forging', CHA], known: ['old_tongues', 'Read them aloud and hear which one is wrong', INT] },
  { id: 'oss_ex_catalogue', title: 'Examination: The Great Catalogue', text: '"A burial, a flood year, a disputed boundary. Bring me the record." The stacks go down a very long way.',
    plain: ['Follow the indexes properly', INT], other: ['Ask the oldest librarian nicely', CHA], known: ['court_memory', 'Follow the offices: who would have had to keep it', INT] },
  { id: 'oss_ex_testimony', title: 'Examination: Testimony and Forgery', text: 'A dead man testifies that his brother owes him a house. The brother, also dead, disagrees. Both are in the room.',
    plain: ['Test each claim against the record', INT], other: ['Let them talk until one of them slips', CHA], known: ['reading_a_hand', 'Check each claim against the hand that wrote it', INT] },
];

// ---------------------------------------------------------------- the year's students and what is taught
export default [content('campus', [{
  id: 'ossuary_athenaeum', name: 'The Ossuary Athenaeum',
  paths: [
    { id: 'scholarship', name: 'Scholarship', desc: 'The necromantic arts, read and practised with care.' },
    { id: 'remembrancers', name: 'Remembrancers', door: 'remembrancers', desc: 'The rites owed to the dead, and the care owed to those they leave.' },
    { id: 'archivists', name: 'Archivists', door: 'archive', desc: 'Hands, seals, records and testimony: what the dead said and whether it is so.' },
  ],
  courses: [
    { id: 'grammar_of_the_dead', name: 'Grammar of the Dead', path: 'core', desc: 'The old tongues, as their speakers still use them.', teach: { track: 'research', system: 'research', amount: 6 }, exam: 'oss_ex_grammar', craft: 'old_tongues' },
    { id: 'mortuary_rites', name: 'Mortuary Rites', path: 'core', desc: 'What is done, in what order, and why it matters.', teach: { track: 'faith:morrowen', system: 'faith', amount: 6 }, exam: 'oss_ex_rites', craft: 'holding_the_vigil' },
    { id: 'histories_of_the_pale_court', name: 'Histories of the Pale Court', path: 'core', desc: 'Who ruled below, and what they would rather you forgot.', teach: { track: 'research', system: 'research', amount: 6 }, exam: 'oss_ex_court', craft: 'court_memory' },
    { id: 'bones_and_how_they_lie', name: 'Bones and How They Lie', path: 'core', desc: 'Reading a grave without asking its owner.', teach: { track: 'research', system: 'research', amount: 6 }, exam: 'oss_ex_bones', craft: 'reading_the_bones' },
    { id: 'principles_of_necromancy', name: 'Principles of Necromancy', path: 'scholarship', desc: 'Death as a debt and a door.', teach: { track: 'necromancy', system: 'magic', amount: 10 }, school: 'necromancy', exam: 'oss_ex_necro', craft: 'question_the_dead' },
    { id: 'spirit_binding', name: 'Spirit Binding', path: 'scholarship', desc: 'Terms, circles and good manners.', teach: { track: 'spirit', system: 'magic', amount: 8 }, school: 'spirit', exam: 'oss_ex_spirit', craft: 'binding_courtesy' },
    { id: 'curse_theory', name: 'Curse Theory', path: 'scholarship', desc: 'How ill will is made to last.', teach: { track: 'curse', system: 'magic', amount: 8 }, school: 'curse', exam: 'oss_ex_curse', craft: 'unpicking' },
    { id: 'shadow_seminar', name: 'Shadow Seminar', path: 'scholarship', desc: 'Held in the dark, to save candles and to make a point.', teach: { track: 'shadow', system: 'magic', amount: 8 }, school: 'shadow', exam: 'oss_ex_shadow', craft: 'quiet_step' },
    { id: 'rites_of_naming', name: 'Rites of Naming', path: 'remembrancers', desc: 'Giving the dead back what they lose first.', teach: { track: 'faith:morrowen', system: 'faith', amount: 9 }, exam: 'oss_ex_naming', craft: 'calling_a_name' },
    { id: 'the_hymnal', name: 'The Hymnal', path: 'remembrancers', desc: 'Two hundred hymns and the judgement to choose one.', teach: { track: 'faith:morrowen', system: 'faith', amount: 9 }, exam: 'oss_ex_hymnal', craft: 'the_long_note' },
    { id: 'comfort_of_the_living', name: 'Comfort of the Living', path: 'remembrancers', desc: 'The part of the work that breathes.', teach: { track: 'research', system: 'research', amount: 7 }, exam: 'oss_ex_comfort', craft: 'sitting_with' },
    { id: 'hands_and_seals', name: 'Hands and Seals', path: 'archivists', desc: 'Who wrote it, when, and in what temper.', teach: { track: 'research', system: 'research', amount: 9 }, exam: 'oss_ex_hands', craft: 'reading_a_hand' },
    { id: 'the_great_catalogue', name: 'The Great Catalogue', path: 'archivists', desc: 'Everything is down there. That is the difficulty.', teach: { track: 'research', system: 'research', amount: 9 }, exam: 'oss_ex_catalogue', craft: 'finding_anything' },
    { id: 'testimony_and_forgery', name: 'Testimony and Forgery', path: 'archivists', desc: 'The dead misremember too, and some of them lie.', teach: { track: 'research', system: 'research', amount: 9 }, exam: 'oss_ex_testimony', craft: 'catching_a_lie' },
  ],
  crafts: [
    { id: 'old_tongues', name: 'Speaking Old', desc: 'You can be polite to the very long dead.' },
    { id: 'holding_the_vigil', name: 'Holding the Vigil', desc: 'You can keep a night’s watch over the dead and do it properly.' },
    { id: 'court_memory', name: 'The Court’s Memory', desc: 'You know which names open doors below and which close them.' },
    { id: 'reading_the_bones', name: 'Reading the Bones', desc: 'You can tell from remains how someone lived.' },
    { id: 'question_the_dead', name: 'Question the Dead', desc: 'You can ask one of the dead a question and have it answered.' },
    { id: 'binding_courtesy', name: 'The Courteous Binding', desc: 'You can hold a spirit by terms rather than force.' },
    { id: 'unpicking', name: 'Unpicking', desc: 'You can find where a curse was tied off.' },
    { id: 'quiet_step', name: 'The Quiet Step', desc: 'You can go where you are not heard.' },
    { id: 'calling_a_name', name: 'Calling a Name True', desc: 'You can give the forgetful dead their names.' },
    { id: 'the_long_note', name: 'The Long Note', desc: 'Your singing settles the restless.' },
    { id: 'sitting_with', name: 'Sitting With', desc: 'The grieving can bear to have you in the room.' },
    { id: 'reading_a_hand', name: 'Reading a Hand', desc: 'You can tell a writer’s haste, age and honesty from the page.' },
    { id: 'finding_anything', name: 'The Clerk’s Road', desc: 'You can find a record other people have given up on.' },
    { id: 'catching_a_lie', name: 'The Loose Thread', desc: 'You notice what a witness could not have known.' },
  ],
  students: [
    { slot: 'wen', name: 'Wen Abarrow', race: 'human', age: 0, roommate: true, path: 'remembrancers', desc: 'Your roommate: talks in her sleep, sings flat, keeps salt under the pillow.', ambition: 'To learn every name in the Lower Ossuary.', strength: 'nobody is a stranger to her for long', weakness: 'superstition', home: 'A chandler’s family in the upper town.', personality: ['warm', 'chatty', 'curious'], after: { role: 'priest', location: 'duskhallow', note: 'keeps the night vigil at the Temple of the Quiet Hour' } },
    { slot: 'tobar', name: 'Tobar Quill', race: 'revenant', age: 1, path: 'archivists', desc: 'Died once, briefly, and has been exact about dates ever since.', ambition: 'To correct the Great Catalogue.', strength: 'misses nothing on a page', weakness: 'cannot let an error stand', home: 'A clerk’s household below.', personality: ['precise', 'dry', 'proud'], after: { role: 'scholar', location: 'duskhallow', note: 'has a desk in the stacks and a feud with a footnote' } },
    { slot: 'ilse', name: 'Ilse Varrow', race: 'human', age: 0, path: 'scholarship', desc: 'Came top at everything she sat before this, and intends to continue.', ambition: 'To be the one who wakes the founder.', strength: 'works harder than anyone', weakness: 'cannot bear to be second', home: 'A surgeon’s daughter from Aldermere.', personality: ['proud', 'driven', 'curious'], after: { role: 'scholar', location: 'duskhallow', note: 'holds a junior chair and wants the senior one' } },
    { slot: 'maud', name: 'Maudlin Pree', race: 'ghoul', age: -1, path: 'remembrancers', desc: 'Small, polite, permanently hungry, and faints at anything solemn.', ambition: 'To get through one rite standing up.', strength: 'kindness that does not tire', weakness: 'nerves', home: 'Eight siblings in the Lower Ossuary.', personality: ['shy', 'warm', 'hungry'], after: { role: 'priest', location: 'duskhallow', note: 'washes the dead with Sister Ashveil, and no longer faints' } },
    { slot: 'corin', name: 'Corin Ashdown', race: 'elf', age: 2, path: 'scholarship', desc: 'Older, easy, borrows pens and returns them as different pens.', ambition: 'He says none. He is lying.', strength: 'sees how people work', weakness: 'starts and does not finish', home: 'A family that expected something grander.', personality: ['charming', 'idle', 'clever'], after: { role: 'merchant', location: 'duskhallow', note: 'deals in old manuscripts, mostly honestly' } },
    { slot: 'sefa', name: 'Sefa Oduya', race: 'dwarf', age: 0, path: 'archivists', desc: 'Sends half her stipend home and mends her own boots.', ambition: 'A post with a wage and a door that shuts.', strength: 'finishes what she starts', weakness: 'will not ask for help', home: 'Stonecutters who carve names for a living.', personality: ['practical', 'stubborn', 'warm'], after: { role: 'scholar', location: 'duskhallow', note: 'runs the records of the masons’ hall' } },
    { slot: 'dell', name: 'Dell Marrow', race: 'human', age: -1, path: 'scholarship', desc: 'First of his family to read for pleasure, and worried they will find out he is bad at it.', ambition: 'To not be sent home.', strength: 'asks the obvious question', weakness: 'gives up on himself early', home: 'Ferry folk.', personality: ['earnest', 'shy', 'curious'], after: { role: 'alchemist', location: 'duskhallow', note: 'makes grave salts with Gravekeeper Mott' } },
  ],
  pursuits: [
    { id: 'library', name: 'Library study', desc: 'Better prepared for your examinations.' },
    { id: 'mentor', name: 'Hours with a master', desc: 'Preparation, and a master who knows you.' },
    { id: 'friends', name: 'Time with friends', desc: 'The people of your year.' },
    { id: 'club:candle_and_skull', name: 'Candle and Skull', desc: 'Debates by one candle, chaired by a skull.' },
    { id: 'club:quiet_choir', name: 'The Quiet Choir', desc: 'Singing for those who can no longer ask.' },
    { id: 'project', name: 'A project of your own', desc: 'Research that is nobody’s assignment.' },
    { id: 'work', name: 'Paid work', desc: 'Copying, washing, carrying. Coin in hand.' },
    { id: 'rest', name: 'Take it gently', desc: 'Health and spirits.' },
  ],
  scenes: [
    { event: 'oss_new_room', when: 'term', newcomer: true, year: [1, 1], slot: 'wen', weight: 50 },
    { event: 'oss_new_lamp', when: 'term', newcomer: true, year: [1, 3], slot: 'wen', weight: 4 },
    { event: 'oss_new_homesick', when: 'term', newcomer: true, year: [1, 2], slot: 'wen', weight: 4 },
    { event: 'oss_new_rival', when: 'term', newcomer: true, year: [1, 4], slot: 'ilse', weight: 6 },
    { event: 'oss_new_index', when: 'term', newcomer: true, year: [1, 4], slot: 'tobar', weight: 4 },
    { event: 'oss_new_errand', when: 'term', newcomer: true, year: [2, 4], slot: 'sefa', weight: 4 },
    { event: 'oss_new_wall', when: 'term', newcomer: true, year: [2, 4], slot: 'corin', weight: 4 },
    { event: 'oss_new_doubt', when: 'term', newcomer: true, year: [1, 3], slot: 'dell', weight: 4 },
    { event: 'oss_new_hunger', when: 'term', newcomer: true, year: [1, 4], slot: 'maud', weight: 4 },
    { event: 'oss_new_letter', when: 'after', newcomer: true, slot: 'wen', weight: 3 },
    { event: 'oss_first_night', when: 'term', year: [1, 1], term: 0, slot: 'wen', weight: 50 },
    { event: 'oss_porridge', when: 'term', year: [1, 1], slot: 'maud', weight: 6 },
    { event: 'oss_skull_tutor', when: 'term', year: [1, 2], weight: 5 },
    { event: 'oss_first_marks', when: 'term', year: [1, 1], term: 1, slot: 'ilse', weight: 30 },
    { event: 'oss_borrowed_pen', when: 'term', slot: 'corin', year: [1, 2], weight: 4 },
    { event: 'oss_dell_doubts', when: 'term', slot: 'dell', year: [1, 2], weight: 4 },
    { event: 'oss_catalogue_error', when: 'term', slot: 'tobar', year: [1, 3], weight: 3 },
    { event: 'oss_sefa_wage', when: 'term', slot: 'sefa', year: [2, 3], weight: 4 },
    { event: 'oss_wen_names', when: 'term', slot: 'wen', year: [2, 3], after: 'oss_first_night', weight: 4 },
    { event: 'oss_ilse_challenge', when: 'term', slot: 'ilse', year: [2, 3], after: 'oss_first_marks', weight: 4 },
    { event: 'oss_maud_rite', when: 'term', slot: 'maud', year: [2, 3], weight: 3 },
    { event: 'oss_dell_failing', when: 'term', slot: 'dell', year: [2, 4], after: 'oss_dell_doubts', weight: 3 },
    { event: 'oss_quarrel', when: 'term', slot: 'tobar', year: [2, 4], weight: 3 },
    { event: 'oss_founder_stirs', when: 'term', year: [2, 4], weight: 3 },
    { event: 'oss_orvane_tea', when: 'term', year: [2, 4], weight: 3 },
    { event: 'oss_unnamed_box', when: 'term', year: [1, 3], weight: 3 },
    { event: 'oss_corin_truth', when: 'term', slot: 'corin', year: [3, 4], after: 'oss_borrowed_pen', weight: 4 },
    { event: 'oss_sefa_help', when: 'term', slot: 'sefa', year: [3, 4], after: 'oss_sefa_wage', weight: 4 },
    { event: 'oss_tobar_dates', when: 'term', slot: 'tobar', year: [3, 4], after: 'oss_catalogue_error', weight: 4 },
    { event: 'oss_wen_bad_night', when: 'term', slot: 'wen', year: [3, 4], after: 'oss_wen_names', weight: 4 },
    { event: 'oss_ilse_stacks', when: 'term', slot: 'ilse', year: [3, 4], after: 'oss_ilse_challenge', weight: 4 },
    { event: 'oss_last_supper', when: 'term', year: [4, 4], term: 2, weight: 8 },
    { event: 'oss_path_vigil', when: 'term', path: 'remembrancers', year: [2, 4], weight: 6 },
    { event: 'oss_path_forged', when: 'term', path: 'archivists', year: [2, 4], weight: 6 },
    { event: 'oss_path_sparrow', when: 'term', path: 'scholarship', year: [2, 4], weight: 6 },
    { event: 'oss_club_debate', when: 'term', pursuit: 'club:candle_and_skull', slot: 'corin' },
    { event: 'oss_club_chair', when: 'term', pursuit: 'club:candle_and_skull', year: [3, 4], after: 'oss_club_debate' },
    { event: 'oss_choir_first', when: 'term', pursuit: 'club:quiet_choir', slot: 'maud' },
    { event: 'oss_choir_solo', when: 'term', pursuit: 'club:quiet_choir', year: [2, 4], after: 'oss_choir_first' },
    { event: 'oss_lib_margin', when: 'term', pursuit: 'library' },
    { event: 'oss_mentor_hard', when: 'term', pursuit: 'mentor' },
    { event: 'oss_friends_roof', when: 'term', pursuit: 'friends', slot: 'sefa' },
    { event: 'oss_project_find', when: 'term', pursuit: 'project', year: [2, 4] },
    { event: 'oss_work_washing', when: 'term', pursuit: 'work' },
    { event: 'oss_rest_ash', when: 'term', pursuit: 'rest' },
    { event: 'oss_break_empty', when: 'break' },
    { event: 'oss_break_stayers', when: 'break', slot: 'maud' },
    { event: 'oss_break_orvane', when: 'break', year: [2, 4] },
    { event: 'oss_break_letter', when: 'break', slot: 'wen' },
    { event: 'oss_home_table', when: 'home' },
    { event: 'oss_home_old_friend', when: 'home', year: [2, 4] },
    { event: 'oss_home_changed', when: 'home', year: [3, 4] },
    { event: 'oss_after_wen', when: 'after', slot: 'wen' },
    { event: 'oss_after_ilse', when: 'after', slot: 'ilse' },
    { event: 'oss_after_tobar', when: 'after', slot: 'tobar' },
    { event: 'oss_after_sefa', when: 'after', slot: 'sefa' },
  ],
  keepsakes: [
    { id: 'salt_twist', name: 'A twist of salt', text: 'From Wen, the first night, against nothing in particular.' },
    { id: 'skull_note', name: 'A correction', text: 'In a skull’s dictated hand: your third declension, again.' },
    { id: 'pen', name: 'A pen that is not yours', text: 'Corin’s idea of returning one.' },
    { id: 'roof_stone', name: 'A flat stone', text: 'From the night on the roof, when you could see the lamps of the upper town.' },
    { id: 'choir_ribbon', name: 'A grey ribbon', text: 'Given to those of the Quiet Choir who stay to the last verse.' },
    { id: 'candle_stub', name: 'A candle stub', text: 'From the chair’s own candle.' },
    { id: 'wen_list', name: 'A list of names', text: 'Wen’s, in Wen’s spelling, with yours added at the bottom for luck.' },
    { id: 'founder_dust', name: 'A pinch of dust', text: 'You did not mean to keep it. It was on your sleeve.' },
    { id: 'home_letter', name: 'A letter from home', text: 'Mostly weather. You have read it often.' },
    { id: 'year_drawing', name: 'A drawing of your year', text: 'Eight figures, one of them clearly asleep.' },
  ],
}]),

content('event', [
  ...EXAMS.map(exam),

  // ---------------------------------------------------------------- the capstones
  scene('oss_cap_scholarship', 'Capstone: the First Dead', 'The founder sleeps in an ossuary of his own design. You are to wake him, ask one question nobody has asked, and let him sleep again.', [
    { text: 'Ask about the nature of death', dc: 14, using: [{ school: 'necromancy' }, { attr: 'willpower' }], win: ['He answers at length, and the masters take it down for an hour.', [{ op: 'campusCapstone' }]], lose: ['He answers with a scream. The masters say you may try again.', [strain(10)]] },
    { text: 'Ask him what he regrets', dc: 15, using: CHA, win: ['He weeps dust, and then tells you.', [{ op: 'campusCapstone' }, meter('prestige', 2), keep('founder_dust')]], lose: ['He does not understand the question, or will not.', [strain(8)]] },
    ['Not yet. Prepare further', 'You close the lid. He did not notice.'],
  ], 'class'),
  scene('oss_cap_remembrancers', 'Capstone: the Unclaimed', 'Forty boxes of remains nobody has claimed. You are to give one of them a name, a rite and someone to remember them.', [
    { text: 'Find who they were, and tell their descendants', dc: 14, using: INT, win: ['A woman in the upper town hears her great-grandmother’s name for the first time, and writes it down.', [{ op: 'campusCapstone' }, meter('reputation', 3, 'underworld')]], lose: ['The trail ends at a burnt register. You put the box back with care.', [strain(8)]] },
    { text: 'Keep the vigil until they tell you', dc: 15, using: WILL, win: ['Toward dawn a voice gives a name, and then thanks you.', [{ op: 'campusCapstone' }, meter('piety', 4, 'morrowen')]], lose: ['Dawn comes, or what passes for it. Nothing does.', [strain(10)]] },
    ['Not yet. Prepare further', 'The boxes have waited longer than this.'],
  ], 'class'),
  scene('oss_cap_archivists', 'Capstone: the Disputed Record', 'Two charters give the Lower Ossuary to two different houses. The Court would like one of them to be false, and would like to know which.', [
    { text: 'Prove it from the hands and seals', dc: 14, using: INT, win: ['The later one was written by a clerk who was not yet born. You show the masters where.', [{ op: 'campusCapstone' }, meter('prestige', 2)]], lose: ['Your argument has a hole, and an examiner puts a finger through it.', [strain(8)]] },
    { text: 'Take testimony from those who were there', dc: 15, using: CHA, win: ['Three dead witnesses, one consistent. You write down exactly what each could have seen.', [{ op: 'campusCapstone' }, meter('reputation', 3, 'underworld')]], lose: ['They argue among themselves until you give up.', [strain(8)]] },
    ['Not yet. Prepare further', 'The charters can go on disagreeing for one more term.'],
  ], 'class'),

  scene('oss_warning', 'A Note From the Registry', 'A slip of grey paper is waiting on your bed. It counts your credits, names what this year requires, and reminds you politely that the difference will not count itself. The break is the last of it.', [
    ['Take it seriously: less of everything else for a while', 'You draw up a timetable and, remarkably, look at it again the next day.', [prep(2)]],
    ['Show it to your roommate', 'Your roommate reads it, winces, and clears the desk. "Right. We start with the worst one."', [prep(1), rel('wen', 3)]],
    ['Fold it away', 'It does not go away for being folded.'],
  ], 'class'),

  // ---------------------------------------------------------------- the first year
  // ---------------------------------------------------- a later generation: your own year, nobody's history
  scene('oss_new_room', 'A New Roommate', 'The other bed has someone in it, unpacking slowly and reading the names cut into the frame by everyone who slept there before.', [
    ['Read them out together', 'Some of the names are very old. One was scratched out and cut again, larger.', [rel('wen', 6), research(2)]],
    ['Claim the better shelf', '"There is a better shelf?" They look so seriously that you give it up.', [rel('wen', 3)]],
    ['Leave them to it', 'By evening the room is half somebody else’s.'],
  ], 'npc'),
  scene('oss_new_lamp', 'One Lamp', 'There is one good lamp and two of you with reading to do.', [
    ['Share it, shoulder to shoulder', 'You both get through more than you would have alone.', [rel('wen', 5), prep(1)]],
    ['Take turns', 'Fair, slow, and nobody sulks.', [prep(1)]],
    ['Let them have it', '"I will remember that," they say, and look as if they will.', [rel('wen', 7), strain(2)]],
  ], 'npc'),
  scene('oss_new_homesick', 'After the Bell', 'Long after the bell, your roommate asks whether you are awake, and then whether it gets easier.', [
    ['"I think so. Talk."', 'You hear about a kitchen, a dog and a stair that creaks.', [rel('wen', 8)]],
    ['Tell them honestly you do not know', '"Good. I hate it when people know." You both sleep, eventually.', [rel('wen', 5)]],
    ['Pretend to be asleep', 'The other bed is quiet for a long time.', [rel('wen', -3)]],
  ], 'npc'),
  scene('oss_new_rival', 'Across the Table', 'Somebody in your year answers the master a breath before you can, and looks round to see whether you noticed.', [
    ['Answer the next one first', 'By the end of the hour the master is enjoying it and nobody else is.', [edge('ilse', 25), prep(1)]],
    ['Ask to compare notes', 'Their notes are better ordered. Yours have the better question in the margin.', [rel('ilse', 6), research(4)]],
    ['Let them have it', 'They seem almost disappointed.', [rel('ilse', 1)]],
  ], 'npc'),
  scene('oss_new_index', 'Shelf Mark', 'Someone from your year has been standing at the same case for an hour with a slip of paper and the wrong shelf.', [
    ['Show them how the marks run', '"Oh. From the bottom." They write it on their wrist.', [rel('tobar', 6), prep(1)]],
    ['Search with them', 'What you find is not what they wanted and is much more interesting.', [rel('tobar', 4), research(5)]],
  ], 'npc'),
  scene('oss_new_errand', 'Coin for Candles', 'One of your year is counting coppers on a step, twice, and coming out short both times.', [
    ['Lend the difference', '"I will pay it." They write the sum down where you can see.', [rel('sefa', 7), res('stamina', -2)]],
    ['Tell them who pays for copying', 'They go straight there. Later they save you the dry seat.', [rel('sefa', 4)]],
    ['Look away', 'They would rather you had.'],
  ], 'npc'),
  scene('oss_new_wall', 'Over the Wall', 'A classmate has found a way over the back wall to where the city sells hot chestnuts, and wants a second pair of eyes.', [
    ['Keep watch', 'Nobody comes. The chestnuts are excellent.', [rel('corin', 6), res('sanity', 4)]],
    ['Go over too', 'You tear a sleeve and see the Lower Ossuary by evening lamps.', [rel('corin', 7), strain(2), res('sanity', 4)]],
    ['Remind them of the rule', '"There is always a rule." They go alone.', [rel('corin', -2), meter('honor', 1)]],
  ], 'npc'),
  scene('oss_new_doubt', 'Packing', 'The youngest of your year is folding a shirt very carefully, having failed something.', [
    ['Go through the paper together', 'It was one mistake, made four times. They unpack.', [rel('dell', 8), prep(1)]],
    ['Sit with them', 'Nothing is solved. The shirt goes back in the chest.', [rel('dell', 6)]],
    ['Say it is their choice', '"It is," they say, and go on folding for a while.', [rel('dell', 1)]],
  ], 'npc'),
  scene('oss_new_hunger', 'Seconds', 'Someone small from your year has worked out which cook gives seconds and is prepared to share the secret for a price.', [
    ['Pay it in help with the reading', 'A good trade for both stomachs.', [rel('maud', 6), res('stamina', 6)]],
    ['Refuse, and watch', 'You learn the secret for nothing and they find this very funny.', [rel('maud', 3), res('stamina', 4)]],
  ], 'npc'),
  scene('oss_new_letter', 'A Letter, Later', 'A letter from someone who once slept across the room from you. They are doing well enough, and want to know whether you are.', [
    ['Answer at length', 'It takes an evening and you are glad of it.', [rel('wen', 6), res('sanity', 5)]],
    ['Send a line', '"Well. Busy. You?" It is something.', [rel('wen', 2)]],
    ['Let it lie', 'It stays on the table for a long time.', [rel('wen', -4)]],
  ], 'npc'),

  scene('oss_first_night', 'The First Night', 'Your roommate is pouring a line of salt along the windowsill. "For draughts," says Wen. There is no draught. "Do you want some for your side?"', [
    ['Accept, gravely', 'Wen pours your line with great care and gives you the rest in a twist of paper.', [rel('wen', 6), keep('salt_twist')]],
    ['Ask what it is really for', '"My gran said the newly dead count the grains and forget what they came for." A pause. "She may have made that up."', [rel('wen', 4), research(2)]],
    ['Say you would rather sleep', '"Fine," says Wen, and salts your side anyway, when you are pretending not to look.'],
  ], 'npc'),
  scene('oss_porridge', 'Porridge', 'Breakfast is grey. Maudlin Pree has finished hers and is looking at yours with real courage in not asking.', [
    ['Push the bowl across', '"Are you sure? Are you sure?" It is gone before the second time.', [rel('maud', 7), res('stamina', -4)]],
    ['Split it', 'She cuts it with her spoon, exactly, and lets you choose.', [rel('maud', 4)]],
    ['Eat it yourself', 'It is every bit as good as it looks.', [res('stamina', 4)]],
  ], 'npc'),
  scene('oss_skull_tutor', 'The Skull That Corrects', 'The reading-room skull has opinions about your handwriting and, today, your third declension. It has been doing this for a hundred and ten years.', [
    ['Thank it and do it again', 'It is so surprised that it dictates you a short note of its own.', [research(5), keep('skull_note')]],
    ['Argue the point', 'You lose, at length, but you will not get that ending wrong again.', [prep(1), res('sanity', -3)]],
    ['Turn it to face the wall', 'It continues to the wall. Other students look grateful.', [meter('reputation', 1, 'underworld')]],
  ], 'class'),
  scene('oss_first_marks', 'The First Marks', 'The first marks are pinned by the refectory door. Ilse Varrow reads hers, then reads yours, then looks for you.', [
    ['"Want to go through them together?"', 'She considers it as a trap, finds no trap, and pulls out a chair.', [rel('ilse', 6), prep(1)]],
    ['"Better luck to you next time."', 'Her eyes light up. You have made her term.', [edge('ilse', 25), rel('ilse', -3)]],
    ['Pretend you have not seen her', 'She watches you go, and writes something in a small book.', [edge('ilse', 8)]],
  ], 'npc'),
  scene('oss_borrowed_pen', 'A Loan', 'Corin Ashdown wants your pen. He has a charming account of where his went.', [
    ['Lend it', 'It comes back as a much better pen, engraved with a stranger’s initials.', [rel('corin', 5), keep('pen')]],
    ['Lend it for a price', '"A businessman!" He pays in gossip about which examiner sleeps.', [rel('corin', 2), prep(1)]],
    ['No', 'He is not offended. He is already asking someone else.'],
  ], 'npc'),
  scene('oss_dell_doubts', 'Ferry Folk', 'Dell is sitting on the stairs with the first chapter. He has been on it for nine days. "Is it meant to make sense the first time?"', [
    ['"No. Read it to me and we will argue."', 'He reads aloud like a man calling depths. By the end of the page he is asking better questions than you.', [rel('dell', 7), prep(1)]],
    ['Show him your notes', 'He copies them with his tongue out. It helps, a little.', [rel('dell', 4)]],
    ['"You will get used to it."', 'He nods, and does not look as though he believes you.'],
  ], 'npc'),
  scene('oss_unnamed_box', 'Box One Hundred and Nine', 'Shelving in the lower gallery, you find a box of remains with no label at all. It is not on any list.', [
    ['Report it properly', 'A registrar sighs, thanks you, and writes your name in the margin of a very old book.', [meter('reputation', 2, 'underworld'), research(3)]],
    ['Sit with it a while first', 'Nothing speaks. You tell it what day it is, and then report it.', [faith(6)]],
    ['Ask it who it is', 'A small dry voice: "Agnes. Who took my label?" She is very cross, and very grateful.', [meter('piety', 3, 'morrowen'), research(6)], craft('question_the_dead'), 'Question the Dead'],
    ['Put it back', 'Somebody else’s job, you tell yourself, on the way up the stairs.'],
  ], 'mystery'),
  scene('oss_catalogue_error', 'An Error in the Catalogue', 'Tobar Quill has found a burial dated two years before the death. He is vibrating. "Come and look. Tell me I am wrong. You cannot."', [
    ['Check it with him, properly', 'He is right, and then you find the clerk’s second mistake, and he looks at you as at a colleague.', [rel('tobar', 7), research(5)]],
    ['Suggest the dead may have been early', 'He is silent for a long while. "That is not funny." It is a little funny.', [rel('tobar', -2)]],
    ['Tell him to take it to a master', 'He does, at length. The master will not meet your eye for a week.', [rel('tobar', 2)]],
  ], 'npc'),

  // ---------------------------------------------------------------- the middle years
  scene('oss_sefa_wage', 'Boots', 'Sefa is stitching a boot by lamplight. The stipend went home again. She says the boot is fine.', [
    ['Put her name forward for the copying work you heard of', 'She takes it, and does not thank you until a week later, stiffly, with a bun.', [rel('sefa', 7)]],
    ['Offer her coin', '"No." The needle goes in hard. "I did not ask."', [rel('sefa', -4)]],
    ['Sit and mend something of your own', 'You are very bad at it. She cannot bear to watch, and takes it off you, and talks while she works.', [rel('sefa', 4)]],
  ], 'npc'),
  scene('oss_wen_names', 'The Names', 'Wen keeps a list: every name she has heard sung in the temple. She wants to know whether it is foolish.', [
    ['"Read me some."', 'She reads for an hour. Somewhere in it you stop being tired.', [rel('wen', 7), faith(5), keep('wen_list')]],
    ['Help her check the spellings in the registers', 'Half are wrong. You fix them together and she is happier than if they had all been right.', [rel('wen', 5), research(4)]],
    ['"A little, yes."', 'She closes the book. "Well. Somebody has to be foolish about it."', [rel('wen', -5)]],
  ], 'npc'),
  scene('oss_ilse_challenge', 'A Challenge', '"Same papers this year," says Ilse. "I shall want to see your marks, and you will want to see mine." The refectory has gone quiet to listen.', [
    ['"You are on."', 'You shake on it. Both of you go straight to the library.', [edge('ilse', 30), prep(2)]],
    ['"I will study with you. I will not race you."', 'She stares. "Why would anybody do that?" And then, later, at your door: "Tuesdays?"', [rel('ilse', 7)]],
    ['Refuse', '"Afraid," she tells the room, not quite pleased about it.', [rel('ilse', -3)]],
  ], 'npc'),
  scene('oss_maud_rite', 'Standing Up', 'Maudlin is to assist at a washing tomorrow. She has fainted at the last three. "Would you stand behind me?"', [
    ['Stand behind her', 'Halfway through she sways, finds your shoulder, and does not fall. She cries afterwards, from pride.', [rel('maud', 8), faith(4)]],
    ['Practise with her tonight', 'You play the departed. You are told you are too lively. By midnight she is steady.', [rel('maud', 6), res('stamina', -6)]],
    ['"You will be all right."', 'She faints. She is all right afterwards, as it happens.'],
  ], 'npc'),
  scene('oss_dell_failing', 'The Ferry Home', 'Dell has packed. "Better to go than be sent." The last boat up is in an hour.', [
    { text: 'Talk him into one more term', dc: 13, using: CHA, win: ['He unpacks one sock, then the other. "One term."', [rel('dell', 10), tie('dell', 'wen', 6)]], lose: ['He listens politely and ties the bag. Then misses the boat, somehow, and stays.', [rel('dell', 2)]] },
    ['Fetch the others', 'Wen brings bread, Sefa brings a list of what he is good at. It is longer than he expected.', [rel('dell', 6), tie('dell', 'sefa', 10), tie('dell', 'wen', 8)]],
    ['Tell him it is his choice', 'He thinks about that for a long time on the stairs. In the morning he is at breakfast.', [rel('dell', 3)]],
  ], 'npc'),
  scene('oss_quarrel', 'Ink', 'Tobar and Ilse have stopped speaking, over ink spilt on a borrowed charter. Each would like you to agree that it was the other.', [
    ['Ask what was actually on the desk', 'It was the cat. There is no cat. There is now, apparently, a cat.', [rel('tobar', 3), rel('ilse', 3), tie('tobar', 'ilse', 10)]],
    ['Side with Tobar', 'He is gratified and footnotes it.', [rel('tobar', 6), rel('ilse', -6), tie('tobar', 'ilse', -8)]],
    ['Side with Ilse', 'She is gratified and pretends not to be.', [rel('ilse', 6), rel('tobar', -6), tie('tobar', 'ilse', -8)]],
    ['Stay out of it', 'It goes on for eleven days.', [tie('tobar', 'ilse', -4)]],
  ], 'social'),
  scene('oss_founder_stirs', 'A Tapping', 'Past midnight there is a slow tapping from the founder’s ossuary. The porter is asleep.', [
    { text: 'Go and listen', dc: 14, using: WILL, win: ['Three taps, a rest, three taps: a line of an old hymn. He is keeping himself company.', [faith(6), research(4)]], lose: ['It stops the moment you arrive, and you cannot shake the feeling of being politely waited out.', [strain(6)]] },
    ['Tap back', 'A long pause. Then, very clearly, a corrected rhythm.', [meter('prestige', 1)], craft('the_long_note'), 'The Long Note'],
    ['Wake the porter', 'He says it is the pipes. There are no pipes.'],
    ['Pull the blanket up', 'You sleep, eventually.'],
  ], 'mystery'),
  scene('oss_orvane_tea', 'The Headmaster’s Study', 'Magister Orvane pours tea he cannot drink. "I am told you have views. I have not heard a new one since spring. Go on."', [
    { text: 'Give him a view of your own', dc: 15, using: INT, win: ['He is quiet. "Wrong," he says at last, "but new." He writes it down.', [meter('prestige', 3), research(6)]], lose: ['He dates your view to the second vacancy and names its author.', [res('sanity', -4), research(3)]] },
    ['Ask him his', 'He talks until the candle dies. You learn what he is still unsure of, which is not much, and matters.', [research(5)]],
    ['Drink your tea', '"Restful," he says, and seems to mean it.', [res('sanity', 5)]],
  ], 'npc'),
  scene('oss_path_vigil', 'A Vigil Alone', 'Sister Ashveil is called away. "You will manage," she says, and leaves you with the newly dead and a list.', [
    { text: 'Keep the vigil to the end', dc: 13, using: WILL, win: ['At the end of the night the temple is quiet in the right way.', [faith(8), meter('piety', 4, 'morrowen')]], lose: ['You lose your place twice and begin again twice. Nobody who is listening minds.', [faith(4), strain(5)]] },
    ['Keep it as you were taught', 'No verse is missed. When the Sister returns she sits down at the back and does not interrupt.', [meter('piety', 6, 'morrowen'), meter('prestige', 1)], craft('holding_the_vigil'), 'Holding the Vigil'],
    ['Send for Wen', 'Two voices, one of them flat. It does.', [rel('wen', 5), faith(3)]],
  ], 'class'),
  scene('oss_path_forged', 'A Good Forgery', 'A will has come to the stacks to be certified. It leaves a shop to a nephew. Something about it is too tidy.', [
    { text: 'Go through it line by line', dc: 14, using: INT, win: ['The ink is a year younger than the testator. The nephew is not pleased; the niece is.', [research(8), meter('reputation', 2, 'underworld')]], lose: ['You certify it. Tobar, passing, coughs, and you take it back just in time.', [research(3), strain(4)]] },
    ['Read the hand', 'The signature is right and the hurry is wrong. Nobody signs their own will in a hurry at that length.', [research(10), meter('prestige', 2)], craft('reading_a_hand'), 'Reading a Hand'],
    ['Pass it to a master', 'Correct procedure. You never hear what it was.'],
  ], 'class'),
  scene('oss_path_sparrow', 'The Sparrow', 'The sparrow you practise on has begun following you between lessons. It is not supposed to want anything.', [
    ['Let it go, properly', 'You unmake the working as gently as you made it. It settles like a held breath let out.', [res('sanity', 4), teach('necromancy', 'magic', 6)]],
    ['Keep it a while and take notes', 'Your notes are excellent. The sparrow looks at you as you write them.', [teach('necromancy', 'magic', 10), res('corruption', 2)]],
    ['Show Ilse', 'She forgets to be competitive for almost a quarter of an hour.', [rel('ilse', 5), teach('necromancy', 'magic', 4)]],
  ], 'class'),

  // ---------------------------------------------------------------- the last years
  scene('oss_corin_truth', 'What Corin Wants', 'Corin is sober and writing. He covers the page. "If you laugh I shall have to drop out, and then where will you get your pens?"', [
    ['Read it without laughing', 'It is a history of his own family, and it is good. He watches your face the whole way.', [rel('corin', 10)]],
    ['Tell him to finish it', '"Nobody has ever said that bit." He goes quiet, and keeps writing.', [rel('corin', 7)]],
    ['Laugh, kindly', 'He laughs too, after a moment, and puts it away for a long while.', [rel('corin', -6)]],
  ], 'npc'),
  scene('oss_sefa_help', 'Asking', 'Sefa stands at your door holding an examination paper marked very low. She has plainly rehearsed this. "I need a hand."', [
    ['Give it, and say nothing about it after', 'You work three nights. She passes, and never mentions it, and saves you the warm seat ever since.', [rel('sefa', 10), prep(-1), tie('sefa', 'tobar', 4)]],
    ['Send her to Tobar, who is better at this', 'It is a strange pairing. It works.', [rel('sefa', 3), tie('sefa', 'tobar', 15)]],
    ['Say you have your own to do', '"Of course," she says, and means it, and does not ask again.', [rel('sefa', -8), prep(1)]],
  ], 'npc'),
  scene('oss_tobar_dates', 'The Date of His Death', 'Tobar has found his own entry in the catalogue. The date is wrong by a day. "That day I was alive," he says. "I had it. I have been told I did not."', [
    ['Ask what he did with it', 'He tells you: bread, rain, an argument with his sister. You write it down. He reads it twice.', [rel('tobar', 10)]],
    ['Help him file the correction', 'It takes a month and three signatures. He frames the slip.', [rel('tobar', 8), research(6)]],
    ['Say it is only a day', 'He looks at you for a long time. "Yes," he says. "Only one."', [rel('tobar', -7)]],
  ], 'npc'),
  scene('oss_wen_bad_night', 'A Bad Night', 'Wen has had word from home: her gran has died, the one with the salt. She is very calm and keeps folding the same shirt.', [
    ['Pour the salt along the sill for her', 'She watches you do it wrong, corrects you, and then cannot stop crying, which was wanted.', [rel('wen', 12), faith(4)]],
    ['Sit with her and say nothing', 'Hours. At last she says, "She did make it up," and laughs.', [rel('wen', 12)], craft('sitting_with'), 'Sitting With'],
    ['Go for Sister Ashveil', 'The Sister sings the old woman her name. Wen holds your sleeve throughout.', [rel('wen', 7), meter('piety', 2, 'morrowen')]],
    ['Leave her to sleep', 'She does not sleep.', [rel('wen', -6)]],
  ], 'npc'),
  scene('oss_ilse_stacks', 'The Closed Stacks', 'Ilse has a key she should not have. "The founder’s own notes. One hour. Are you coming or are you going to tell on me?"', [
    { text: 'Go, and keep watch', dc: 14, using: WILL, win: ['An hour with his handwriting. On the stairs she says, "I would not have asked anyone else."', [rel('ilse', 10), research(10)]], lose: ['A master finds you both. She says it was her key and her idea, and means to take it alone. You do not let her.', [rel('ilse', 8), meter('prestige', -2), strain(6)]] },
    ['Walk in as if you belong there', 'Nobody hears either of you, going or coming.', [rel('ilse', 8), research(10)], craft('quiet_step'), 'The Quiet Step'],
    ['Talk her out of it', '"You are very dull," she says, and hands you the key to return.', [rel('ilse', 2), meter('reputation', 2, 'underworld')]],
    ['Tell a master', 'The key is taken. She does not ask how they knew. She knows.', [rel('ilse', -20), meter('prestige', 1)]],
  ], 'npc'),
  scene('oss_last_supper', 'The Year’s Table', 'The last term. Somebody has found real butter. Your year sits at one table for the first time since the first week.', [
    ['Propose a toast to the ones who nearly left', 'Dell goes scarlet. Everyone drinks.', [rel('dell', 4), rel('wen', 3), rel('sefa', 3), keep('year_drawing')]],
    ['Ask everyone where they will be in ten years', 'The answers are wildly unlikely, except Sefa’s, which has a budget.', [rel('tobar', 3), rel('corin', 3), rel('ilse', 3), keep('year_drawing')]],
    ['Listen', 'You find you are trying to remember exactly how it sounds.', [res('sanity', 8), keep('year_drawing')]],
  ], 'social'),

  // ---------------------------------------------------------------- what you chose to do with your time
  scene('oss_club_debate', 'Candle and Skull', 'The motion: "The dead should have a vote." Corin has drawn the opposing side and has prepared nothing.', [
    { text: 'Speak for the motion', dc: 13, using: CHA, win: ['The chair’s jaw clacks twice, which is applause.', [meter('prestige', 2), rel('corin', 3), keep('candle_stub')]], lose: ['A member dead two centuries corrects your premise. From memory. He was there.', [research(3)]] },
    ['Share your speech with Corin', 'He delivers your argument against you better than you delivered it.', [rel('corin', 7)]],
    ['Watch from the back', 'You learn how arguments are lost.', [research(3)]],
  ], 'social'),
  scene('oss_club_chair', 'The Chair’s Candle', 'The skull that chairs Candle and Skull is retiring from the chair, not from being a skull. Someone must tend the candle.', [
    ['Stand for it', 'You are elected by a show of hands, some of them detached.', [meter('prestige', 3), meter('reputation', 2, 'underworld'), keep('candle_stub')]],
    ['Put Dell forward', 'He is terrified, and in a month he is good at it.', [rel('dell', 8), tie('dell', 'corin', 6)]],
    ['Leave it to someone who wants it', 'Ilse wants it.', [rel('ilse', 3)]],
  ], 'social'),
  scene('oss_choir_first', 'The Quiet Choir', 'The choir sings very softly, for listeners who startle. Maudlin is beside you, holding the hymn book upside down.', [
    ['Turn her book round', 'She is mortified, then grateful, then in tune.', [rel('maud', 5), faith(4)]],
    ['Sing out', 'Something under the floor sits up. The precentor gives you a look.', [meter('piety', 1, 'morrowen'), faith(2)]],
    ['Sing as softly as the rest', 'It is harder than singing loud. By the last verse you have it.', [faith(6), keep('choir_ribbon')]],
  ], 'social'),
  scene('oss_choir_solo', 'The Solo', 'The precentor wants one voice for the closing verse, for a child who came in this morning.', [
    { text: 'Take it', dc: 13, using: WILL, win: ['You do not look at the small box until you have finished.', [faith(8), meter('piety', 4, 'morrowen'), keep('choir_ribbon')]], lose: ['Your voice cracks on the name. The choir comes in under you and carries it.', [faith(4), res('sanity', -4)]] },
    ['Sing it on one breath', 'Nobody moves for a long time after.', [faith(10), meter('prestige', 2)], craft('the_long_note'), 'The Long Note'],
    ['Ask Maudlin to sing it', 'She does not faint.', [rel('maud', 10)]],
  ], 'social'),
  scene('oss_lib_margin', 'In the Margin', 'A pencil note in an old text: "This is wrong, and they know it." No name. The page is about the founder.', [
    ['Follow it up', 'Four days and three shelves later you know who wrote it, and why they stopped writing.', [research(8), res('stamina', -5)]],
    ['Add your own note beneath', 'Someone will find it in eighty years.', [research(3)]],
    ['Stick to the set reading', 'Sensible. The examination is on the set reading.', [prep(2)]],
  ], 'mystery'),
  scene('oss_mentor_hard', 'Again', 'Your master has you do the same small working for the ninth time. "You have it," they say. "Now have it when you are tired."', [
    ['Do it a tenth time', 'On the thirteenth it comes without thought.', [prep(2), res('stamina', -8)]],
    ['Ask why it matters', 'They tell you about the night it mattered to them. They do not tell many people.', [research(5)]],
    ['Say you have had enough', '"Good. That is also a thing to know." They let you go.', [res('sanity', 4)]],
  ], 'class'),
  scene('oss_friends_roof', 'The Roof', 'Sefa knows a way onto the roof. From there you can see the shafts to the upper world, and one of them has a star in it.', [
    ['Stay until the star moves off', 'Nobody says anything worth repeating.', [rel('sefa', 6), rel('wen', 3), res('sanity', 6), keep('roof_stone')]],
    ['Bring Maudlin and bread', 'A much better night, and much less bread.', [rel('maud', 5), rel('sefa', 3), tie('sefa', 'maud', 8)]],
    ['Go down early and sleep', 'You are fresh in the morning, and hear about it for a week.', [res('stamina', 8)]],
  ], 'social'),
  scene('oss_project_find', 'Your Own Question', 'The thing you have been chasing on your own has turned up something real: a burial custom nobody has described.', [
    ['Write it up for the masters', 'It is shelved. Under your name. For good.', [research(10), meter('prestige', 3)]],
    ['Show Tobar first', 'He finds two errors before you finish your sentence, and then asks to help.', [research(8), rel('tobar', 6)]],
    ['Keep it until it is better', 'It gets better.', [research(12)]],
  ], 'mystery'),
  scene('oss_work_washing', 'Washing', 'The paid work is washing the dead before burial. Today’s is a man with a tradesman’s hands and nobody waiting.', [
    ['Do it as if someone were', 'You are slower than you are paid for. The overseer says nothing and pays you the same.', [faith(5), meter('morality', 2)]],
    ['Be quick and thorough', 'Two before supper.', [gold(20)]],
    ['Learn what you can from his hands', 'A cooper. Left-handed. Broke that finger young. Someone should know, and now you do.', [research(6)], craft('reading_the_bones'), 'Reading the Bones'],
  ], 'social'),
  scene('oss_rest_ash', 'Low Ash', 'Nothing to do and nowhere to be. The canal is grey and slow, and a shade on the far bank is fishing without a line.', [
    ['Wave', 'After a long moment it waves back.', [res('sanity', 8)]],
    ['Write a letter home', 'You tell them about the porridge. The answer comes before the end of term.', [res('sanity', 5), keep('home_letter')]],
    ['Sleep on the bank', 'You wake with ash in your hair and no complaints.', [res('health', 8), res('stamina', 10)]],
  ], 'social'),

  // ---------------------------------------------------------------- breaks and home
  scene('oss_break_empty', 'The Empty Hall', 'With the year gone home, the refectory echoes. The porter sets two places and looks hopeful.', [
    ['Eat with the porter', 'He has been here fifty years and knows where everything is, including some things nobody should.', [research(5), res('sanity', 4)]],
    ['Take your bowl to the stacks', 'Forbidden, and lovely.', [prep(1)]],
    ['Walk the city instead', 'Duskhallow is bigger than the way to your lessons.', [meter('reputation', 2, 'underworld')]],
  ], 'social'),
  scene('oss_break_stayers', 'Those Who Stay', 'Maudlin has nowhere to go that has a spare bed. She is pretending this was a decision.', [
    ['Make a festival of it', 'You invent a feast day. It will be observed, you agree, every year.', [rel('maud', 9)]],
    ['Ask her about her family', 'Eight of them, two rooms. She says it lightly, and then less lightly.', [rel('maud', 6)]],
    ['Give her the room to herself', 'She thanks you, and means it less than you hoped.', [rel('maud', 1)]],
  ], 'npc'),
  scene('oss_break_orvane', 'Cataloguing', 'Orvane, who does not take breaks, wants a pair of hands. "Living ones are so warm. Do not drip on anything."', [
    ['Help him for a week', 'He talks the whole while, to you or to the skulls; it hardly matters which.', [research(10), meter('prestige', 2), res('stamina', -8)]],
    ['Ask to be paid', '"How very alive," he says, and pays.', [gold(40)]],
    ['Excuse yourself', 'He is not offended. He has all the time there is.'],
  ], 'npc'),
  scene('oss_break_letter', 'A Letter From Wen', 'Wen writes from home: four pages, mostly about a neighbour’s goose, and on the last: "Are you all right down there by yourself?"', [
    ['Answer honestly', 'It takes a long time to write, and you feel lighter for posting it.', [rel('wen', 6), res('sanity', 6)]],
    ['Answer about geese', 'She will take this as encouragement.', [rel('wen', 3)]],
    ['Mean to answer', 'The letter stays on the sill.', [rel('wen', -3)]],
  ], 'npc'),
  scene('oss_home_table', 'At Home', 'At supper they ask what you do down there all day. Everyone is waiting with their spoons up.', [
    ['Tell them everything', 'Somewhere around the washing of the dead the spoons go down. Your guardian asks a good question.', [res('sanity', 8)]],
    ['Tell them about the porridge', 'This is understood at once.', [res('sanity', 6), keep('home_letter')]],
    ['Ask what you have missed', 'A wall, a calf, a wedding. You had not known you wanted to hear it.', [res('health', 6), res('sanity', 6)]],
  ], 'social'),
  scene('oss_home_old_friend', 'Old Faces', 'Someone you grew up with looks at your grey collar and hesitates, as if you might have become strange.', [
    ['Be exactly as you were', 'Within the hour you are both in the river mud.', [res('sanity', 10)]],
    ['Show them something you have learned', 'A small and harmless thing. Their eyes go round; they want it again.', [meter('reputation', 1, 'underworld'), res('sanity', 4)]],
    ['Admit that you have changed', '"So have I," they say, and tell you how, and you listen.', [res('sanity', 6)]],
  ], 'social'),
  scene('oss_home_changed', 'The Old Bed', 'Your bed is shorter than it was. Someone in the lane has died, and the family has heard what you study. They are at the door.', [
    { text: 'Go and help them', dc: 13, using: WILL, win: ['You do what is owed, simply. They will tell this for years.', [faith(8), meter('morality', 3), meter('fame', 2)]], lose: ['You do your best. It is more than they had.', [faith(4), meter('morality', 2), strain(4)]] },
    ['Sit with them', 'No rite, no book. It was what they came for.', [meter('morality', 4), faith(4)], craft('sitting_with'), 'Sitting With'],
    ['Say you are not qualified', 'True. They nod, and go.'],
  ], 'social'),

  // ---------------------------------------------------------------- after
  scene('oss_after_wen', 'Wen Again', 'A letter in a remembered hand, spelling unimproved. Wen keeps the vigil now, and there is a family with no one to sing. "Would you? Like before."', [
    ['Go', 'You stand together and she is still flat.', [rel('wen', 6), meter('piety', 4, 'morrowen'), meter('reputation', 2, 'underworld')]],
    ['Send something for the family', 'She writes that they cried, and that she did too.', [rel('wen', 2), meter('morality', 2)]],
    ['Let it lie', 'Another letter will come, or not.', [rel('wen', -4)]],
  ], 'npc'),
  scene('oss_after_ilse', 'A Rival’s Offer', 'Ilse has a commission too large for one. "I asked three others first," she says, which you both know is untrue.', [
    ['Work it with her', 'You argue the whole way and do the best work either of you has done.', [rel('ilse', 8), meter('prestige', 3), gold(60)]],
    ['Bid against her', 'You meet across a table, delighted to hate it.', [edge('ilse', 20), meter('reputation', 2, 'underworld'), gold(35)]],
    ['Decline', '"Still dull," she says, fondly or not.'],
  ], 'npc'),
  scene('oss_after_tobar', 'A Query', 'Tobar writes, on a numbered slip: a date in your own old notes does not agree with a register. He cannot sleep, being able to.', [
    ['Look it up with him', 'You were right. He is delighted and appalled.', [rel('tobar', 6), research(8)]],
    ['Send him your notes to keep', 'He files them, with a cross-reference to friendship, which is not a heading.', [rel('tobar', 8)]],
    ['Tell him it does not matter', 'You will receive three more slips.', [rel('tobar', -3)]],
  ], 'npc'),
  scene('oss_after_sefa', 'The Masons’ Hall', 'Sefa has a door that shuts, and behind it a dispute about whose great-grandfather carved what. She would value a second reader. She will pay.', [
    ['Read for her', 'A good day’s work and a better supper.', [rel('sefa', 6), gold(30), research(5)]],
    ['Refuse the fee', 'She argues until you take half.', [rel('sefa', 8), gold(15)]],
    ['Send your regrets', 'She understands work.', [rel('sefa', -1)]],
  ], 'npc'),
]),
];
