import type { PerspectiveCamera } from 'three'

const clamp = (n:number) => Math.max(0,Math.min(1,n))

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

  const sea=ctx.createStereoPanner()
  sea.connect(main)
  const rail=ctx.createStereoPanner()
  const railLevel=ctx.createGain()
  railLevel.gain.value=0
  rail.connect(railLevel).connect(main)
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
  const wind=noise(main,'bandpass',120,.63,1.1)
  const roll=noise(rail,'bandpass',260,.54,3.3)
  const air=noise(rail,'bandpass',2300,.68,7.5)
  const motor=drone(), overtone=drone(), brake=drone()
  const voices = new Map<AudioScheduledSourceNode,number>()
  function strike(t:number,frequency:number,volume:number,attack:number,tail:number,ratio=1) {
    // Bound simultaneous voices by scheduled end time. Offline rendering queues
    // all events before onended fires, so a plain source count would lose notes.
    if (voices.size>=20) {
      for (const [src,end] of voices) if (end<=t) voices.delete(src)
      if (voices.size>=20) return
    }
    const tone=ctx.createOscillator(), gain=ctx.createGain()
    tone.frequency.setValueAtTime(frequency,t)
    tone.frequency.exponentialRampToValueAtTime(frequency*ratio,t+attack+tail)
    gain.gain.setValueAtTime(.00001,t)
    gain.gain.linearRampToValueAtTime(volume,t+attack)
    if (attack>.07) gain.gain.linearRampToValueAtTime(volume*.83,t+attack+.18)
    gain.gain.exponentialRampToValueAtTime(.00001,t+attack+tail)
    tone.connect(gain).connect(rail)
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

  function footfall(t:number,level:number,aboard:boolean){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    src.buffer=bed
    filter.type='lowpass'
    filter.frequency.setValueAtTime(aboard?680:1350,t)
    filter.frequency.exponentialRampToValueAtTime(145,t+.11)
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(.17*level,t+.009)
    gain.gain.exponentialRampToValueAtTime(.0001,t+.18)
    src.connect(filter).connect(gain).connect(main)
    src.start(t,t%8,.19)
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
    const aboard=dx===0 && z<-.13 && z>-2.55 && y>1 && y<3.3
    if(step>0)footfall(t,step,aboard)
    const q=camera.quaternion
    // Right vector from the live view, avoiding stale matrixWorld on a camera switch.
    const rightX=1-2*(q.y*q.y+q.z*q.z), rightZ=2*(q.x*q.z-q.w*q.y)
    const trainGain=(aboard ? .85 : 1)/(1+(d/10)**1.55)
    const trainPan=(dx*rightX+dz*rightZ)/Math.max(1,d)
    const coastDistance=Math.min(Math.abs(z),Math.max(0,82-Math.hypot(x+20,(z-65)*1.38)))
    const shore=(aboard ? .23+.5*door : 1)*(.15+.85/(1+(coastDistance/11)**1.9))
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
    target(sea.pan,-rightZ*.26)
    target(swell.freq,100+150*wash)
    target(swell.level,shore*(.076+.078*wash+.033*pulse))
    target(foam.freq,720+660*wash+310*pulse)
    target(foam.level,shore*(.008+.029*wash+.006*pulse))
    target(wind.freq,88+148*gust)
    target(wind.level,(aboard ? .018 : .046)*(.82+gust)*(1+clamp((y-5)/25)*.51))
    target(rail.pan,trainPan*.81,.055)
    target(railLevel.gain,trainGain,.055)
    target(roll.freq,157+365*norm)
    target(roll.level,.005+.135*Math.sqrt(norm))
    target(air.level,hiss+((door>.015 && door<.985) ? .046 : 0)+.009*norm+(aboard?.018:0),.04)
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
