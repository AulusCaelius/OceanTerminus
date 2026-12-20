import { MathUtils, type Mesh, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { createBodycam } from './explore/bodycam'
import { createHud, type Action, type Mode } from './hud'
import { film, filmFrame } from './film'
import { frame, setLens, views, type View } from './cameras'
import { disposeWorld, loadWorld } from './assets'
import { createAtmosphere, type Quality, type Season, type Weather } from './atmosphere'
import { createExplorer, createSound, prepareForest, addShrineSteps } from './explore'
import { alignTrack } from './world/track'
import { assemble } from './world/batches'
import { service } from './world/rail'
import { createTrainDrive } from './world/trainDrive'
import { stations } from './world/loopRoute'
import { createViaduct } from './world/viaduct'
import { createLoopStations } from './world/stations'
import { createArchipelago } from './world/archipelago'
import { dressIsland } from './world/islandDetails'
import { createOuterSeascape } from './world/outerSeascape'
import { createSK01Surroundings } from './world/crossingSK01'
import { createBayAndTideScenery } from './world/bayAndTideScenery'
import { syncCoastalClimate } from './world/coastalMaterials'
import { buildEnterableInteriors } from './world/enterableInteriors'
import { ENTERABLE_ROOMS, roomLocalToWorld } from './world/enterableSpec'
import { createTour } from './tour'
import { fitShiokaze, loadTrain } from './world/shiokaze'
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
const percentLabel=loading.querySelector('b')!
const detail=loading.querySelector<HTMLElement>('.detail')!
let failed=false
function fail(error:unknown) {
  failed=true
  percentLabel.hidden=detail.hidden=true
  loading.hidden=false
  console.error(error)
  bar.hidden=true
  label.textContent='无法打开场景。'+(error instanceof Error?error.message:String(error))
  retry.hidden=false
  retry.onclick=()=>location.reload()
}
function loadStep(percent:number,text:string,note=''){
  if(failed)return
  const value=Math.max(bar.value,Math.floor(percent))
  if(bar.value!==value){bar.value=value;percentLabel.textContent=value+'%'}
  if(label.textContent!==text)label.textContent=text
  if(detail.textContent!==note)detail.textContent=note
}
const nextFrame=()=>new Promise<void>(ok=>requestAnimationFrame(()=>ok()))
const qualities:Quality[]=['high','medium','low']
const rates:(0.5|1|1.5)[]=[0.5,1,1.5]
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
  let hourTarget:number|null=null
  let index=Math.max(0,views.findIndex(v=>v.id===params.get('view')))
  let elapsed=finite('time',5), railTime=finite('train',5)
  let mode:Mode='view',paused=frozen
  let railRunning=qa?params.get('ui')!=='1':!(params.has('view')||frozen)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let stopped=!qa&&reduced.matches, enabled=false, stats=false, lastStatus=-1
  let autoTime=false, playbackRate:0.5|1|1.5=1
  let sceneName='',shot=-1, hud:ReturnType<typeof createHud> | undefined
  let fixture:((elapsed:number)=>void)|undefined
  const events=new AbortController()
  let auto=!qa&&!params.has('scale'),resolution=1, currentFov=views[index].fov
  let last=0,hidden=false,disposed=false,raf=0,steps=0,totalMs=0,fps=0,firstLoad=0
  frame(camera,views[index])
  loadStep(5,'正在下载场景资源…','正在连接…')
  const visibility=new WeakMap<Mesh,Uint8Array>()
  const baked=!(qa&&params.get('ao')==='0')
  // Byte totals from the published assets cover servers without Content-Length.
  const sizes:Record<string,number>={'ocean.glb':15085124,'hall.glb':1340836,'harbour.glb':2005252,'shiokaze.glb':1766104}
  if(baked)sizes['occlusion.bin']=886067
  const received:Record<string,number>={}
  const complete=new Set<string>()
  function download(path:string,bytes:number,total:number,done=false){
    if(total>0)sizes[path]=total
    received[path]=bytes
    if(done)complete.add(path)
    const sum=(values:Record<string,number>)=>Object.values(values).reduce((a,b)=>a+b,0)
    const current=sum(received),all=sum(sizes)
    if(complete.size===Object.keys(sizes).length)loadStep(81,'正在解析模型…','校验岛屿与光影数据')
    else loadStep(5+74*Math.min(1,current/all),'正在下载场景资源…',(current/1e6).toFixed(1)+' / '+(all/1e6).toFixed(1)+' MB')
  }
  function track(path:string,load:(progress:(e:ProgressEvent)=>void)=>Promise<import('three').Group>){
    return load(e=>download(path,e.loaded,e.total)).then(scene=>{
      download(path,received[path]||sizes[path],sizes[path],true)
      return scene
    })
  }
  const [model,props,hall,train]=await Promise.all([loadWorld(download,baked?visibility:undefined),track('harbour.glb',loadProps),track('hall.glb',loadHall),track('shiokaze.glb',loadTrain)])
  loadStep(84,'铺设站台和街道…','正在组装环岛铁道与小镇')
  await nextFrame()
  const lanterns=connectPark(model)
  waterline(model)
  const garden=roofGarden(model)
  const forest=prepareForest(model,garden)
  const shoreRocks=reefs(model)
  const explorer=createExplorer(camera,canvas,model)
  addShrineSteps(scene,explorer)
  const treeTops=upperCanopy(model,forest.trees,explorer.height,garden.clearance)
  const islandDetails=dressIsland(scene,model,explorer)
  const outerSea=createOuterSeascape(scene,model)
  const sk01Scenery=createSK01Surroundings(scene)
  const bayTide=createBayAndTideScenery(scene)
  const enterables=buildEnterableInteriors(scene,()=>sound.triggerShopChime?.())
  const rig=createBodycam(camera)
  const tour=createTour(camera,canvas)
  const sound=createSound()
  const drive=createTrainDrive({
    onNotch:(_n,up)=>{sound.triggerNotch(up)},
    onBrake:(_b,_up,hiss)=>{sound.triggerBrakeHiss(hiss)},
    onDoor:(opening)=>{sound.triggerDoorChime(!opening)},
    onHorn:(down)=>{if(down)sound.triggerHorn()},
    onBell:()=>{sound.triggerBell()},
    onStationStop:(name,_offset,grade)=>{sound.triggerStationChime();hud?.notify(`${name} · ${grade}`,2600)},
  })
  const town=dressTown(scene,model,explorer)
  alignTrack(model)
  const air=createAtmosphere(renderer,scene,camera,model)
  air.setCompact(params.get('hdr')==='compact')
  const boats=harbour(scene,props)
  const crates=fishBoxes(scene,model)
  const sails=regatta(scene)
  const birds=addGulls(scene)
  const prints=printStation(scene)
  const spring=createSpring(scene,model)
  const leaves=undergrowth(scene,model,explorer)
  const viaduct=createViaduct(scene)
  const loopStations=createLoopStations(scene)
  const archipelago=createArchipelago(scene)
  const world=assemble(scene,model,visibility,lanterns)
  const station=waitingRoom(scene,hall,world.mat.noise)
  const cabins=fitShiokaze(world.rail.root,train)
  loadStep(89,'调校海面与光线…','正在准备天空与水面')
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
  function tweenHour(target:number,instant=false) {
    const clamped=MathUtils.clamp(target,0,24)
    if(instant||qa||reduced.matches||paused||stopped){
      hour=clamped;hourTarget=null
    }else{
      hourTarget=clamped
    }
  }
  function select(v:View) {
    explorer.leave()
    tour.setActive('off')
    mode='view'
    index=Math.max(0,views.indexOf(v))
    currentFov=v.fov
    frame(camera,v)
    air.markShadowsDirty()
  }
  function explore(fly=false,grab=true) {
    rig.reset()
    tour.setActive('off')
    if(!fly && mode!=='walk' && mode!=='fly') {
      const v=[2,3,4,5,7].includes(index)?views[index]:views[7]
      explorer.teleport(...v.eye,...v.aim)
    }
    mode=fly?'fly':'walk'
    currentFov=fly?58:76
    setLens(camera,currentFov)
    canvas.focus()
    explorer.enter(fly,grab)
    railRunning=true
    stop(false)
  }
  function setFollow() {
    explorer.leave()
    rig.reset()
    mode='follow'
    tour.setActive('follow')
    railRunning=true
    stop(false)
    sceneName=service(railTime).stationName
    canvas.focus()
  }
  function setWindow() {
    explorer.leave()
    rig.reset()
    mode='window'
    tour.setActive('window')
    railRunning=true
    stop(false)
    sceneName=service(railTime).stationName
    canvas.focus()
  }
  function setDrive(manual=false) {
    explorer.leave()
    rig.reset()
    mode='drive'
    tour.setActive('drive')
    if(manual)drive.setManual(true,service(railTime))
    railRunning=true
    stop(false)
    sceneName=service(railTime).stationName
    canvas.focus()
  }
  function jumpToStation(id:string) {
    const target=stations.find(s=>s.id===id)
    if(!target)return
    railTime=Math.max(0,target.arriveTime===0?0:target.arriveTime-4)
    setFollow()
    sceneName=target.name
    air.markShadowsDirty()
    render(0);syncHud()
    hud?.notify(`已前往 ${target.id} ${target.name}`,2200)
  }
  const viewDir=()=>camera.getWorldDirection(camera.position.clone()).toArray()
  function read() {
    const cs=air.getClimateState()
    return { mode,seated:explorer.seated,crouched:explorer.crouched,pose:{...rig.pose},stopped,railRunning,autoTime,playbackRate,sceneName,shot,eye:camera.position.toArray(),direction:viewDir(),quaternion:camera.quaternion.toArray(),fov:camera.fov,elapsed,railTime,train:service(railTime),boarded:explorer.boarded,hallOpen:world.doors.open,audio:sound.audible,
      season:cs.season,weather:cs.weather,waveScale:cs.waveScale,
      firstLoad,baked,hour,crates,homes:town.homes,foliage:leaves.counts,grove:forest.trees.length,shoreRocks,treeTops,seed:SEED,fps,settings:air.getSettings(),adaptive:auto,scale:resolution,dpr:devicePixelRatio,
      render:{...renderer.info.render},memory:{...renderer.info.memory},programs:renderer.info.programs?.length }
  }
  function setFilm(t=0) {
    explorer.leave()
    tour.setActive('off')
    mode='film'
    railRunning=true
    railTime=t+5
    shot=-1
    stop(false)
  }
  function syncHud() {
    const rail=service(railTime)
    const cs=air.getClimateState()
    hud?.update({index,mode,seated:explorer.seated,crouched:explorer.crouched,hour,sound:enabled,stopped,running:railRunning,train:rail,riding:explorer.boarded,sceneName,stats,fps,
      width:canvas.width,height:canvas.height,calls:renderer.info.render.calls,quality,reflection,auto,autoTime,compact:air.compact,
      playbackRate,stationCode:rail.stationCode,nextStation:rail.nextStation,cab:drive.getState(),
      season:cs.season,weather:cs.weather,waveScale:cs.waveScale})
    lastStatus=performance.now()
  }
  function changeTime(h:number,smooth=false) {
    if(smooth)tweenHour(h,false)
    else{hour=MathUtils.clamp(h,0,24);hourTarget=null}
    render(0);syncHud()
  }
  function choose(i:number) {
    select(views[MathUtils.euclideanModulo(i,views.length)])
    render(0);syncHud()
  }
  function action(a:Action) {
    switch(a) {
      case 'home': case 'exit':
        railTime=5;railRunning=false;hourTarget=null;choose(0);return
      case 'previous': choose(index-1);return
      case 'next': choose(index+1);return
      case 'follow': setFollow();break
      case 'window': setWindow();break
      case 'drive': setDrive(true);break
      case 'cabNotchUp': drive.notchUp();break
      case 'cabNotchDown': drive.notchDown();break
      case 'cabBrakeUp': drive.brakeUp();break
      case 'cabBrakeDown': drive.brakeDown();break
      case 'cabEmergency': drive.emergencyBrake();hud?.notify('非常制动 EB',1200);break
      case 'cabDoor': drive.toggleDoors();break
      case 'cabHorn': drive.pressHorn(true);setTimeout(()=>drive.pressHorn(false),380);break
      case 'cabBell': drive.ringBell();break
      case 'cabLight': drive.cycleHeadlight();break
      case 'cabWiper': drive.toggleWiper();break
      case 'cabReverser': drive.cycleReverser();break
      case 'cabManual': drive.setManual(!drive.getState().manual,service(railTime));break
      case 'cabEnd': drive.toggleCabEnd();break
      case 'speed': {
        const next=rates[(rates.indexOf(playbackRate)+1)%rates.length]
        playbackRate=next
        hud?.notify(`播放速度 ${next===0.5?'0.5×':next===1.5?'1.5×':'1×'}`,1200)
        break
      }
      case 'seat':
        if(mode!=='walk'||!explorer.seat()){hud?.notify('请走到车厢内的长椅旁，再按 F');return}
        rig.reset()
        hud?.notify(explorer.seated?'已入座 · F 起身':'已起身')
        break
      case 'crouch':
        if(mode==='view')explore(false)
        if(mode!=='walk'||explorer.seated)return
        explorer.crouch()
        hud?.notify(explorer.crouched?'已下蹲 · X 站起':'已站起',1200)
        break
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
      case 'day': {
        const target=[6.25,15,17.45,20.5].find(h=>h>hour+.025)??6.25
        changeTime(target,!qa);return
      }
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
    if(hourTarget!==null&&dt>0){
      const diff=hourTarget-hour
      if(Math.abs(diff)<0.008){hour=hourTarget;hourTarget=null}
      else hour+=diff*(1-Math.exp(-dt*3.2))
    }
    const autoRun=service(railTime)
    const run=drive.step(paused||stopped?0:dt*playbackRate,autoRun,air.daylight)
    const cab=drive.getState()
    if(mode==='film'){
      const frame=filmFrame(camera,railTime-5)
      if(frame.index!==shot)air.markShadowsDirty()
      sceneName=frame.name;shot=frame.index
    }else if(mode==='follow'){
      tour.follow(dt,run,reduced.matches)
      sceneName=run.stationName
    }else if(mode==='window'){
      tour.window(dt,run,elapsed,reduced.matches)
      sceneName=run.stationName
    }else if(mode==='drive'){
      tour.drive(dt,run,elapsed,cab.cabEnd,reduced.matches)
      sceneName=run.stationName
    }
    fixture?.(elapsed)
    world.rail.update(run)
    if(world.doors.update(camera.position,mode==='walk'||(mode==='film'&&sceneName==='候车厅'),explorer.setHall))air.markShadowsDirty()
    const worn=mode==='walk'
    const distance=explorer.update(dt,run.x,run.door,{x:run.x,z:run.z,yaw:run.yaw})
    if(worn)rig.apply(dt,distance,reduced.matches,explorer.crouched,explorer.seated,explorer.boarded?run.speed:0)
    const cu=air.climateUniforms
    const cEnv={seasonMix:cu.uSeasonMix.value,wetness:cu.uWetness.value,snow:cu.uSnow.value,wind:cu.uWind.value}
    syncCoastalClimate(cEnv)
    const cState=air.getClimateState()
    sound.update(dt,camera,run.x,run.speed,run.door,worn?rig.pose.contact:0,run.z,air.daylight,0,{
      rain:cState.weather==='rain'?0.9:cState.weather==='storm'?1.0:0,
      wind:cu.uWind.value,waveAmp:cu.uWaveAmp.value,snow:cu.uSnow.value,lightning:cu.uLightning.value,
    })
    air.setTime(hour)
    viaduct.update(run,air.daylight)
    loopStations.update(elapsed,hour,air.daylight,camera.position)
    archipelago.update(elapsed,air.daylight,camera.position,quality)
    islandDetails.update(elapsed,air.daylight,camera.position,quality)
    outerSea.update(elapsed,air.daylight,camera.position)
    sk01Scenery.update(elapsed,run,air.daylight)
    bayTide.update(elapsed,air.daylight,camera.position)
    enterables.update(camera.position,explorer.walking,air.daylight,elapsed,explorer.setRoomDoors)
    boats(elapsed);sails(elapsed,air.daylight)
    birds(elapsed,air.daylight)
    prints.update(hour,air.daylight)
    station.update(hour)
    cabins.update(air.daylight,run,dt,camera.position,elapsed,reduced.matches,hour,cab)
    if(Math.abs(run.speed)>.1&&Math.hypot(camera.position.x-run.x,camera.position.z-run.z)<28)air.markShadowsDirty()
    town.update(elapsed,air.daylight)
    spring.update(elapsed,air.daylight,camera.position,quality,cu.uSeasonMix.value)
    leaves.update(elapsed,air.daylight,camera.position,quality,cEnv)
    world.mat.update(elapsed,air.daylight,cEnv)
    air.update(elapsed,dt)
    renderer.info.reset()
    try { air.render(worn,dt,reduced.matches) } finally { if(worn)rig.restore() }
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
    const simDt=dt*playbackRate
    elapsed+=simDt
    if (railRunning) railTime+=simDt
    if (autoTime) hour=(hour+simDt*(24/180))%24
    if (ms>0) {steps++;totalMs+=ms}
    if (totalMs>=850) {fps=1000*steps/totalMs;steps=totalMs=0;adaptResolution()}
    render(dt)
    if(stamp-lastStatus>240)syncHud()
  }
  function dispose() {
    if(disposed) return
    disposed=true; cancelAnimationFrame(raf);resize.disconnect()
    events.abort();hud?.dispose();tour.dispose()
    explorer.dispose();sound.dispose();air.dispose();world.mat.dispose();viaduct.dispose();loopStations.dispose();archipelago.dispose();islandDetails.dispose();outerSea.dispose();sk01Scenery.dispose();bayTide.dispose();enterables.dispose();spring.dispose();station.dispose();cabins.dispose();prints.dispose();town.dispose();leaves.dispose();disposeWorld(scene)
    renderer.dispose()
    canvas.remove()
  }
  applyQuality(quality,reflection)
  loadStep(93,'正在编译材质…','首次进入可能需要几秒')
  const warm=!qa||params.get('warmup')!=='0'
  if(warm)await air.warmup()
  const resize=new ResizeObserver(()=>{adaptSize();if(paused||stopped){render(0);syncHud()}})
  resize.observe(host)
  if(!qa || params.get('ui')==='1')hud=createHud(canvas,{
    action,choose,station:jumpToStation,time:h=>changeTime(h,false),
    season(s){air.setSeason(s);render(0);syncHud()},
    weather(w){air.setWeather(w);render(0);syncHud()},
    wave(v){air.setWaveScale(v);render(0);syncHud()},
    quality(q){applyQuality(q);render(0);syncHud()},
    water(q){reflection=q;air.setReflection(q);render(0);syncHud()},
    auto(v){auto=v;resolution=1;adaptSize();render(0);syncHud()},
    autoTime(v){autoTime=v;syncHud()},
    canPack:air.canPack,
    compact(v){air.setCompact(v);render(0);syncHud()},
    stations:stations.map(s=>({id:s.id,name:s.name,jp:s.jp,kana:s.kana,en:s.en,subtitle:s.subtitle,accent:s.accent})),
  },params.get('ui')==='0')
  reduced.addEventListener('change',event=>{if(event.matches){stop(true);syncHud()}},{signal:events.signal})
  window.addEventListener('keydown',e=>{
    if(mode!=='drive'||e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
    const focused=e.target instanceof HTMLElement?e.target:null
    if(focused?.closest('input,select,textarea,[contenteditable=true]'))return
    switch(e.code){
      case 'KeyW': case 'ArrowUp': e.preventDefault();drive.notchUp();break
      case 'KeyS': case 'ArrowDown': e.preventDefault();drive.notchDown();break
      case 'KeyD': e.preventDefault();drive.brakeUp();break
      case 'KeyA': e.preventDefault();drive.brakeDown();break
      case 'KeyX': case 'Backspace': e.preventDefault();drive.emergencyBrake();break
      case 'KeyO': e.preventDefault();drive.toggleDoors();break
      case 'KeyB': e.preventDefault();if(!e.repeat)drive.pressHorn(true);break
      case 'KeyK': e.preventDefault();if(!e.repeat)drive.ringBell();break
      case 'KeyI': e.preventDefault();drive.cycleHeadlight();break
      case 'KeyU': e.preventDefault();drive.toggleWiper();break
      case 'KeyF': e.preventDefault();drive.cycleReverser();break
      case 'Tab': e.preventDefault();drive.setManual(!drive.getState().manual,service(railTime));break
      case 'KeyQ': e.preventDefault();drive.toggleCabEnd();break
      default: return
    }
    syncHud()
  },{signal:events.signal})
  window.addEventListener('keyup',e=>{
    if(e.code==='KeyB'&&drive.getState().hornActive)drive.pressHorn(false)
  },{signal:events.signal})
  const qSeason=params.get('season') as Season|null
  if(qSeason&&['spring','summer','autumn','winter'].includes(qSeason))air.setSeason(qSeason)
  const qWeather=params.get('weather') as Weather|null
  if(qWeather&&['clear','overcast','rain','snow','storm'].includes(qWeather))air.setWeather(qWeather)
  if(params.has('drive')&&!stopped)setDrive(true)
  else if(params.has('station')&&!stopped)jumpToStation(params.get('station')!)
  else if(params.has('tour')&&!stopped)setFollow()
  else if(params.has('film')&&!stopped)setFilm()
  else if(params.has('ride')){
    railTime=finite('train',36)
    explore(false,false)
    explorer.startRide(service(railTime).x)
  }else if(params.has('bodycam'))explore(false,false)
  loadStep(97,'正在渲染首帧…','即将抵达海边终着站')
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
  if(failed)return
  loadStep(100,'已抵达海边终着站','场景加载完成')
  await nextFrame()
  if(failed)return
  firstLoad=performance.now()
  syncHud()
  loading.hidden=true
  window.addEventListener('pagehide',e=>{if(!e.persisted)dispose()})
  if (import.meta.hot) import.meta.hot.dispose(dispose)
  const enterableRooms=ENTERABLE_ROOMS.map(r=>({
    name:r.name,index:r.index,yaw:r.yaw,
    outside:roomLocalToWorld(r,0,1.58,r.halfD+1.95),
    inside:roomLocalToWorld(r,0.22,1.58,-0.55),
  }))
  if(qa) Object.assign(window,{ ocean:{
    ready:true,views,stations,enterableRooms,read,shoot,explore,select,applyQuality,dispose,action,film,jumpToStation,setDrive,drive,
    programList:()=>renderer.info.programs?.map(p=>[p.id,p.name,p.cacheKey.slice(0,76),p.cacheKey.slice(-86)]),
    fixture:(callback:typeof fixture)=>{fixture=callback},
    filmAt:(t:number,h=hour)=>{paused=true;hour=h;hourTarget=null;setFilm(t);elapsed=t+5;render(0);return read()},
    pose:(x:number,y:number,z:number,dx:number,dy:number,dz:number,fov=64)=>{
      camera.position.set(x,y,z)
      camera.lookAt(x+dx,y+dy,z+dz)
      currentFov=fov
      setLens(camera,fov)
    },
    pause:(v=true)=>{paused=v;last=0},
    seek:(t:number,r=t)=>{elapsed=t;railTime=r;air.markShadowsDirty();render(0)},
    teleport:(v:View)=>{rig.reset();explorer.teleport(...v.eye,...v.aim);currentFov=v.fov;setLens(camera,v.fov);render(0)},
    step:(dt:number)=>{elapsed+=dt;railTime+=dt;render(dt);return read()},
    setTime:(h:number)=>{hour=h;hourTarget=null;render(0)},
    setSeason:(s:Season)=>{air.setSeason(s);air.update(elapsed,0);render(0);syncHud()},
    setWeather:(w:Weather)=>{air.setWeather(w);air.update(elapsed,0);render(0);syncHud()},
    setWave:(v:number|null)=>{air.setWaveScale(v);air.update(elapsed,0);render(0);syncHud()},
    sound:sound.setEnabled,effects:air.setEffects
  }})
  raf=requestAnimationFrame(loop)
}
start().catch(fail)
