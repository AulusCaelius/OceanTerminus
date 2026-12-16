import { chromium } from 'playwright-core'
import { existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
export async function openBrowser({ headed = false, width = 1280, height = 720, dpr = 1, ...options } = {}) {
  const executablePath = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync)
  const browser = await chromium.launch({
    executablePath, headless: !headed, args:['--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--no-first-run','--mute-audio','--disable-component-update'],
  })
  const page = await browser.newPage({viewport: {width,height}, deviceScaleFactor:dpr, ...options})
  const device = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    const description = info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return { description, dpr: devicePixelRatio, ua:navigator.userAgent, width: innerWidth, height:innerHeight }
  })
  console.log('Browser', browser.version(), device.description)
  const events = []
  const requests = []
  page.on('request', r=>{ if(r.url().includes('.glb')) requests.push({url:r.url(),ts:Date.now(),type:r.resourceType()}) })
  page.on('framenavigated', r=>{if(r===page.mainFrame()) requests.push({ts:Date.now(),nav:r.url()})})
  page.on('requestfinished', r=>{if(r.url().includes('.glb')) requests.push({ts:Date.now(),complete:r.url()})})
  page.on('console', m=>{ if(['warning','error'].includes(m.type())) { events.push({type:m.type(),message:m.text()}); console.log(m.type(),m.text().slice(0,1400)) }})
  page.on('pageerror', e=>{ events.push({type:'exception',message:e.stack || e.message}); console.error(e) })
  page.on('requestfailed', r=>{ events.push({type:'failed',message:r.url()+' '+r.failure()?.errorText});console.error(r.url(),r.failure()) })
  page.on('response', r=>{ if (r.status() >= 400) events.push({type:'http',message:r.status()+' '+r.url()}) })
  return { browser,page,events,requests,device: {...device,version:browser.version()} }
}
