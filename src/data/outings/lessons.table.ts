/**
 * What the people who stayed can teach (systems/outings/folk.ts). Three lessons each, seasons apart, for a grown hero. The first offers two ways and taking
 * one closes the other for this hero. Practice comes from `practice.ts`'s disciplines; no gold, goods or price changes.
 */
export interface Lesson { title: string; text: string; choices: readonly (readonly [id: string, say: string, reply: string])[] }
export interface Way {
  id: string; say: string; reply: string; practice: 'alchemy' | 'smithing' | 'research' | 'exploration' | 'bond';
  /** the diary line while the next lesson is ready */ lead: string;
  second: Lesson; third: Lesson;
  /** what they say ever after */ after: string;
}
export interface Teaching { key: string; offer: { title: string; text: string; lead: string }; ways: readonly [Way, Way] }

export const LESSONS: readonly Teaching[] = [
  { key: 'nan', offer: { title: 'Two things Nan knows', lead: 'Nan has offered to teach you something', text: '“You keep watching the pot,” says Nan. “I can show you what goes in it, or I can show you how I get paid for it. Not both. I have not got that many patient days.”' },
    ways: [
      { id: 'colour', say: 'The pot', reply: '“Good. Roll your sleeves to the shoulder. Higher.”', practice: 'alchemy', lead: 'Nan has the next vat ready',
        second: { title: 'The mordant', text: '“Same weed, three pots: iron, alum, nothing. Tell me why they come out different before you look.”', choices: [['guess', 'Guess boldly', 'Wrong in an interesting direction. She writes your wrong answer down to try it.'], ['watch', 'Say you do not know yet, and watch', '“Best thing said on this bank all year.”']] },
        third: { title: 'A colour of your own', text: '“Make one I have not. Anything on the bank. I will not help and I will be very near.”', choices: [['careful', 'Go slowly and weigh everything', 'A quiet grey-blue. It is repeatable, which she says is the whole of the art.'], ['wild', 'Throw in what looks right', 'A startling gold that will never happen again. She pins a scrap of it over her door.']] },
        after: '“There is a strip of your colour on the line,” says Nan. “People ask for it. I tell them it is difficult.”' },
      { id: 'trade', say: 'Getting paid', reply: '“Wise. Nobody taught me this and it cost me two winters.”', practice: 'research', lead: 'Nan is taking cloth to be priced',
        second: { title: 'What it cost', text: '“This bolt: weed, wood, days, fingers. Make it a number that does not insult either of us.”', choices: [['count', 'Count every stick and hour', 'The number is twice what she has been asking. She sits down.'], ['ask', 'Find out what buyers think it worth', 'Three women and a pedlar disagree usefully.']] },
        third: { title: 'The pedlar', text: 'A pedlar wants twelve bolts on promise of payment. Nan looks at you instead of at him.', choices: [['terms', 'Write terms: half now', 'He grumbles and pays half now. The other half arrives, late, which is the miracle.'], ['refuse', 'Advise selling one and seeing', 'One goes, is paid for, and he is back for the rest with coin.']] },
        after: '“I have a ledger,” says Nan, with horror and pride. “I blame you every week.”' },
    ] },
  { key: 'joss', offer: { title: 'Wheel or slate', lead: 'Joss has offered to show you the mill', text: '“Odo taught me by shouting,” says Joss. “I could show you the gearing, or how the slate and the accounts hang together. One. I have a mill to run.”' },
    ways: [
      { id: 'wheel', say: 'The gearing', reply: '“Mind your hair near the pinion. I am serious. Ask Odo why.”', practice: 'smithing', lead: 'Joss has a tooth to replace',
        second: { title: 'A broken tooth', text: 'A wooden tooth has sheared off the great wheel. “Apple wood, and it has to fit the others, not the drawing.”', choices: [['match', 'Copy its neighbours by eye', 'It runs with one small complaint per turn, which wears off.'], ['measure', 'Make a template first', 'Slow, and the next six teeth will take an hour each instead of a day.']] },
        third: { title: 'Setting the stones', text: '“Last thing. Set the gap by ear. Too close and you burn it, too far and you bruise it.”', choices: [['listen', 'Shut your eyes and listen', 'You find it. He checks, says nothing and does not change it.'], ['flour', 'Rub the meal between your fingers', 'Warm and fine. “That is the other way,” he admits. “Odo’s way.”']] },
        after: '“The wheel has not lost a tooth since,” says Joss, and touches wood, of which there is plenty.' },
      { id: 'slate', say: 'The slate', reply: '“Good. It is the harder one. The wheel never cries at you.”', practice: 'research', lead: 'Joss is puzzling over the accounts',
        second: { title: 'Nineteen sacks', text: '“Nineteen sacks in, seventeen accounted. Somebody is wrong and I would like it not to be me.”', choices: [['trace', 'Follow each sack through the week', 'One went to the inn unwritten and one is behind the door. Nobody is a thief.'], ['tally', 'Start a tally stick by the scales', 'Nothing is found this week. Nothing goes missing again.']] },
        third: { title: 'The bad year page', text: '“If the harvest fails, who can the mill carry, and how long? I want it worked out before I need it.”', choices: [['names', 'Work it out household by household', 'A long evening. The page is folded small and kept out of sight.'], ['stock', 'Work it out in sacks, without names', 'Forty-one days for everyone. He reads the number several times.']] },
        after: '“I sleep on the accounts now,” says Joss. “Not literally. Once literally.”' },
    ] },
  { key: 'aldous', offer: { title: 'What Aldous is good at', lead: 'Aldous has offered to teach you what he knows', text: '“I know two things well,” says Aldous. “How to make a remedy that is what it says, and how to make a frightened person drink it. Choose one. I will not teach a person both; I know what that makes.”' },
    ways: [
      { id: 'remedy', say: 'The remedy', reply: '“Then we begin with washing the jar, which I skipped for nine years.”', practice: 'alchemy', lead: 'Aldous is ready to brew',
        second: { title: 'Willow bark', text: '“Too weak does nothing and too strong does the stomach. The mouth knows. Measure anyway.”', choices: [['measure', 'Measure every pinch', 'Dull, exact, and the same twice running.'], ['taste', 'Measure, then taste', 'Your tongue goes numb at the edge. “There,” he says. “Remember where.”']] },
        third: { title: 'Saying what it will not do', text: '“Now write the label. All of it, including what it cannot cure.”', choices: [['plain', 'Write it plainly', 'Short and gloomy. Wren reads it and puts it on her own shelf.'], ['kind', 'Write it truly and kindly', '“May ease. Will not mend. Send for someone if it worsens.” He copies it out twice.']] },
        after: '“Your label is the one I use,” says Aldous. “Sales are down. Complaints are gone.”' },
      { id: 'bedside', say: 'The frightened person', reply: '“Sit lower than they do,” says Aldous. “That is the first lesson, and most of the rest.”', practice: 'bond', lead: 'Aldous has a call to make and wants you',
        second: { title: 'The old man who will not', text: 'An old man has turned his face to the wall and his cup to the floor.', choices: [['wait', 'Say nothing and wait him out', 'A quarter of an hour. Then, to the wall: “Is it bitter?” It is. He drinks it.'], ['goats', 'Ask about something he cares for', 'Goats. Twenty minutes of goats, and the cup is empty without either of you mentioning it.']] },
        third: { title: 'Bad news', text: '“This one will not get better,” says Aldous at the door. “One of us tells them. It is good for you and I hate it. You?”', choices: [['tell', 'Tell them, and stay', 'You stay long after there is anything to say.'], ['together', 'Tell them together', 'He starts and cannot finish. You finish. He thanks you in the lane.']] },
        after: '“They ask for you on the hard ones,” says Aldous. “I have stopped being offended.”' },
    ] },
  { key: 'hazel', offer: { title: 'Rolls or roads', lead: 'Hazel has offered you something from the town books', text: '“I have found two things in the chest,” says Hazel. “Old rolls nobody can read, and old surveys nobody has walked. I can only smuggle out one.”' },
    ways: [
      { id: 'rolls', say: 'The old rolls', reply: '“Wash your hands. No, again.”', practice: 'research', lead: 'Hazel has another leaf laid out',
        second: { title: 'A hand from before', text: '“The s looks like an f, and the man could not spell. Read me line four.”', choices: [['sound', 'Read it aloud by sound', '“Item, one bell, borrowed.” Borrowed from whom is the next week’s work.'], ['compare', 'Match the letters against other lines', 'Slower. By dusk you can read him as if he were shouting.']] },
        third: { title: 'A missing year', text: '“One year is cut out. Somebody did not want it read. We can work round it.”', choices: [['around', 'Rebuild it from the debts either side', 'A flood, by the look of who bought timber. Hazel writes it in pencil.'], ['leave', 'Mark the gap and leave it honest', '“A year is missing,” she writes, and underlines it once.']] },
        after: '“I cite you,” says Hazel. “In the margin. Very small.”' },
      { id: 'roads', say: 'The old surveys', reply: '“Good boots,” says Hazel, looking at yours doubtfully.', practice: 'exploration', lead: 'Hazel has a survey line to walk',
        second: { title: 'The lost lane', text: '“It says a lane ran from the well to the water. There is a hedge there now.”', choices: [['pace', 'Pace it out from the well', 'Forty paces in, under the hedge, cobbles.'], ['lie', 'Look at how the ground lies', 'Water still runs along it after rain. There is your lane.']] },
        third: { title: 'The boundary stone', text: '“The last line ends at a stone nobody has seen in living memory. Which is only hers and my father’s.”', choices: [['probe', 'Probe the meadow with a rod', 'A dull knock an arm deep. You leave it there and she marks the map.'], ['ask', 'Ask the oldest people first', 'Three stories, two wrong. The third takes you straight to it.']] },
        after: '“My map has your walking in it,” says Hazel. “The crooked part is yours.”' },
    ] },
];
