// Real keyboard events with an explicit 10 Hz simulation clock, no jump or teleport.
import { openBrowser,root } from './browser.mjs'
import { mkdirSync,writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const folder=root+'/validation/realtime/'+(process.argv[2]||'ride')
mkdirSync(folder)
const {browser,page,device,events,requests}=await openBrowser({width:1440,height:810})
const log=[],passage=process.argv[3]==='passage'
let passed=false
const read=()=>page.evaluate(()=>window.ocean.read())
async function advance(seconds){
  return await page.evaluate(seconds=>{
    const o=window.ocean
    for(let t=0;t<seconds-1e-8;t+=.1)o.step(Math.min(.1,seconds-t))
    return o.read()
  },seconds)
}
async function hold(k,seconds,settle=.48) {
  await page.keyboard.down(k)
  await advance(seconds)
  await page.keyboard.up(k)
  return await advance(settle)
}
async function mark(id) {
  const s=await read()
  console.log(id,s.railTime.toFixed(2),s.mode,s.eye.map(x=>x.toFixed(3)).join(' '),s.boarded)
  log.push({id,...s})
  await page.screenshot({path:folder+'/'+id+'.png'})
  return s
}
try{
  await page.goto((process.env.PREVIEW||'http://127.0.0.1:4176')+'/?qa=1&still=1&ui=1&scale=1&hour='+(process.argv[4]||15))
  await page.waitForFunction(()=>window.ocean?.ready)
  await page.keyboard.press('h')
  await hold('w',3.66/1.6)
  let s=await mark('platform')
  assert.equal(s.mode,'walk')
  assert.ok(Math.abs(s.eye[0]-1.55)<.12,'Door approach')
  await hold('ArrowRight',Math.atan2(-s.direction[0],-s.direction[2])/1.5,0)
  s=await mark('step')
  await hold('w',2.1)
  s=await mark('board')
  assert.ok(s.boarded,'Entered through the door')
  await hold('ArrowLeft',Math.PI/3,0)
  s=await mark('aisle')
  const local=s.eye[0]
  if(passage){
    async function moveTo(x,id){
      let v=await read()
      const distance=x-(v.eye[0]-v.train.x)
      await hold(distance*v.direction[0]>0?'w':'s',Math.abs(distance)/1.18)
      v=await mark(id)
      assert.ok(v.boarded&&Math.abs(v.eye[0]-v.train.x-x)<.045,'Reach '+id)
      return v
    }
    await advance(25.4-s.railTime)
    await moveTo(3.6,'01-depart')
    await moveTo(1.0,'02-route-map')
    s=await moveTo(0,'03-bridge')
    assert.ok(Math.abs(s.eye[1]-2.66)<.01 && s.train.speed<-.3)
    await moveTo(-1.55,'04-second')
    await moveTo(-5.5,'05-seats')
    await moveTo(-9.45,'06-rear-cab')
    await hold('ArrowLeft',Math.PI/3,0)
    await hold('w',1)
    s=await mark('07-closed')
    assert.ok(s.boarded&&s.eye[2]<-.34 && s.train.x< -70)
    await hold('s',Math.abs(s.eye[2]+1.34)/1.18)
    await hold('ArrowLeft',Math.PI/3,0)
    s=await mark('08-far')
    await advance(54.4-s.railTime)
    await moveTo(-8.45,'09-inbound')
    await moveTo(-1.55,'10-posters')
    s=await moveTo(0,'11-bridge')
    assert.ok(Math.abs(s.eye[1]-2.66)<.01 && s.train.speed>.3)
    await moveTo(1.55,'12-first')
    await hold('ArrowRight',Math.PI/3,0)
    s=await mark('13-sea')
    await advance(74-s.railTime)
    await mark('14-arrival')
    await advance(6.5)
    s=await mark('15-reopen')
    await hold('w',1.95)
    s=await mark('16-alight')
    assert.ok(!s.boarded&&s.eye[2]>.9&&Math.abs(s.eye[1]-2.16)<.025)
  }else{
  await hold('w',1.6)
  s=await mark('cab')
  assert.ok(s.eye[0]<local-1.5)
  await hold('s',1.6)
  await hold('ArrowLeft',Math.PI/3,0)
  s=await mark('open')
  for(const [id,t] of [['closing',22.12],['closed',24.15],['outbound',32],['travel',38],['turn',51],['inbound',62],['arrival',75.5],['reopen',80.5]]){
    await advance(t-s.railTime)
    s=await mark(id)
    assert.ok(Math.abs(s.eye[0]-s.train.x-local)<.04,'Rider offset')
    assert.ok(s.boarded)
    if(id==='closed') {
      await hold('w',.88)
      s=await mark('barrier')
      assert.ok(s.boarded&&s.eye[2]<-.34)
    }
  }
  await hold('w',1.5)
  s=await mark('alight')
  assert.ok(!s.boarded&&s.eye[2]>.96&&Math.abs(s.eye[1]-2.16)<.025)
  await hold('d',1.5)
  await hold('w',2)
  s=await mark('wall')
  assert.ok(s.eye[2]<4.0&&s.eye[2]>2.16)
  }
  assert.equal(events.length,0)
  passed=true
}finally{
  writeFileSync(folder+'/session.json',JSON.stringify({passed,device,log,requests,events},null,2))
  await browser.close()
}
