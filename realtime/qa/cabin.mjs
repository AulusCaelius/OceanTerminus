import {openBrowser,root} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const name=process.argv[2]
assert(/^[a-z0-9_-]+$/i.test(name||''))
const dir=root+'/validation/realtime/'+name+'/'
mkdirSync(dir,{recursive:true})
const {browser,page,events}=await openBrowser({width:1440,height:900})
try{
 await page.goto((process.env.PREVIEW||'http://127.0.0.1:4176/')+'?qa&ui=0&still&scale=1')
 await page.waitForFunction(()=>window.ocean?.ready)
 for(const shot of [['low',3,2.05,-1.33,1,-.55,-.75],['up',5,2.66,-1.33,1,.36,.48],['night',5.73,2.27,-.435,.36,.02,-1,20.5],['door',1.55,2.66,-1.34,0,-.45,1,15,5],['side',1.55,2.66,-1.34,0,-.3,1,15,37],['hatch',7,2.02,-1.34,.45,-1,0],['cab',9.76,2.36,-1.36,1,-.24,0],['wall',-5,2.66,-1.33,1,-.1,0]]){
 await page.evaluate(([id,x,y,z,a,b,c,h=15,t=37])=>{let o=window.ocean;o.setTime(h);o.seek(t);o.pose(x+o.read().train.x,y,z,a,b,c,67);o.seek(t)},shot)
 await page.screenshot({path:dir+shot[0]+'.png'})
 }
 assert.deepEqual(events,[])
}finally{await browser.close()}
