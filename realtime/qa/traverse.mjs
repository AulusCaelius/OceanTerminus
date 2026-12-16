// Navigate both sides of the station and every flight of stairs using real key events.
// The app only provides the clock and telemetry here, never a position change.
import {coast,east,lookout,tower,west} from '../../tools/explore/coast.mjs'
import {openBrowser,root} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const name=process.argv[2]||'traverse'
const folder=root+'/validation/realtime/'+name
const hall=process.argv[3]==='hall',isCoast=process.argv[3]==='coast'
mkdirSync(folder)
const {browser,page,device,events,requests}=await openBrowser({width:1280,height:720})
const log=[],marks=[]
let state,passed=false
async function tick(duration,frames){
  state=await page.evaluate(([time,n])=>{
    const api=window.ocean
    const series=[]
    for(let i=0;i<n;i++){
      const s=api.step(time/n)
      series.push([s.elapsed,...s.eye,...s.direction,s.render.calls,s.render.triangles,s.hallOpen])
    }
    return {series,eye:api.read().eye,dir:api.read().direction,door:api.read().hallOpen}
  },[duration,frames])
  log.push(...state.series)
}
async function key(code,duration,moving=false){
  if(duration<1e-5)return
  const count=Math.ceil(duration/.095)
  if(moving)await page.keyboard.down('Shift')
  await page.keyboard.down(code)
  await tick(duration,count)
  await page.keyboard.up(code)
  if(moving){
    await page.keyboard.up('Shift')
    await tick(7*duration/count,7)
  }
}
async function look(x,z,pitch=0){
  const [ax,,az]=state.eye
  const [dx,dy,dz]=state.dir
  const angle=Math.atan2(ax-x,az-z)-Math.atan2(-dx,-dz)
  const delta=Math.atan2(Math.sin(angle),Math.cos(angle))
  const lift=pitch-Math.asin(dy)
  await key(delta>0?'ArrowLeft':'ArrowRight',Math.abs(delta)/1.5)
  await key(lift>0?'ArrowUp':'ArrowDown',Math.abs(lift)/1.3)
}
async function photo(id) {
  console.log(id,state.eye.map(v=>v.toFixed(2)).join(','))
  marks.push({id,index:log.length-1,door:state.door})
  await page.screenshot({path:folder+'/'+id+'.png'})
}
async function reach(x,z,id,pitch=0) {
  const [ax,,az]=state.eye
  await look(x,z,pitch)
  await key('w',Math.hypot(x-ax,z-az)/4.75,true)
  if(id)await photo(id)
  const error=Math.hypot(state.eye[0]-x,state.eye[2]-z)
  assert.ok(error<.084,'Expected '+x+','+z+' reached '+state.eye.join(',')+' error '+error)
}
const street=Array.from({length:12},(_,i)=>{
  const t=(i+1)/12
  return [1.3-3.2*Math.sin(Math.PI*t)-5.5*t**1.35,12.8+55.2*t]
})
const climb=[[-4.2,68.1],[-4.2,69.12],[3.96,69.12],[3.96,70.42],[-4.2,70.42]]
async function passHall(){
  await reach(1.30,1.57)
  await look(1.3,4.03,.05);await photo('01-entry')
  assert.equal(state.door,0)
  await reach(1.3,2.36,'02-sliding')
  assert.ok(state.door>.25 && state.door<.9)
  await reach(1.3,3.4,'03-open')
  assert.equal(state.door,1)
  await reach(1.3,4.06,'04-sill')
  await reach(1.3,5.08,'05-walk',-.11)
  await reach(1.3,6.38,'06-center',-.08)
  assert.equal(state.door,0)
  await look(2.5,6.32,-.23);await photo('07-desk')
  await look(-.71,5.84,-.14);await photo('08-posters')
  await reach(1.7,7.86,'09-exit',-.08)
  await reach(1.7,9.04,'10-gate',-.13)
  await reach(1.70,10.81,'11-plaza',.15)
  await reach(.93,10.81)
  await look(.93,6.1,.03);await photo('12-rear')
  await reach(.93,8.55,'13-back',-.06)
  await reach(.93,7.55)
  await reach(1.3,6.45,'14-platform')
  await reach(1.3,5.02,'15-leave')
  assert.equal(state.door,1)
  await reach(1.3,4.03,'16-sill',-.18)
  await reach(1.3,1.65,'17-train')
  assert.equal(state.door,0)
  await look(1.3,4.2,.22);await photo('18-closed')
  assert.ok(Math.abs(state.eye[1]-2.16)<.02)
}
async function waterfront(){
  // No teleport. First pass through the station from the train.
  await reach(1.3,1.63)
  await reach(1.3,6.04,'01-hall')
  await reach(1.70,7.91)
  await reach(1.70,10.81)
  await reach(1.3,10.81)
  for(const [i,[x,z]] of east.slice(1).entries())await reach(x,z,'east-'+i,-.08)
  await look(40.5,11.65,-.22);await photo('02-tent')
  for(const [i,next] of coast.slice(1).entries()){
    await reach(...next,'coast-'+i,i<12?-.07:.055)
    if(next===lookout){
      await look(-78,86,.46);await photo('03-lookout')
    }
  }
  assert.ok(Math.hypot(state.eye[0]-tower[0],state.eye[2]-tower[1])<.084)
  await look(-78,86,1.01);await photo('04-tower')
  await look(0,2,-.22);await photo('05-lookback')
}
async function park(){
  await reach(1.3,1.63)
  await reach(1.3,6.04,'01-hall')
  await reach(1.70,7.91)
  await reach(1.70,10.81)
  await reach(1.3,10.81)
  for(const p of west.slice(1))await reach(...p)
  const boardwalk=[[-32.44,11.15],[-34.25,11.15],[-36.9,11.15],[-39,12.1],[-42.15,15.45],
   [-45.3,18.8],[-48.35,22.15],[-51.4,25.5],[-54.6,29.05],[-57.8,32.6],[-60.8,36.65],
   [-63.8,40.7],[-66.275,44.6],[-68.75,48.5],[-69.15,49.31]]
  for(const [i,p] of boardwalk.entries()){
    await reach(...p,'park-'+i,-.125)
    if(i===4){await look(-44.8,12.63,-.12);await photo('02-rail')}
    if(i===6){await look(-46.94,23.31,-.45);await photo('03-bench')}
    if(i===10){await look(-74,25,-.087);await photo('04-surf')}
    if(i===14){await look(-38,10,-.108);await photo('05-back')}
  }
  for(const [i,p] of boardwalk.slice(0,-1).reverse().entries())await reach(...p,'out-'+i,-.15)
  await reach(-27,11,'06-pier')
}
async function loop(){
  await reach(4.46,2.25)
  await reach(12.8,2.25,'01-east')
  await reach(12.8,10.12,'02-inland')
  await reach(1.3,10.12,'03-square')
  await look(1,20,.22);await photo('04-gate')
  await reach(1.3,12.8)
  for(const [i,[x,z]] of street.entries())await reach(x,z,'up-'+i,.217)
  for(const [i,[x,z]] of climb.entries())await reach(x,z,'steps-'+i,i===2?.40:.08)
  assert.ok(state.eye[1]>21)
  await look(-1,49,-.33)
  await photo('05-overlook')
  for(const [i,[x,z]] of climb.slice(0,-1).reverse().entries())await reach(x,z,'back-'+i,i===2?-.45:-.19)
  for(const [i,[x,z]] of [...street].reverse().entries())await reach(x,z,i%3===1?'down-'+i:null,-.28)
  await reach(1.3,12.8)
  await reach(1.3,10.12,'06-rear')
  for(const [i,[x,z]] of [[-.5,10.12],[-.5,9],[-12,9],[-12,2.25],[2.4,2.25]].entries())await reach(x,z,'station-'+i)
  await look(-3,-.9)
  await photo('07-return')
  assert.ok(Math.abs(state.eye[1]-2.16)<.02)
}
try{
  await page.goto((process.env.PREVIEW||'http://127.0.0.1:4176')+'/?qa=1&ui=1&still=1&scale=1&hour='+(process.argv[4]||15))
  await page.waitForFunction(()=>window.ocean?.ready)
  await page.locator('[data-do=walk]').click()
  await page.keyboard.press('h')
  await tick(.3,3)
  await photo('00-start')
  if(process.argv[3]==='park')await park()
  else if(isCoast)await waterfront()
  else if(hall)await passHall()
  else await loop()
  assert.equal(events.length,0)
  passed=true
}finally{
  const length=log.reduce((sum,p,i)=>i?sum+Math.hypot(p[1]-log[i-1][1],p[3]-log[i-1][3]):0,0)
  console.log('steps',log.length,'path',length.toFixed(3),'m','passed',passed)
  writeFileSync(folder+'/session.json',JSON.stringify({passed,length,device,marks,events,requests,
    legend:'t x eyeY z dx dy dz calls triangles hallOpen',// Preserve ground coordinates so route distances round identically after replay.
    steps:log.map(row=>row.map((v,i)=>i===1||i===3?v:+v.toFixed(4)))},null,0))
  await browser.close()
}
