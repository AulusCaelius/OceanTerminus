import { openBrowser, root } from './browser.mjs'
import { mkdirSync, writeFileSync,existsSync } from 'node:fs'
import { resolve } from 'node:path'
const [name='review',ids='platform,walk',w='1600',h='900',params=''] = process.argv.slice(2)
const dir = resolve(root, 'validation/realtime', name)
if (!dir.startsWith(root+'/validation/realtime/')||existsSync(dir+'/session.json')) throw Error('Use a new review directory under validation/realtime')
mkdirSync(dir,{recursive:true})
const {page,browser,events,requests,device} = await openBrowser({width:+w,height:+h})
const url=(process.env.PREVIEW||'http://127.0.0.1:5176')+(name.startsWith('baseline')?'/baseline.html':'/?qa=1&still=1&ui=0&scale=1&'+params)
const results = []
try {
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.ocean?.ready,null,{timeout:60000})
  const targets=ids==='all'?await page.evaluate(()=>window.ocean.views.map(v=>v.id)):ids.split(',')
  for (const id of targets) {
    const data=await page.evaluate(id=>window.ocean.shoot(id),id)
    await page.screenshot({path:dir+'/'+id+'.png',timeout:30000})
    console.log(id,data.render?.calls,data.render?.triangles,data.memory)
    results.push({id,...data})
  }
  const model=await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.includes('.glb')).map(r=>({status:r.responseStatus,bytes:r.encodedBodySize})))
  console.log(requests,model)
  writeFileSync(dir+'/session.json',JSON.stringify({url,device,results,events,requests,model},null,2))
  if(events.some(e=>e.type!=='warning')) process.exitCode=1
} finally {
  await browser.close()
}
