import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { newGame } from '../src/engine/phases';
import type { GameState } from '../src/engine/types';
import { addItem } from '../src/engine/core';

const root = join(process.cwd(), 'fixtures', 'v2');
mkdirSync(root, { recursive: true });

function save(name: string, state: GameState) {
  (state as unknown as { version: number }).version = 1;
  writeFileSync(
    join(root, name),
    JSON.stringify({ game: 'arcane-life', savedAt: 1765296000000, state }, null, 2),
  );
}

function adult(name: string, race: string, lineage: string | undefined, background: string, birthplace: string, talent: string, seed: number) {
  const s = newGame({ name, seed, race, lineage, background, birthplace, talent });
  s.phase = 'adventure';
  s.ageDays = 35 * 365;
  s.day = 35 * 365;
  s.childhoodYear = 7;
  s.childStep = 'focus';
  s.player.level = 18;
  s.player.xp = 120;
  s.player.hp = 320;
  s.player.mana = 240;
  s.player.gold = 4200;
  s.player.prestige = 180;
  s.player.stats.intellect = 16;
  s.player.stats.willpower = 14;
  addItem(s, 'minor_heal', 3);
  addItem(s, 'mana_potion', 2);
  return s;
}

const fire = adult('Seren Voss', 'human', undefined, 'scholar', 'aurelion', 'gifted', 2001);
fire.player.affinities.fire = { lvl: 72, main: true };
fire.player.affinities.arcane = { lvl: 54, main: true };
fire.player.titles = ['knight'];
fire.stats.kills = 48;
save('class-fire.json', fire);

const nature = adult('Ilyra Mossward', 'elf', undefined, 'noble', 'sylvaran', 'divine', 2002);
nature.player.affinities.nature = { lvl: 84, main: true };
nature.player.affinities.water = { lvl: 61, main: true };
nature.player.affinities.earth = { lvl: 58, main: true };
nature.player.equipment.staff = 'oak_staff';
nature.player.level = 24;
save('class-nature.json', nature);

const student = newGame({
  name: 'Rowan Bell',
  seed: 2003,
  race: 'human',
  background: 'scholar',
  birthplace: 'aurelion',
  talent: 'gifted',
});
student.phase = 'academy';
student.ageDays = 16 * 365;
student.day = 16 * 365;
student.academy = {
  id: 'concordium',
  term: 3,
  step: 'free',
  grades: [26, 29],
  classmates: [],
  graduatedRank: undefined,
  year: 2,
  breaks: 0,
  status: 'enrolled',
  facultyQuality: 1.25,
  departments: ['combat', 'theory', 'enchanting', 'astral'],
};
student.location = 'aurelion';
student.player.affinities.arcane = { lvl: 48, main: true };
student.player.affinities.fire = { lvl: 35, main: true };
student.player.level = 8;
addItem(student, 'apprentice_robe');
student.player.equipment.robe = 'apprentice_robe';
save('enrolled-student.json', student);

const guild = adult('Mara Flint', 'dwarf', undefined, 'merchant', 'khazgrund', 'common', 2004);
guild.location = 'khazgrund';
guild.player.affinities.earth = { lvl: 42, main: true };
guild.player.affinities.fire = { lvl: 38, main: true };
guild.player.level = 12;
guild.player.prestige = 95;
guild.stats.deeds = 31;
guild.stats.kills = 20;
guild.contracts = {
  loc: 'khazgrund',
  day: guild.day,
  list: [{
    id: 'guild-contract-cave',
    title: 'Clear the old quarry',
    enemy: 'goblin',
    pay: 640,
    days: 4,
    desc: 'Guild fixture contract.',
    morality: 5,
    evil: false,
  }],
};
save('guild-member.json', guild);

const delve = adult('Neris Vale', 'human', undefined, 'mercenary', 'thornvale', 'prodigy', 2005);
delve.location = 'greywood';
delve.ageDays = 22 * 365;
delve.day = 22 * 365;
delve.player.level = 15;
delve.combat = {
  enemy: 'wolf',
  name: 'Ashfang Wolf',
  ehp: 74,
  emax: 74,
  eatk: 13,
  edef: 7,
  log: ['The Ashfang Wolf emerges.'],
  shield: 0,
  stunned: 0,
  dot: 0,
  dotTurns: 0,
  usedUndying: false,
  context: 'encounter',
  turn: 3,
  fx: undefined,
  over: undefined,
};
save('mid-delve.json', delve);

console.log(`Generated 5 v2 fixtures in ${root}`);
