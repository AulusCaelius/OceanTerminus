import {openBrowser,root} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const name=process.argv[2]
assert(/^[a-zA-Z0-9_-]+$/.test(name||''))
const out=root+'/validation/release/'+name
mkdirSync(out)
const base=process.env.PREVIEW||'http://127.0.0.1:4176'
const {browser,page,events,device}=await openBrowser({width:1512,height:982})
const report={device,base,events,images:[],layouts:[],footers:[],chapters:[],passed:false,requests:[]}
page.on('request',r=>{if(!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))report.requests.push(r.url())})
const shot=async name=>{
  await page.evaluate(async()=>{await Promise.all([...document.querySelectorAll('img[src]')].map(i=>i.decode()))})
  await page.locator('video').evaluate(async video=>{
    if(video.poster&&video.clientWidth){
      const poster=new Image()
      poster.src=video.poster
      await poster.decode()
    }
  })
  const settle=()=>page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{})))
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))
  })
  const offset=await page.evaluate(()=>{const y=scrollY;scrollTo(0,0);return y})
  await settle()
  const {h,v}=await page.evaluate(()=>({h:document.documentElement.scrollHeight,v:innerHeight}))
  await page.screenshot({path:out+'/'+name+'.png'})
  if(h>v){
    const bottom=await page.evaluate(()=>{
      scrollTo(0,document.documentElement.scrollHeight)
      const q=document.querySelector('#motion').hidden?'#caption':'#motion .note'
      const r=document.querySelector(q).getBoundingClientRect()
      return {top:r.top,bottom:r.bottom,headers:document.querySelectorAll('header').length,scrollY}
    })
    assert(bottom.top>=0&&bottom.bottom<=v+1&&bottom.headers===1&&Math.abs(bottom.scrollY+v-h)<2)
    await settle()
    await page.screenshot({path:out+'/'+name+'-bottom.png'})
    report.footers.push({name,h,v,...bottom})
  }
  await page.evaluate(y=>scrollTo(0,y),offset)
}
async function layout(width,height,mode){
  await page.setViewportSize({width,height})
  const layout=await page.evaluate(()=>{
    const rect=q=>document.querySelector(q).getBoundingClientRect().toJSON()
    const motion=!document.querySelector('#motion').hidden
    const selectors=motion?['header','video','#chapters']:['header','#stage','#hours','#strip']
    const collision=Array.from(document.querySelectorAll('header a,header nav,button,.tools a,.info h1')).filter(b=>b.clientWidth&&b.scrollWidth>b.clientWidth+1).map(b=>b.textContent.trim())
    return {bounds:selectors.map(rect),overflow:document.documentElement.scrollWidth-innerWidth,collision}
  })
  report.layouts.push({width,height,mode,...layout})
  assert(layout.overflow<=0)
  assert.deepEqual(layout.collision,[])
  await shot(mode+'-'+width)
}
try{
  await page.goto(base+'/gallery/')
  await page.locator('#photo:not([hidden])').waitFor()
  await layout(1512,982,'day')
  const thumbs=page.locator('#strip button')
  assert.equal(await thumbs.count(),9)
  for(const sky of ['dawn','evening','night','day','compare']){
    if(sky==='compare'){await thumbs.first().click();await page.locator('#compare').click()}
    else await page.locator('[data-sky='+sky+']').click()
    for(let i=0;i<(sky==='compare'?8:9);i++){
      await thumbs.nth(i).click()
      const item=await page.evaluate(async compare=>{
        const img=document.querySelector(compare?'#before':'#full')
        await Promise.all([img.decode(),document.querySelector('#full').decode()])
        return {file:img.src.split('/').at(-1),w:img.naturalWidth,h:img.naturalHeight,active:document.querySelector('#strip [aria-current=true]').textContent,
          title:document.querySelector('#name').textContent,download:document.querySelector('#download').href}
      },sky==='compare')
      report.images.push(item)
      assert.equal(item.title,item.active)
      assert(item.file.endsWith('-'+(sky==='compare'?'base.png':sky+'.webp')))
      assert(item.w===2560&&item.h===1440)
      if(sky!=='compare')assert(item.download.endsWith(item.file))
    }
  }
  await page.keyboard.press('1')
  await page.locator('#divider input').focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('#divider input').inputValue(),'47')
  await layout(1440,900,'compare')
  await page.locator('#fit').click()
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('#number').innerText(),'02')
  await shot('expanded')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#fit').getAttribute('aria-pressed'),'false')
  await page.locator('#compare').click()
  await page.keyboard.press('6')
  for(const width of [1024,816,690,610,390,320])await layout(width,844,'street')
  await page.locator('[data-sky=evening]').click()
  assert((await page.locator('#live').getAttribute('href')).endsWith('view=street&hour=17.45'))
  await page.locator('#full').evaluate(img=>img.decode())
  await page.locator('#cinema').click()
  await page.locator('#motion:not([hidden])').waitFor()
  await layout(390,844,'film')
  await layout(1512,982,'film')
  const cuts=page.locator('#chapters button')
  assert.equal(await cuts.count(),13)
  for(let i=0;i<13;i++){
    await cuts.nth(i).click()
    await page.waitForFunction(i=>{
      const v=document.querySelector('video'),btn=document.querySelectorAll('#chapters button')[i]
      return !v.seeking&&!v.paused&&v.readyState>=2&&btn.getAttribute('aria-current')==='true'
    },i,{timeout:8000})
    report.chapters.push(await page.locator('video').evaluate(v=>[v.currentTime,v.duration,v.videoWidth,v.videoHeight,v.error?.message]))
  }
  await shot('night')
  assert(report.chapters.every(([t,d,w,h,err])=>t<77&&Math.abs(d-77)<.1&&w===1920&&h===1080&&!err))
  await page.locator('#album').click()
  await page.waitForFunction(()=>document.querySelector('video').paused)
  assert.equal(await page.locator('#name').innerText(),'仲见世商店街')
  assert(report.requests.every(url=>url.startsWith(base+'/gallery/')))
  assert.deepEqual(events.filter(e=>!(e.type==='failed'&&e.message.includes('OceanTerminus.mp4 net::ERR_ABORTED'))),[])
  report.passed=true
  console.log('Gallery verified',report.images.length,'images,',report.layouts.length,'layouts,',report.chapters.length,'chapters')
}finally{
  writeFileSync(out+'/gallery.json',JSON.stringify(report,null,2))
  await browser.close()
}
