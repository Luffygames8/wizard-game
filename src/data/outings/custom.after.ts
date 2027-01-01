/**
 * What this year's choice at a custom leads to, for the three customs people meet first and care most about: whose goodwill it earns, and what that person
 * brings up the next time they are spoken to (once, within the year). Keyed by choice id; the fourth year's choices share the first year's.
 */
const O = 'hl_miller_odo', H = 'hl_reeve_hollis', W = 'hl_herbalist_wren', B = 'hl_tamer_bramble';

export const AFTERWARDS: Record<string, Record<string, readonly [who: string, says: string]>> = {
  bridge: {
    boards: [O, '“My cart went over without a single knock. I nearly complained, from habit.” Odo slides a heel of new bread across to you. “Pegs,” he says, as though you had agreed on a password.'],
    supper: [W, '“I still have somebody’s bridge-supper dish,” says Wren. “I have decided it is yours. It had the good stuff in it, so bring it back full of leaves or not at all.”'],
    children: [H, '“Nine lengths of the bridge,” says Hollis. “I have been asked to enter them as records. I have entered them. You will be answering any disputes.”'],
    teach: [H, '“Your pupil has inspected the town hall door and condemned it.” Hollis does not look sorry. “I am putting both of you down for the spring repairs.”'],
    story: [B, '“That goat in the crossing story was my grandfather’s,” says Bramble, “and it was not a great-uncle. Sit. You will have it properly.”'],
    lamps: [W, '“Moths,” says Wren happily. “Sorts I have not seen in years, all on your lamps. I was out there until morning with a jar.”'],
    welcome: [O, '“That shoe fellow mended my left boot for a sack of meal. I would not have met him. I am telling you because I will not tell Hollis she was right.”'],
    ours: [B, '“Good,” says Bramble. “I know every step on those planks. A stranger walks wrong and puts me out.” He is in an unusually fine temper with you.'],
    book: [H, '“I read your entry again last night,” says Hollis, and then, quickly, “to check the spelling.”'],
  },
  school: {
    small: [W, '“Pim read me my own labels this morning. Two were wrong. He was right both times.” Wren is relabelling, and hands you the string to hold.'],
    gone: [B, '“Someone read my wife’s name,” says Bramble. He is quiet for some time. “I had not heard it out loud in a while. Thank you.”'],
    beasts: [B, '“My goat has been on the town roll since spring and there is no living with her.”'],
    share: [H, '“Seven readers,” says Hollis. “I used to do it alone and dread it for a month. I slept the whole week before.”'],
    write: [H, '“The fair copy is the best thing in my office.” She turns it so you can see, and will not let you touch.'],
    sing: [O, '“I have had that wretched tune going round with the wheel for eight days. It is your tune. Take it away.” He hums it.'],
    old: [W, '“Hollis read it dry and her chin went,” says Wren. “Do not let her know you noticed. She likes you the better for it already.”'],
    newcomers: [O, '“That autumn man came for flour and gave his name twice, to be sure I had it. First time he has.”'],
    quiet: [H, '“It ran without either of us,” says Hollis. She considers this. “Come and have something hot. We are not needed.”'],
  },
  ring: {
    wait: [B, '“You sat it out. I heard your teeth.” Bramble pushes a blanket at you that smells powerfully of goat. “Next time.”'],
    milk: [H, '“I am missing a cup,” says Hollis, “and I am told it was for a good cause, by someone who then would not say which.”'],
    tell: [H, '“Every child in the lane now wants to know what the river has done for them lately. I have been sending them to you.”'],
    song: [B, '“Fifth note goes down,” says Bramble, before you have said anything. “My mother sang it. Tell the herbwife she has it upside.”'],
    dark: [O, '“First night in years I left the mill lamp out. You can see the whole sky from the wheel. I had clean forgot.”'],
    each: [O, '“I said my knees,” says Odo. “What I meant was that they still go. Somebody ought to know I meant it.”'],
    far: [W, '“There is watercress at the end of your path to the river,” says Wren. “There was none. I am not saying anything. Have some.”'],
    pass: [H, '“The girl who laid the bread has asked me for the town book, to see how it is properly done. You have made me a successor.”'],
  },
};
