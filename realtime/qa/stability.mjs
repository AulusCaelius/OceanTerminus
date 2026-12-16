import {openBrowser,root} from './browser.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const [name='stability-'+Date.now(),rounds='3',repeat='6']=process.argv.slice(2)
assert(/^[a-z0-9_-]+$/i.test(name)&&+repeat>=2&&+rounds>=0)
mkdirSync(root+'/validation/performance',{recursive:true})
const path=root+'/validation/performance/'+name+'.json'
const {page,browser,device,events}=await openBrowser({width:1920,height:1080})
const location=(process.env.PREVIEW||'http://127.0.0.1:4176')+'/?qa=1&ui=0&scale=1&quality=high'
const result={device,location,events,passes:[],cycles:[],passed:false}
writeFileSync(path,'{}',{flag:'wx'})
const store=()=>writeFileSync(path,JSON.stringify(result,null,2))
try{
 await page.goto(location)
 await page.waitForFunction(()=>window.ocean?.ready)
 const cdp=await page.context().newCDPSession(page)
 await cdp.send('Performance.enable')
 async function sample(){
   await cdp.send('HeapProfiler.collectGarbage')
   const {metrics}=await cdp.send('Performance.getMetrics')
   const r=Object.fromEntries(metrics.filter(m=>['Nodes','Documents','JSEventListeners','JSHeapUsedSize','JSHeapTotalSize'].includes(m.name)).map(m=>[m.name,m.value]))
   const state=await page.evaluate(()=>{
     const s=window.ocean.read()
     return {gpu:s.memory,programs:s.programs,glError:document.querySelector('canvas').getContext('webgl2').getError()}
   })
   assert.equal(state.glError,0)
   return {...r,...state}
 }
 // Each pass visits every fixed camera, all quality levels and all film cuts.
 // End at the exact same pose / preset so lazily created objects are comparable.
 for(let i=0;i<+repeat;i++){
   const r=await page.evaluate(async()=>{
     const api=window.ocean
     api.pause(true)
     let frames=0
     const step=()=>new Promise(done=>requestAnimationFrame(()=>{frames++;done()}))
     for(const q of ['high','medium','low']){
       api.applyQuality(q)
       for(const v of api.views){api.shoot(v.id);await step()}
     }
     api.applyQuality('high')
     for(const [t] of api.film){api.filmAt(t+.35,t>50?20.5:t<15?6.25:17.45);await step()}
     for(const t of [6.25,15,17.45,18.48,20.5,15]){api.setTime(t);await step()}
     api.shoot('platform');await step()
     return frames
   })
   const info=await sample()
   result.passes.push({r,...info});store()
   console.log('pass',i,r,info.JSHeapUsedSize,info.gpu,info.programs)
 }
 for(let i=0;i<+rounds;i++){
   const data=await page.evaluate(async i=>{
     const api=window.ocean
     api.filmAt(0,[15,17.45,20.5][i%3]);api.pause(false)
     const start=performance.now()
     const times=[],shots=[],counts=new Set()
     let prev,prevId=-1
     await new Promise(ok=>{
       function step(){
         const now=performance.now(),s=api.read()
         if(prev!==undefined)times.push(now-prev)
         prev=now
         if(s.shot!==prevId){
           prevId=s.shot
           shots.push([s.shot,s.sceneName,s.railTime,s.hallOpen,s.train.x])
         }
         counts.add([s.memory.geometries,s.memory.textures,s.programs].join('/'))
         if(s.railTime>=82||now-start>120000)ok()
         else requestAnimationFrame(step)
       }
       requestAnimationFrame(step)
     })
     api.pause(true)
     times.sort((a,b)=>a-b)
     const duration=times.reduce((x,y)=>x+y,0)/1000
     return {hour:api.read().hour,frames:times.length,duration,fps:times.length/duration,p99:times[Math.floor(times.length*.99)],
       maxMs:times.at(-1),over50:times.filter(t=>t>50).length,shots,counts:[...counts],expected:api.film.length}
   },i)
   const info=await sample()
   result.cycles.push({...data,...info});store()
   console.log('cycle',i,data.fps,data.shots.length,info.JSHeapUsedSize,info.gpu,info.programs)
   assert.equal(data.shots.length,data.expected+1)
   assert.deepEqual(data.shots.map(s=>s[0]),Array.from({length:data.expected+1},(_,j)=>j%data.expected))
 }
 const all=[...result.passes,...result.cycles]
 const first=all[0]
 for(const p of all.slice(1)) {
   assert.deepEqual(p.gpu,first.gpu)
   assert.equal(p.programs,first.programs)
   assert.equal(p.JSEventListeners,first.JSEventListeners)
   assert.equal(p.Documents,first.Documents)
 }
 result.deltaHeap=all.at(-1).JSHeapUsedSize-first.JSHeapUsedSize
 assert(result.deltaHeap<8*1024*1024,'retained heap growth over 8 MiB')
 assert.deepEqual(events,[])
 result.passed=true
}finally{store();await browser.close()}
