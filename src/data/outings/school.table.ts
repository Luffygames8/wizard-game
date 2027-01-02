/**
 * The one who stays behind (systems/outings/school.ts): in the late afternoon one child is still in the schoolroom with something on their mind.
 * A grown hero can answer out of what they know. After three afternoons the child's path is set by what they were mostly shown, and years later they
 * come back grown. Nothing is graded, and a child not yet helped is there again another season.
 */
export const LESSONS_IN = ['wonder', 'strength', 'creatures', 'hands', 'listen'] as const;
export type Lesson = (typeof LESSONS_IN)[number];

export interface Child { key: string; name: string; asks: readonly [string, string, string] }
export const CHILDREN: readonly Child[] = [
  { key: 'tam', name: 'Tam Reed', asks: [
    'A boy of nine is kicking the leg of a desk. “I’m bad at all of it,” he says. “Everybody else is good at one thing.”',
    'Tam has brought a drawing of a bridge that could not possibly stand, and he knows it. “How would you make it stand?”',
    '“There’s a fight behind the mill after school,” says Tam. “Two of them. They’re my friends. I don’t know which way to go.”'] },
  { key: 'nan', name: 'Nan Sedge', asks: [
    'A small girl with ink to the elbows asks, not looking up, whether the dark is the same dark in every room.',
    '“Mother says stop asking.” Nan has a list. There are thirty-one questions on it. She offers you the top one, which is about rain.',
    'Nan has worked something out and is frightened that it is right. “If I’m right, the teacher is wrong. What do I do?”'] },
  { key: 'jory', name: 'Jory Pike', asks: [
    'A big quiet boy is holding a finch that flew into the window. “It’s just stopped,” he says. “I didn’t do anything.”',
    'Jory has been bitten by the miller’s dog for the third time and still wants to be its friend. He asks whether that is stupid.',
    '“Father says a lad my size should be hauling sacks, not sitting here.” Jory looks at the sacks and then at you.'] },
  { key: 'bryony', name: 'Bryony Cole', asks: [
    'She has taken the school clock apart. It is in forty pieces in her apron. The teacher is due back.',
    '“I made my brother a boat and he sank it and laughed.” Bryony says she will never make anything for anyone again.',
    'Bryony wants to go where things are made properly, and that is six days’ walk. “Would you go? If you were me?”'] },
  { key: 'piet', name: 'Piet Marlow', asks: [
    'A thin boy flinches when the door bangs. “I’m not scared,” he says, before you have said anything.',
    'Piet wants to learn to hit. Not anybody in particular, he says, and then names him.',
    '“I did it,” says Piet. “I walked past him and didn’t look down. My legs were shaking all the way. Does that count?”'] },
  { key: 'wynne', name: 'Wynne Harrow', asks: [
    '“If you sing at a candle, it leans,” says a girl who has clearly been told it does not.',
    'Wynne has been copying old songs off the gravestones and cannot read the middle of one. She thinks it matters.',
    'Wynne has been asked to sing at a wedding. “What if it does the leaning thing in front of everybody?”'] },
];

export const LESSON_SAY: Record<Lesson, { say: string; reply: string }> = {
  wonder: { say: 'Show them a little of the working', reply: 'You turn your hand over and something small and bright sits in it. They forget what they were worried about, and then remember, differently.' },
  strength: { say: 'Show them how to stand', reply: 'Feet, then shoulders, then breath. They try it four times and on the fifth they are taller.' },
  creatures: { say: 'Take them out to watch the goats', reply: 'An hour at the fence. The goats teach most of it, and you point.' },
  hands: { say: 'Put something in their hands to make', reply: 'Their first is bad, their second is not, and they do not notice you leave.' },
  listen: { say: 'Sit down and hear the whole of it', reply: 'It takes a long while to get to the real thing. You wait until they have said it.' },
};

/** what each grown child does with what they were shown, and what they bring back */
export const GROWN: Record<Lesson, { text: string; gift: 'potion' | 'silverleaf' | 'gold' | 'pearl' | 'practice' }> = {
  wonder: { text: 'studies the workings in the capital now, and says the first one they ever saw was in your palm.', gift: 'potion' },
  strength: { text: 'keeps the night watch two towns over. Nobody has had to fight them yet. They say it is the way they stand.', gift: 'gold' },
  creatures: { text: 'doctors beasts from here to the coast and is paid, as often as not, in cheese.', gift: 'silverleaf' },
  hands: { text: 'has a workshop with their own name over it, and has brought you the first good thing that came out of it.', gift: 'pearl' },
  listen: { text: 'teaches. The children at their school are said to be unusually hard to hurry.', gift: 'practice' },
};
