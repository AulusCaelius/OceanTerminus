// Exercise the public entry point with a real rail clock. Do not use window.ocean,
// time overrides, teleports or simulated progress. This is not an FPS benchmark.
import {openBrowser,root} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const id=process.argv[2]
assert(/^[a-z0-9_-]+$/i.test(id||''))
const dir=root+'/validation/realtime/'+id
mkdirSync(dir)
const location=(process.env.PREVIEW||'http://127.0.0.1:4176')+'/index.html'
const {browser,page,device,events,requests}=await openBrowser({width:1440,height:932,dpr:2})
const report={device,location,started:new Date().toISOString(),events,requests,log:[],keys:[],passed:false}
const save=()=>writeFileSync(dir+'/session.json',JSON.stringify(report,null,2))
const key=v=>page.keyboard.press(v)
async function hold(code,ms){
  const start=performance.now()
  await page.keyboard.down(code)
  await page.waitForTimeout(ms)
  await page.keyboard.up(code)
  report.keys.push({code,ms,observedMs:+(performance.now()-start).toFixed(1)})
  await page.waitForTimeout(400)
}
async function state(){
  return page.evaluate(()=>{
    const el=k=>document.querySelector(k)
    const c=el('#world canvas'),gl=c.getContext('webgl2')
    const m=el('#hud').dataset.mode
    return {t:performance.now(),mode:m,lock:document.pointerLockElement===c,
      compass:el('.compass b').textContent,status:el('[data-do=train]').textContent,
      automatic:el('#auto').checked,quality:el('#quality').value,reflection:el('#reflection').value,
      audioButton:el('[data-do=sound]').getAttribute('aria-pressed'),
      time:el('[data-do=day]').textContent,place:el('.place').textContent,
      gl:gl.getError(),resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
  })
}
async function mark(tag,where){
  const s=await state()
  report.log.push({tag,...s});save()
  console.log(tag,Math.round(s.t),s.compass,s.status,s.resolution)
  await page.screenshot({path:dir+'/'+tag+'.png'})
  assert.equal(s.gl,0)
  assert.equal(s.quality,'high');assert.equal(s.reflection,'high');assert(s.automatic)
  if(where){assert.equal(s.mode,'walk');assert.equal(s.compass,where);assert.equal(s.audioButton,'true')}
  return s
}
const waitFor=async (text,timeout=35000)=>page.waitForFunction(v=>document.querySelector('[data-do=train]').textContent.startsWith(v),text,{timeout})
const on='车厢内',off='第一人称'
try{
  await page.goto(location)
  await page.waitForSelector('#load[hidden]',{state:'attached',timeout:32000})
  assert(await page.evaluate(()=>!window.ocean))
  await key('m')
  await page.waitForTimeout(1100)
  const start=await mark('01-start')
  assert.equal(start.mode,'view')
  await page.locator('[data-do=walk]').click()
  await page.waitForTimeout(500)
  await hold('w',3290)
  await hold('ArrowRight',1008)
  await mark('02-door',off)
  await hold('w',1570)
  await mark('03-board',on)
  await hold('ArrowLeft',1045)
  await mark('04-aisle',on)
  await hold('ArrowLeft',1045)
  await waitFor('关门')
  const closing=await mark('05-closing',on)
  await waitFor('即将发车')
  await hold('w',750)
  await mark('06-barrier',on)
  await waitFor('离站')
  await page.waitForTimeout(8000)
  await mark('07-outbound',on)
  await waitFor('折返')
  await mark('08-turn',on)
  await key('t')
  await waitFor('进站')
  await page.waitForTimeout(11800)
  const inbound=await mark('09-inbound',on)
  assert.equal(inbound.time,'17:27')
  await waitFor('停靠')
  await mark('10-stop',on)
  await waitFor('可上车')
  const reopen=await mark('11-reopen',on)
  assert(reopen.t-closing.t>57000)
  await hold('w',1570)
  await mark('12-exit',off)
  await key('Escape')
  await key('r')
  await key('m')
  await page.waitForTimeout(550)
  const home=await mark('13-return')
  assert.equal(home.mode,'view');assert.equal(home.place,'海边站台')
  assert(!home.lock&&home.audioButton==='false'&&home.status==='运行电车')
  assert.deepEqual(events,[])
  report.passed=true
} catch(error) {
  report.failure=String(error)
  await page.screenshot({path:dir+'/issue.png'}).catch(()=>{})
  throw error
} finally{
  report.finished=new Date().toISOString();save();await browser.close()
}
