import {openBrowser,root} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const name=process.argv[2]
assert(/^[\w-]+$/.test(name||''))
const out=root+'/validation/realtime/'+name
mkdirSync(out)
const {page,browser,events,device}=await openBrowser({width:1600,height:900})
const views=['platform','train','walk','entrance','end','street','island','sakura'].map(id=>[id])
views.push(['shrine',[1.11,21.09,70.42],[-4.2,21.44,71.68],61],
 ['beacon',[-66,13.811,84.5],[-78,20.4,86],65],
 ['salon',[-6.27,2.46,-1.09],[-10.39,2.31,-2.36],58,37],
 ['coast',[6.36,2.48,-1.14],[10.4,2.27,-2.1],60,37],
 ['sea',[13.8,2,-6.7],[-5,.5,-15],59],
 ['stalls',[.32,3.06,18.2],[-.78,4.48,23.64],65])
try{
 await page.goto((process.env.PREVIEW||'http://127.0.0.1:4176')+'/?qa&still&ui=0&scale=1&quality=high')
 await page.waitForFunction(()=>window.ocean?.ready,null,{timeout:90000})
 const shots=[]
 const gpu=await page.evaluate(async()=>!!await navigator.gpu?.requestAdapter())
 for(const [sky,h] of Object.entries({day:15,evening:17.45,dawn:6.25,night:20.5})){
  for(const view of views){
   if(process.argv[3]==='quick'&&(sky==='dawn'||sky==='night'&&!['train','walk','street','salon'].includes(view[0])))continue
   const {data,stats}=await page.evaluate(([h,[id,eye,aim,fov,t=5]])=>{
    const o=window.ocean
    o.setTime(h)
    if(!eye)o.shoot(id)
    else {
     o.seek(t,t)
     o.pose(eye[0]+o.read().train.x,...eye.slice(1),...aim.map((v,i)=>v-eye[i]),fov)
     o.seek(t,t)
    }
    return {stats:o.read(),data:document.querySelector('#world canvas').toDataURL()}
   },[h,view])
   assert(data.length>80000)
   shots.push({id:view[0],sky,...stats})
   writeFileSync(out+'/'+view[0]+'-'+sky+'.png',Buffer.from(data.split(',')[1],'base64'))
  }
 }
 writeFileSync(out+'/stats.json',JSON.stringify({device,gpu,shots,events}))
 console.log(name,shots.length,gpu,events)
 assert.deepEqual(events,[])
}finally{await browser.close()}
