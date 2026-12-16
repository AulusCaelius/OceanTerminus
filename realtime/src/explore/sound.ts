import type { PerspectiveCamera } from 'three'

const clamp = (n:number) => Math.max(0,Math.min(1,n))
const fade = (n:number) => { const v=clamp(n); return v*v*(3-2*v) }

// Heel cutoff, sole scrape centre, scrape amplitude, body resonance and decay.
// The bridge between the platform and the wooden floor has a steel threshold.
const surfaces={
  concrete:[1540,2450,.051,121,.09], tile:[2180,3200,.046,255,.067],
  timber:[840,1180,.034,174,.165], steel:[1930,2960,.039,465,.19],
  earth:[660,1860,.066,88,.055],
} as const
function walkingSurface(x:number,z:number,cabin:number,hall:number) {
  if(z>-.43 && z<.235)return surfaces.steel
  if(cabin>.5 || hall>.5)return surfaces.timber
  if(z>.28 && z<.64)return surfaces.tile
  if(Math.abs(z-3.294)<.10 && [-12.3,-7.12,-1.16,6.72,11.6].some(cx=>Math.abs(x-cx)<.3))return surfaces.steel
  if(Math.abs(z-2.51)<.21 && [-4.16,4.75,10.42].some(cx=>Math.abs(x-cx)<.21))return surfaces.steel
  if(z>16.55 && (x< -7.57 || x>4.14 || z>79.3))return surfaces.earth
  return surfaces.concrete
}

// A short deterministic noise bed. Different start offsets, independent channels
// and overlapping swells keep the sea/wind/traction layers decorrelated.
function noiseBed(ctx:BaseAudioContext) {
  const buffer=ctx.createBuffer(2,32000*9,32000)
  let seed=305
  for (let ch=0;ch<2;ch++) {
    const samples=buffer.getChannelData(ch)
    for (let i=0;i<samples.length;i++) {
      seed=(Math.imul(1664525,seed)+1013904223)>>>0
      samples[i]=seed/2147483648-1
    }
  }
  return buffer
}

