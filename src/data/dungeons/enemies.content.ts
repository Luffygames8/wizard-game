import { content, type ContentInput } from '../schemas';

/**
 * Enemies (§3, §18). Stats follow combat/balance.ts `enemyStatsForLevel` (hp 14+12L, atk 5+3L, def 3+1.5L, spd 6+L)
 * with per-enemy multipliers kept inside ±25%. Dungeon rooms pick non-named enemies near tier×3−2 (+depth, +2 elite),
 * so the pool covers levels 1–20. Named enemies are dungeon bosses (Fame on kill).
 */
type E = ContentInput<'enemy'>;
type Mul = { hp?: number; atk?: number; def?: number; spd?: number };
const stats = (L: number, m: Mul = {}) => ({
  hp: Math.round((14 + 12 * L) * (m.hp ?? 1)), atk: Math.round((5 + 3 * L) * (m.atk ?? 1)),
  def: Math.round((3 + 1.5 * L) * (m.def ?? 1)), spd: Math.round((6 + L) * (m.spd ?? 1)),
});
/** Monster ecology (roadmap §6.20): habitats follow the creature's family and element unless given. */
const FAMILY: Record<string, string[]> = {
  loot_bandit: ['bandits', 'bandit_den', 'road', 'heartlands', 'tidelands'], loot_beast: ['beast_nest', 'wild', 'elven_ruin', 'sylvara', 'northmarch'],
  loot_undead: ['undead', 'crypt', 'necropolis', 'underworld'], loot_arcane: ['ruin', 'sunken_temple', 'void_tear', 'deep'],
};
const ELEMENT: Record<string, string[]> = {
  water: ['water', 'sea_cave', 'flooded', 'tidelands'], fire: ['fire', 'dragon_lair', 'heat', 'ironpeaks'], ice: ['frozen', 'cold', 'northmarch'],
  metal: ['deep', 'flooded_mine', 'ironpeaks'], nature: ['elven_ruin', 'beast_nest', 'sylvara'], death: ['undead', 'crypt'], void: ['void_tear'], shadow: ['necropolis', 'underworld'],
};
const BEHAVIOUR: Record<string, E['behaviour']> = { loot_bandit: 'pack', loot_beast: 'territorial', loot_undead: 'swarm', loot_arcane: 'ambush' };
const foe = (id: string, name: string, level: number, desc: string, o: Omit<Partial<E>, 'stats'> & { m?: Mul } = {}): E => {
  const { m, ...rest } = o;
  const habitats = rest.habitats ?? [...new Set([...(FAMILY[rest.loot ?? ''] ?? []), ...(ELEMENT[rest.element ?? ''] ?? [])])];
  return { id, name, level, desc, stats: stats(level, m), habitats, behaviour: rest.behaviour ?? (rest.named ? 'solitary' : BEHAVIOUR[rest.loot ?? ''] ?? 'solitary'), ...rest };
};

