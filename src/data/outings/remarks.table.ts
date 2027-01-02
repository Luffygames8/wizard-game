/**
 * What the four remember (systems/outings/remarks.ts): one remark, once, about something the hero really did. `when` is a flag (with `is` for one value
 * of it) or a count of them; nothing here is a judgement and nothing changes except a little warmth.
 */
export interface Remark { id: string; by: 'odo' | 'hollis' | 'wren' | 'bramble'; flag: string; is?: string; say: string }

export const REMARKS: readonly Remark[] = [
  { id: 'bridge', by: 'odo', flag: 'outing:work:bridge', say: '“Came over your crossing this morning with two sacks,” says the miller. “Did not think of the old bridge once. Then I did, and was annoyed about it.”' },
  { id: 'school', by: 'wren', flag: 'outing:work:school', say: '“You can hear the schoolroom from my beds now,” says the gardener. “All of them at once. I have decided it is a good noise.”' },
  { id: 'well', by: 'wren', flag: 'outing:work:well', say: '“First tomatoes that did not taste of tin,” says the gardener, and makes you eat one to prove it.' },
  { id: 'hall', by: 'hollis', flag: 'outing:work:hall', say: '“We had an argument indoors,” says the Reeve, with real pride. “Nobody got wet. It went on an hour longer than usual.”' },
  { id: 'wheel_bound', by: 'odo', flag: 'outing:wheel', is: 'bound', say: '“Wheel has not stumbled since you held it,” says the miller. “I still stand under it at midnight now and then. Force of habit.”' },
  { id: 'wheel_freed', by: 'odo', flag: 'outing:wheel', is: 'freed', say: '“Something splashed under the wheel at dusk,” says the miller, not unhappily. “I said good evening. It seemed the thing to do.”' },
  { id: 'org_exposed', by: 'hollis', flag: 'org:millbrook', is: 'exposed', say: '“Two households still will not speak to me,” says the Reeve, “for reading it out. Three more bring me things. I would do it again, which is a nuisance.”' },
  { id: 'org_asked', by: 'wren', flag: 'org:millbrook', is: 'asked', say: '“The little Sedge girl told that clerk no,” says the gardener, “to his face. He wrote down nothing and thanked her. She has been unbearable since.”' },
  { id: 'org_placed', by: 'wren', flag: 'org:millbrook', is: 'placed', say: '“Her mother still sets a bowl,” says the gardener. She does not say whose, or what she thinks, and goes on weeding.' },
  { id: 'org_turned', by: 'odo', flag: 'org:millbrook', is: 'turned', say: '“That clerk wrote my letter to the guild for me,” says the miller. “Best letter I ever sent. Asked nothing about anybody.”' },
  { id: 'nan_wonder', by: 'hollis', flag: 'school:nan', is: 'wonder', say: '“Nan Sedge asked the teacher why light bends,” says the Reeve. “The teacher came to me. I sent the teacher to you, in my head.”' },
  { id: 'tam_hands', by: 'odo', flag: 'school:tam', is: 'hands', say: '“Reed boy mended my scale,” says the miller. “Without being asked. I checked it twice and it is true.”' },
  { id: 'jory_creatures', by: 'bramble', flag: 'school:jory', is: 'creatures', say: '“That big Pike lad,” says the goatherd. “The goats follow him. Thirty years I have fed them and they follow him.”' },
  { id: 'piet_strength', by: 'hollis', flag: 'school:piet', is: 'strength', say: '“The Marlow boy looks people in the face,” says the Reeve. “He did it to me. I was the first to look away.”' },
  { id: 'bryony_hands', by: 'odo', flag: 'school:bryony', is: 'hands', say: '“The Cole girl put the school clock back,” says the miller. “It gains a little. She says that is on purpose.”' },
  { id: 'wynne_listen', by: 'wren', flag: 'school:wynne', is: 'listen', say: '“Wynne Harrow sang at the wedding,” says the gardener. “The candles leaned. Nobody minded. The groom cried.”' },
  { id: 'inn_widower', by: 'bramble', flag: 'outing:heard:inn_widower', say: '“Big fellow at the inn asked me about goats’ cheese,” says the goatherd. “Said someone got him cooking. That you?”' },
  { id: 'inn_minstrel', by: 'hollis', flag: 'outing:heard:inn_minstrel', say: '“There is a song going about with a new last verse,” says the Reeve, and hums it badly at you, watching your face.' },
  { id: 'inn_drover', by: 'odo', flag: 'outing:heard:inn_drover', say: '“Ox is gone out of my ford,” says the miller. “Drover says you had a word. I did not know oxen took them.”' },
  { id: 'eye_ward', by: 'hollis', flag: 'outing:heard:eye_magic_3', say: '“Water came up to the beech in the night,” says the Reeve quietly, “and stopped. Dead level. I have told nobody else.”' },
  { id: 'eye_watch', by: 'odo', flag: 'outing:heard:eye_martial_3', say: '“I cleaned the moss off the other side of that stone,” says the miller. “There were two more names.”' },
  { id: 'eye_physic', by: 'wren', flag: 'outing:heard:eye_alchemy_3', say: '“Nobody has had the winter cough,” says the gardener, and knocks on the table, and then on your head.' },
  { id: 'eye_river', by: 'bramble', flag: 'outing:heard:eye_bond_3', say: '“Found my other notebook,” says the goatherd. “I was nine in that one. Worse spelling, if you can believe it.”' },
  { id: 'eye_notch', by: 'odo', flag: 'outing:heard:eye_smithing_3', say: '“That double notch,” says the miller. “My grandmother called it the honest joint. I had forgotten until I saw you cut one.”' },
];
