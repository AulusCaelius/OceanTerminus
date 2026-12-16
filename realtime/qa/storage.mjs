// Exercise the actual colour target through the visible controls and verify a round trip.
import {openBrowser,root} from './browser.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const [label]=process.argv.slice(2)
assert(/^[a-z0-9_-]+$/i.test(label||''))
const base=process.env.PREVIEW||'http://127.0.0.1:4176'
const dir=root+'/validation/realtime/'+label
mkdirSync(dir)
const result={base,started:new Date().toISOString(),modes:[],passed:false}
const save=()=>writeFileSync(dir+'/session.json',JSON.stringify(result,null,2))
const wide='RGBA16F',small='R11F_G11F_B10F'
for(const mode of ['roundtrip','startup','unavailable','narrow']){
  const narrow=mode==='narrow'
  const {page,browser,events,device}=await openBrowser({width:narrow?320:1440,height:narrow?568:810,hasTouch:narrow,isMobile:narrow})
  const url=base+'/?qa=1&ui=1&still=1&scale=1'+(mode==='roundtrip'?'':'&hdr=compact')
  const r={mode,url,events,device,reads:[],hashes:{},passed:false}
  result.modes.push(r)
  try{
    if(mode==='unavailable')await page.addInitScript(()=>{
      // Isolate the optional sampling capability. Keep all core WebGL features available.
      const proto=WebGL2RenderingContext.prototype,query=proto.getInternalformatParameter
      proto.getInternalformatParameter=function(target,internal,property){
        if(internal===this.R11F_G11F_B10F&&property===this.SAMPLES)return new Int32Array(0)
        return query.call(this,target,internal,property)
      }
    })
    await page.goto(url)
    await page.waitForFunction(()=>window.ocean?.ready,null,{timeout:30000})
    r.viewport=await page.evaluate(()=>[innerWidth,innerHeight])
    assert.deepEqual(r.viewport,narrow?[320,568]:[1440,810])
    const toggle=page.locator('#compact'),dialog=page.locator('#options')
    const record=async (storage,q='high')=>{
      const state=await page.evaluate(()=>{
        const s=window.ocean.read(),gl=document.querySelector('canvas').getContext('webgl2')
        return {settings:s.settings,gl:gl.getError(),memory:s.memory,programs:s.programs,pose:[s.eye,s.railTime,s.elapsed,s.hour]}
      })
      r.reads.push(state)
      assert.equal(state.gl,0)
      assert.equal(state.settings.storage,storage)
      assert.equal(state.settings.quality,q)
      assert.equal(state.settings.samples,q==='high'?4:0)
      assert.equal(state.settings.ambientTaps,{high:12,medium:8,low:6}[q])
      assert.equal(state.settings.bloom,q!=='low')
      assert.equal(state.settings.contact,q==='high')
      assert.equal(state.settings.reflection,q)
      assert.equal(await toggle.isChecked(),storage===small)
      assert.deepEqual(state.pose,r.reads[0].pose)
      assert.deepEqual(state.settings.resolution,r.viewport)
    }
    const capture=async id=>{
      const png=await page.evaluate(()=>document.querySelector('#world canvas').toDataURL('image/png').split(',')[1])
      const bytes=Buffer.from(png,'base64')
      writeFileSync(dir+'/'+id+'.png',bytes)
      return r.hashes[id]=createHash('sha256').update(bytes).digest('hex')
    }
    const compact=mode==='startup'||narrow
    await record(compact?small:wide)
    await page.locator('[data-do=settings]').click()
    if(mode==='unavailable'){
      assert(await toggle.isHidden())
      await capture('fallback')
      await page.screenshot({path:dir+'/missing-capability.png'})
    }else{
      assert(await toggle.isVisible())
      if(mode==='roundtrip'){
        await capture('before')
        for(let i=0;i<4;i++){
          for(const q of ['high','medium','low']){
            await page.selectOption('#quality',q)
            await toggle.check()
            await record(small,q)
            if(!i&&q==='high')await capture('packed')
            await toggle.uncheck()
            await record(wide,q)
          }
          await page.selectOption('#quality','high')
          await record(wide)
        }
        await capture('after')
        const matching=r.reads.filter(x=>x.settings.storage===wide&&x.settings.quality==='high')
        assert(matching.every(x=>x.memory.textures===matching[0].memory.textures))
        assert(matching.every(x=>x.memory.geometries===matching[0].memory.geometries))
        assert(matching.every(x=>x.programs===matching[0].programs))
        assert.notEqual(r.hashes.before,r.hashes.packed)
        assert.equal(r.hashes.before,r.hashes.after)
      }else{
        if(!narrow)await capture('compact-start')
        await toggle.focus()
        await page.keyboard.press('Space');await record(wide)
        await page.keyboard.press('Space');await record(small)
        await page.screenshot({path:dir+'/'+mode+'-options.png'})
      }
      r.width=await dialog.evaluate(d=>[d.clientWidth,d.scrollWidth])
      assert(r.width[1]<=r.width[0])
      const lineCounts=await page.locator('#options .grid label').evaluateAll(labels=>labels.map(l=>{
        const range=new Range()
        range.selectNodeContents(l.firstChild)
        return range.getClientRects().length
      }))
      assert.deepEqual(lineCounts,[1,1])
      if(narrow){
        await page.locator('#options .options-row').scrollIntoViewIfNeeded()
        await page.screenshot({path:dir+'/narrow-actions.png'})
      }
    }
    await page.keyboard.press('Escape')
    assert(await dialog.isHidden())
    assert.deepEqual(events,[])
    r.passed=true
    console.log(mode,r.reads.length,'reads verified',r.width||'')
  }finally{save();await browser.close()}
}
result.passed=true
save()
