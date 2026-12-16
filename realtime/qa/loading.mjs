import {openBrowser,root} from './browser.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const [name,url='http://127.0.0.1:4176/index.html']=process.argv.slice(2)
assert(/^[\w-]+$/.test(name))
const dir=root+'/validation/release/'+name
mkdirSync(dir,{recursive:true})
const {page,browser,events}=await openBrowser({width:1280,height:720})
try{
  const c=await page.context().newCDPSession(page)
  await c.send('Network.enable')
  await c.send('Network.emulateNetworkConditions',{offline:false,latency:85,downloadThroughput:1800000,uploadThroughput:1000000})
  await page.addInitScript(()=>{
    window.samples=[]
    function tick(){
      const p=document.querySelector('#load progress')
      if(p&&window.samples.at(-1)?.[0]!==p.value)window.samples.push([p.value,document.querySelector('#load small').textContent,document.querySelector('.detail')?.textContent])
      if(!document.querySelector('#load[hidden]'))requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  await page.goto(url,{waitUntil:'commit',timeout:60000})
  await page.waitForFunction(()=>document.querySelector('#load progress')?.value>=18,null,{timeout:90000})
  await page.screenshot({path:dir+'/desktop.png'})
  await page.setViewportSize({width:320,height:568})
  await page.screenshot({path:dir+'/mobile.png'})
  await page.waitForSelector('#load[hidden]',{state:'attached',timeout:120000})
  const rows=await page.evaluate(()=>window.samples)
  writeFileSync(dir+'/progress.json',JSON.stringify({url,rows,events},null,2))
  console.log(rows.length,rows[0],rows.at(-1),events)
  assert(rows.length>10&&rows.at(-1)[0]===100&&rows.some(r=>r[2]?.includes('MB')))
  assert(rows.every(([v],i)=>!i||v>rows[i-1][0]))
  await page.keyboard.press('w')
  await page.waitForSelector('#hud[data-mode="walk"]')
  assert.deepEqual(events,[])
}finally{await browser.close()}
