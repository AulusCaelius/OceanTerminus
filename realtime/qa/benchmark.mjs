import { openBrowser, root } from './browser.mjs'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { freemem, totalmem, cpus, platform, release, loadavg } from 'node:os'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const [id='bench-'+Date.now(), filters='all',seconds='normal', warm='5', policy='fixed'] = process.argv.slice(2)
assert(['fixed','adaptive'].includes(policy))
const daily=policy==='adaptive', compact=process.env.OCEAN_HDR==='compact'
const loadState=()=>({time:new Date().toISOString(),freeRAM:freemem(),load:loadavg()})
assert(/^[a-z0-9_-]+$/i.test(id))
const directory=root+'/validation/performance/'+id
mkdirSync(root+'/validation/performance',{recursive:true})
mkdirSync(directory)
const url=process.env.PREVIEW||'http://127.0.0.1:4176'
const routeFile='validation/realtime/traverse-03/session.json'
const bytes=readFileSync(root+'/'+routeFile)
const route=JSON.parse(bytes)
assert(route.passed && !route.events.length)
const path=route.steps.map(p=>p.slice(0,7))
const walkMs=1000*(path.at(-1)[0]-path[0][0])
const system={
  platform:platform(),release:release(),cpu:cpus()[0]?.model,cores:cpus().length,totalRAM:totalmem(),freeRAM:freemem(),
  hardware:platform()==='darwin'?execFileSync('system_profiler',['SPHardwareDataType','SPDisplaysDataType'],{encoding:'utf8'})
    .split('\n').filter(l=>/Chip|Cores|Memory|Metal Support|Display Type|Resolution:|Refresh Rate/.test(l)).map(s=>s.trim()):[],
  pressure:platform()==='darwin'?execFileSync('memory_pressure',['-Q'],{encoding:'utf8'}).trim().split('\n').at(-1):undefined
}
const build=process.env.TEST_DIST||'realtime/dist'
const files=readdirSync(root+'/'+build+'/assets').map(name=>{
  const location=root+'/'+build+'/assets/'+name
  return {name,size:statSync(location).size,sha256:createHash('sha256').update(readFileSync(location)).digest('hex')}
})
const metadata={id,build,started:new Date().toISOString(),system,url,files,routeFile,routeHash:createHash('sha256').update(bytes).digest('hex'),
  routeMeters:route.length,walkMs,warmupMs:1000*+warm,
  columns:['wallMs','rAFms','calls','triangles','geometries','textures','programs','routeFraction'],
  frameTime:'performance.now directly after each WebGL submission. rAF measured independently. No readback during sample.',
  low:'1000 divided by mean of slowest ceil(1% of frames) in milliseconds',results:[]}
