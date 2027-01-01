/**
 * Matters that come back (systems/outings/sit.ts): twelve things that happen in Millbrook, three times each, seasons apart. A later time reads what the hero
 * did before. All words are written whole; nothing is filled into a sentence. `if` hides a choice or a telling from a hero it does not fit.
 */
import { LATER } from './sit.later';

export interface Gate {
  /** this townsperson is in Millbrook */
  here?: string;
  /** a settled person (folk.ts) has been here this many seasons */
  settled?: readonly [string, number];
  /** the way taken in that person's lessons */
  lesson?: readonly [string, string];
  /** a custom has been handed on */
  given?: true;
  /** the hero has an apprentice still living */
  apprentice?: true;
  /** the hero is at least this old, in years */
  age?: number;
  child?: true; grown?: true; path?: 'arcane' | 'arms' | 'beast' | 'town';
  season?: readonly string[];
  /** beat id -> any of these earlier picks */
  did?: Record<string, readonly string[]>;
  /** something from the older outings */
  past?: 'henna_halts' | 'otters_kept' | 'otters_cleared' | 'wheel_freed' | 'wheel_bound';
  /** at least this much standing with a townsperson */
  rel?: readonly [string, number];
}
export interface SitChoice { id: string; say: string; reply: string; if?: Gate; gold?: number; leaves?: number; pearl?: true; rel?: Record<string, number>; trace?: string; /** the same ending, told to an apprentice who took over: the deed was the predecessor's (D21) */ before?: string }
export interface Beat { id: string; title: string; lead: string; /** the diary line for a grown hero, where the childhood one would not fit */ grownLead?: string; mark: string; map?: string; when?: Gate; text: string; alt?: readonly (readonly [Gate, string])[]; choices: readonly SitChoice[] }
export interface Thread {
  /** seasons between one part and the next, if longer than usual */
  gap?: number; key: string; teller: string; beats: readonly [Beat, Beat, Beat] }

const O = 'hl_miller_odo', H = 'hl_reeve_hollis', W = 'hl_herbalist_wren', B = 'hl_tamer_bramble';
type Extra = Omit<SitChoice, 'id' | 'say' | 'reply'>;
const c = (id: string, say: string, reply: string, extra: Extra = {}): SitChoice => ({ id, say, reply, ...extra });
const CHILD: Gate = { child: true }, GROWN: Gate = { grown: true };
const ARMS: Gate = { path: 'arms' }, ARCANE: Gate = { path: 'arcane' }, BEAST: Gate = { path: 'beast' }, TOWN: Gate = { path: 'town' };

