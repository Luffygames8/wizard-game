// Test comparison against known inputs without touching real review reports.
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {PNG} from 'pngjs'
import assert from 'node:assert/strict'
const cwd=mkdtempSync(join(tmpdir(),'review-'))
function run(script,status,...args){
  const p=spawnSync(process.execPath,[resolve('tools/review/'+script+'.mjs'),...args],{cwd,encoding:'utf8'})
  assert.equal(p.status,status,p.stderr)
  return p.stdout
}
function put(name,data){writeFileSync(join(cwd,name),data)}
try{
  const one=new PNG({width:1,height:1})
  one.data.fill(255)
  put('white.png',PNG.sync.write(one))
  one.data[0]=0
  put('cyan.png',PNG.sync.write(one))
  assert.match(run('diff',0,'white.png','white.png'),/changedPixels: 0/)
  assert.match(run('diff',1,'white.png','cyan.png'),/changedPixels: 1/)
  mkdirSync(join(cwd,'tools/assets'),{recursive:true})
  const standards='tools/assets/standards.json'
  copyFileSync(standards,join(cwd,standards))
  const {cell:[w,h],anchor:[x,y]}=JSON.parse(readFileSync(standards)).hero
  // Forge writes one stand column, or four when the figure breathes.
  for(const breath of [1,4]){
  const moves={}
  for(const [name,columns] of [['stand',breath],['walk',8]]){
    moves[name]={columns,rows:['s','se','e','ne','n','nw','w','sw']}
    const p=new PNG({width:columns,height:8})
    p.data.fill(255)
    // Red marks row*width+column; later breathing columns must never be chosen.
    for(let i=0;i<columns*8;i++)p.data[i*4]=name==='stand'?(i%columns?255:i/columns):i
    put(name+'.png',PNG.sync.write(p))
  }
  put('set.json',JSON.stringify({moves,anchor:[0,0],frameSize:[1,1],qa:{status:'pass'}}))
  run('forge',0,'.')
  for(const n of [3,8]){
    const p=PNG.sync.read(readFileSync(join(cwd,'tools/review/reports/candidate-'+n+'.png')))
    assert.deepEqual([p.width,p.height],[w*n,h*4])
    for(const [r,side] of [0,6,2,4].entries())for(let c=0;c<n;c++){
      assert.equal(p.data[4*((h*r+y)*p.width+c*w+x)],n===8?side*8+c:[side*8,side,side*8+4][c])
    }
  }
  }
  console.log('Image checks passed')
}finally{rmSync(cwd,{recursive:true,force:true})}
