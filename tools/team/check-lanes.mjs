#!/usr/bin/env node
/**
 * Which files did a development branch change outside its lane?  node tools/team/check-lanes.mjs <art|world|ui|qa> [ref=HEAD]
 * Compares <ref> with where it left the integration branch. Exits 1 if anything outside the lane changed, so the lead looks before merging.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const cfg = JSON.parse(fs.readFileSync(new URL('./lanes.json', import.meta.url), 'utf8'));
const glob = p => new RegExp(`^${p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\//g, '\u0000').replace(/\*\*/g, '\u0001').replace(/\*/g, '[^/]*').replace(/\u0000/g, '(?:.*/)?').replace(/\u0001/g, '.*')}$`);
export const ownerOf = file => cfg.order.map(n => cfg.lanes[n]).find(l => l.paths.some(p => glob(p).test(file)))?.owner ?? 'lead';

const [lane, ref = 'HEAD'] = process.argv.slice(2);
if (!['art', 'world', 'ui', 'qa'].includes(lane)) { console.error('usage: check-lanes.mjs <art|world|ui|qa> [ref]'); process.exit(2); }
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
let base;
try { base = git('merge-base', `origin/${cfg.base}`, ref); } catch { console.error(`fetch origin/${cfg.base} first`); process.exit(2); }
const files = git('diff', '--name-only', base, ref).split('\n').filter(Boolean);
const outside = files.filter(f => ownerOf(f) !== lane);
console.log(`${files.length} file(s) changed by ${lane}; ${outside.length} outside its lane`);
for (const f of outside) console.log(`  ${f}  (belongs to ${ownerOf(f)})`);
process.exit(outside.length ? 1 : 0);
