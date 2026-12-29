// Import the output of eight_ways.py join. Never execute a downloaded skill.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {PNG} from 'pngjs'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const {cell:[w,h],anchor:[ax,ay]}=read('tools/assets/standards.json').hero
const dir=process.argv[2]
const {moves,frameSize:[fw,fh],anchor:[x0,y0],qa}=read(join(dir,'set.json'))
assert.ok([fw,fh,x0,y0].every(Number.isInteger)&&fw>0&&fh>0&&fw<=512&&fh<=512)
const sides=['s','w','e','n']
function sheet(name,...counts){
  const {columns,rows}=moves[name]
  assert.ok(counts.includes(columns),name+' has '+columns+' columns')
  assert.equal(rows.length,8)
  const png=PNG.sync.read(readFileSync(join(dir,name+'.png')))
  assert.deepEqual([png.width,png.height],[fw*columns,fh*rows.length])
  return {png,rows}
}
// A breathing stand has four drawings; the first is the standing figure itself.
const idle=sheet('stand',1,4), walk=sheet('walk',8)
const first=Number(process.argv[3]??0)
assert.ok(Number.isInteger(first)&&first>=0&&first<8)
function assemble(n){
  const out=new PNG({width:w*n,height:h*4})
  out.data.fill(0)
  sides.forEach((side,row)=>{
    for(let col=0;col<n;col++){
      const {rows,png}=n===3&&col===1?idle:walk
      const phase=n===8?col:[first,0,(first+4)%8][col]
      const index=rows.indexOf(side)
      assert.ok(index>=0,'missing '+side)
      let visible=0
      for(let y=0;y<fh;y++)for(let x=0;x<fw;x++){
        const src=4*((index*fh+y)*png.width+phase*fw+x)
        if(!png.data[src+3])continue
        assert.equal(png.data[src+3],255,'partial alpha')
        const u=x+ax-x0,v=y+ay-y0
        assert.ok(u>=0&&u<w&&v>=0&&v<h,'would crop '+side+' phase '+phase)
        png.data.copy(out.data,4*((row*h+v)*out.width+col*w+u),src,src+4)
        visible++
      }
      assert.ok(visible,'empty frame')
    }
  })
  return PNG.sync.write(out)
}
const three=assemble(3), eight=assemble(8)
const out='tools/review/reports/'
mkdirSync(out,{recursive:true})
writeFileSync(out+'candidate-3.png',three)
writeFileSync(out+'candidate-8.png',eight)
writeFileSync(out+'forge.json',JSON.stringify({first,sides,qa,ticks:moves.walk.ticks},null,2))
if(qa?.status!=='pass'){console.warn('Review upstream warnings',qa);process.exitCode=1}