if (daily) {
  metadata.policy='Adaptive with the same user-visible controls, using the recorded camera path'
  metadata.columns.push('bufferWidth','bufferHeight')
}
function save(name,data){writeFileSync(directory+'/'+name+'.json',JSON.stringify(data,null,name==='index'?2:0))}
function round(x){return Math.round(x*100)/100}
function stats(rows) {
  const m=a=>a.reduce((s,x)=>s+x,0)/a.length
  const column=n=>rows.map(r=>r[n])
  const series=n=>({mean:round(m(column(n))),min:Math.min(...column(n)),max:Math.max(...column(n))})
  const delta=column(0).sort((a,b)=>a-b)
  const p=q=>round(delta[Math.ceil(q*delta.length)-1])
  return {frames:rows.length,duration:round(rows.length*m(delta)/1000),fps:round(1000/m(delta)),low:round(1000/m(delta.slice(-Math.ceil(delta.length*.01)))),
    meanMs:round(m(delta)),p50:p(.5),p95:p(.95),p99:p(.99),maxMs:p(1),over33:delta.filter(x=>x>1000/30).length,over50:delta.filter(x=>x>50).length,
    rAFfps:round(1000/m(column(1))),calls:series(2),triangles:series(3),geometry:series(4),texture:series(5),programs:series(6)}
}
const conditions=[]
for(const [name,width,height,dpr] of [['1080',1920,1080,1],['native',1440,932,2]]) {
  for(const quality of ['high','medium','low'])for(const view of ['platform','walk']) {
    const key=[name,quality,view].join('-')
    if(filters==='all'||filters.split(',').some(f=>key.startsWith(f))) conditions.push({key,width,height,dpr,quality,view})
  }
}
assert(conditions.length)
save('index',metadata)
for(const condition of conditions) {
  const {key,width,height,dpr,quality,view}=condition
  const walking=view==='walk'
  const ms=seconds==='normal'?(walking?walkMs:30000):1000*+seconds
  assert(ms>=3000&&+warm>=1)
  const {page,browser,device,events}=await openBrowser({width,height,dpr,headed:process.env.HEADED==='1'})
  const location=url+'/?qa=1&quality='+quality+(daily?'&ui=1':'&ui=0&scale='+dpr)+'&view='+view+'&hour=15'+(compact?'&hdr=compact':'')
  const before=loadState()
  console.log(key,Math.round(ms),'ms')
  try{
    await page.goto(location,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.ocean?.ready,null,{timeout:60000})
    if(daily) {
      await page.locator('[data-do=train]').click()
      await page.locator('[data-do=settings]').click()
      await page.locator('#auto').check()
      await page.keyboard.press('Escape')
      assert(await page.evaluate(()=>window.ocean.read().adaptive))
    }
    const result=await page.evaluate(async ({path,ms,walking,warm,daily})=>{
      const api=window.ocean, gl=document.querySelector('#world canvas').getContext('webgl2')
      const gpuTimer=!!gl.getExtension('EXT_disjoint_timer_query_webgl2')
      const load=api.read()
      const rows=[]
      let epoch=Infinity,part=0,i=1
      const startT=path[0][0], total=path.at(-1)[0]-startT
      if(walking)api.fixture(()=>{
        part=Math.min(1,Math.max(0,(performance.now()-epoch)/ms))
        const target=startT+part*total
        while(i<path.length-1 && path[i][0]<target)i++
        const a=path[i-1],b=path[i]
        const lerp=Math.min(1,Math.max(0,(target-a[0])/Math.max(.00001,b[0]-a[0])))
        const at=j=>a[j]+(b[j]-a[j])*lerp
        api.pose(at(1),at(2),at(3),at(4),at(5),at(6))
      })
      // Prime all currently visible shaders, then synchronise the train and wind.
      await new Promise(done=>setTimeout(done,warm))
      api.pause(true)
      api.seek(5)
      const first=api.read()
      api.pause(false)
      await new Promise(done=>{
        let lastStamp,previous
        function step(stamp){
          const now=performance.now()
          if(previous!==undefined) {
            const r=api.read()
            rows.push([+(now-previous).toFixed(3),+(stamp-lastStamp).toFixed(3),r.render.calls,r.render.triangles,
              r.memory.geometries,r.memory.textures,r.programs,+part.toFixed(6)])
            if(daily)rows.at(-1).push(...r.settings.resolution)
          }else epoch=now
          lastStamp=stamp;previous=now
          if(now-epoch<ms || (walking&&part<1)) requestAnimationFrame(step)
          else done()
        }
        requestAnimationFrame(step)
      })
      api.pause(true)
      const end=api.read()
      const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),fenceStart=performance.now()
      gl.flush()
      if(fence){
        while(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()-fenceStart<3000)
          await new Promise(done=>setTimeout(done,1))
        gl.deleteSync(fence)
      }
      return {rows,load,first,end,gpuTimer,glError:gl.getError(),drainMs:performance.now()-fenceStart,
        buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],resources:performance.getEntriesByType('resource').map(r=>[r.name,r.responseStatus,r.encodedBodySize])}
    },{path,ms,walking,warm:1000*+warm,daily})
    const after=loadState()
    save(key,{location,condition,device,events,before,after,...result})
    const {end,load,first,rows,buffer}=result
    assert(!events.length&&result.glError===0,JSON.stringify(events))
    assert.equal(end.settings.storage??'RGBA16F',compact?'R11F_G11F_B10F':'RGBA16F')
    assert(end.adaptive===daily&&end.settings.quality===quality&&end.settings.reflection===quality)
    if (!daily) {
      assert.equal(end.scale,1)
      assert.deepEqual(buffer,[width*dpr,height*dpr])
    } else {
      const max=Math.min(width*dpr,{high:2560,medium:2048,low:1600}[quality])
      assert(rows.every(r=>r[8]<=max&&r[8]>=Math.floor(max*.66)&&Math.abs(r[9]-height*r[8]/width)<=1))
    }
    assert.deepEqual(end.settings.resolution,buffer)
    assert.equal(end.settings.shadowBuffer,end.settings.shadowSize)
    assert(end.elapsed-first.elapsed>ms*.0007)
    if(walking) assert(rows.at(-1)[7]===1)
    const metrics={key,before,after,...stats(rows),ms,firstLoad:round(load.firstLoad),gpuTimer:result.gpuTimer,drainMs:round(result.drainMs),device,settings:end.settings}
    if(daily){
      metrics.buffers={}
      for(const r of rows){
        const key=r[8]+'×'+r[9]
        metrics.buffers[key]=(metrics.buffers[key]||0)+1
      }
      console.log(metrics.buffers)
    }
    metadata.results.push(metrics)
    save('index',metadata)
    console.log(key,metrics.fps,metrics.low,metrics.p99,metrics.calls.mean,metrics.triangles.mean)
  }finally{await browser.close()}
}
metadata.finished=new Date().toISOString()
save('index',metadata)
