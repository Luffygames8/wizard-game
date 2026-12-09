import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { newGame } from '../src/engine/phases';
import { migrateSave } from '../src/engine/save';
import { travel } from '../src/engine/adventure';
import { passDays } from '../src/engine/world';
import { advanceMinutes, MINUTES_PER_DAY } from '../src/engine/foundations';
import { enterDungeon, leaveDungeon, addDiscovery } from '../src/engine/dungeons';
import { addGuildProgress, guildRankName } from '../src/engine/guild';
import { learnRecipe, craftItem } from '../src/engine/crafting';
import { secureVictory, selectSuccessor, awardLegacy } from '../src/engine/succession';
import { addAchievement, recordDiscovery } from '../src/engine/meta';

function check(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const base = newGame({
  name: 'Foundation Check',
  seed: 4100,
  race: 'human',
  background: 'scholar',
  birthplace: 'aurelion',
  talent: 'gifted',
});

check(base.version === 3, 'new saves must be version 3');
check(base.mode === 'childhood', 'new lives must start in childhood mode');
check(base.player.ageStage === 'birth', 'every life must start at birth');
check(base.ageDays === 0, 'every life must start at age zero');

const beforeDay = base.day;
const beforeAge = base.ageDays;
advanceMinutes(base, MINUTES_PER_DAY * 2 + 90);
check(base.day === beforeDay + 2, 'minute calendar must advance whole days');
check(base.ageDays === beforeAge + 2, 'minute calendar must advance age consistently');

base.mode = 'dungeon';
const travelResult = travel(base, 'thornvale');
check(!travelResult.ok, 'travel must be refused in dungeon mode');

const fixtures = join(process.cwd(), 'fixtures', 'v2');
for (const name of readdirSync(fixtures)) {
  const wrapped = JSON.parse(readFileSync(join(fixtures, name), 'utf8'));
  const migrated = migrateSave(wrapped.state);
  check(!!migrated, `fixture must migrate: ${name}`);
  check(migrated.version === 3, `fixture must migrate to v3: ${name}`);
  check(Array.isArray(migrated.player.itemInstances), `fixture must have item instances: ${name}`);
  const clone = structuredClone(migrated);
  const day = clone.day;
  passDays(clone, 1);
  check(clone.day >= day, `calendar save continuity failed: ${name}`);
}

check(enterDungeon(base, { id: 'test-vault', name: 'Test Vault', category: 'vault', floors: 4 }), 'dungeon entry must work');
check(base.mode === 'dungeon', 'dungeon entry must set mode');
check(leaveDungeon(base), 'dungeon exit must work');
check(addDiscovery(base, 'Forgotten Sun Script'), 'discovery must be recorded');

addGuildProgress(base, { reputation: 160, contract: true, nonCombat: 40 });
check(guildRankName(base) === 'S', 'guild rank must reach S from 160 reputation and 40 non-combat points');

base.player.gold = 1000;
base.player.disciplines.alchemy = { rank: 3, xp: 0, accomplishments: 2 };
learnRecipe(base, 'healing_draught');
base.player.inventory.push({ id: 'herbs', qty: 2 }, { id: 'mana_crystal', qty: 1 });
check(craftItem(base, 'healing_draught').ok, 'known recipe with ingredients must craft');

const successorId = 'fixture-successor';
base.npcs[successorId] = {
  id: successorId, name: 'Ilya', race: 'human', location: base.location, role: 'apprentice',
  rel: 80, met: true, dynamic: 'apprentice', affinity: 'arcane', seed: 1, generated: true,
  morality: 10, likes: [], alive: true,
};
base.apprentices.push(successorId);
check(secureVictory(base), 'victory must secure');
check(selectSuccessor(base, successorId), 'apprentice must become successor');
check(awardLegacy(base) > 0, 'Legacy must be awarded once');
check(awardLegacy(base) === 0, 'Legacy must not be awarded twice');

check(addAchievement(base, 'first-victory'), 'achievement must unlock');
check(recordDiscovery(base, 'cross-life-seal'), 'meta discovery must be recorded');
check(base.meta.discoveries.includes('cross-life-seal'), 'meta discovery must persist');

console.log('Phase 1 foundation behavior checks passed');
