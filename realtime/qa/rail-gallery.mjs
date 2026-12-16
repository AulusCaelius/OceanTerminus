// Export all stills into a fresh review directory. Publication is a separate step.
import {openBrowser,root} from './browser.mjs'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const name=process.argv[2]
assert(/^[a-z0-9_-]+$/i.test(name||''))
const out=root+'/validation/release/'+name
mkdirSync(root+'/validation/release',{recursive:true})
mkdirSync(out)
const manifest=JSON.parse(readFileSync(root+'/realtime/gallery/media/collection.json','utf8'))
manifest.version='shiokaze-1'
manifest.fps=30
manifest.scenes=manifest.scenes.filter(s=>s.id!=='salon')
Object.assign(manifest.scenes.find(s=>s.id==='train'),{name:'汐風電鉄',jp:'307 / 357'})
manifest.scenes.push({id:'salon',name:'海景车厢',jp:'汐風海岸線'})
const {browser,page,events}=await openBrowser({width:2560,height:1440})
try{
 await page.goto((process.env.PREVIEW||'http://127.0.0.1:4176/')+'?qa&ui=0&still&scale=1&quality=high')
 await page.waitForFunction(()=>window.ocean?.ready,null,{timeout:90000})
 for(const {id} of manifest.scenes){
   for(const [sky,h] of Object.entries({dawn:6.25,day:15,evening:17.45,night:20.5})){
     const data=await page.evaluate(([id,h])=>{
       const o=window.ocean
       o.setTime(h)
       if(id==='salon'){
         o.seek(37)
         o.pose(o.read().train.x+6.36,2.48,-1.14,4.04,-.21,-.96,60)
         o.seek(37)
       }else o.shoot(id)
       const c=document.querySelector('#world canvas')
       const thumb=document.createElement('canvas')
       thumb.width=352;thumb.height=198
       const ctx=thumb.getContext('2d')
       ctx.imageSmoothingQuality='high'
       ctx.drawImage(c,0,0,352,198)
       return [c.width,c.height,c.toDataURL('image/webp',.965),thumb.toDataURL('image/jpeg',.94)]
     },[id,h])
     assert(data[0]===2560&&data[1]===1440&&data[2].startsWith('data:image/webp')&&data[2].length>30000)
     writeFileSync(out+'/'+id+'-'+sky+'.webp',Buffer.from(data[2].split(',')[1],'base64'))
     if(sky==='day')writeFileSync(out+'/'+id+'-thumb.jpg',Buffer.from(data[3].split(',')[1],'base64'))
   }
   console.log(id)
 }
 assert.deepEqual(events,[])
 writeFileSync(out+'/collection.json',JSON.stringify(manifest,null,2)+'\n')
}finally{await browser.close()}
