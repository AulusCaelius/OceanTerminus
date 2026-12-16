import {openBrowser,root} from './browser.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [label='adaptive-'+Date.now()]=process.argv.slice(2)
assert(/^[a-zA-Z0-9_-]+$/.test(label))
const base=process.env.PREVIEW||'http://127.0.0.1:4176'
const dst=root+'/validation/performance/'+label+'.json'
const {browser,page,device,events}=await openBrowser({width:1440,height:932,dpr:2})
const r={device,base,events,caps:[],transitions:[],test:'public UI with intentional rAF delay for the slow window only. Not an FPS benchmark.',passed:false}
writeFileSync(dst,'{}',{flag:'wx'})
try{
  // The controls and resize logic run unmodified. A delayed client animation
  // callback exercises both hysteresis directions without an extra GPU workload.
  await page.addInitScript(()=>{
    const native=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=f=>window.delayFrames?native(()=>setTimeout(()=>f(performance.now()),40)):native(f)
  })
  await page.goto(base+'/')
  await page.waitForSelector('#hud:not([hidden])',{timeout:45000})
  assert.equal(await page.evaluate(()=>typeof window.ocean),'undefined')
  const size=()=>page.evaluate(()=>{
    const c=document.querySelector('#world canvas')
    return [c.width,c.height]
  })
  await page.locator('[data-do=settings]').click()
  assert(await page.locator('#auto').isChecked())
  for(const [key,pixels] of [['high',2560],['medium',2048],['low',1600],['high',2560]]){
    await page.selectOption('#quality',key)
    const [w,h]=await size()
    r.caps.push({key,w,h})
    assert(Math.abs(w-pixels)<=1&&Math.abs(h-pixels*932/1440)<=1)
  }
  await page.locator('#options .close').click()
  await page.setViewportSize({width:640,height:360})
  await page.waitForFunction(()=>document.querySelector('#world canvas').width===1280)
  await page.keyboard.press('p')
  const changes=await page.evaluate(async()=>{
    const c=document.querySelector('#world canvas')
    const start=performance.now(),samples=[]
    const observe=()=>samples.push({afterMs:Math.round(performance.now()-start),size:[c.width,c.height],slow:!!window.delayFrames})
    observe()
    window.delayFrames=true
    while(performance.now()-start<49000){
      await new Promise(done=>setTimeout(done,75))
      if(c.width===samples.at(-1).size[0])continue
      observe()
      if(c.width<1280)window.delayFrames=false
      if(c.width===1280)break
    }
    window.delayFrames=false
    return samples
  })
  r.transitions=changes
  assert(changes.length>=3&&changes[1].size[0]<1280&&changes[1].afterMs>=1600)
  assert.deepEqual(changes.at(-1).size,[1280,720])
  assert(changes.at(-1).afterMs-changes[1].afterMs>7000)
  await page.locator('[data-do=settings]').click()
  await page.locator('#auto').uncheck()
  await page.locator('#options .close').click()
  await page.evaluate(()=>{window.delayFrames=true})
  await page.waitForTimeout(4200)
  r.manual=await size()
  assert.deepEqual(r.manual,[1280,720])
  assert.deepEqual(events,[])
  r.passed=true
  console.log('verified public resolution caps, delayed frames, recovery, manual resolution',changes)
}finally{writeFileSync(dst,JSON.stringify(r,null,2));await browser.close()}