const FIRST: readonly Thread[] = [
  { key: 'bridge', teller: H, beats: [
    { id: 'bridge1', title: 'A plank gone', lead: 'A cart wheel has gone through the bridge', mark: 'bridge_shallows',
      text: 'A plank has given way under a turnip cart. The carter is unhurt and loud. Reeve Hollis is looking at the other planks as though counting how many of them are also lying to her.',
      choices: [
        c('rope', 'Rope off the bridge and mark the ford', 'People grumble and get wet. Nobody falls in the river, which Hollis notes in the margin as a result.', { rel: { [H]: 4 } }),
        c('patch', 'Nail a board over the hole and let trade go on', 'It holds for a season. Odo gets his flour across and says you are a practical person.', { rel: { [O]: 5, [H]: -2 } }),
        c('levy', 'Ask every cart for a penny toward a new one', 'It is unpopular for a week and then it is simply how things are.', { gold: -2, rel: { [H]: 6 } }),
        c('small', 'Crawl underneath and tell them what is rotten', 'You come out green to the elbows. It is worse than it looks, and Hollis believes you because you are too muddy to be flattering her.', { if: CHILD, rel: { [H]: 6 } }),
      ] },
    { id: 'bridge2', title: 'Timber for the bridge', lead: 'The bridge needs timber, and there is an argument about where from', mark: 'carved_tree',
      text: 'The only tree near enough and big enough is the old beech. Half the town has a name cut in it. A man with a saw is waiting politely to be told.',
      alt: [[{ did: { bridge1: ['patch'] } }, 'Your board has split. This time the whole span has to come out, and the only timber near enough is the old beech with half the town cut into its bark. Odo does not meet anyone\'s eye.'],
        [{ did: { bridge1: ['levy'] } }, 'The penny jar is nearly full: enough for timber from downriver, if nobody minds waiting, or for wages and the old beech now. The beech has half the town cut into it.']],
      choices: [
        c('beech', 'Fell the beech', 'It comes down slowly and shakes the windows. Somebody saves the piece with the oldest names and does not say whose.', { rel: { [H]: 4, [W]: -5 } }),
        c('wait', 'Buy from downriver and ford it until then', 'A long wet wait. The beech goes on standing, not at all grateful.', { gold: -8, rel: { [W]: 5, [O]: -3 } }),
        c('limbs', 'Take only the dead limbs and brace the old timbers', 'It takes most of the season and a great many pegs. It is uglier and it works.', { rel: { [W]: 3, [H]: 3 } }),
        c('names', 'Copy every name onto the new planks first', 'With charcoal and a great deal of squinting. People walk across slowly now, looking for themselves.', { if: CHILD, rel: { [H]: 5, [W]: 4 } }),
        c('read', 'Find the old grant that gives the town the upriver wood', 'It was under a jam recipe. Free timber, and nobody\'s initials in it.', { if: TOWN, rel: { [H]: 8 } }),
      ] },
    { id: 'bridge3', title: 'Opening the bridge', lead: 'The new bridge is finished and nobody can agree what happens next', mark: 'bridge_shallows',
      text: 'New timber, smelling sweet. Hollis holds a ribbon she is clearly embarrassed by. Before she cuts it, someone has to settle what kind of bridge this is.',
      alt: [[{ did: { bridge2: ['beech', 'names'] } }, 'The new planks are pale beech. An old man stands at one end and will not step on them. Hollis holds a ribbon and waits to hear what kind of bridge this is.']],
      choices: [
        c('toll', 'A small toll, kept for repairs', 'It will outlive all of you. That is the point, says Hollis.', { rel: { [H]: 5 }, before: '"The toll box still pays for the nails. That was the doing of the one before you. I only empty it."', trace: '"The toll box has nails money in it for the first time since my mother. Do not tell anyone how much."' }),
        c('free', 'Free to all who cross', 'Odo\'s flour goes out cheaper and the boards begin, quietly, to wear.', { rel: { [O]: 6 }, before: '"Free to cross, as the one before you had it. I still walk it with a hammer."', trace: '"Free bridge. Lovely. I walk it every week with a hammer, also free."' }),
        c('name', 'Name it for someone who never got thanked', 'You say the name. There is a silence, then an old woman has to sit down.', { rel: { [H]: 3, [W]: 3 }, before: '"She crosses it to hear it called by his name. Somebody said that name out loud, before your time."', trace: '"She still crosses it twice to hear it called by his name. Good choosing."' }),
      ] },
  ] },
  { key: 'marget', teller: O, beats: [
    { id: 'marget1', title: 'Odo has a sister', lead: 'A stranger at the mill says half of it is hers', mark: 'mill_wall',
      text: 'She has Odo\'s shoulders and none of his patience. "Marget," she says. "Half of this is mine under Father\'s paper, and I have come to be a nuisance about it." Odo has gone the colour of his flour.',
      choices: [
        c('welcome', 'Carry her bag up to the loft', 'Odo watches you do it and cannot think how to object to a bag.', { rel: { [O]: -2, [H]: 3 } }),
        c('odo', 'Stand by Odo and ask to see the paper', 'She produces it, sealed. It is real. Odo is grateful you asked so he did not have to.', { rel: { [O]: 5 } }),
        c('leave', 'Leave them to it', 'The shouting lasts until supper. After supper there is one lamp and two shadows.', {}),
        c('ask', 'Ask her why she left', 'Grown-ups would not have dared. She answers you, low: somebody had to, and it was not going to be him.', { if: CHILD, rel: { [O]: 4 } }),
      ] },
    { id: 'marget2', title: 'Two prices', lead: 'The mill is charging two different prices', mark: 'mill_wall',
      text: 'Marget charges by weight and Odo by friendship. The queue has noticed, and people are walking round the building to whichever door suits them.',
      alt: [[{ did: { marget1: ['odo'] } }, 'Odo keeps her to the back door. She has put up a board with lower prices on it. The queue has gone round the back, and Odo wants you to say something to her, since you were on his side.']],
      choices: [
        c('weigh', 'One price, by the scales', 'Fair and cold. Two old widows now pay more, and Odo slips them meal when he thinks no one is looking.', { rel: { [H]: 5, [O]: -3 } }),
        c('friend', 'One price, the old way', 'The ledger goes back to being a matter of opinion. Marget calls it charity and keeps doing the sums.', { rel: { [O]: 5 } }),
        c('split', 'Her days and his days', 'Peace, of a kind. The wheel does not care whose day it is.', { rel: { [O]: 2, [H]: 2 } }),
        c('books', 'Sit down and do the accounts with both of them', 'It turns out the mill has been losing money for three years. It is very quiet in the loft for a while, and then they begin to talk properly.', { if: TOWN, gold: 6, rel: { [O]: 6 } }),
      ] },
    { id: 'marget3', title: 'Who runs the wheel', lead: 'Odo cannot manage the stairs any more', mark: 'mill_wall',
      text: 'Odo is sitting on the bottom step, not the way a person sits when they mean to get up soon. "Knees," he says. Marget stands above with the sluice key, waiting to be given it and too proud to ask.',
      choices: [
        c('key', 'Tell him to give her the key', 'He holds it a long time. When he lets go he looks ten years lighter and very annoyed about it.', { rel: { [O]: 4 }, before: '"She runs it well. It took somebody before you to tell me to hand over the key."', trace: '"She runs it better than me. You will never hear that again, so enjoy it."' }),
        c('rig', 'Rig a rope hoist so he can stay at it', 'Ugly, creaking, excellent. He rides to the loft like a sack of his own flour.', { gold: -5, rel: { [O]: 8 }, before: '"Still riding that hoist. Your teacher strung it, so do not frown at the knots."', trace: '"Up I go. Children pay to watch. I am considering charging."' }),
        c('boy', 'Say the town needs a third miller, learning now', 'Hollis takes it up. Brother and sister agree on one thing at last, which is that whoever it is will be hopeless.', { rel: { [H]: 6 }, before: '"We have a third miller because the one before you said we should. We still shout at him."', trace: '"The new lad put a sack in the race. We both shouted. It was the nicest afternoon in years."' }),
      ] },
  ] },
  { key: 'joss', teller: H, beats: [
    { id: 'joss1', title: 'Flour in his shirt', lead: 'Someone has been taking flour from the mill', mark: 'mill_wall',
      text: 'Odo has a skinny boy by the collar, and the boy is leaking flour from his shirt front. His name is Joss. He is not saying who it was for, and he has clearly decided that he never will.',
      choices: [
        c('follow', 'Follow him later and see where it goes', 'To a shuttered house by the sage, where his mother has been in bed since harvest. You tell Odo only that it was needed. Odo does not ask by whom.', { rel: { [O]: 4, [W]: 3 } }),
        c('pay', 'Pay for the flour and have him let go', 'Joss looks at you with real dislike. Owing is worse than being caught.', { gold: -4, rel: { [O]: 3 } }),
        c('work', 'Have him work it off at the wheel', 'He carries sacks bigger than himself and begins, against his will, to be good at it.', { rel: { [O]: 6 } }),
        c('mine', 'Say you gave it to him', 'It is a terrible lie and Odo knows it. He lets you both sweep the loft, side by side, for a week. Joss does not forget it.', { if: CHILD, rel: { [O]: 2 } }),
      ] },
    { id: 'joss2', title: 'Joss wants to go', lead: 'Joss wants a word about leaving', mark: 'stone_east',
      text: 'He is sitting on the far stone with everything he owns in a cloth. "There is nothing here for someone who is known as the flour boy. Will you say I am all right, to whoever asks?"',
      alt: [[{ did: { joss1: ['work'] } }, 'He is on the far stone, broad in the shoulders from the mill now. "Odo wants me to stay on. I want to see something that does not go round. Will you say I am all right, to whoever asks?"'],
        [{ past: 'henna_halts' }, 'He is waiting on the far stone with a cloth bundle. "Henna wants someone to walk beside the cart. She says she will take me if one person here will answer for me."']],
      choices: [
        c('vouch', 'Answer for him', 'You write three lines. He reads them twice and folds them inside his shirt, where the flour was.', { rel: { [H]: 3 } }),
        c('stay', 'Ask him to stay one more year', 'He unties the bundle very slowly. It is not certain who he is doing this for.', { rel: { [O]: 5 } }),
        c('honest', 'Say you will tell them the truth, all of it', 'He thinks about all of it. "Good," he says at last. "Then they cannot find it out later."', { rel: { [H]: 5 } }),
        c('stick', 'Teach him to look after himself first', 'A fortnight of bruised knuckles. He goes, or stays, a good deal harder to push.', { if: ARMS, rel: { [O]: 3, [B]: 3 } }),
      ] },
    { id: 'joss3', title: 'Joss comes back', lead: 'Someone on the waystation hearth is asking for you', mark: 'waystation', map: 'millbrook_road',
      text: 'A lean young carter is warming their hands. It takes you a moment. "They have offered me the toll on the second hill," says Joss. "Somebody there asked who taught me to be straight. I did not know what to tell them."',
      alt: [[{ did: { joss2: ['stay'] } }, 'Joss is at the hearth, not going anywhere, only looking at the road. "You asked for one year and I have given more. Odo says the mill could be mine after Marget, and now the second hill wants someone for its toll. Should I take the toll?"']],
      choices: [
        c('take', 'Tell Joss to take it', 'A nod. Some things only needed saying by someone else.', { rel: { [H]: 4 }, before: '"The Joss boy still sends me his toll accounts. He took the post on the word of the one before you."', trace: '"The Joss boy sends the toll accounts for me to check. They never need checking. He sends them anyway."' }),
        c('home', 'Tell Joss there is a place at home', 'Joss looks down the road a long time, and then picks up the bag from the home side.', { rel: { [O]: 8 }, before: '"He owns the flour now. The one before you told him there was a place here."', trace: '"Flour boy, they still call him. He owns the flour now. He answers to it."' }),
        c('own', 'Say the choosing is the whole point, and it is not yours', 'It is the first time, Joss says, that anyone has left it there.', { pearl: true, rel: { [W]: 3 }, before: '"He came through again. Said someone before you once left a choice with him and never took it back."', trace: '"Came through at midsummer. Asked after you, and pretended not to."' }),
      ] },
  ] },
  { key: 'pies', teller: H, beats: [
    { id: 'pies1', title: 'The best pitch', lead: 'There is a fight over a market pitch', mark: 'orchard_wall',
      text: 'Widow Pell has sold pies from the corner of the orchard wall for twenty years. The inn\'s new cook has set a trestle there before dawn. Both of them are now standing very straight.',
      choices: [
        c('pell', 'It is Pell\'s by long use', 'The cook moves, and remembers your face.', { rel: { [H]: 2, [W]: 4 } }),
        c('cook', 'Whoever is there first', 'Pell is there at three the next morning, in a blanket. You have started something.', { rel: { [H]: -3 } }),
        c('halves', 'Split the wall between them', 'Neither is pleased. Both sell more, which neither will admit.', { rel: { [H]: 4 } }),
        c('taste', 'Offer to taste both and judge', 'You are very thorough. You declare you need to taste them again. You get four pies out of it.', { if: CHILD, rel: { [W]: 3 } }),
      ] },
    { id: 'pies2', title: 'One oven', lead: 'Widow Pell\'s oven has cracked', mark: 'orchard_wall',
      text: 'Pell\'s oven is split from floor to vent. The only other one big enough is at the inn, and the cook is examining the crack with an expression it would be unkind to describe.',
      alt: [[{ did: { pies1: ['pell'] } }, 'Pell\'s oven has split. The only other big one is at the inn, and the cook, whom you moved off the wall, is in no hurry to lend it.']],
      choices: [
        c('share', 'Talk the cook into sharing', 'On the condition of learning the crust. Pell closes her eyes as if giving blood.', { rel: { [H]: 5 } }),
        c('build', 'Build her a new oven out of creek clay', 'It takes three days and most of your fingernails. It draws beautifully.', { rel: { [W]: 6 } }),
        c('lend', 'Lend her the price of one', 'She writes the sum on the wall where she can glare at it daily.', { gold: -10, rel: { [H]: 4, [W]: 4 } }),
        c('fire', 'Fire the crack shut', 'It glazes over like a pot. Pell crosses herself and then puts a tray in.', { if: ARCANE, rel: { [W]: 7 } }),
      ] },
    { id: 'pies3', title: 'The lean winter', lead: 'The inn has stopped serving suppers', mark: 'hollow_log',
      text: 'Poor harvest. The inn kitchen is shut, and people who never needed a pie are counting coppers for one. Pell has flour for perhaps a month.',
      choices: [
        c('feed', 'Ask her to bake for whoever comes, and find the flour', 'You go door to door. Odo gives more than he can, swearing throughout.', { gold: -8, rel: { [O]: 6, [H]: 6 }, before: '"Nobody went hungry that winter. It was before your time, and it was not my doing alone."', trace: '"Nobody went hungry that winter. I have written that down, because people will not believe it."' }),
        c('sell', 'Sell at cost and keep the oven alive', 'Sensible. There will be pies next year, and everyone knows whose doing that is.', { rel: { [H]: 5 }, before: '"Pell is still trading, because the one before you kept her oven alive."', trace: '"Pell is still trading. Not every good thing from that winter was heroic."' }),
        c('both', 'Bring the cook and the widow to one table', 'They argue about salt until midnight and then run one kitchen until spring.', { rel: { [H]: 4, [W]: 4 }, before: '"They still share that oven. Somebody before you sat them at one table and did not let them up."', trace: '"They own the oven together now. They have not agreed about salt."' }),
      ] },
  ] },
  { key: 'friend', teller: W, beats: [
    { id: 'friend1', title: 'Not speaking', lead: 'Two children you know well are not speaking', grownLead: 'Nan’s mother is asking for a word about two children', mark: 'hollow_log',
      text: 'Nan broke Peter\'s whistle. Peter says on purpose; Nan says it was already cracked. They are both right, which is what makes it so bad. They are sitting at opposite ends of the same log.',
      alt: [[{ grown: true }, 'Nan\'s mother catches your sleeve. Nan and Peter from next door have not said a word to each other in nine days, over a broken whistle, and there they are at opposite ends of the same log. "They will not hear it from me," she says.']],
      choices: [
        c('nan', 'Say Nan did not mean it', 'Peter gets up and leaves. Nan is grateful, and there are now two sides.', { if: CHILD }),
        c('peter', 'Say a broken thing is a broken thing', 'Nan cries, then offers her best marble. It is accepted with terrible dignity.', { if: CHILD, rel: { [H]: 3 } }),
        c('make', 'Make a new whistle with both of them', 'It does not whistle. All three of you blow it until your ears hurt.', { if: CHILD, rel: { [W]: 5 } }),
        c('sit', 'Sit in the middle and say nothing', 'It takes a very long time. Eventually one of them passes you a crust to pass along.', { if: CHILD, rel: { [W]: 3 } }),
        c('story', 'Tell them what you broke at their age', 'Neither looks round. Both are listening, and at the part about the window Peter gives himself away by laughing.', { if: GROWN, rel: { [W]: 4 } }),
        c('mend', 'Mend the whistle and leave it between them', 'You walk off without looking back. Much later there is a single dreadful note, and then two voices.', { if: GROWN, rel: { [W]: 3, [H]: 2 } }),
        c('mother', 'Tell her mother to leave it to them', 'She does not care for that. On the twelfth day it mends itself, and she does not mention you were right.', { if: GROWN, rel: { [H]: 3 } }),
      ] },
    { id: 'friend2', title: 'A place offered', lead: 'Nan has been offered a place far away', mark: 'willow_bank',
      text: 'A dyer downriver will take Nan on. It is a real trade. She is asking you because she already knows what everyone else will say.',
      alt: [[{ did: { friend1: ['make'] } }, 'Nan still has the whistle that does not whistle. A dyer downriver will take her on, a real trade, and Peter has said nothing at all. She is asking you.']],
      choices: [
        c('go', 'Go', 'She had hoped you would say it and hoped you would not.', { rel: { [H]: 3 } }),
        c('stay', 'Stay', 'She stays through the season, and you both pretend it was her own idea.', { rel: { [W]: 4 } }),
        c('peter', 'Ask Peter before you decide anything', 'Trust the person with the most to lose to know it. He says go, in a voice that costs him.', { rel: { [W]: 3, [H]: 3 } }),
        c('see', 'Walk down with her to look at the vats first', 'Blue to the elbows by noon. She has the sense of it before you are home.', { if: GROWN, gold: -3, rel: { [H]: 5 } }),
      ] },
    { id: 'friend3', title: 'Home again', lead: 'Nan is back, and changed', mark: 'willow_bank',
      text: 'Nan is on the willow bank with stained hands, a way of standing that is new, and a bundle of cloth the colour of evening. "I could set up here," she says. "If the town will have something that stinks."',
      alt: [[{ did: { friend2: ['stay'] } }, 'Nan never went. She is on the willow bank boiling onion skins in her mother\'s only pot. "I taught myself. Badly. If I did it properly, here, would the town put up with the stink?"']],
      choices: [
        c('here', 'Find her a spot downwind', 'By the bridge, where the river takes the colour. The fish are briefly yellow.', { rel: { [H]: 4 }, before: '"The dyer by the bridge pays her dues. The one before you found her the spot."', trace: '"The dyer by the bridge pays her dues on time. Purple coins, but on time."' }),
        c('buy', 'Buy the first bolt', 'She will not take what it is worth, and you will not pay less.', { gold: -6, rel: { [W]: 6 }, before: '"She still tells customers about her first one. That was before you, so do not look pleased."', trace: '"She says you were her first customer. She says it to the other customers, to shame them."' }),
        c('wren', 'Send her to learn the plants from Wren', 'Two stubborn people and a cauldron. Something remarkable and something unwearable come out.', { rel: { [W]: 7 }, before: '"Nan found me another new green. It was your teacher who sent her to me, and I have not recovered."', trace: '"Your Nan has found a green I did not know. I am pleased and it is very hard for me."' }),
      ] },
  ] },
  { key: 'cures', teller: W, beats: [
    { id: 'cures1', title: 'A cure for everything', lead: 'A man is selling a cure for everything', mark: 'tracks_green',
      text: 'Master Aldous has a cart, a fine voice and a bottle for gout, grief and goat bloat. Wren has tasted it. "River water, mint, and something for courage," she says, under her breath.',
      choices: [
        c('shout', 'Say loudly what is in it', 'The crowd thins. Aldous bows to you, which is worse than anger.', { rel: { [W]: 5 } }),
        c('quiet', 'Tell him to move on before the Reeve hears', 'He goes, having sold only nine.', { rel: { [H]: 3 } }),
        c('let', 'It does no harm; let him sell', 'Odo buys two for his knees and reports a marvellous improvement in his temper.', { rel: { [O]: 3, [W]: -4 } }),
        c('drink', 'Drink a whole bottle and report honestly', 'You feel exactly the same, and say so to everyone. There is no defence against that.', { if: CHILD, rel: { [W]: 4 } }),
      ] },
    { id: 'cures2', title: 'Fever in the low houses', lead: 'There is fever by the river', mark: 'sage_clearing',
      text: 'Three houses, one of them with a baby. Wren has willow bark enough for two. Aldous is back with his cart and says that he has plenty.',
      alt: [[{ did: { cures1: ['shout'] } }, 'Three houses have the fever and Wren has bark for two. Aldous, whom you showed up, has come back quietly. "Let me help boil," he says. "I am not so bad with water."']],
      choices: [
        c('baby', 'The house with the baby first, then draw lots', 'You hold the straws. The family that loses does not blame you aloud.', { rel: { [W]: 3 } }),
        c('strip', 'Go and strip more bark yourself', 'Young trees, in the dark. Enough for all three, and Wren will not forgive the trees\' shape for a year.', { rel: { [W]: 6, [H]: 4 } }),
        c('aldous', 'Let Aldous help with the boiling', 'He works two nights without once mentioning a price.', { rel: { [H]: 2 } }),
        c('beasts', 'Have the goats moved off the upstream water', 'Bramble moves them grumbling. By the week\'s end no new house has it.', { if: { ...BEAST, here: B }, rel: { [B]: 4, [W]: 6 } }),
      ] },
    { id: 'cures3', title: 'Aldous again', lead: 'The cure-seller is lying under the west stone', mark: 'stone_west',
      text: 'No cart. Aldous is grey and shaking, propped against the stone. "Do not give me one of mine," he says.',
      alt: [[{ did: { cures2: ['aldous'] } }, 'Aldous has come back without the cart. "Those two nights," he says. "I have been no good at lying since. Is there anyone here who needs a person who can boil things?"']],
      choices: [
        c('nurse', 'Get him to Wren', 'She scolds him for eight days without stopping. He recovers out of self-defence.', { rel: { [W]: 6 }, before: '"He still labels my jars. The one before you carried him to my door."', trace: '"He labels my jars now. Truthfully. It pains him."' }),
        c('work', 'Put it to the town that he stays and works', 'Hollis lets it through with conditions that fill a page.', { rel: { [H]: 6 }, before: '"Aldous has sold nothing false. The one before you spoke for him, and I still check."', trace: '"Aldous has sold nothing false in a year. I check. He likes that I check."' }),
        c('coin', 'Give him the road fare and no lecture', 'He looks at the coins longer than they deserve.', { gold: -6, rel: { [O]: 3 }, before: '"That quack sent flour money again. Someone before you gave him his road fare."', trace: '"That quack sent flour money from downriver. No name on it. Bad handwriting."' }),
      ] },
  ] },
  { key: 'eyes', teller: B, beats: [
    { id: 'eyes1', title: 'Bramble walks into a gate', lead: 'Old Bramble is behaving oddly by the goats', mark: 'tracks_green',
      text: 'He has walked into his own gate and is now explaining to it that someone has moved it. His eyes are milky at the edges. "Not a word," he says.',
      choices: [
        c('keep', 'Keep it to yourself, and walk the fence with him', 'He lets you go a half step ahead, without either of you noticing.', { rel: { [B]: 6 } }),
        c('wren', 'Tell Wren, whatever he says', 'She arrives with drops and no tact. He is furious with you for nine days.', { rel: { [B]: -4, [W]: 5 } }),
        c('mark', 'Tie rags on the gates and posts', 'He complains that it looks like a fair, and then steers by them.', { rel: { [B]: 4 } }),
        c('count', 'Offer to count his goats aloud every evening', 'You count them loudly and badly. He corrects you by their voices, every time.', { if: CHILD, rel: { [B]: 7 } }),
      ] },
    { id: 'eyes2', title: 'Who minds the goats', lead: 'Bramble\'s goats are loose in the sage', mark: 'sage_clearing',
      text: 'Seventeen goats in Wren\'s sage and no Bramble behind them. They turn to look at you with the calm of animals who know there is no one in charge.',
      choices: [
        c('drive', 'Drive them home yourself', 'An hour of sticks and language. Sixteen come willingly.', { rel: { [B]: 4, [W]: 3 } }),
        c('rota', 'Get the town to take turns', 'Hollis writes a list. It is followed raggedly, and it is followed.', { rel: { [H]: 5, [B]: 3 } }),
        c('sell', 'Persuade him to sell half', 'He chooses them by touch and will not come to the gate when they go.', { gold: 8, rel: { [B]: -3, [H]: 3 } }),
        c('lead', 'Teach the old nanny to lead the rest home', 'A bell, a bucket and great patience. By autumn she brings them in at dusk on her own.', { if: BEAST, rel: { [B]: 9 } }),
      ] },
    { id: 'eyes3', title: 'The far bank', lead: 'Bramble wants to be taken to the far bank', mark: 'heron_reeds',
      text: '"Take me to the reeds," says Bramble. "I want to be told what is there while I can still argue about it."',
      choices: [
        c('tell', 'Tell him exactly what you see', 'A grey bird on one leg, weed, a broken basket. He disputes the basket.', { rel: { [B]: 8 }, before: '"The one before you told me what was there and nothing extra. Is the heron still on its left leg?"', trace: '"Heron still there? Do not improve it. Left leg or right?"' }),
        c('better', 'Make it a little better than it is', 'Two herons. He lets a moment go by. "Good," he says, to you or to the lie.', { rel: { [B]: 5 }, before: '"Your teacher told me there were two herons. I have kept the second one. Do not spoil it."', trace: '"Two herons, you told me. I have been enjoying the second one very much."' }),
        c('quiet', 'Sit and let him listen instead', 'He names five birds you had not noticed and does not need you for any of it. He seems glad to find that out.', { rel: { [B]: 6, [W]: 3 }, before: '"Somebody before you sat me down and shut up. Best thing anyone did that year."', trace: '"I hear more than I saw. Do not tell the others, they will want to close their eyes."' }),
      ] },
  ] },
  { key: 'dog', teller: O, beats: [
    { id: 'dog1', title: 'Hens gone', lead: 'Something is taking hens', mark: 'yarrow_meadow',
      text: 'Feathers across the meadow, and watching from the far end a yellow dog with all her ribs showing. A man with a billhook is watching her back.',
      choices: [
        c('feed', 'Put food out, well away from the hens', 'She takes it when you have gone. The hens are left alone while the food lasts.', { gold: -2, rel: { [B]: 4 } }),
        c('drive', 'Drive her off into the woods', 'She goes without complaint, which is worse.', { rel: { [H]: 3, [B]: -3 } }),
        c('pay', 'Pay the man for his hens', 'He puts the billhook down to count.', { gold: -5, rel: { [B]: 3, [H]: 2 } }),
        c('hand', 'Sit in the grass until she comes to you', 'Most of an afternoon. A cold nose on your wrist, once, and gone.', { if: CHILD, rel: { [B]: 6 } }),
      ] },
    { id: 'dog2', title: 'Pups', lead: 'The yellow dog is limping, and she is not alone', mark: 'tracks_bank',
      text: 'She has a torn foot and five pups under the bank. She shows you her teeth without much conviction.',
      alt: [[{ did: { dog1: ['drive'] } }, 'The dog you drove off has come back to whelp. Her foot is torn and there are five pups under the bank. She knows you, and shows you all her teeth.']],
      choices: [
        c('dress', 'Dress the foot and leave them there', 'It takes a long, careful while. She allows it as far as the knot.', { rel: { [W]: 3, [B]: 4 } }),
        c('homes', 'Find five houses for the pups', 'Pell takes one, and Odo two, saying he wanted none.', { rel: { [O]: 4, [H]: 3 } }),
        c('bramble', 'Carry the lot to Bramble', 'He sighs for a full minute and makes room.', { if: { here: B }, rel: { [B]: 6 } }),
        c('leave', 'Leave food and let her raise them her own way', 'The bowl is empty every morning. By midsummer five thin shapes watch you from the bank and come no nearer.', { gold: -2, rel: { [H]: 2 } }),
        c('pack', 'Win the mother first and let the rest follow', 'She walks to the green at your knee, pups straggling. Nobody had to carry anyone.', { if: BEAST, rel: { [B]: 8 } }),
      ] },
    { id: 'dog3', title: 'The night she barks', lead: 'A dog is barking at the mill and will not stop', mark: 'mill_wall',
      text: 'It is the yellow dog, hoarse, at the foot of the mill stairs. There is a smell of hot meal and something ticking in the dark above.',
      choices: [
        c('up', 'Go up and smother it', 'A lamp knocked into the bran. You beat it out with a sack and your own coat.', { gold: -3, rel: { [O]: 8 }, before: '"That yellow dog still has the best sacks. Ask who went up the stairs after her. Before your time."', trace: '"That yellow animal sleeps on the best sacks now. I have stopped arguing."' }),
        c('wake', 'Wake the street', 'Buckets hand to hand in nightshirts. The mill stands, and everyone has seen everyone\'s feet.', { rel: { [O]: 5, [H]: 5 }, before: '"The bucket line is on the roll yet. The one before you got us all out in our nightshirts."', trace: '"The bucket line is on the town roll now. So is the dog, as a ratepayer."' }),
        c('drown', 'Open the sluice into the floor channel', 'A clever old trough you only half remembered. The floor floods, the fire dies, the flour suffers.', { rel: { [O]: 3, [H]: 6 }, before: '"Still a mill over our heads. The one before you opened the sluice, and I swept for a week."', trace: '"Wet flour for a week and a mill still over it. I call that cheap."' }),
      ] },
  ] },
  { key: 'field', teller: H, beats: [
    { id: 'field1', title: 'The wet field', lead: 'Water is running off one field onto another', mark: 'stone_north',
      text: 'Crake has cut a drain, and his neighbour Ilse now has a pond where the beans were. Crake says water goes downhill and he did not arrange it.',
      choices: [
        c('fill', 'Make him fill the drain', 'He fills it, glaring at every shovelful. His own field sours by midsummer.', { rel: { [H]: 3 } }),
        c('dig', 'Help carry the drain on to the river', 'Two days, shared grudgingly three ways. Both fields dry.', { rel: { [H]: 6 } }),
        c('pay', 'Have him pay for her beans', 'He pays in coin and remarks on it for a year.', { rel: { [H]: 4, [O]: -2 } }),
        c('frogs', 'Point out there are now newts in it', 'Ilse considers the newts. The pond gets a fence and the dispute gets smaller.', { if: CHILD, rel: { [H]: 3, [W]: 4 } }),
      ] },
    { id: 'field2', title: 'One ox', lead: 'Two fields need one ox on the same morning', mark: 'stone_north',
      text: 'Rain by noon. Crake\'s ox can plough his strip or Ilse\'s, not both. He has not offered, and she will not ask.',
      alt: [[{ did: { field1: ['dig'] } }, 'Since the drain they have been nearly civil. But there is one ox, rain by noon and two fields. Crake is waiting for you to make it not his fault.']],
      choices: [
        c('hers', 'Her field: she has less to fall back on', 'Crake does it, badly, then does it again properly when he thinks no one sees.', { rel: { [H]: 5 } }),
        c('his', 'His field: it is his ox', 'Perfectly just. Ilse digs by hand in the rain.', { rel: { [H]: -2, [O]: 3 } }),
        c('spade', 'Take a spade to hers yourself', 'Your back will report this for days. She sends greens all summer.', { rel: { [H]: 3, [W]: 3 }, leaves: 1 }),
        c('yoke', 'Shoulder the second yoke beside the ox', 'Both done before the rain. The ox looks at you as a colleague.', { if: ARMS, rel: { [H]: 7 } }),
      ] },
    { id: 'field3', title: 'Crake sells', lead: 'Crake is selling his field', mark: 'stone_west',
      text: 'He is giving up. A buyer from the city offers most. Ilse offers what she has. He asks you, which surprises you both.',
      choices: [
        c('ilse', 'Sell to Ilse and take payments', 'He will be owed money by her for eight years, and visit about it often.', { rel: { [H]: 6 }, before: '"Ilse paid off that field. The one before you told Crake who to sell to."', trace: '"She paid him early. He was quite put out."' }),
        c('city', 'Take the high price', 'He leaves comfortably. The field grows a fence with a locked gate.', { gold: 5, rel: { [H]: -3 }, before: '"The locked gate is still there. Crake sold high on the advice of the one before you."', trace: '"A locked gate on a path we used for a hundred years. I am reading very old documents at night."' }),
        c('common', 'Ask the town to buy it as common', 'A meeting of record length. It passes by two hands.', { gold: -10, rel: { [H]: 8 }, before: '"Common field. My name is on the deed beside the name of the one before you."', trace: '"Common field. My name is on the deed with the others, and yours should be."' }),
      ] },
  ] },
  { key: 'water', teller: H, beats: [
    { id: 'water1', title: 'A fair-faced man', lead: 'A man from downriver is measuring the river', mark: 'heron_reeds',
      text: 'Master Sowerby is very pleasant. He is measuring the flow with a knotted cord and would like to buy, for a handsome sum, a right that nobody here has ever thought of owning.',
      choices: [
        c('hollis', 'Fetch the Reeve before anyone signs', 'She reads slowly on purpose. He is kind about it, and leaves the paper.', { rel: { [H]: 5 } }),
        c('price', 'Ask him what he would do with it', 'He tells you, charmingly. Charm does not quite cover the part about summer.', { rel: { [O]: 4 } }),
        c('show', 'Show him round, and listen', 'He tips you well and learns where the river is shallow.', { gold: 6, rel: { [H]: -3 } }),
        c('knots', 'Ask if you may tie a knot in his cord', 'He lets you, smiling. Every figure after it is wrong. Nobody will ever know but you.', { if: CHILD, rel: { [O]: 3 } }),
      ] },
    { id: 'water2', title: 'A small untruth', lead: 'Sowerby wants you to sign something nearly true', mark: 'waystation', map: 'millbrook_road',
      text: '"Only say the lower race has stood unused. It nearly has." He lays the paper on the hearthstone, with a purse to stop it blowing away.',
      alt: [[{ did: { water1: ['show'] } }, '"You showed me the shallows yourself," says Sowerby warmly. "So you can surely sign that the lower race stands unused." The purse is the same colour as your earlier tip.']],
      choices: [
        c('no', 'Refuse', 'He is not offended. He has other people to ask, and says so gently.', { rel: { [H]: 5, [O]: 4 } }),
        c('sign', 'Sign it', 'It is very nearly true. You find you do not care to walk past the lower race.', { gold: 20, rel: { [H]: -6, [O]: -5 } }),
        c('take', 'Take the paper to Hollis as it is', 'She turns it over and finds what the small writing does. She is still for a long moment.', { rel: { [H]: 8 } }),
        c('rewrite', 'Rewrite it so that it is wholly true', 'True, it says the town uses every drop. He reads it, laughs, and keeps the purse.', { if: TOWN, rel: { [H]: 7, [O]: 4 } }),
      ] },
    { id: 'water3', title: 'Sowerby ruined', lead: 'Sowerby is back on foot', mark: 'heron_reeds',
      text: 'No cord, one boot bad. His backers have dropped him. He is standing where he first measured, and he asks you, before anyone, whether there is any work.',
      choices: [
        c('mill', 'Send him to carry sacks', 'He is terrible at it and does not stop.', { rel: { [O]: 6 }, before: '"The gentleman lifts two sacks now. It was your teacher who sent him to me."', trace: '"The gentleman can lift one sack now. We had a small ceremony."' }),
        c('maps', 'Have him draw the town its water, properly', 'Best map Millbrook has had. Nobody will cheat it of the river while that hangs on the wall.', { gold: -5, rel: { [H]: 7 }, before: '"His map is still on my wall. The one before you had him draw it."', trace: '"His map is on my wall. When the next pleasant man comes, I shall simply point."' }),
        c('road', 'Wish him well and point to the road', 'He thanks you for the directions, and seems to mean it.', { rel: { [W]: 2 }, before: '"Sowerby was seen again, earning wages. The one before you pointed him down the road."', trace: '"Somebody saw Sowerby two towns on, measuring very little, for wages."' }),
      ] },
  ] },
  { key: 'school', teller: H, beats: [
    { id: 'school1', title: 'A cold schoolroom', lead: 'The schoolroom stove has cracked', mark: 'orchard_wall', when: { season: ['autumn', 'winter'] },
      text: 'The teacher has brought the class outside, where it is warmer. A stove costs real money and three families say their children are past needing school anyway.',
      choices: [
        c('coin', 'Put in what you can', 'Others follow, mostly from shame.', { gold: -6, rel: { [H]: 5 } }),
        c('wood', 'Carry in peat and mend the old one with clay', 'It smokes. They learn their letters coughing.', { rel: { [H]: 3, [O]: 2 } }),
        c('round', 'Hold lessons in the warm houses by turns', 'Arithmetic in Pell\'s kitchen. Attendance has never been higher.', { rel: { [W]: 4 } }),
        c('beg', 'Go round with the class and ask', 'It is very hard to refuse eight blue noses at once.', { if: CHILD, rel: { [H]: 6 } }),
      ] },
    { id: 'school2', title: 'An empty seat', lead: 'A pupil has been taken out of school to work', mark: 'yarrow_meadow',
      text: 'Hazel, nine, is raking in the meadow. Her father says reading has never raked anything.',
      choices: [
        c('rake', 'Rake her share two mornings a week', 'He cannot argue with the hay being in.', { rel: { [H]: 5 } }),
        c('show', 'Have her read the seed merchant\'s bill aloud to him', 'There is a charge on it that should not be there. The father is quiet for a long time.', { gold: 3, rel: { [H]: 4 } }),
        c('leave', 'It is his hay and his daughter', 'She does not look up when you go.', { rel: { [O]: 2, [H]: -3 } }),
        c('teach', 'Teach her yourself at the field\'s edge', 'Letters scratched with a rake tine, the whole summer long.', { rel: { [H]: 4, [W]: 3 } }),
      ] },
    { id: 'school3', title: 'The town roll', lead: 'Hazel is to read the town roll aloud', mark: 'orchard_wall',
      text: 'It is the custom that someone reads the year\'s roll. This year it is Hazel, who is shaking. She asks whether you will stand where she can see you.',
      alt: [[{ did: { school2: ['leave'] } }, 'Whoever was to read the roll has lost their voice, and the one person with the names by heart is Hazel, hay still in her hair. They push her forward. She has had no practice, and she is looking for you.']],
      choices: [
        c('stand', 'Stand where she can see', 'She loses her place once, finds you, finds it.', { rel: { [H]: 5 }, before: '"Hazel corrects my book. She says someone before you stood where she could see."', trace: '"Hazel keeps my second book now. She corrects me. In ink."' }),
        c('name', 'Ask for your own name to be left to the end', 'Something to read toward. She gets there with a flourish.', { rel: { [H]: 4, [W]: 4 }, before: '"Hazel still reads one name louder than the rest. It is not yours, and do not mind that."', trace: '"She still says your name more loudly than the others. I have mentioned it."' }),
        c('send', 'Put by something toward more schooling for her', 'You do not tell her whose it is. She works it out inside a week.', { gold: -12, rel: { [H]: 8 }, before: '"Letters still come from the city school. The one before you paid toward it, quietly."', trace: '"Letters from the city school. Long ones. Mostly complaints about the food, beautifully spelled."' }),
      ] },
  ] },
  { key: 'ring', teller: W, beats: [
    { id: 'ring1', title: 'Lights in the ward ring', lead: 'There are lights in the old stones at night', mark: 'marked_stone',
      text: 'Small lights, low down, going round. Pell says ghosts. Wren says "Hm," which is more alarming.',
      choices: [
        c('watch', 'Sit up and watch', 'Glow-worms, mostly. Mostly. One goes against the others, at a walking pace.', { rel: { [W]: 4 } }),
        c('stop', 'Tell people to leave the ring alone', 'They do, except the ones who had not thought of going until told.', { rel: { [H]: 3 } }),
        c('sweep', 'Clear the brambles from round the stones', 'The lights are brighter the next night, as if something could see out.', { rel: { [W]: 3, [B]: 2 } }),
        c('sense', 'Put your palm to the warm one', 'It is counting. You cannot tell what, and take your hand back before it finishes.', { if: ARCANE, rel: { [W]: 6 } }),
      ] },
    { id: 'ring2', title: 'A stone moved', lead: 'One of the ward stones is not where it was', mark: 'marked_stone',
      text: 'A full pace out, with a clean drag mark and two sets of boots. A collector downriver pays for old stones.',
      choices: [
        c('back', 'Get it back into its socket', 'It takes a lever and three people, and settles with a sound like a sigh.', { rel: { [W]: 5, [H]: 3 } }),
        c('boots', 'Follow the boot marks', 'To two boys and a cart, very frightened: the stone was humming.', { rel: { [H]: 6 } }),
        c('leave', 'Leave it, and see what happens', 'The milk turns for a week. It may be the weather.', { rel: { [W]: -3 } }),
        c('rubbing', 'Take rubbings of every face first', 'The moved one has writing on its underside that nobody has read since it was set.', { if: CHILD, rel: { [W]: 5 } }),
      ] },
    { id: 'ring3', title: 'What the ring was for', lead: 'Wren thinks she knows what the ring is for', mark: 'marked_stone',
      text: '"It is a calendar," says Wren, "and a thank-you. To the river. Somebody used to leave bread on the longest night, and then somebody thought they were too sensible."',
      alt: [[{ past: 'wheel_freed' }, '"Since your keeper of the wheel went free," says Wren, "the lights go all the way round again. I think the ring is how this town used to say thank you to it, before somebody thought they were too sensible."'],
        [{ past: 'wheel_bound' }, '"The lights stop at one stone," says Wren quietly, "the one that faces the mill. I think the ring was how this town asked things of the river instead of taking them. You may want to think about that wheel."']],
      choices: [
        c('bread', 'Begin leaving the bread again', 'A heel of loaf in the middle. By morning, crumbs and a wet print.', { rel: { [W]: 8 }, before: '"The bread still goes out on the longest night. The one before you started it again."', trace: '"Pell bakes a little one for it now. She says it is for the birds, loudly, so it knows she is not fussed."' }),
        c('write', 'Have it written into the town book', 'So that the next sensible person has to argue with ink.', { rel: { [H]: 7 }, before: '"It is on page forty of the town book, because the one before you would not let it be forgotten."', trace: '"Page forty. The Longest Night. I added a penalty for forgetting, then took it out."' }),
        c('secret', 'Let it stay something only you two know', 'Wren looks very pleased and says nothing whatever, at length.', { pearl: true, rel: { [W]: 6 }, before: '"Somebody before you and I had a thing we did not say. I am still not saying it."', trace: '"Longest night soon," says Wren, to the air, exactly as you pass.' }),
      ] },
  ] },
];

export const THREADS: readonly Thread[] = [...FIRST, ...LATER];
