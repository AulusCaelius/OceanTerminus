import {openBrowser,root} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const name=process.argv[2]
assert(/^[\w-]+$/.test(name))
const out=root+'/validation/realtime/'+name
mkdirSync(out)
const {page,browser,events,device}=await openBrowser({width:1600,height:900})
try{
 await page.goto((process.env.PREVIEW||'http://127.0.0.1:4176/')+'?qa&still&ui=0&scale=1')
 await page.waitForFunction(()=>window.ocean?.ready,null,{timeout:90000})
 const shots=[]
 for(const [id,eye,aim,fov=61,h=15,t=5] of [
   ['platform'],['train'],['walk'],['end'],['entrance'],['street'],['island'],['sakura'],
   ['salon',[-6.27,2.46,-1.09],[-10.39,2.31,-2.36],58,15,37],
   ['bench',[6.5,2.27,-.435],[8,2.41,-2.45],67,15,37],
   ['bridge',[2,2.43,-1.34],[-4,1.52,-1.34],74],
   ['driver',[9.14,2.46,-1.38],[11,2.25,-1.35],68],
   ['exterior',[19,3.26,3.72],[10.4,2,-1.3],40],
   ['roof',[17,10,-7],[6,2,-1.3],40],
   ['evening',[-6.27,2.46,-1.09],[-10.39,2.31,-2.36],58,17.45,37],
   ['night',[8.6,2.61,-1.33],[0,2.1,-1.34],62,20.5,37],
   ['coast',[6.36,2.48,-1.14],[10.4,2.27,-2.1],60,15,37]]){
   shots.push(await page.evaluate(([id,eye,aim,fov,h,t])=>{
    const o=window.ocean
    if(!eye)return o.shoot(id)
    o.setTime(h)
    const x=o.step(0).eye[0]
    o.seek(t,t)
    const offset=o.read().train.x
    o.pose(eye[0]+offset,...eye.slice(1),...aim.map((v,i)=>v-eye[i]),fov)
    o.seek(t,t)
    return {id,...o.read()}
   },[id,eye,aim,fov,h,t]))
   await page.screenshot({path:out+'/'+id+'.png'})
 }
 writeFileSync(out+'/stats.json',JSON.stringify({device,shots,events}))
 assert.deepEqual(events,[])
}finally{await browser.close()}
