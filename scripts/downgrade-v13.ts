/** Takes a version 13 save file back to version 12, for an older build: `npx vite-node scripts/downgrade-v13.ts -- in.json out.json`. The input is not changed. */
import { readFileSync, writeFileSync } from 'node:fs';
import { downgradeV13 } from '../src/core/save';

const [from, to] = (globalThis as never as { process: { argv: string[] } }).process.argv.slice(2).filter(a => a !== '--');
if (!from || !to || from === to) throw new Error('usage: downgrade-v13 <v13 save> <new file>');
writeFileSync(to, JSON.stringify(downgradeV13(JSON.parse(readFileSync(from, 'utf8')))), { flag: 'wx' });
