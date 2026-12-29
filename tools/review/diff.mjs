import pixelmatch from 'pixelmatch'
import {PNG} from 'pngjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const [a,b]=process.argv.slice(2).map(p=>PNG.sync.read(readFileSync(p)))
const {width,height}=a
assert.deepEqual([width,height],[b.width,b.height],'different dimensions')
const diff=new PNG({width,height})
const count=pixelmatch(a.data,b.data,diff.data,width,height,{threshold:0,includeAA:true})
mkdirSync('tools/review/reports',{recursive:true})
writeFileSync('tools/review/reports/diff.png',PNG.sync.write(diff))
console.log({width,height,changedPixels:count})
if(count)process.exitCode=1
