import { content, type Effect } from '../schemas';

/**
 * Loot tables (§18). Only WORLD.md ids (items, potions, weapons, iron, ingredients) plus gold and `egg: '*'`
 * (the region's egg pool). Inside a delve every roll is CARRIED until extraction; gold scales with depth.
 * Gold anchors: commoner ~15/season, fine weapon ~60, Unique ~600.
 */
const g = (amount: number): Effect[] => [{ op: 'gold', amount }];
const it = (id: string, qty = 1): Effect[] => [{ op: 'item', id, qty }];
const po = (id: string, qty = 1): Effect[] => [{ op: 'potion', id, qty }];
const ing = (id: string, qty = 1): Effect[] => [{ op: 'ingredient', id, qty }];
const iron = (qty: number): Effect[] => [{ op: 'material', id: 'iron', qty }];
const wp = (id: string): Effect[] => [{ op: 'weapon', id }];
const egg: Effect[] = [{ op: 'egg', id: '*' }];
const e = (weight: number, effects: Effect[]) => ({ weight, effects });

export default content('lootTable', [
  { id: 'loot_t1', entries: [
    e(30, g(8)), e(15, g(15)), e(8, it('torch', 2)), e(8, it('rations', 2)), e(6, po('healing_draught')),
    e(6, ing('emberroot', 2)), e(6, ing('silverleaf', 2)), e(6, iron(1)), e(4, it('rope')), e(3, wp('dagger')),
    e(3, it('silver_ring')), e(2, it('lockpicks')), e(2, it('map_fragment')), e(1, it('old_tome')),
  ] },
  { id: 'loot_t2', entries: [
    e(2, it('apothecary_folio')), e(2, it('chronicle_of_kings')), e(2, it('longsword_blueprints')), e(2, wp('apprentice_wand')), e(2, wp('study_grimoire')),
    e(28, g(20)), e(14, g(35)), e(8, iron(2)), e(6, po('healing_draught')), e(5, po('stamina_tonic')), e(4, po('antidote')),
    e(5, ing('bloodmoss', 2)), e(5, ing('silverleaf', 3)), e(4, it('pearl')), e(4, it('silver_ring')), e(3, it('lantern')),
    e(3, wp('iron_sword')), e(3, wp('hunting_bow')), e(2, wp('iron_spear')), e(2, wp('oak_staff')), e(2, it('old_tome')),
    e(3, it('map_fragment')), e(2, it('lockpicks')), e(2, it('climbing_gear')), e(1, egg),
  ] },
  { id: 'loot_t3', entries: [
    e(2, it('wand_makers_notes')), e(2, it('atlas_of_the_high_peaks')), e(2, wp('rowan_wand')), e(2, wp('quickblade')), e(2, wp('scribes_circlet')),
    e(26, g(45)), e(12, g(80)), e(8, iron(4)), e(5, it('gemstone')), e(5, it('pearl')), e(5, po('mana_tonic')),
    e(4, po('fire_bomb')), e(4, po('glow_draught')), e(4, po('healing_draught', 2)), e(3, wp('steel_sword')), e(2, wp('greatsword')),
    e(2, wp('war_hammer')), e(2, wp('battle_axe')), e(3, it('old_tome')), e(3, it('reagent_pouch')), e(3, it('fine_wine')),
    e(3, ing('bloodmoss', 3)), e(2, egg),
  ] },
  { id: 'loot_t4', entries: [
    { weight: 2, effects: it('codex_of_ember_crowns'), pity: 30 }, e(2, it('masterwork_folio')), e(2, wp('iron_bound_grimoire')), e(2, wp('starglass_wand')),
    e(24, g(90)), e(12, g(150)), e(7, iron(6)), e(6, it('gemstone', 2)), e(5, po('mana_tonic', 2)), e(4, po('veil_elixir')),
    e(4, po('sleeping_draught')), e(4, po('healing_draught', 2)), e(3, wp('steel_sword')), e(3, wp('war_hammer')), e(3, wp('greatsword')),
    e(4, it('old_tome')), e(2, it('forbidden_codex')), e(3, it('reagent_pouch', 2)), e(3, egg), e(3, it('pearl', 2)),
  ] },
  { id: 'loot_t5', entries: [
    { weight: 2, effects: it('drowned_libram'), pity: 30 }, e(2, wp('archmage_codex')), e(2, wp('bloodstone_amulet')),
    e(24, g(160)), e(12, g(260)), e(7, it('gemstone', 3)), e(6, iron(8)), e(5, po('veil_elixir')), e(5, po('mana_tonic', 2)),
    e(5, po('healing_draught', 3)), e(4, po('fire_bomb', 2)), e(3, wp('greatsword')), e(3, wp('war_hammer')), e(4, it('old_tome', 2)),
    e(3, it('forbidden_codex')), e(4, egg), e(3, it('reagent_pouch', 2)),
    ...['tidecaller_conch', 'wolfking_pelt', 'astrolabe_of_the_magi', 'gilded_ledger'].map(id => ({ ...e(1, [{ op: 'artifact', id }]), unique: id })),
  ] },
  { id: 'loot_t6', entries: [
    e(24, g(300)), e(12, g(500)), e(8, it('gemstone', 4)), e(6, iron(12)), e(6, po('veil_elixir', 2)), e(6, po('healing_draught', 4)),
    e(5, po('mana_tonic', 3)), e(4, it('forbidden_codex')), e(4, it('old_tome', 2)), e(5, egg), e(3, it('pearl', 4)), e(3, wp('greatsword')),
    ...['dawnstone', 'eye_of_morrowen', 'verdant_seed', 'void_lens', 'blood_chalice', 'mask_of_many_faces', 'bell_of_quiet_hours'].map(id => ({ ...e(1, [{ op: 'artifact', id }]), unique: id })),
  ] },
  { id: 'loot_bandit', entries: [
    e(30, g(6)), e(14, g(14)), e(8, it('rations', 2)), e(6, wp('dagger')), e(5, it('lockpicks')), e(5, it('fine_wine')),
    e(5, it('bounty_notice')), e(4, it('silver_ring')), e(4, it('map_fragment')), e(4, it('torch', 2)), e(2, po('healing_draught')),
  ] },
  { id: 'loot_beast', entries: [
    e(25, g(6)), e(15, it('rations', 2)), e(10, ing('bloodmoss')), e(8, ing('emberroot')), e(8, ing('silverleaf')),
    e(6, po('beast_feed')), e(3, it('pearl')), e(3, egg),
  ] },
  { id: 'loot_undead', entries: [
    e(25, g(12)), e(12, g(25)), e(10, it('grave_salts')), e(8, ing('bloodmoss', 2)), e(6, it('silver_ring')), e(5, it('holy_symbol')),
    e(5, it('old_tome')), e(4, it('gemstone')), e(2, it('forbidden_codex')), e(3, po('antidote')),
  ] },
  { id: 'loot_arcane', entries: [
    e(22, g(20)), e(12, it('reagent_pouch')), e(10, po('mana_tonic')), e(8, it('old_tome')), e(8, po('glow_draught')),
    e(5, it('gemstone')), e(4, it('forbidden_codex')), e(4, po('veil_elixir')), e(4, ing('silverleaf', 2)), e(3, po('sleeping_draught')),
  ] },
  // Deep-dungeon hoards: the normal table, with a 1-in-3 chance of the dungeon's legendary artifact (each is unique).
  ...([['loot_hoard_hammerdeep', 'loot_t4', 'heart_of_the_mountain'], ['loot_hoard_cinderwing', 'loot_t5', 'crown_of_the_first_king'],
    ['loot_hoard_necropolis', 'loot_t6', 'phylactery_shard'], ['loot_hoard_void', 'loot_arcane', 'hourglass_of_ash']] as const).map(([id, base, art]) => ({
    id, entries: [e(2, [{ op: 'loot', table: base }]), { ...e(1, [{ op: 'artifact', id: art }, { op: 'loot', table: base }]), unique: art }],
  })),
]);
