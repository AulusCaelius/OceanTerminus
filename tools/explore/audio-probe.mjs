// Offline rendering in the project's Chrome runtime. No speaker output, Vite
// server, headphones or microphone required. Reuses the real production graph.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import { pathToFileURL } from 'node:url'

export async function measureSound(page,samplePath) {
  const source=stripTypeScriptTypes(await readFile(new URL('../../realtime/src/explore/sound.ts',import.meta.url),'utf8'))
  const url='data:text/javascript;base64,'+Buffer.from(source).toString('base64')
  const {stats:result,sample}=await page.evaluate(async ({url,record})=>{
    const {buildSoundscape}=await import(url)
    const rate=48000, duration=14
    const ctx=new OfflineAudioContext(2,duration*rate,rate)
    const camera={position:{x:-2.2,y:2.16,z:1.5},quaternion:{x:0,y:0,z:0,w:1}}
    let now=0
    const synth=buildSoundscape(ctx,()=>now)
    synth.volume(true)
    // Pre-roll, approach, brake, open, idle, close, departure, mute.
    for(let i=0;i<13*30;i++) {
      now=i/30
      const enter=Math.max(0,Math.min(1,(5.5-now)/3.5))
      const exit=Math.max(0,now-9.7)
      const x=now<2 ? -148 : -44*enter**2-2.2*exit**2
      const velocity=now<2 ? 0 : 88*enter/3.5-4.4*exit
      const doors=Math.max(0,Math.min(1,(now-5.65)/.95,(9.4-now)/.95))
      synth.update(1/30,camera,x,velocity,doors)
    }
    now=13
    synth.volume(false)
    const audio=await ctx.startRendering()
    const l=audio.getChannelData(0),r=audio.getChannelData(1)
    function summary(a,b) {
      let peak=0,power=0,diff=0
      const low=Math.round(rate*a), high=Math.round(rate*b)
      for(let j=low;j<high;j++) {
        power+=l[j]**2+r[j]**2
        peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]))
        diff+=(l[j]-r[j])**2
      }
      return {peak,rms:Math.sqrt(power/(high-low)/2),stereo:Math.sqrt(diff/(high-low))}
    }
    // Tone-level measurements separate a chime or horn from loud broadband surf.
    function tone(t,hz) {
      const offset=Math.round(rate*t), n=Math.round(rate*.13)
      let sin=0,cos=0
      for(let j=0;j<n;j++) {
        const phase=2*Math.PI*hz*j/rate
        const v=(l[offset+j]+r[offset+j])*.5
        sin+=v*Math.sin(phase)
        cos+=v*Math.cos(phase)
      }
      return Math.hypot(sin,cos)*2/n
    }
    const stats={
      openingTone: [tone(5.70,523),tone(5.94,660)],
      closingTone: [tone(8.50,660),tone(8.74,523)],
      departingHorn: [tone(10.62,312),tone(10.62,392)],
      restingNoise: [tone(1.22,523),tone(1.22,660)],
      sampleRate:audio.sampleRate,frames:audio.length,channels:audio.numberOfChannels,
      overall:summary(0,14),shore:summary(.5,1.95),approach:summary(2.2,5.35),
      opening:summary(5.65,6.6),closed:summary(8.45,9.45),idle:summary(6.95,8.35),
      outbound:summary(10,12.99),mute:summary(13.4,14),
    }
    let sample=''
    if (record) {
      const pcm=new Uint8Array(audio.length*4+44), view=new DataView(pcm.buffer)
      const label=(at,text)=>{for(let i=0;i<text.length;i++)pcm[at+i]=text.charCodeAt(i)}
      label(0,'RIFF')
      view.setUint32(4,pcm.length-8,true)
      label(8,'WAVEfmt ')
      view.setUint32(16,16,true)
      view.setUint16(20,1,true)
      view.setUint16(22,2,true)
      view.setUint32(24,rate,true)
      view.setUint32(28,rate*4,true)
      view.setUint16(32,4,true)
      view.setUint16(34,16,true)
      label(36,'data')
      view.setUint32(40,pcm.length-44,true)
      for(let i=0;i<audio.length;i++) {
        view.setInt16(44+i*4,Math.round(l[i]*32767),true)
        view.setInt16(46+i*4,Math.round(r[i]*32767),true)
      }
      for(let i=0;i<pcm.length;i+=12288) sample+=btoa(String.fromCharCode(...pcm.subarray(i,i+12288)))
    }
    synth.dispose()
    return {stats,sample}
  },{url,record:!!samplePath})
  if (samplePath) await writeFile(samplePath,Buffer.from(sample,'base64'),{flag:'wx'})
  if (samplePath) console.log(JSON.stringify(result,null,2))
  assert.ok(result.overall.peak<.98 && result.overall.peak>.02,'nonzero and unclipped')
  assert.ok(result.shore.rms>.002 && result.shore.stereo>.002,'stereo surf and wind')
  assert.ok(result.opening.rms>result.shore.rms || result.closed.rms>result.shore.rms,'audible doors')
  assert.ok(result.outbound.peak>result.shore.peak,'departure transient')
  assert.ok([...result.openingTone,...result.closingTone,...result.departingHorn].every(level=>level>.02),'two door notes and two horn pitches')
  assert.ok(result.mute.rms<1e-5,'silent after fade')
  return result
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const { openBrowser }=await import('../../realtime/qa/browser.mjs')
  const {browser,page}=await openBrowser()
  try {
    const stats=await measureSound(page,process.argv[2])
    if (!process.argv[2]) console.log(JSON.stringify(stats,null,2))
  } finally {
    await browser.close()
  }
}
