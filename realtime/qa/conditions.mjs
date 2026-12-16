// Recheck the ordinary public page separately. Effects-off runs are isolated
// diagnostics and are never inserted into the main twelve-condition table.
import {openBrowser,root} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {freemem,loadavg,platform} from 'node:os'
import assert from 'node:assert/strict'

const [name,mode='public',seconds=mode==='public'?'96.731':'10']=process.argv.slice(2)
assert(/^[A-Za-z0-9_-]+$/.test(name||'')&&['public','diagnostic'].includes(mode))
const duration=Number(seconds)*1000
assert(duration>1000)
const dir=root+'/validation/performance/'+name
mkdirSync(dir)
function environment(){
  const state={time:new Date().toISOString(),free:freemem(),load:loadavg()}
  if(platform()==='darwin'){
    try{
      const v=execFileSync('/usr/bin/osascript',['-l','JavaScript','-e','ObjC.import("Foundation"); $.NSProcessInfo.processInfo.thermalState'],{encoding:'utf8'})
      state.thermal=['nominal','fair','serious','critical'][Number(v)]
      state.memory=execFileSync('memory_pressure',['-Q'],{encoding:'utf8'}).trim().split('\n').at(-1)
    }catch{state.thermal='unknown'}
  }
  return state
}
const diagnostic=mode==='diagnostic'
const location=(process.env.PREVIEW||'http://127.0.0.1:4176')+'/'+(diagnostic?'?qa=1&ui=0&scale=2&quality=high':'')
const {page,browser,device,events}=await openBrowser({width:1440,height:932,dpr:2})
const report={location,device,events,mode,duration,columns:['wallMs','rAFms','width','height','calls','triangles','programs'],runs:[],passed:false}
const save=()=>writeFileSync(dir+'/index.json',JSON.stringify(report,null,2))
function stats(rows){
  const d=rows.map(r=>r[0]).sort((a,b)=>a-b)
  const avg=v=>v.reduce((s,x)=>s+x,0)/v.length,round=v=>+v.toFixed(2)
  const buffers={}
  for(const row of rows){
    const key=row[2]+'×'+row[3]
    buffers[key]=(buffers[key]||0)+1
  }
  return {frames:d.length,buffers,fps:round(1000/avg(d)),low:round(1000/avg(d.slice(-Math.ceil(d.length*.01)))),
    rAFfps:round(1000/avg(rows.map(r=>r[1]))),meanMs:round(avg(d)),p99:d[Math.ceil(d.length*.99)-1],max:d.at(-1),
    over33:d.filter(t=>t>1000/30).length,over50:d.filter(t=>t>50).length}
}
try{
  await page.goto(location)
  await page.waitForSelector('#load[hidden]',{state:'attached',timeout:30000})
  if(!diagnostic){
    assert(await page.evaluate(()=>!window.ocean))
    await page.locator('[data-do="train"]').click()
    assert(await page.locator('[data-do="train"]').isDisabled())
    await page.waitForTimeout(5000)
  }else{
    await page.waitForFunction(()=>window.ocean?.ready)
    await page.waitForTimeout(3800)
  }
  const tests=diagnostic?['full','no-bloom','no-ao','no-mirror','full','no-mirror','no-ao','no-bloom','full']:['regular']
  for(const [id,test]of tests.entries()){
    if(diagnostic){
      await page.evaluate(test=>{
        const api=window.ocean
        api.applyQuality('high',test==='no-mirror'?'low':'high')
        api.effects({ao:test!=='no-ao',bloom:test!=='no-bloom'})
        api.seek(3);api.pause(false)
      },test)
      await page.waitForTimeout(1850)
    }
    const before=environment()
    const data=await page.evaluate(async ({diagnostic,duration})=>{
      const api=window.ocean,canvas=document.querySelector('#world canvas'),gl=canvas.getContext('webgl2')
      if(diagnostic){api.pause(true);api.seek(5);api.pause(false)}
      const state=()=>diagnostic?api.read():{
        quality:document.querySelector('#quality').value,reflection:document.querySelector('#reflection').value,
        auto:document.querySelector('#auto').checked,resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],
        train:document.querySelector('[data-do=train]').textContent.trim(),
      }
      const start=state(),rows=[]
      await new Promise(done=>{
        let origin,prior,stamp
        function frame(t){
          const now=performance.now(),s=api?.read()
          if(prior!==undefined)rows.push([+(now-prior).toFixed(3),+(t-stamp).toFixed(3),
            gl.drawingBufferWidth,gl.drawingBufferHeight,s?.render.calls,s?.render.triangles,s?.programs])
          else origin=now
          prior=now;stamp=t
          if(now-origin>=duration)done()
          else requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      })
      const end=state()
      return {start,end,glError:gl.getError(),rows}
    },{diagnostic,duration})
    const after=environment()
    assert.equal(data.glError,0)
    assert(!events.length,JSON.stringify(events))
    if(diagnostic){
      for(const s of [data.start,data.end]){
        assert.deepEqual(s.settings.resolution,[2880,1864]);assert.equal(s.settings.samples,4)
        assert.equal(s.adaptive,false)
        assert.equal(s.settings.reflection,test==='no-mirror'?'low':'high')
        assert.equal(s.settings.ambientTaps,test==='no-ao'?0:12)
        assert.equal(s.settings.bloom,test!=='no-bloom')
      }
    }else{
      for(const s of [data.start,data.end])assert(s.quality==='high'&&s.reflection==='high'&&s.auto)
      assert.notEqual(data.start.train,data.end.train)
      await page.screenshot({path:dir+'/real.png'})
    }
    const summary={id,test,before,after,...stats(data.rows)}
    writeFileSync(dir+'/'+id+'-'+test+'.json',JSON.stringify(data))
    report.runs.push(summary);save()
    console.log(id,test,summary.fps,summary.low,summary.max,summary.buffers,before.thermal,after.thermal)
  }
  report.passed=true
}finally{save();await browser.close()}
