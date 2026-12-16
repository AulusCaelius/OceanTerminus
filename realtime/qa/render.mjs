// Render at exact rail times, independent of the speed of the machine or encoder.
// Default lossless canvas (web export uses high-quality JPEG) -> BT.709 H.264. Only the final muxed movie belongs in the gallery.
import { openBrowser,root } from './browser.mjs'
import { light,mix,runningTime } from './score.mjs'
import { spawn,execFileSync } from 'node:child_process'
import { stripTypeScriptTypes } from 'node:module'
import { mkdirSync,writeFileSync,readFileSync,statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const [name='tour-'+Date.now(),rate='60',size='1920']=process.argv.slice(2)
const web=process.argv.includes('--web')
const width=+size,height=width*9/16,fps=+rate,total=runningTime*fps
assert(/^[a-zA-Z0-9_-]+$/.test(name)&&[24,30,60].includes(fps)&&[960,1280,1920,2560].includes(width))
const dir=root+'/validation/film/'+name,tmp=root+'/validation/logs/render-'+name
for(const folder of ['film','logs'])mkdirSync(root+'/validation/'+folder,{recursive:true})
mkdirSync(dir);mkdirSync(tmp)
const output=dir+'/OceanTerminus.mp4'
const location=(process.env.PREVIEW||'http://127.0.0.1:4176')+'/?qa=1&ui=0&still=1&scale=1&quality=high'
const {browser,page,events,device}=await openBrowser({width,height,dpr:1})
const start=performance.now()
const report={location,device,events,width,height,fps,started:new Date().toISOString(),frames:0,shots:[],passed:false}
const save=()=>writeFileSync(dir+'/session.json',JSON.stringify(report,null,2))
let encoder,finished
try{
  await page.goto(location)
  await page.waitForFunction(()=>window.ocean?.ready,null,{timeout:60000})
  const film=await page.evaluate(()=>window.ocean.film.map(f=>f.slice(0,2)))
  assert.equal(film.length,light.length)
  const labels=film.map(([t,label],i)=>`[CHAPTER]\nTIMEBASE=1/1000\nSTART=${t*1000}\nEND=${(film[i+1]?.[0]??runningTime)*1000}\ntitle=${label}`)
  writeFileSync(dir+'/chapters.txt',';FFMETADATA1\ntitle=海边终着站 · Ocean Terminus\n'+labels.join('\n')+'\n')
  const trajectory=[]
  const args=['-hide_banner','-loglevel','error','-nostdin','-f','image2pipe','-framerate',String(fps),'-vcodec',web?'mjpeg':'png','-i','pipe:0',
    '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd,format=yuv420p',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','5','-crf',web?'20':'16','-preset',web?'veryfast':'fast',
    ...(web?['-maxrate','5200k','-bufsize','7800k']:[]),
    '-force_key_frames',film.map(f=>f[0]).join(','),'-an',tmp+'/video.mp4']
  encoder=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit']})
  finished=once(encoder,'close')
  let failure
  encoder.stdin.on('error',e=>{failure=e})
  let shot=0
  for(let i=0;i<total;i++){
    if(failure)throw failure
    if(encoder.exitCode!==null)throw Error('ffmpeg stopped early '+encoder.exitCode)
    const t=i/fps
    if(shot+1<film.length&&t>=film[shot+1][0])shot++
    const {pose,frame,meta}=await page.evaluate(([t,h,shot,key,web])=>{
      const s=window.ocean.filmAt(t,h)
      const canvas=document.querySelector('#world canvas')
      const train=s.train
      if(shot!==s.shot||s.adaptive||s.settings.quality!=='high'||s.hour!==h) throw Error('Unexpected frame state')
      const frame=web?canvas.toDataURL('image/jpeg',.954):canvas.toDataURL('image/png')
      return {pose:[...s.eye,...s.quaternion,train.x,train.speed,train.door],
        frame:frame.slice(frame.indexOf(',')+1),
        meta:key?{t,hour:s.hour,scene:s.sceneName,train,settings:s.settings,glError:canvas.getContext('webgl2').getError()}:null}
    },[t,light[shot],shot,t===film[shot][0],web])
    if(meta) {
      assert.deepEqual(meta.settings.resolution,[width,height])
      assert.equal(meta.glError,0)
      report.shots.push(meta)
      console.log(i,'/',total,meta.scene,meta.hour)
    }
    assert.equal(events.length,0,JSON.stringify(events))
    assert(pose.length===10&&pose.every(Number.isFinite)&&frame.length>4096)
    trajectory.push(pose)
    if(!encoder.stdin.write(Buffer.from(frame,'base64')))await once(encoder.stdin,'drain')
    report.frames=i+1
    if(meta||i%240===239)save()
  }
  encoder.stdin.end()
  const [code]=await finished
  assert.equal(code,0)
  writeFileSync(tmp+'/trajectory.json',JSON.stringify(trajectory))
  assert.equal(report.shots.length,film.length)
  console.log('Synthesizing sound at the recorded camera and train positions')
  const source=stripTypeScriptTypes(readFileSync(root+'/realtime/src/explore/sound.ts','utf8'))
  const mixContext=await browser.newContext()
  const audioPage=await mixContext.newPage()
  const {info,bytes}=await mix(audioPage,trajectory,fps,'data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
  await mixContext.close()
  report.audio=info
  assert(info.originalPeak<.99&&info.stereoDifference>.0001&&info.samples===runningTime*48000)
  writeFileSync(tmp+'/track.s16le',Buffer.from(bytes,'base64'))
  assert.equal(statSync(tmp+'/track.s16le').size,info.samples*4)
  execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-i',tmp+'/video.mp4',
    '-f','s16le','-ar','48000','-ac','2','-i',tmp+'/track.s16le','-f','ffmetadata','-i',dir+'/chapters.txt',
    '-map','0:v','-map','1:a','-map_metadata','2','-map_chapters','2','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',output])
  const probe=JSON.parse(execFileSync('ffprobe',['-hide_banner','-loglevel','error','-show_streams','-show_chapters','-show_format','-of','json',output]))
  writeFileSync(dir+'/ffprobe.json',JSON.stringify(probe,null,2))
  const [video,audio]=probe.streams
  assert.equal(+video.nb_frames,total)
  assert.equal(video.width,width); assert.equal(video.height,height)
  assert.equal(+audio.sample_rate,48000);assert.equal(audio.channels,2)
  assert.equal(probe.chapters.length,film.length)
  for(const stream of [video,audio])assert(Math.abs(+stream.duration-runningTime)<.03)
  execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-xerror','-nostdin','-i',output,'-f','null','-'])
  report.size=statSync(output).size
  report.sha256=createHash('sha256').update(readFileSync(output)).digest('hex')
  report.passed=true
  console.log(output,report.frames,report.size)
}finally{
  if(encoder&&!encoder.stdin.writableEnded)encoder.stdin.destroy()
  report.elapsedSeconds=(performance.now()-start)/1000
  save()
  await browser.close()
}