export function buildSoundscape(ctx:BaseAudioContext, now:()=>number = () => ctx.currentTime) {
  const bed=noiseBed(ctx)
  const main=ctx.createGain()
  main.gain.value=0
  const compressor=ctx.createDynamicsCompressor()
  compressor.threshold.value=-14
  compressor.knee.value=9
  compressor.ratio.value=4
  compressor.attack.value=.005
  compressor.release.value=.25
  main.connect(compressor).connect(ctx.destination)

  function muffler(into:AudioNode) {
    const filter=ctx.createBiquadFilter()
    filter.type='lowpass'
    filter.Q.value=-3
    filter.frequency.value=14000
    filter.connect(into)
    return filter
  }
  const sea=ctx.createStereoPanner()
  const windows=muffler(main)
  sea.connect(windows)
  const rail=ctx.createStereoPanner()
  const railLevel=ctx.createGain()
  railLevel.gain.value=0
  const walls=muffler(main)
  rail.connect(railLevel).connect(walls)
  const feet=[-.075,.075].map(pan=>{
    const shoe=ctx.createStereoPanner()
    shoe.pan.value=pan
    shoe.connect(main)
    return shoe
  })
  const sources:AudioScheduledSourceNode[]=[]
  function noise(into:AudioNode,type:BiquadFilterType,freq:number,q:number,start:number) {
    const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain()
    source.buffer=bed
    source.loop=true
    filter.type=type
    filter.Q.value=q
    filter.frequency.value=freq
    gain.gain.value=0
    source.connect(filter).connect(gain).connect(into)
    source.start(0,start)
    sources.push(source)
    return {freq:filter.frequency,level:gain.gain}
  }
  function drone() {
    const src=ctx.createOscillator(), gain=ctx.createGain()
    gain.gain.value=0
    src.connect(gain).connect(rail)
    src.start()
    sources.push(src)
    return {freq:src.frequency,level:gain.gain}
  }

  const swell=noise(sea,'bandpass',250,.54,2.4)
  const foam=noise(sea,'bandpass',1600,.56,5.2)
  const wind=noise(windows,'bandpass',120,.63,1.1)
  const roll=noise(rail,'bandpass',260,.54,3.3)
  const floor=noise(rail,'bandpass',108,1.04,6.16)
  const air=noise(rail,'bandpass',2300,.68,7.5)
  const motor=drone(), overtone=drone(), brake=drone()
  const voices = new Map<AudioScheduledSourceNode,number>()
  function roomForVoice(t:number) {
    // Bound simultaneous voices by scheduled end time. Offline rendering queues
    // all events before onended fires, so a plain source count would lose notes.
    if (voices.size>=20) {
      for (const [src,end] of voices) if (end<=t) voices.delete(src)
      if (voices.size>=20) return false
    }
    return true
  }
  function strike(t:number,frequency:number,volume:number,attack:number,tail:number,ratio=1,into:AudioNode=rail) {
    if(!roomForVoice(t))return
    const tone=ctx.createOscillator(), gain=ctx.createGain()
    tone.frequency.setValueAtTime(frequency,t)
    tone.frequency.exponentialRampToValueAtTime(frequency*ratio,t+attack+tail)
    gain.gain.setValueAtTime(.00001,t)
    gain.gain.linearRampToValueAtTime(volume,t+attack)
    if (attack>.07) gain.gain.linearRampToValueAtTime(volume*.83,t+attack+.18)
    gain.gain.exponentialRampToValueAtTime(.00001,t+attack+tail)
    tone.connect(gain).connect(into)
    voices.set(tone,t+attack+tail+.01)
    tone.onended=()=>{ tone.disconnect(); gain.disconnect(); voices.delete(tone) }
    tone.start(t)
    tone.stop(t+attack+tail+.01)
  }
  function chime(t:number,shutting:boolean) {
    for (const [note,offset] of (shutting ? [[660,0],[523,.24]] : [[523,0],[660,.24]])) {
      strike(t+offset,note,.100,.014,1.22)
      strike(t+offset,note*2.01,.024,.007,.57)
    }
  }
  function horn(t:number) {
    for (const f of [312,392]) {
      strike(t,f,.102,.102,1.44,.992)
      strike(t,f*2,.036,.114,1.15,.991)
      strike(t,f*3.002,.017,.10,1.02,.990)
    }
  }
  function clack(t:number,level:number) {
    strike(t,154,level,.004,.13,.46)
    strike(t,733,level*.27,.002,.075,.64)
  }

  let stride=0,lastStep=-1
  function footfall(t:number,level:number,surface:ReturnType<typeof walkingSurface>){
    if(t-lastStep<.105)return
    lastStep=t
    const [heel,sole,scrape,resonance,tail]=surface
    const into=feet[stride++%2], pitch=1+.059*Math.sin(stride*4.05)
    function brush(start:number,frequency:number,amplitude:number,attack:number,decay:number,low:boolean) {
      if(!roomForVoice(start))return
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
      src.buffer=bed
      filter.type=low?'lowpass':'bandpass'
      filter.Q.value=low?-2:.81
      filter.frequency.setValueAtTime(frequency*pitch,start)
      filter.frequency.exponentialRampToValueAtTime(low?145:frequency*.41,start+decay*.72)
      gain.gain.setValueAtTime(0,start)
      gain.gain.linearRampToValueAtTime(amplitude*level,start+attack)
      gain.gain.exponentialRampToValueAtTime(.0001,start+decay)
      src.connect(filter).connect(gain).connect(into)
      voices.set(src,start+decay+.01)
      src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();voices.delete(src)}
      src.start(start,(start+stride*.371)%8,decay+.01)
    }
    brush(t,heel,.155,.007,.164,true)
    strike(t,resonance*pitch,surface===surfaces.earth?.004:.018,.003,tail,surface===surfaces.steel?.98:.69,into)
    brush(t+.032+.02*(1-level),sole,scrape,.016,surface===surfaces.earth?.19:.109,false)
  }
  let oldX=NaN, oldDoor=0, oldSpeed=0, travelled=0, hiss=0
  let lastFrame=-1
  function update(dt:number,camera:PerspectiveCamera,trainX:number,speed:number,door:number,step=0) {
    const t=now()
    const x=camera.position.x,z=camera.position.z,y=camera.position.y
    const v=Math.abs(speed)
    const norm=clamp(v/12)
    const dx=Math.min(trainX+11.8,Math.max(trainX-11.8,x))-x
    const dz=-1.34-z
    const d=Math.hypot(dx,y-1.8,dz)
    // Blend across windows, the vestibule and both ends of the ticket hall.
    // Use the moving train frame for passengers, including the film camera.
    const localX=Math.abs(x-trainX)
    const cabin=fade((11.8-localX)/.7)*fade((1.48-Math.abs(dz))/.55)*fade((3.55-y)/.35)*fade((y-.95)/.42)
    const hall=fade((2.37-Math.abs(x-1.3))/.5)*fade((2.62-Math.abs(z-6.3))/.87)*fade((3.3-y)/.36)
    const doorway=Math.min(Math.abs(localX-1.55),Math.abs(localX-9.45))
    const opening=clamp(door)/(1+(doorway/1.8)**2)
    const closed=cabin*(1-.79*opening)
    if(step>0)footfall(t,clamp(step),walkingSurface(x,z,cabin,hall))
    const q=camera.quaternion
    // Right vector from the live view, avoiding stale matrixWorld on a camera switch.
    const rightX=1-2*(q.y*q.y+q.z*q.z), rightZ=2*(q.x*q.z-q.w*q.y)
    const trainGain=(1-.15*cabin-.37*hall)/(1+(d/10)**1.55)
    const trainPan=(dx*rightX+dz*rightZ)/Math.max(1,d)
    const coastDistance=Math.min(Math.abs(z),Math.max(0,82-Math.hypot(x+20,(z-65)*1.38)))
    const shore=(1-.76*closed-.51*hall)*(.15+.85/(1+(coastDistance/11)**1.9))
    const target=(param:AudioParam,value:number,tc=.09) => param.setTargetAtTime(value,t,tc)
    const deltaX=trainX-oldX
    const continuous=Number.isFinite(oldX) && Math.abs(deltaX)<Math.max(2,dt*v*2) && Math.abs(door-oldDoor)<.7
    if (continuous) {
      if (oldDoor<=.015 && door>.015) chime(t,false)
      if (oldDoor>=.985 && door<.985) chime(t,true)
      if (oldDoor>.015 && door<=.015) clack(t,.052)
      if ((oldX>=-1.25 && trainX< -1.25) || (oldX< -38 && trainX>=-38)) horn(t)
      if (oldSpeed>.3 && v<=.3 && trainX>-1) hiss=.115
      travelled+=Math.abs(deltaX)
      if (travelled>=9.25) {
        travelled%=9.25
        if (trainGain>.03 && v>.5) {
          clack(t,.024+.06*norm)
          clack(t+Math.min(.27,1.24/v),.023+.044*norm)
        }
      }
    }
    hiss=Math.max(0,hiss-dt*.23)
    oldX=trainX
    oldDoor=door
    oldSpeed=v
    if (t-lastFrame<1/40) return
    lastFrame=t

    const wash=(.5+.5*Math.sin(.88*t+.62*Math.sin(.34*t)))**2
    const pulse=.5+.5*Math.sin(.49*t+.17*Math.cos(.8*t))
    const gust=.5+.34*Math.sin(.36*t)+.16*Math.sin(1.29*t)
    target(windows.frequency,14000*Math.pow(.042,closed)*Math.pow(.09,hall),.115)
    target(walls.frequency,14000*Math.pow(.109,closed)*Math.pow(.076,hall),.086)
    target(sea.pan,-rightZ*.26*(1-.56*closed))
    target(swell.freq,100+150*wash)
    target(swell.level,shore*(.076+.078*wash+.033*pulse))
    target(foam.freq,720+660*wash+310*pulse)
    target(foam.level,shore*(.008+.029*wash+.006*pulse))
    target(wind.freq,88+148*gust)
    target(wind.level,.046*(1-.69*closed-.65*hall)*(.82+gust)*(1+clamp((y-5)/25)*.51))
    target(rail.pan,trainPan*.81*(1-.84*cabin),.055)
    target(railLevel.gain,trainGain,.055)
    target(roll.freq,157+365*norm)
    target(roll.level,.005+.135*Math.sqrt(norm)*(1-.39*cabin))
    target(floor.freq,81+64*norm)
    target(floor.level,cabin*.102*Math.sqrt(norm))
    target(air.level,hiss+((door>.015 && door<.985) ? .046 : 0)+.009*norm+.018*cabin,.04)
    target(motor.freq,55+9.3*v,.055)
    target(motor.level,.005+.041*norm)
    target(overtone.freq,110.2+18.6*v,.055)
    target(overtone.level,.002+.019*Math.sqrt(norm))
    target(brake.freq,1173+98*norm+17*Math.sin(12*t))
    target(brake.level,deltaX>0 && trainX> -11 ? .012*Math.sin(Math.PI*clamp(v/6)) : 0)
  }

  function volume(on:boolean) {
    main.gain.cancelScheduledValues(now())
    main.gain.setTargetAtTime(on ? .84 : 0,now(),on ? .13 : .024)
    oldX=NaN
  }
  function dispose() {
    for (const src of [...sources,...voices.keys()]) { src.stop(); src.disconnect() }
    sources.length=0
    voices.clear()
    main.disconnect()
    compressor.disconnect()
  }
  return {update,volume,dispose}
}

