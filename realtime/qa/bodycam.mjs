import {openBrowser,root} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {freemem,totalmem,cpus} from 'node:os'
import assert from 'node:assert/strict'

const id=process.argv[2]
assert(/^[a-z0-9_-]+$/i.test(id||''))
const folder=root+'/validation/realtime/'+id
mkdirSync(folder)
const url=(process.env.PREVIEW||'http://127.0.0.1:4176')+'/?bodycam&qa&ui=1&quality=high'
for(const [width,height,dpr] of [[1920,1080,1],[1440,932,2]]){
  const {browser,page,events,device}=await openBrowser({width,height,dpr})
  const report={device,free:freemem(),total:totalmem(),cpu:cpus()[0].model,events}
  const shot=name=>page.screenshot({path:folder+'/'+name+'.png'})
  try {
    await page.goto(url)
    await page.waitForFunction(()=>window.ocean?.ready,null,{timeout:90000})
    const state=await page.evaluate(()=>window.ocean.read())
    assert(state.mode==='walk'&&state.settings.bodycam&&state.fov>=76)
    report.start=state
    await page.keyboard.press('h')
    await page.waitForTimeout(4000)
    // Record independent rAF intervals. Stationary, then four passes over the same path.
    for(const walking of [false,true]){
      const sample=await page.evaluate(async walking=>{
        const frames=[],lift=[]
        const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
        const start=await tick()
        let t=start,code='',contacts=0
        const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}))
        while(t-start<(walking?12000:5000)){
          const next=walking?(Math.floor((t-start)/3000)%2?'KeyS':'KeyW'):''
          if(next!==code){
            if(code)key('keyup',code)
            key('keydown',next);code=next
          }
          const stamp=await tick()
          frames.push(stamp-t);t=stamp
          const s=window.ocean.read()
          lift.push(s.pose.height)
          if(s.pose.contact)contacts++
        }
        if(code)key('keyup',code)
        frames.sort((a,b)=>b-a)
        const worst=frames.slice(0,Math.ceil(frames.length*.01))
        const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
        const end=window.ocean.read()
        return {fps:1000/mean(frames),low:1000/mean(worst),ms:mean(frames),duration:t-start,count:frames.length,
          min:Math.min(...lift),max:Math.max(...lift),contacts,end}
      },walking)
      report[walking?'walk':'fixed']=sample
      console.log(width,sample.fps,sample.low,sample.contacts,sample.min,sample.max,sample.end.settings.resolution)
      if(walking)assert(sample.contacts>8&&sample.max-sample.min>.025)
      else assert(!sample.contacts&&sample.max===sample.min)
    }
    if(dpr===1){
      await page.waitForTimeout(1100)
      await page.evaluate(()=>window.ocean.pause())
      await shot('after')
      await page.keyboard.press('x')
      assert(await page.evaluate(()=>window.ocean.step(.1).pose.height<-.3))
      await shot('crouch')
      await page.keyboard.press('x')
      await page.evaluate(()=>window.ocean.setTime(20.5))
      await shot('night-start')
      await page.evaluate(()=>{for(let i=0;i<36;i++)window.ocean.step(.1)})
      await shot('night')
      await page.emulateMedia({reducedMotion:'reduce'})
      await page.keyboard.down('w')
      const steady=await page.evaluate(()=>window.ocean.step(.08).pose)
      // A zero amplitude multiplied by a negative cosine gives IEEE -0.
      assert(steady.sway===0&&steady.roll===0&&steady.railX===0&&steady.railY===0)
      await page.keyboard.up('w')
    }
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.goto(url+'&ride&train=29')
    await page.waitForFunction(()=>window.ocean?.ready,null,{timeout:90000})
    await page.waitForTimeout(4000)
    report.ride=await page.evaluate(async()=>{
      const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const frames=[],start=await tick(),begin=window.ocean.read()
      let t=start
      while(t-start<8000){
        const stamp=await tick()
        frames.push(stamp-t);t=stamp
      }
      frames.sort((a,b)=>b-a)
      const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
      return {begin,end:window.ocean.read(),count:frames.length,duration:t-start,ms:mean(frames),
        fps:1000/mean(frames),low:1000/mean(frames.slice(0,Math.ceil(frames.length*.01)))}
    })
    const {begin,end}=report.ride
    assert(begin.seated&&end.seated&&begin.train.x-end.train.x>60&&!end.adaptive)
    console.log(width,'ride',report.ride.fps,report.ride.low,end.settings.resolution)
    assert.deepEqual(events,[])
    report.passed=true
  }finally{
    writeFileSync(folder+'/'+width+'.json',JSON.stringify(report,null,2))
    await browser.close()
  }
}
