import {openBrowser, root} from './browser.mjs'
import {writeFileSync} from 'node:fs'
const [label='probe',size='1920x1080',q='high',view='platform',duration='6000',params='']=process.argv.slice(2)
const [width,height]=size.split('x').map(Number)
const {page,browser,events,device}=await openBrowser({width,height,headed:process.env.HEADED==='1'})
try{
 const url=(process.env.PREVIEW||'http://127.0.0.1:5176')+'/?qa=1&ui=0&scale=1&quality='+q+'&view='+view+'&'+params
 await page.goto(url)
 await page.waitForFunction(()=>window.ocean?.ready,null,{timeout:60000})
 await page.waitForTimeout(1300)
 const start=Date.now()
 const result=await page.evaluate(async duration=>{
   const api=window.ocean
   const times=[], frames=[], calls=[], triangles=[]
   const gl=document.querySelector('canvas').getContext('webgl2')
   const gpu=!!gl.getExtension('EXT_disjoint_timer_query_webgl2')
   await new Promise(ok=>{
     let prev,start,prevT
     function cycle(t){
       const now=performance.now()
       if(!start) start=now
       if(prev){
         times.push(now-prev)
         frames.push(t-prevT)
         const stats=api.read()
         calls.push(stats.render.calls)
         triangles.push(stats.render.triangles)
       }
       prev=now
       prevT=t
       if (now-start<duration) requestAnimationFrame(cycle)
       else ok()
     }
     requestAnimationFrame(cycle)
   })
   const avg=a=>a.reduce((s,b)=>s+b,0)/a.length
   times.sort((a,b)=>a-b)
   return {gpu,stats:api.read(),avg:avg(times),fps:1000/avg(times),rAF:1000/avg(frames),p99:times[Math.floor(times.length*.99)],count:times.length,calls:avg(calls),triangles:avg(triangles),times}
 },+duration)
 const elapsed=Date.now()-start
 writeFileSync(root+'/validation/realtime/'+label+'.json',JSON.stringify({device,url,elapsed,result,events},null,2))
 console.log({elapsed,...result,times:null})
} finally {await browser.close()}
