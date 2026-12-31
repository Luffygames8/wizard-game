/**
 * What comes of things (systems/outings/after.ts): situations that only exist because of something the hero chose earlier, some of them crossing two outings.
 * The words and what each choice gives. `path` shows a choice only to a character who has that strength. When each one arises is decided in the system.
 */
export interface AfterChoice { say: string; reply: string; path?: 'arcane' | 'arms' | 'beast' | 'town'; gold?: number; pearl?: boolean; leaves?: number; rel?: Record<string, number> }
export interface After { title: string; lead: string; mark: string; map?: string; text: string; choices: readonly AfterChoice[] }

const O = 'hl_miller_odo', H = 'hl_reeve_hollis', W = 'hl_herbalist_wren', B = 'hl_tamer_bramble';

const table = <K extends string>(t: Record<K, After>) => t;

export const AFTERS = table({
  river_holt: { title: 'The fishers’ complaint', lead: 'The fishers are complaining about your otters', mark: 'mill_wall', text: 'Two fishers are waiting at the mill wall with an empty net held up like evidence. "Your otters. Your holt. Our supper."', choices: [
    { say: 'Pay them for the fish', reply: 'They count it twice and go, rather disappointed to have nothing left to say.', gold: -8, rel: { [H]: 5 } },
    { say: 'Speak up for the otters', reply: 'You do not persuade them. Wren, who was listening, is persuaded of something about you.', rel: { [W]: 6 } },
    { say: 'Show from the town rolls that the catch was always this thin', reply: 'Hollis reads it out. The net comes down very slowly.', path: 'town', rel: { [H]: 8 } },
    { say: 'Stake them a wattle weir of their own', reply: 'It takes a wet morning and your shoulders. It catches more than they ever did, and they are furious about how much they like it.', path: 'arms', rel: { [H]: 6, [O]: 5 } }] },
  river_move: { title: 'The undermined bank', lead: 'The willow bank is giving way', mark: 'willow_bank', text: 'The young otters have dug. Half the willow bank is a warren, and Wren\'s sage above it has begun, gently, to lean.', choices: [
    { say: 'Dig up the leaning half and save the plants', reply: 'Wren repots in silence and hands you the ones that will not fit.', leaves: 2, rel: { [W]: 2 } },
    { say: 'Shore the bank with willow stakes', reply: 'Green willow takes root. In a year the bank will be stronger than before they came.', path: 'arms', rel: { [W]: 8 } },
    { say: 'Coax the family to dig further down', reply: 'It is a matter of fish heads and patience. Bramble watches, and pretends he was not.', path: 'beast', rel: { [B]: 6, [W]: 4 } },
    { say: 'Wake the willow roots to hold the soil', reply: 'The bank creaks, knits and stays. Wren looks at the willow, then at you.', path: 'arcane', rel: { [W]: 9 } }] },
  river_flush: { title: 'Rats in the store', lead: 'With the otters gone, something else has moved in', mark: 'mill_wall', text: 'Something has chewed through the back boards of the mill. Droppings, spilled barley, and no otters to eat whatever did it.', choices: [
    { say: 'Set traps until it stops', reply: 'Dull, long work. Odo pays for it without being asked, which is how you know it was bad.', gold: 10, rel: { [O]: 3 } },
    { say: 'Lure the old mother back upstream', reply: 'It takes a week of fish. She comes back looking as though it were her own idea.', rel: { [W]: 6 } },
    { say: 'Borrow Bramble\'s ratting cat and teach it the mill', reply: 'The cat takes the post as of right. Odo objects to her for exactly one day.', path: 'beast', rel: { [O]: 6, [B]: 5 } },
    { say: 'Chalk a ward along the boards', reply: 'Nothing with whiskers will cross it. Odo is not sure he will either.', path: 'arcane', rel: { [O]: 8 } }] },
  flood: { title: 'High water', lead: 'The river is coming up behind the mill', mark: 'mill_wall', text: 'Three days of rain. The river is over the lower step, and there is time to do one thing properly before dark.', choices: [
    { say: 'Carry Odo\'s stores up to the loft', reply: 'Sack after sack. At the end he sits beside you on the stairs and neither of you can get up.', rel: { [O]: 7 } },
    { say: 'Get out to the otters\' side and clear the drift', reply: 'You come back plastered to the hair. Whatever lives down there has somewhere to go now.', rel: { [W]: 7 } },
    { say: 'Hold the sluice open by main strength', reply: 'The pole bends and you do not. When it drops, there is a freshwater pearl caught in the grating.', path: 'arms', pearl: true, rel: { [O]: 8 } },
    { say: 'Turn the worst of it back into the channel', reply: 'For an hour the river does what you ask. Then it is only a river again, lower.', path: 'arcane', rel: { [O]: 5, [W]: 5 } }] },
  buyer: { title: 'A man from downriver', lead: 'Somebody at the waystation is asking about otters', mark: 'waystation', map: 'millbrook_road', text: 'A well-dressed man is drying his boots at the hearth. "Your carter tells me there are otters at the mill. Pelts fetch a great deal downriver. All I need is where to look."', choices: [
    { say: 'Tell him there are none', reply: 'You say it looking straight at him. He leaves, and Henna says she will not be carrying him again.', rel: { [W]: 6 } },
    { say: 'Take his money and tell him', reply: 'It is a great deal of money. Wren does not speak to you for some while, and then only about prices.', gold: 30, rel: { [W]: -10 } },
    { say: 'Send him to the Reeve for a licence', reply: 'The licence, it turns out, costs rather more than otters. Hollis invented it over breakfast.', path: 'town', rel: { [H]: 8, [W]: 3 } },
    { say: 'Walk him to the wrong stretch of river', reply: 'He spends two days among herons. Bramble hears about it and laughs until he has to sit down.', path: 'beast', rel: { [B]: 7, [W]: 4 } }] },
  apprentice: { title: 'The little one wants to travel', lead: 'The little one at the den has made up their mind about something', mark: 'den', text: '"Henna says I can ride as far as the second hill if a grown person says it is all right." A long look. "You are a grown person."', choices: [
    { say: 'Say it is all right', reply: 'They are gone four days and come back speaking of the second hill as if it were a foreign court.', rel: { [B]: 3 } },
    { say: 'Not until they can count change', reply: 'You spend the afternoon on coins and conkers. They agree it is reasonable and resent it enormously.', rel: { [H]: 5 } },
    { say: 'Teach them to hold a stick properly first', reply: 'By evening they can block, more or less. Henna says that is more than her last guard could.', path: 'arms', rel: { [O]: 5 } }] },
  letter: { title: 'Word from the road', lead: 'A letter has been left for you at the waystation', mark: 'waystation', map: 'millbrook_road', text: 'Folded under the hearthstone, in large careful letters: "I SAW A TOWN WITH THREE MILLS. THEY ARE NOT AS GOOD. HENNA SAYS SAY HELLO. I AM SAYING IT."', choices: [
    { say: 'Leave a coin and an answer', reply: 'You write about the wheel and the frogs. The next traveller will carry it on.', rel: { [H]: 3 } },
    { say: 'Read it to the whole town', reply: 'Odo asks to hear the part about the mills again.', rel: { [O]: 5, [H]: 5 } }] },
  quarrel: { title: 'Two households', lead: 'Two households want you to settle a quarrel', mark: 'stone_west', text: 'You have done enough turns for this town that two families now want you to say whose side of the west stone the pear tree is on. They have brought the pears.', choices: [
    { say: 'Side with the ones who planted it', reply: 'One family sends pears for a month. The other does not speak of pears at all.', gold: 6, rel: { [H]: -3 } },
    { say: 'Give it to the town and share the pears', reply: 'Nobody is pleased, everybody eats, and Hollis writes down your wording to use again.', rel: { [H]: 7 } },
    { say: 'Find the old boundary ruling and read it out', reply: 'It gives the tree to a goat that died before anyone here was born. The quarrel does not survive the laughing.', path: 'town', gold: 10, rel: { [H]: 8 } }] },
});
export type AfterKey = keyof typeof AFTERS;