export function createSound() {
  let ctx:AudioContext|undefined
  let sound:ReturnType<typeof buildSoundscape>|undefined
  let wanted=false, disposed=false
  let pause:number|undefined
  const events=new AbortController()
  const options={signal:events.signal}
  function unlock() {
    if (!wanted || disposed || document.hidden || !window.AudioContext) return
    if (!ctx) {
      try {
        ctx=new AudioContext()
        sound=buildSoundscape(ctx)
        sound.volume(true)
      } catch {
        void ctx?.close().catch(()=>{})
        ctx=undefined
        return
      }
    }
    if (ctx.state==='suspended' || String(ctx.state)==='interrupted') void ctx.resume().catch(()=>{})
  }

  function sync() {
    clearTimeout(pause)
    if (wanted && !document.hidden) {
      sound?.volume(true)
      unlock()
    } else {
      sound?.volume(false)
      pause=window.setTimeout(()=>{ if (ctx) void ctx.suspend().catch(()=>{}) },150)
    }
  }
  document.addEventListener('visibilitychange',sync,options)
  window.addEventListener('keydown',unlock,options)
  window.addEventListener('pointerdown',unlock,options)
  return {
    setEnabled(enabled:boolean) {
      if (disposed) return
      wanted=enabled
      sync()
    },
    update(dt:number,camera:PerspectiveCamera,trainX:number,speed:number,doorOpen:number,step=0) {
      if (wanted && !document.hidden && ctx?.state==='running') sound?.update(dt,camera,trainX,speed,doorOpen,step)
    },
    get audible() { return wanted && !document.hidden && ctx?.state==='running' },
    dispose() {
      if (disposed) return
      disposed=true
      wanted=false
      events.abort()
      clearTimeout(pause)
      sound?.dispose()
      if (ctx) void ctx.close().catch(()=>{})
      ctx=undefined
      sound=undefined
    },
  }
}
