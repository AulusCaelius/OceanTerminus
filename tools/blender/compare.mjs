// Optional native verification: decode saved frames with ffmpeg without touching either PNG.
import {execFileSync} from 'node:child_process'
import {readFileSync, writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../../validation/blender/',import.meta.url))
const dirs=process.argv.slice(2)
assert(dirs.length===2 && dirs.every(s=>/^[a-zA-Z0-9_-]+\/pass-\d+$/.test(s)),
       'Pass two validation paths, e.g. v3/pass-01 v4/pass-01')
const [before,after]=dirs
const shots=dir=>JSON.parse(readFileSync(root+dir+'/shots.json'))
function load(dir,name) {
  return execFileSync('ffmpeg',['-v','error','-threads','1','-i',root+dir+'/'+name+'.png',
    '-frames:v','1','-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:64*1024**2})
}
const hash=b=>createHash('sha256').update(b).digest('hex')
const report={before,after,pixelFormat:'rgba8',frames:{}}
const target=shots(after)
for(const shot of shots(before)) {
  const name=shot[0]
  const other=target.find(x=>x[0]===name)
  if(!other) continue
  assert.deepEqual(other,shot)
  const a=load(before,name),b=load(after,name)
  const w=shot[5],h=shot[6]
  assert.equal(a.length,4*w*h)
  assert.equal(b.length,a.length)
  let sum=0, max=0, changed=0, over4=0
  for(let i=0;i<a.length;i+=4) {
    let d=0
    for(let k=0;k<4;k++) {
      const diff=Math.abs(a[i+k]-b[i+k])
      sum+=diff
      d=Math.max(d,diff)
    }
    if(d) changed++
    if(d>4) over4++
    max=Math.max(max,d)
  }
  report.frames[name]={width:w,height:h,pixels:w*h,changed,over4,max,
    meanAbsolute:+(sum/a.length).toFixed(8),beforeRGBA:hash(a),afterRGBA:hash(b)}
}
assert(Object.keys(report.frames).length>0)
const path=root+'compare-'+dirs.map(x=>x.replace('/','-')).join('-')+'.json'
const json=JSON.stringify(report,null,2)+'\n'
writeFileSync(path,json)
console.log(path)
console.table(Object.fromEntries(Object.entries(report.frames).map(([name,{beforeRGBA,afterRGBA,...stats}])=>[name,stats])))
