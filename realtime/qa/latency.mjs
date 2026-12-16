// Localize late callbacks without putting timers, stalls or readback in the published workload.
// Separately compare two controls and a diagnostic with zero-timeout sync polls.
import {openBrowser,root} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {loadavg,freemem} from 'node:os'
import assert from 'node:assert/strict'

const [id,quality='medium',seconds='40']=process.argv.slice(2)
assert(/^[a-z0-9_-]+$/i.test(id||'')&&['low','medium','high'].includes(quality))
const ms=Number(seconds)*1000
assert(ms>=5000&&ms<=180000)
const out=root+'/validation/performance/'+id
mkdirSync(out)
const base=process.env.PREVIEW||'http://127.0.0.1:4176'
const url=base+'/?qa=1&ui=0&scale=2&quality='+quality+'&view=platform&hour=15'
const report={url,quality,ms,passes:[],passed:false}
const state=()=>({utc:new Date().toISOString(),load:loadavg(),available:freemem()})
const save=()=>writeFileSync(out+'/index.json',JSON.stringify(report,null,2))
for(const phase of ['control','fence','after']){
  const {browser,page,device,events}=await openBrowser({width:1440,height:932,dpr:2})
  const record={phase,device,events,before:state()}
  report.passes.push(record)
  save()
  try{
    await page.goto(url)
    await page.waitForFunction(()=>window.ocean?.ready,null,{timeout:40000})
    await page.waitForTimeout(5000)
    const run=await page.evaluate(async ({ms,poll})=>{
      const gl=document.querySelector('#world canvas').getContext('webgl2')
      const api=window.ocean
      const rows=[],tasks=[],queue=[]
      const observers=[]
      for(const type of ['longtask','long-animation-frame']){
        if(!PerformanceObserver.supportedEntryTypes.includes(type))continue
        const observer=new PerformanceObserver(list=>{
          for(const v of list.getEntries()){
            tasks.push({type,at:v.startTime,duration:v.duration,blocking:v.blockingDuration,renderStart:v.renderStart})
          }
        })
        observer.observe({type})
        observers.push(observer)
      }
      let epoch,stamp0,prev,begin,ready,active=0,fail=0,skipped=0,n=0
      api.pause(true)
      api.seek(5)
      const first=api.read()
      api.fixture(()=>{
        begin=performance.now()
        if(!poll){ready=begin;return}
        // Only test earlier submissions. Never request a wait or force a flush.
        while(queue.length){
          const status=gl.clientWaitSync(queue[0],0,0)
          if(status===gl.TIMEOUT_EXPIRED)break
          if(status===gl.WAIT_FAILED)fail++
          gl.deleteSync(queue.shift())
        }
        active=queue.length
        ready=performance.now()
      })
      api.pause(false)
      const fix=v=>+v.toFixed(3)
      await new Promise(done=>{
        function tick(stamp){
          const end=performance.now()
          const {render,programs}=api.read()
          if(poll){
            if(queue.length<12){
              const marker=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
              if(marker){queue.push(marker);n++}else fail++
            }else skipped++
          }
          if(prev!==undefined){
            rows.push([fix(end-epoch),fix(end-prev),fix(begin-prev),fix(ready-begin),fix(end-ready),
              fix(stamp-stamp0),fix(begin-stamp),render.calls,render.triangles,programs,poll?active:null])
          }else epoch=end
          stamp0=stamp;prev=end
          if(end-epoch<ms)requestAnimationFrame(tick)
          else done()
        }
        requestAnimationFrame(tick)
      })
      api.pause(true)
      api.fixture(undefined)
      const end=api.read()
      for(const marker of queue)gl.deleteSync(marker)
      await new Promise(r=>setTimeout(r,180))
      for(const obs of observers)obs.disconnect()
      return {epoch,first,end,rows,glError:gl.getError(),n,fail,skipped,tasks,
        columns:['msSinceStart','intervalMs','betweenCallbacksMs','pollMs','sceneSubmitMs',
          'rafDeltaMs','startMinusRafStampMs','draws','triangles','programs','pendingAtEntry'],
        supported:PerformanceObserver.supportedEntryTypes}
    },{ms,poll:phase==='fence'})
    record.after=state()
    writeFileSync(out+'/'+phase+'.json',JSON.stringify(run))
    assert.equal(run.fail,0);assert.equal(run.glError,0);assert.deepEqual(events,[])
    for(const s of [run.first,run.end]){
      assert(!s.adaptive&&s.settings.quality===quality&&s.settings.reflection===quality)
      assert.deepEqual(s.settings.resolution,[2880,1864])
    }
    const a=run.rows
    assert(a.length&&a.at(-1)[0]>=ms&&a.every(r=>Math.abs(r[1]-r[2]-r[3]-r[4])<.01))
    const summarize=idx=>{
      const values=a.map(r=>r[idx]).sort((a,b)=>a-b)
      return {median:values[Math.ceil(.5*values.length)-1],p99:values[Math.ceil(.99*values.length)-1],max:values.at(-1)}
    }
    const late=a.filter(r=>r[1]>1000/30)
    const slowSubmit=late.filter(r=>r[4]>16.667)
    const longWait=late.filter(r=>r[2]>1000/30)
    const rank=late.toSorted((a,b)=>b[1]-a[1])
    Object.assign(record,{frames:a.length,duration:a.at(-1)[0],fps:+(a.length*1000/a.at(-1)[0]).toFixed(2),
      late:late.length,lateWithOver16Submit:slowSubmit.length,lateWithOver33Gap:longWait.length,
      between:summarize(2),sceneSubmit:summarize(4),raf:summarize(5),interval:summarize(1),pollMs:summarize(3),
      peak:rank.slice(0,6),longTasks:run.tasks.filter(t=>t.type==='longtask').length,
      longAnimationFrames:run.tasks.filter(t=>t.type==='long-animation-frame').length,
      programs:[...new Set(a.map(r=>r[9]))]})
    if(phase==='fence'){
      assert(run.n>0)
      record.sync={inserted:run.n,skipped:run.skipped,priorPending:summarize(10),
        latePriorPending:late.filter(r=>r[10]>0).length,pending:a.filter(r=>r[10]>0).length}
    }
    save()
    console.log(phase,record.fps,record.late,record.sceneSubmit,record.between,record.sync??'')
  }finally{save();await browser.close()}
}
report.passed=true
save()
