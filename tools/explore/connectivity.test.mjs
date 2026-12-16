// A coarse island-wide reachability diagnostic plus a fine check on the actual
// recovered paths. Only the grid estimates a coverage ratio.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { load } from './load.mjs'

test('Connected walking surface from platform to upper torii, shrine, hill, harbour, park and Sea Candle',async()=>{
  const {ground}=await load()
  const step=.25, w=720, h=512
  const id=(x,z)=>Math.round(z/step)*w+Math.round((x+108)/step)
  const xAt=k=>(k%w)*step-108, zAt=k=>Math.floor(k/w)*step
  const heights=new Float32Array(w*h), previous=new Int32Array(w*h).fill(-1)
  let valid=0
  for(let k=0;k<heights.length;k++){
    heights[k]=ground.stand(xAt(k),zAt(k))
    if(Number.isFinite(heights[k])) valid++
  }
  const start=id(2.5,2.25)
  const queue=[start]
  const linked=(at,next)=>{
    let y=heights[at]
    for(let n=1;n<5;n++) {
      y=ground.stand(xAt(at)+(xAt(next)-xAt(at))*n*.2,zAt(at)+(zAt(next)-zAt(at))*n*.2,y)
      if(!Number.isFinite(y)) return false
    }
    return Math.abs(heights[next]-y)<=.5
  }
  previous[start]=start
  for (let i=0;i<queue.length;i++) {
    const at=queue[i]
    for(const next of [at-1,at+1,at-w,at+w]) {
      if(previous[next]!==-1 || Math.abs(heights[next]-heights[at])>.5 || !Number.isFinite(heights[next])) continue
      // A coarse edge can straddle a thin wall or the corner of a curb.
      if (!linked(at,next)) continue
      previous[next]=at
      queue.push(next)
    }
  }
  console.log('Island connectivity, 25 cm sample grid:', queue.length,'of',valid,'legal samples,',
    (queue.length/valid*100).toFixed(2)+'%')
  for (const [x,z] of [[-4.25,68.25],[-4.25,70.50],[-43.25,18.25],[-78,80],[-66,84.5],[-4,88],[42,9.75],[0,18],[-27,11]]) {
    let k=id(x,z)
    assert.ok(previous[k]!==-1,'Unreachable '+x+', '+z)
    let points=0
    for(;k!==start;k=previous[k]){
      const j=previous[k]
      let y=heights[k]
      for(let n=1;n<=5;n++){
        const a=xAt(k)+n*.2*(xAt(j)-xAt(k)),b=zAt(k)+n*.2*(zAt(j)-zAt(k))
        y=ground.stand(a,b,y)
        assert.ok(Number.isFinite(y),'5 cm fine test failed at '+a+', '+b+' towards '+x+', '+z)
        points++
      }
    }
    console.log(x,z,'traced',points,'samples at 5 cm')
  }
})
