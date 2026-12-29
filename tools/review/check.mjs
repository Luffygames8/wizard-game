import * as fc from 'fast-check'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
const out='tools/review/reports'
mkdirSync(out,{recursive:true})
const options={numRuns:500,seed:Number(process.env.FC_SEED??20261228)}
const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'})
try {
  const {shuffle,withDerivedRng,d20,weighted}=await vite.ssrLoadModule('/src/core/rng.ts')
  fc.assert(fc.property(fc.integer(),fc.string(),fc.array(fc.integer({min:-5,max:50})),(seed,key,weights)=>{
    const state={seed,rng:seed}
    const preview=()=>withDerivedRng(state,key,()=>shuffle(state,weights))
    const snapshot=[...weights]
    const result=preview()
    assert.deepEqual(preview(),result)
    assert.deepEqual(weights,snapshot)
    assert.deepEqual([...result].sort(),snapshot.sort())
    assert.throws(()=>withDerivedRng(state,key,()=>{d20(state);throw Error('cancel')}),/cancel/)
    assert.equal(state.rng,seed)
    const restored=JSON.parse(JSON.stringify(state))
    const chosen=weighted(state,weights,x=>x)
    assert.equal(weights.some(x=>x>0)?chosen>0:chosen===undefined,true)
    weighted(restored,weights,x=>x)
    assert.equal(d20(state),d20(restored))
    assert.deepEqual(state,restored)
  }),options)
  console.log('Properties passed',options)
  writeFileSync(out+'/properties.json',JSON.stringify(options))
} finally {await vite.close()}
await import('./images.mjs')