export default content('enemy', [
  // ---------------------------------------------------------------- level 1–2: roads, cellars, tier I
  foe('bandit', 'Bandit', 1, 'A hungry roadside thug with a notched blade and nothing to lose.', { loot: 'loot_bandit' }),
  foe('cutpurse', 'Cutpurse', 1, 'Quick hands, quicker feet. Fights only when cornered, and fights dirty.', { m: { hp: 0.8, spd: 1.2, def: 0.85 }, loot: 'loot_bandit' }),
  foe('wolf', 'Grey Wolf', 1, 'Lean and patient. Where there is one, there are usually more.', { m: { hp: 0.9, spd: 1.2 }, weak: ['fire'], loot: 'loot_beast' }),
  foe('giant_rat', 'Giant Rat', 1, 'A dog-sized rat with yellow teeth and a filthy bite.', { m: { hp: 0.8, atk: 0.85, spd: 1.15 }, weak: ['fire', 'sound'], loot: 'loot_beast' }),
  foe('skeleton', 'Skeleton', 1, 'Old bones knit together by older spite. It does not tire and does not bleed.', { element: 'death', evil: true, weak: ['light', 'heavy'], resist: ['shadow', 'ranged'], loot: 'loot_undead' }),
  foe('town_guard', 'Town Guard', 2, 'A watchman in boiled leather and a dented helm, doing a job he is paid too little for.', { element: 'metal', m: { def: 1.2, spd: 0.9 }, weak: ['lightning'], loot: 'loot_t1' }),
  foe('bandit_captain', 'Bandit Captain', 2, 'Scarred, clever and well armed. The others follow her because the last one who did not is buried.', { m: { atk: 1.1, def: 1.1 }, loot: 'loot_bandit' }),
  foe('dire_wolf', 'Dire Wolf', 2, 'A wolf the size of a pony, with a bite that cracks shields.', { m: { hp: 1.1, atk: 1.1, spd: 1.1, def: 0.85 }, weak: ['fire'], loot: 'loot_beast' }),
  foe('grave_ghoul', 'Grave Ghoul', 2, 'A grey, starved thing that eats the dead and would like to start on you.', { element: 'death', evil: true, m: { atk: 1.15, def: 0.85 }, weak: ['light', 'fire'], resist: ['death'], loot: 'loot_undead' }),
  foe('cultist', 'Cultist', 2, 'Robed, chanting, and certain that something below is listening.', { element: 'shadow', m: { hp: 0.85, atk: 1.1 }, weak: ['light'], loot: 'loot_arcane' }),
  foe('frost_wolf', 'Frost Wolf', 2, 'White fur, blue eyes, and breath that leaves rime on your armor.', { element: 'ice', m: { spd: 1.15 }, weak: ['fire'], resist: ['ice'], loot: 'loot_beast' }),
  foe('bog_lurker', 'Bog Lurker', 2, 'A mud-colored ambusher that waits under still water for something to step close.', { element: 'water', m: { hp: 1.15, spd: 0.85 }, weak: ['fire', 'lightning'], resist: ['water'], loot: 'loot_beast' }),
  // ---------------------------------------------------------------- level 3–5: tier II
  foe('knight', 'Knight', 3, 'Plate, shield and training. A sworn sword who has fought real battles.', { element: 'metal', m: { def: 1.25, spd: 0.85 }, weak: ['lightning'], resist: ['precision'], loot: 'loot_t2' }),
  foe('duelist', 'Duelist', 3, 'A fencer who fights for coin and pride, and is very good at both.', { m: { spd: 1.2, def: 0.85, atk: 1.1 }, loot: 'loot_t2' }),
  foe('assassin', 'Assassin', 3, 'You only notice the knife after it has moved. Someone paid well for this.', { element: 'shadow', m: { hp: 0.85, atk: 1.2, spd: 1.2 }, weak: ['light'], loot: 'loot_bandit' }),
  foe('troll', 'Troll', 3, 'Knotted green muscle that closes its own wounds. Fire makes it hesitate.', { element: 'nature', m: { hp: 1.25, atk: 1.1, spd: 0.8 }, weak: ['fire'], loot: 'loot_beast' }),
  foe('wraith', 'Wraith', 3, 'A cold shape of grief and hatred. Steel passes through it like mist.', { element: 'death', evil: true, m: { hp: 0.85, spd: 1.1 }, weak: ['light', 'spirit'], resist: ['melee', 'death'], loot: 'loot_undead' }),
  foe('dragon_cultist', 'Dragon Cultist', 3, 'A zealot with scale tattoos who breathes sparks and prays to wings.', { element: 'fire', m: { atk: 1.15 }, weak: ['ice', 'water'], resist: ['fire'], loot: 'loot_arcane' }),
  foe('ash_salamander', 'Ash Salamander', 3, 'A glowing lizard that drips cinders and burns what it bites.', { element: 'fire', m: { def: 1.1 }, weak: ['water', 'ice'], resist: ['fire'], loot: 'loot_beast' }),
  foe('sea_serpent', 'Sea Serpent', 4, 'Coils thicker than a man, rising out of black water with a sound like surf.', { element: 'water', m: { hp: 1.2, spd: 0.9 }, weak: ['lightning'], resist: ['water', 'fire'], loot: 'loot_beast' }),
  foe('ogre_warlord', 'Ogre Warlord', 4, 'A huge brute in mismatched armor who has eaten the last three challengers.', { element: 'earth', m: { hp: 1.2, atk: 1.2, spd: 0.8 }, weak: ['mind', 'precision'], loot: 'loot_t2' }),
  foe('lich_acolyte', 'Lich Acolyte', 4, 'A necromancer halfway to undeath, wearing a phylactery shard on a chain.', { element: 'death', evil: true, m: { hp: 0.85, atk: 1.2 }, weak: ['light', 'melee'], resist: ['death', 'shadow'], loot: 'loot_arcane' }),
  foe('wyvern', 'Wyvern', 4, 'A two-legged drake with a poisoned tail, diving out of the dark.', { element: 'air', m: { spd: 1.2, def: 0.9 }, weak: ['ranged', 'ice'], resist: ['earth'], loot: 'loot_beast' }),
  foe('void_spawn', 'Void Spawn', 4, 'Something that should not have edges, leaking through a crack in the world.', { element: 'void', evil: true, m: { atk: 1.15, def: 0.85 }, weak: ['light', 'spirit'], resist: ['mind', 'void'], loot: 'loot_arcane' }),
  foe('young_dragon', 'Young Dragon', 5, 'Barely grown and already hoarding. Its fire is still learning to be patient.', { element: 'fire', m: { hp: 1.2, atk: 1.15, def: 1.1 }, weak: ['ice'], resist: ['fire'], loot: 'loot_t3' }),
  foe('death_knight', 'Death Knight', 5, 'A knight who swore an oath to death itself and kept it after dying.', { element: 'death', evil: true, m: { def: 1.2, hp: 1.1, spd: 0.9 }, weak: ['light'], resist: ['death', 'melee'], loot: 'loot_undead' }),
  // ---------------------------------------------------------------- level 6–12: tiers III–IV
  foe('stone_golem', 'Stone Golem', 6, 'A slab-built guardian with a rune for a heart. It will stand here forever.', { element: 'earth', m: { hp: 1.2, def: 1.25, spd: 0.75 }, weak: ['sound', 'heavy'], resist: ['fire', 'ranged'], loot: 'loot_t3' }),
  foe('drowned_thrall', 'Drowned Thrall', 6, 'A swollen corpse that walks out of the water, still praying.', { element: 'water', evil: true, m: { hp: 1.15, spd: 0.85 }, weak: ['lightning', 'fire'], resist: ['water'], loot: 'loot_undead' }),
  foe('reef_stalker', 'Reef Stalker', 7, 'A spined, many-jawed hunter of flooded passages.', { element: 'water', m: { spd: 1.15, atk: 1.1 }, weak: ['lightning'], resist: ['water'], loot: 'loot_beast' }),
  foe('deep_crawler', 'Deep Crawler', 7, 'A blind, armored centipede as long as a wagon. It hunts by tremor.', { element: 'earth', m: { def: 1.2, spd: 0.9 }, weak: ['light', 'sound'], loot: 'loot_beast' }),
  foe('ash_drake', 'Ash Drake', 8, 'A wingless cousin of dragons that swims through cinders.', { element: 'fire', m: { atk: 1.15, hp: 1.05 }, weak: ['ice', 'water'], resist: ['fire'], loot: 'loot_beast' }),
  foe('bone_colossus', 'Bone Colossus', 9, 'A tower of fused skeletons, a hundred jaws chattering at once.', { element: 'death', evil: true, m: { hp: 1.25, spd: 0.75 }, weak: ['light', 'heavy'], resist: ['ranged', 'death'], loot: 'loot_undead' }),
  foe('rune_sentinel', 'Rune Sentinel', 9, 'An ancient dwarven construct of iron plates and glowing script.', { element: 'metal', m: { def: 1.25, spd: 0.85 }, weak: ['sound', 'lightning'], resist: ['fire', 'ice', 'ranged'], loot: 'loot_arcane' }),
  foe('magma_elemental', 'Magma Elemental', 10, 'Living rock, molten at the seams. The air bends around it.', { element: 'fire', m: { hp: 1.15, atk: 1.1, spd: 0.85 }, weak: ['water', 'ice'], resist: ['fire', 'earth'], loot: 'loot_t4' }),
  foe('crypt_horror', 'Crypt Horror', 11, 'A patchwork of the dead, stitched by a mind that has forgotten what a body is for.', { element: 'death', evil: true, m: { atk: 1.2, def: 0.9 }, weak: ['light', 'fire'], resist: ['death'], loot: 'loot_undead' }),
  foe('shadow_stalker', 'Shadow Stalker', 11, 'A hunter made of the dark between torches. It goes for the light first.', { element: 'shadow', m: { spd: 1.25, hp: 0.85, atk: 1.1 }, weak: ['light'], resist: ['shadow', 'ranged'], loot: 'loot_t4' }),
  foe('wyrm_guard', 'Wyrm Guard', 12, 'A scaled warrior bred and sworn to guard a dragon’s sleep.', { element: 'fire', m: { def: 1.15, atk: 1.1 }, weak: ['ice'], resist: ['fire'], loot: 'loot_t4' }),
  // ---------------------------------------------------------------- level 13–20: tiers V–VI
  foe('elder_wraith', 'Elder Wraith', 13, 'Centuries of hate wearing a crown of frost. Its touch empties the mind.', { element: 'death', evil: true, m: { spd: 1.15, hp: 0.9 }, weak: ['light', 'spirit'], resist: ['melee', 'death', 'ice'], loot: 'loot_undead' }),
  foe('iron_juggernaut', 'Iron Juggernaut', 14, 'A war engine the size of a house, still following its last order.', { element: 'metal', m: { hp: 1.2, def: 1.25, spd: 0.75 }, weak: ['lightning', 'sound'], resist: ['ranged', 'precision'], loot: 'loot_t5' }),
  foe('fire_giant', 'Fire Giant', 15, 'A smith-king of the deep fires, swinging a hammer made from a bell.', { element: 'fire', m: { hp: 1.2, atk: 1.15, spd: 0.8 }, weak: ['ice', 'water'], resist: ['fire'], loot: 'loot_t5' }),
  foe('abyssal_knight', 'Abyssal Knight', 16, 'A knight whose armor is full of nothing at all. It speaks in your own voice.', { element: 'void', evil: true, m: { def: 1.15 }, weak: ['light'], resist: ['void', 'mind'], loot: 'loot_t5' }),
  foe('bone_dragon', 'Bone Dragon', 17, 'A dragon that died and refused to stop. Grave-fire burns in its ribs.', { element: 'death', evil: true, m: { hp: 1.2, atk: 1.15, spd: 0.9 }, weak: ['light', 'heavy'], resist: ['death', 'fire'], loot: 'loot_undead' }),
  foe('void_horror', 'Void Horror', 18, 'A wound in reality that learned to hunt. Looking at it costs you something.', { element: 'void', evil: true, m: { atk: 1.2, def: 0.85 }, weak: ['light', 'spirit'], resist: ['void', 'mind', 'shadow'], loot: 'loot_arcane' }),
  foe('ash_titan', 'Ash Titan', 19, 'A walking mountain of cinders from the age before the gods.', { element: 'fire', m: { hp: 1.25, spd: 0.75 }, weak: ['ice', 'water'], resist: ['fire', 'earth'], loot: 'loot_t6' }),
  foe('soul_reaver', 'Soul Reaver', 20, 'Morrowen’s rejected harvester, still reaping with a scythe of black glass.', { element: 'death', evil: true, m: { atk: 1.2, spd: 1.1, hp: 0.9 }, weak: ['light'], resist: ['death', 'shadow'], loot: 'loot_t6' }),
  // ---------------------------------------------------------------- named dungeon bosses
  foe('old_harrow', 'Old Harrow, the Greywood King', 4, 'A one-eyed bandit lord who has ruled the Greywood’s outlaws for twenty years from a throne of stolen strongboxes.', { named: true, m: { hp: 1.2, atk: 1.1, def: 1.1 }, weak: ['mind'], loot: 'loot_bandit' }),
  foe('captain_saltjaw', 'Captain Saltjaw', 4, 'A smuggler captain with a jaw of riveted iron and a cutlass for every grudge.', { element: 'water', named: true, m: { hp: 1.15, spd: 1.15 }, weak: ['lightning'], loot: 'loot_bandit' }),
  foe('barrow_king', 'The Barrow King', 7, 'A chieftain of the old north, frozen on his throne, who wakes whenever his grave is robbed.', { element: 'ice', named: true, evil: true, m: { hp: 1.25, def: 1.15, spd: 0.85 }, weak: ['fire', 'light'], resist: ['ice', 'death'], loot: 'loot_undead' }),
  foe('thornmother', 'The Thornmother', 7, 'An elven garden-spirit gone feral: a cathedral of briars around a heart of green fire.', { element: 'nature', named: true, m: { hp: 1.25, atk: 1.1, spd: 0.8 }, weak: ['fire', 'metal'], resist: ['nature', 'water'], loot: 'loot_beast' }),
  foe('drowned_hierophant', 'The Drowned Hierophant', 10, 'High priest of a sunken god, preaching to a congregation of the drowned for three hundred years.', { element: 'water', named: true, evil: true, m: { hp: 1.2, atk: 1.15 }, weak: ['lightning', 'light'], resist: ['water', 'mind'], loot: 'loot_arcane' }),
  foe('deep_warden', 'The Deep Warden', 13, 'A dwarven-forged colossus that guards the sealed halls of Hammerdeep and the thing that was sealed in them.', { element: 'metal', named: true, m: { hp: 1.25, def: 1.25, spd: 0.75 }, weak: ['lightning', 'sound'], resist: ['fire', 'ranged', 'precision'], loot: 'loot_t4' }),
  foe('cinderwing', 'Cinderwing the Elder', 16, 'A red dragon old enough to remember the forging of the first crown, coiled on a hoard of melted kingdoms.', { element: 'fire', named: true, m: { hp: 1.25, atk: 1.2, def: 1.1 }, weak: ['ice'], resist: ['fire', 'ranged'], loot: 'loot_t5' }),
  foe('void_herald', 'The Void Herald', 19, 'A tall, polite absence that announces the end of the world, and is early.', { element: 'void', named: true, evil: true, m: { hp: 1.15, atk: 1.2, spd: 1.1 }, weak: ['light', 'spirit'], resist: ['void', 'mind', 'shadow'], loot: 'loot_arcane' }),
  foe('hollow_king', 'The Hollow King', 20, 'The first ruler of the dead, deposed by Morrowen and buried under his own necropolis. He wants his crown back.', { element: 'death', named: true, evil: true, m: { hp: 1.25, atk: 1.15, def: 1.15 }, weak: ['light'], resist: ['death', 'shadow', 'mind'], loot: 'loot_t6' }),
]);
