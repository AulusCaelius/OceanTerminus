import { openBrowser,root } from './browser.mjs'
import { mkdirSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const {page,browser,events}=await openBrowser()
mkdirSync(root+'/validation/realtime',{recursive:true})
const out=root+'/validation/realtime/bodycam-preview-'+Date.now()+'.mp4'
const fps=30
const enc=spawn('ffmpeg',['-nostdin','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-pix_fmt','yuv420p','-c:v','libx264','-preset','fast','-crf','16','-movflags','+faststart',out],{stdio:['pipe','ignore','inherit']})
const done=once(enc,'close')
async function take(frames,key){
  if(key)await page.keyboard.down(key)
  for(let i=0;i<frames;i++){
    const data=await page.evaluate(dt=>{
      window.ocean.step(dt)
      return document.querySelector('canvas').toDataURL('image/jpeg',.965).split(',')[1]
    },1/fps)
    if(!enc.stdin.write(Buffer.from(data,'base64')))await once(enc.stdin,'drain')
  }
  if(key)await page.keyboard.up(key)
  console.log((await page.evaluate(()=>window.ocean.read().eye)).map(n=>n.toFixed(2)))
}
try{
  await page.goto('http://127.0.0.1:4176/?qa&still&bodycam&hour=15')
  await page.waitForFunction(()=>window.ocean?.ready)
  await take(22)
  await take(73,'w')
  await take(9)
  await take(31,'ArrowLeft')
  // Offset between the station door and the ticket gate.
  await page.keyboard.down('w')
  await take(91)
  // Facing inland, camera-left is world +X. Aim for x=1.70 at z=8.6.
  const {eye,direction}=await page.evaluate(()=>window.ocean.read())
  const drift=(8.6-eye[2])*direction[0]/direction[2]
  const strafe=Math.round((1.70-eye[0]-drift)*fps*Math.SQRT2/1.6)
  assert(strafe>0&&strafe<12)
  await take(strafe,'a')
  await take(73)
  await page.keyboard.up('w')
  await take(20)
  const s=await page.evaluate(()=>window.ocean.read())
  assert(s.eye[2]>9.4&&s.settings.bodycam)
  await take(14,'ArrowRight')
  await take(24)
  assert.deepEqual(events,[])
}finally{
  enc.stdin.end()
  await browser.close()
  assert.equal((await done)[0],0)
}
