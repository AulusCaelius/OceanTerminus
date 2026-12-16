import { MathUtils, type Mesh, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { createHud, type Action, type Mode } from './hud'
import { film, filmFrame } from './film'
import { frame, setLens, views, type View } from './cameras'
import { disposeWorld, loadWorld } from './assets'
import { createAtmosphere, type Quality } from './atmosphere'
import { createExplorer, createSound, prepareForest, addShrineSteps } from './explore'
import { assemble } from './world/batches'
import { service } from './world/rail'
import { fitCarriages } from './world/carriage'
import { fishBoxes } from './world/crates'
import { regatta } from './world/sails'
import { addGulls } from './world/gulls'
import { printStation } from './world/print'
import { harbour, loadProps } from './world/harbour'
import { loadHall, waitingRoom } from './world/hall'
import { roofGarden } from './explore/forest'
import { connectPark, waterline } from './world/promenade'
import { reefs, upperCanopy } from './world/headland'
import { undergrowth } from './world/foliage'
import { dressTown } from './world/town'
import { createSpring } from './world/spring'
import { SEED } from './world/field'

const params=new URLSearchParams(location.search)
const qa=params.has('qa')
const loading=document.querySelector<HTMLElement>('#load')!
const bar=loading.querySelector('progress')!
const label=loading.querySelector('small')!
const host=document.querySelector<HTMLElement>('#world')!
const retry=loading.querySelector('button')!
const finite=(key:string,fallback:number)=>params.has(key)&&Number.isFinite(Number(params.get(key)))?Number(params.get(key)):fallback
function fail(error:unknown) {
  loading.hidden=false
  console.error(error)
  bar.hidden=true
  label.textContent='无法打开场景。'+(error instanceof Error?error.message:String(error))
  retry.hidden=false
  retry.onclick=()=>location.reload()
}
function loadStep(percent:number,text:string){bar.value=percent;label.textContent=text}
const nextFrame=()=>new Promise<void>(ok=>requestAnimationFrame(()=>ok()))
const qualities:Quality[]=['high','medium','low']
async function start() {
  const canvas=document.createElement('canvas')
  canvas.setAttribute('aria-label','海边终着站实时场景')
  canvas.tabIndex=0
  const frozen=params.has('still')
  // Only the HDR scene target needs MSAA. The backbuffer receives one full-screen triangle.
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:frozen})
  if(!gl || !gl.getExtension('EXT_color_buffer_float')) throw Error('此浏览器需开启 WebGL 2 与浮点颜色缓冲。')
  const renderer=new WebGLRenderer({canvas,context:gl,antialias:false,preserveDrawingBuffer:frozen})
  renderer.info.autoReset=false
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    fail(Error('图形设备连接中断，可重新加载。'))
  })
  host.appendChild(canvas)
  const scene=new Scene()
  const camera=new PerspectiveCamera(50,host.clientWidth/host.clientHeight,.058,1550)
  let quality=qualities.find(q=>q===params.get('quality'))||'high'
  let reflection=qualities.find(q=>q===params.get('reflection'))||quality
  let hour=MathUtils.clamp(finite('hour',15),0,24)
  let index=Math.max(0,views.findIndex(v=>v.id===params.get('view')))
  let elapsed=finite('time',5), railTime=finite('train',5)
  let mode:Mode='view',paused=frozen, railRunning=qa&&params.get('ui')!=='1'
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let stopped=!qa&&reduced.matches, enabled=false, stats=false, lastStatus=-1
  let sceneName='',shot=-1, hud:ReturnType<typeof createHud> | undefined
  let fixture:((elapsed:number)=>void)|undefined
  const events=new AbortController()
  let auto=!qa&&!params.has('scale'),resolution=1, currentFov=views[index].fov
  let last=0,hidden=false,disposed=false,raf=0,steps=0,totalMs=0,fps=0,firstLoad=0
  frame(camera,views[index])
  loadStep(8,'装载岛屿与电车…')
  const visibility=new WeakMap<Mesh,Uint8Array>()
  const baked=!(qa&&params.get('ao')==='0')
  const [model,props,hall]=await Promise.all([loadWorld(f=>loadStep(8+f*39,'装载岛屿与电车…'),baked?visibility:undefined),loadProps(),loadHall()])
  loadStep(51,'铺设站台和街道…')
  await nextFrame()
  const lanterns=connectPark(model)
  waterline(model)
  const garden=roofGarden(model)
  const forest=prepareForest(model,garden)
  const shoreRocks=reefs(model)
  const explorer=createExplorer(camera,canvas,model)
  addShrineSteps(scene,explorer)
  const treeTops=upperCanopy(model,forest.trees,explorer.height,garden.clearance)
  const sound=createSound()
  const town=dressTown(scene,model,explorer)
  const air=createAtmosphere(renderer,scene,camera,model)
  air.setCompact(params.get('hdr')==='compact')
  const boats=harbour(scene,props)
  const crates=fishBoxes(scene,model)
  const sails=regatta(scene)
  const birds=addGulls(scene)
  const prints=printStation(scene)
  const spring=createSpring(scene,model)
  const leaves=undergrowth(scene,model,explorer)
  const world=assemble(scene,model,visibility,lanterns)
  const station=waitingRoom(scene,hall,world.mat.noise)
  const cabins=fitCarriages(world.rail.root)
  loadStep(74,'调校海面与光线…')
  await nextFrame()
  disposeWorld(model)
  model.clear()
  function adaptSize() {
    const w=host.clientWidth,h=host.clientHeight
    hidden=!w||!h
    if (hidden) return
    const cap=quality==='high'?2560:quality==='medium'?2048:1600
    const base=params.has('scale')?MathUtils.clamp(finite('scale',1),.4,3):Math.min(window.devicePixelRatio,cap/Math.max(w,h))
    const scale=base*resolution
    camera.aspect=w/h
    setLens(camera,currentFov)
    renderer.setPixelRatio(scale)
    renderer.setSize(w,h)
    air.resize(canvas.width,canvas.height)
  }
  function applyQuality(q:Quality,mirror:Quality=q) {
    quality=q; reflection=mirror
    air.setQuality(q)
    air.setReflection(mirror)
    resolution=1
    adaptSize()
  }
  function stop(value:boolean) {
    stopped=value
    sound.setEnabled(enabled&&!stopped)
    last=0
  }
  function select(v:View) {
    explorer.leave()
    mode='view'
    index=Math.max(0,views.indexOf(v))
    currentFov=v.fov
    frame(camera,v)
    air.markShadowsDirty()
  }
  function explore(fly=false) {
    if(!fly && mode!=='walk' && mode!=='fly') {
      const v=[2,3,4,5,7].includes(index)?views[index]:views[7]
      explorer.teleport(...v.eye,...v.aim)
    }
    mode=fly?'fly':'walk'
    currentFov=fly?58:64
    setLens(camera,currentFov)
    canvas.focus()
    explorer.enter(fly)
    railRunning=true
    stop(false)
  }
  const viewDir=()=>camera.getWorldDirection(camera.position.clone()).toArray()
  function read() {
    return { mode,stopped,railRunning,sceneName,shot,eye:camera.position.toArray(),direction:viewDir(),quaternion:camera.quaternion.toArray(),fov:camera.fov,elapsed,railTime,train:service(railTime),boarded:explorer.boarded,hallOpen:world.doors.open,audio:sound.audible,
      firstLoad,baked,hour,crates,homes:town.homes,foliage:leaves.counts,grove:forest.trees.length,shoreRocks,treeTops,seed:SEED,fps,settings:air.getSettings(),adaptive:auto,scale:resolution,dpr:devicePixelRatio,
      render:{...renderer.info.render},memory:{...renderer.info.memory},programs:renderer.info.programs?.length }
  }
  function setFilm(t=0) {
    explorer.leave()
    mode='film'
    railRunning=true
    railTime=t+5
    shot=-1
    stop(false)
  }
  function syncHud() {
    const rail=service(railTime)
    hud?.update({index,mode,hour,sound:enabled,stopped,running:railRunning,train:rail,riding:explorer.boarded,sceneName,stats,fps,
      width:canvas.width,height:canvas.height,calls:renderer.info.render.calls,quality,reflection,auto,compact:air.compact})
    lastStatus=performance.now()
  }
  function changeTime(h:number) {
    hour=MathUtils.clamp(h,0,24)
    render(0);syncHud()
  }
  function choose(i:number) {
    select(views[MathUtils.euclideanModulo(i,views.length)])
    render(0);syncHud()
  }
  function action(a:Action) {
    switch(a) {
      case 'home': case 'exit':
        railTime=5;railRunning=false;choose(0);return
      case 'previous': choose(index-1);return
      case 'next': choose(index+1);return
      case 'walk': explore(false);break
      case 'fly': explore(mode!=='fly');break
      case 'film':
        if(mode==='film'){action('exit');return}
        setFilm();canvas.focus();break
      case 'motion':
        stop(!stopped);hud?.notify(stopped?'已暂停　·　空格继续':'继续播放',1400);break
      case 'train':
        railRunning=true;stop(false);break
      case 'sound':
        enabled=!enabled
        if(enabled&&stopped)stop(false)
        sound.setEnabled(enabled)
        hud?.notify(enabled?'已开启环境声':'已关闭环境声',1300);break
      case 'stats': stats=!stats;break
      case 'day':
        changeTime([6.25,15,17.45,20.5].find(h=>h>hour+.025)??6.25);return
      case 'photo':
        render(0)
        canvas.toBlob(blob=>{
          if(!blob){hud?.notify('截图没有生成，请重试');return}
          const link=document.createElement('a')
          link.download='OceanTerminus-'+views[index].id+'-'+Date.now()+'.png'
          link.href=URL.createObjectURL(blob);link.click()
          setTimeout(()=>URL.revokeObjectURL(link.href),5000)
          hud?.notify('已保存 '+canvas.width+' × '+canvas.height+' 无界面截图')
        })
        return
    }
    render(0);syncHud()
  }
  function render(dt:number) {
    if(mode==='film'){
      const frame=filmFrame(camera,railTime-5)
      if(frame.index!==shot)air.markShadowsDirty()
      sceneName=frame.name;shot=frame.index
    }
    fixture?.(elapsed)
    const run=service(railTime)
    world.rail.update(run)
    if(world.doors.update(camera.position,mode==='walk'||(mode==='film'&&sceneName==='候车厅'),explorer.setHall))air.markShadowsDirty()
    explorer.update(dt,run.x,run.door)
    sound.update(dt,camera,run.x,run.speed,run.door)
    air.setTime(hour)
    boats(elapsed);sails(elapsed)
    birds(elapsed,air.daylight)
    prints.update(hour,air.daylight)
    station.update(hour)
    cabins.update(air.daylight)
    town.update(elapsed,air.daylight)
    spring.update(elapsed,air.daylight,camera.position,quality)
    leaves.update(elapsed,air.daylight,camera.position,quality)
    world.mat.update(elapsed,air.daylight)
    air.update(elapsed,dt)
    renderer.info.reset()
    air.render()
  }
  function shoot(id:string,time=finite('time',5),train=finite('train',time)) {
    paused=true
    elapsed=time;railTime=train
    const view=views.find(v=>v.id===id)||views[0]
    select(view)
    render(0)
    return {view,...read()}
  }
  // Use sustained frame times, with a longer recovery window to avoid swimming resolution.
  let slow=0,fast=0
  function adaptResolution(){
    if(!auto||stopped||paused||document.hidden)return
    slow=fps<43?slow+1:0
    fast=fps>57?fast+1:0
    const next=slow>=3?Math.max(.66,resolution-.1):fast>=10?Math.min(1,resolution+.045):resolution
    if(next!==resolution) {
      resolution=next;fast=slow=0
      adaptSize()
    }
  }
  function loop(stamp:number) {
    raf=requestAnimationFrame(loop)
    if (disposed || loading.hidden===false || document.hidden || hidden || paused || stopped) {last=0;return}
    const ms=last?stamp-last:0,dt=Math.min(.10,ms*.001)
    last=stamp
    elapsed+=dt
    if (railRunning) railTime+=dt
    if (ms>0) {steps++;totalMs+=ms}
    if (totalMs>=850) {fps=1000*steps/totalMs;steps=totalMs=0;adaptResolution()}
    render(dt)
    if(stamp-lastStatus>240)syncHud()
  }
  function dispose() {
    if(disposed) return
    disposed=true; cancelAnimationFrame(raf);resize.disconnect()
    events.abort();hud?.dispose()
    explorer.dispose();sound.dispose();air.dispose();world.mat.dispose();spring.dispose();station.dispose();cabins.dispose();prints.dispose();town.dispose();leaves.dispose();disposeWorld(scene)
    renderer.dispose()
    canvas.remove()
  }
  applyQuality(quality,reflection)
  loadStep(82,'预热车站与小镇的材质…')
  const warm=!qa||params.get('warmup')!=='0'
  if(warm)await air.warmup()
  const resize=new ResizeObserver(()=>{adaptSize();if(paused||stopped){render(0);syncHud()}})
  resize.observe(host)
  if(!qa || params.get('ui')==='1')hud=createHud(canvas,{
    action,choose,time:changeTime,
    quality(q){applyQuality(q);render(0);syncHud()},
    water(q){reflection=q;air.setReflection(q);render(0);syncHud()},
    auto(v){auto=v;resolution=1;adaptSize();render(0);syncHud()},
    canPack:air.canPack,
    compact(v){air.setCompact(v);render(0);syncHud()},
  },params.get('ui')==='0')
  reduced.addEventListener('change',event=>{if(event.matches){stop(true);syncHud()}},{signal:events.signal})
  if(params.has('film')&&!stopped)setFilm()
  loadStep(90,'等待第一束海光…')
  await nextFrame()
  // Shadow materials are generated by the first shadow pass, not by compileAsync.
  // Prime offscreen caster variants (e.g. the instanced shrine) once, under the loading screen.
  const culled:Mesh[]=[]
  if(warm)scene.traverse(o=>{
    const mesh=o as Mesh
    if(mesh.isMesh&&mesh.castShadow&&mesh.frustumCulled) {
      culled.push(mesh)
      mesh.frustumCulled=false
    }
  })
  try { render(0) } finally { for(const mesh of culled)mesh.frustumCulled=true }
  await nextFrame()
  firstLoad=performance.now()
  syncHud()
  loading.hidden=true
  window.addEventListener('pagehide',e=>{if(!e.persisted)dispose()})
  if (import.meta.hot) import.meta.hot.dispose(dispose)
  if(qa) Object.assign(window,{ ocean:{
    ready:true,views,read,shoot,explore,select,applyQuality,dispose,action,film,
    programList:()=>renderer.info.programs?.map(p=>[p.id,p.name,p.cacheKey.slice(0,76),p.cacheKey.slice(-86)]),
    fixture:(callback:typeof fixture)=>{fixture=callback},
    filmAt:(t:number,h=hour)=>{paused=true;hour=h;setFilm(t);elapsed=t+5;render(0);return read()},
    pose:(x:number,y:number,z:number,dx:number,dy:number,dz:number,fov=64)=>{
      camera.position.set(x,y,z)
      camera.lookAt(x+dx,y+dy,z+dz)
      currentFov=fov
      setLens(camera,fov)
    },
    pause:(v=true)=>{paused=v;last=0},
    seek:(t:number,r=t)=>{elapsed=t;railTime=r;air.markShadowsDirty();render(0)},
    teleport:(v:View)=>{explorer.teleport(...v.eye,...v.aim);currentFov=v.fov;setLens(camera,v.fov);render(0)},
    step:(dt:number)=>{elapsed+=dt;railTime+=dt;render(dt);return read()},
    setTime:(h:number)=>{hour=h;render(0)},sound:sound.setEnabled,effects:air.setEffects
  }})
  raf=requestAnimationFrame(loop)
}
start().catch(fail)
