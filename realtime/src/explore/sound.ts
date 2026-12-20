import type { PerspectiveCamera } from 'three'

export interface WeatherAudio {
  rain: number
  wind: number
  waveAmp: number
  snow: number
  lightning?: number
}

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

function synthSample(ctx:BaseAudioContext, seconds:number, render:(t:number)=>number) {
  const sr=Math.max(22050, Math.min(48000, ctx.sampleRate || 32000))
  const len=Math.max(1, Math.floor(sr*seconds))
  const buffer=ctx.createBuffer(1,len,sr)
  const samples=buffer.getChannelData(0)
  for (let i=0;i<len;i++) samples[i]=render(i/sr)
  return buffer
}

function smoothUnit(x:number) {
  const k=clamp(x)
  return k*k*(3-2*k)
}

const FELT_VOICINGS=[
  [50,57,64,66],
  [45,57,61,64],
  [47,54,62,69],
  [43,54,59,62],
  [50,57,61,69],
  [43,50,57,64],
]

export function buildSoundscape(ctx:BaseAudioContext, now:()=>number = () => ctx.currentTime) {
  const bed=noiseBed(ctx)
  const tau=Math.PI*2
  // Warm felt-piano key sample (A3 = 220 Hz) with gently stretched damped partials.
  const pianoKey=synthSample(ctx, 5.9, (t) => {
    const p=tau*220*t
    return smoothUnit(t/.018)*smoothUnit((5.9-t)/1.1)*(
      (Math.sin(p)+.47*Math.sin(1.0029*p))*Math.exp(-.82*t)
      +.51*Math.sin(2.001*p)*Math.exp(-1.45*t)
      +.22*Math.sin(3.003*p)*Math.exp(-2.6*t)
      +.12*Math.sin(4.006*p)*Math.exp(-3.43*t)
      +.046*Math.sin(5.016*p)*Math.exp(-5.1*t)
    ) * .42
  })
  // Distant coastal seagull cry: upward bend trailing away with subtle vibrato.
  let gullPhase=0
  const gullSr=Math.max(22050, Math.min(48000, ctx.sampleRate || 32000))
  const gullCry=synthSample(ctx, .91, (t) => {
    const pitch=714+386*smoothUnit(t/.114)-432*smoothUnit((t-.154)/.733)+12*Math.sin(49*t)
    gullPhase+=tau*pitch/gullSr
    return smoothUnit(t/.083)*smoothUnit((.91-t)/.69)*(1-.06*Math.sin(t*42))
      *(Math.sin(gullPhase)+.29*Math.sin(2*gullPhase)+.091*Math.sin(3*gullPhase))*.34
  })
  const main=ctx.createGain()
  main.gain.value=0
  const compressor=ctx.createDynamicsCompressor()
  compressor.threshold.value=-14
  compressor.knee.value=9
  compressor.ratio.value=4
  compressor.attack.value=.005
  compressor.release.value=.25
  main.connect(compressor).connect(ctx.destination)

  const ambientBus=ctx.createGain()
  ambientBus.gain.value=1
  const pianoTone=ctx.createBiquadFilter()
  pianoTone.type='lowpass'
  pianoTone.frequency.value=1420
  pianoTone.Q.value=.55
  pianoTone.connect(ambientBus)
  ambientBus.connect(main)

  const sea=ctx.createStereoPanner()
  sea.connect(main)
  const rail=ctx.createStereoPanner()
  const railLevel=ctx.createGain()
  railLevel.gain.value=0
  rail.connect(railLevel).connect(main)
  const sources:AudioScheduledSourceNode[]=[]
  const ambientNodes=new Set<{src:AudioScheduledSourceNode; nodes:AudioNode[]}>()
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
  const rain=noise(main,'bandpass',1800,.42,4.1)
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
  let chordIndex=0, nextPiano=-1, nextGull=-1, oldStationEvent=0
  function triggerPianoChord(t:number, aboard:boolean) {
    if (ambientNodes.size>=18) return
    const voicing=FELT_VOICINGS[chordIndex%FELT_VOICINGS.length]
    chordIndex++
    const baseLevel=aboard ? .020 : .032
    voicing.forEach((midi,i) => {
      const src=ctx.createBufferSource()
      const gain=ctx.createGain()
      src.buffer=pianoKey
      src.playbackRate.value=2**((midi-57)/12)
      const onset=t+i*.068
      gain.gain.setValueAtTime(0,onset)
      gain.gain.linearRampToValueAtTime(baseLevel*(i===0 ? 1.15 : .9),onset+.045)
      gain.gain.exponentialRampToValueAtTime(.00008,onset+5.85)
      src.connect(gain).connect(pianoTone)
      const entry={src,nodes:[src,gain]}
      ambientNodes.add(entry)
      src.onended=()=>{ for (const n of entry.nodes) n.disconnect(); ambientNodes.delete(entry) }
      src.start(onset)
      src.stop(onset+5.9)
    })
  }
  function triggerSeagull(t:number, panValue:number) {
    if (ambientNodes.size>=18) return
    const src=ctx.createBufferSource()
    const filter=ctx.createBiquadFilter()
    const pan=ctx.createStereoPanner()
    const gain=ctx.createGain()
    src.buffer=gullCry
    src.playbackRate.value=.92+((chordIndex*17)%10)*.018
    filter.type='lowpass'
    filter.frequency.value=2500
    pan.pan.value=Math.max(-.85,Math.min(.85,panValue))
    gain.gain.value=.034
    src.connect(filter).connect(pan).connect(gain).connect(ambientBus)
    const entry={src,nodes:[src,filter,pan,gain]}
    ambientNodes.add(entry)
    src.onended=()=>{ for (const n of entry.nodes) n.disconnect(); ambientNodes.delete(entry) }
    src.start(t)
    src.stop(t+.92)
  }
  let oldX=NaN, oldZ=NaN, oldDoor=0, oldSpeed=0, travelled=0, hiss=0
  let lastFrame=-1, lastThunder=-10
  function triggerThunder(t:number) {
    if (ambientNodes.size>=18) return
    const src=ctx.createBufferSource()
    const filter=ctx.createBiquadFilter()
    const gain=ctx.createGain()
    src.buffer=bed
    src.loop=true
    filter.type='lowpass'
    filter.frequency.setValueAtTime(145,t)
    filter.frequency.exponentialRampToValueAtTime(48,t+3.6)
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.linearRampToValueAtTime(.19,t+.16)
    gain.gain.exponentialRampToValueAtTime(.0001,t+3.8)
    src.connect(filter).connect(gain).connect(main)
    const entry={src,nodes:[src,filter,gain]}
    ambientNodes.add(entry)
    src.onended=()=>{ for (const n of entry.nodes) n.disconnect(); ambientNodes.delete(entry) }
    src.start(t,(t*2.1)%8,3.9)
    src.stop(t+3.9)
  }
  function update(dt:number,camera:PerspectiveCamera,trainX:number,speed:number,door:number,step=0,trainZ=-1.34,daylight=1,stationEvent=0,weather?:WeatherAudio) {
    const t=now()
    const x=camera.position.x,z=camera.position.z,y=camera.position.y
    const v=Math.abs(speed)
    const norm=clamp(v/12)
    const onLegacyStraight=Math.abs(trainZ+1.34)<0.5 && trainX>-145 && trainX<20
    const dx=onLegacyStraight ? Math.min(trainX+11.8,Math.max(trainX-11.8,x))-x : trainX-x
    const dz=trainZ-z
    const rawDist=Math.hypot(dx,y-1.8,dz)
    const d=onLegacyStraight ? rawDist : Math.max(0,rawDist-10.5)
    const aboard=onLegacyStraight
      ? (dx===0 && z<-.13 && z>-2.55 && y>1 && y<3.3)
      : (Math.hypot(trainX-x,trainZ-z)<12.5 && y>1 && y<3.3)
    if(step>0)footfall(t,step,aboard)
    const q=camera.quaternion
    // Right vector from the live view, avoiding stale matrixWorld on a camera switch.
    const rightX=1-2*(q.y*q.y+q.z*q.z), rightZ=2*(q.x*q.z-q.w*q.y)
    const trainGain=(aboard ? .85 : 1)/(1+(d/10)**1.55)
    const trainPan=(dx*rightX+dz*rightZ)/Math.max(1,rawDist)
    const coastDistance=Math.min(Math.abs(z),Math.max(0,82-Math.hypot(x+20,(z-65)*1.38)))
    const shore=(aboard ? .23+.5*door : 1)*(.15+.85/(1+(coastDistance/11)**1.9))
    const target=(param:AudioParam,value:number,tc=.09) => param.setTargetAtTime(value,t,tc)
    const deltaX=trainX-oldX
    const deltaDist=Number.isFinite(oldX)&&Number.isFinite(oldZ) ? Math.hypot(deltaX,trainZ-oldZ) : 0
    const continuous=Number.isFinite(oldX) && Number.isFinite(oldZ) && deltaDist<Math.max(2,dt*v*2) && Math.abs(door-oldDoor)<.7
    if (continuous) {
      if (oldDoor<=.015 && door>.015) chime(t,false)
      if (oldDoor>=.985 && door<.985) chime(t,true)
      if (oldDoor>.015 && door<=.015) clack(t,.052)
      if (stationEvent>0 && oldStationEvent===0) chime(t,false)
      if ((oldX>=-1.25 && trainX< -1.25 && onLegacyStraight) || (oldX< -38 && trainX>=-38 && onLegacyStraight)) horn(t)
      if (oldSpeed>.3 && v<=.3 && Math.hypot(trainX,trainZ+1.34)<2) hiss=.115
      travelled+=deltaDist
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
    oldZ=trainZ
    oldDoor=door
    oldSpeed=v
    oldStationEvent=stationEvent
    // Sparse felt-piano ambient chords every 9-15s.
    if (nextPiano<0) nextPiano=t+3.6
    if (t>=nextPiano) {
      triggerPianoChord(t,aboard)
      nextPiano=t+9.5+((chordIndex*3.7)%5.5)
    }
    // Occasional distant daytime seagull cries when daylight > 0.45.
    if (nextGull<0) nextGull=t+8.4
    if (daylight>.45 && t>=nextGull) {
      triggerSeagull(t,Math.sin(t*.73)*.7)
      nextGull=t+14.5+((chordIndex*5.1)%11.5)
    }
    if (t-lastFrame<1/40) return
    lastFrame=t

    const wRain=clamp(weather?.rain??0)
    const wWind=Math.max(0.4,weather?.wind??1)
    const wWave=Math.max(0.5,weather?.waveAmp??1)
    const wBolt=weather?.lightning??0
    if (wBolt>0.6 && t-lastThunder>=5) {
      lastThunder=t
      triggerThunder(t)
    }
    const wash=(.5+.5*Math.sin(.88*t+.62*Math.sin(.34*t)))**2
    const pulse=.5+.5*Math.sin(.49*t+.17*Math.cos(.8*t))
    const gust=.5+.34*Math.sin(.36*t)+.16*Math.sin(1.29*t)
    const waveMul=0.65+0.35*wWave
    target(sea.pan,-rightZ*.26)
    target(swell.freq,100+150*wash+45*(wWave-1))
    target(swell.level,shore*waveMul*(.076+.078*wash+.033*pulse))
    target(foam.freq,720+660*wash+310*pulse+180*(wWave-1))
    target(foam.level,shore*waveMul*(.008+.029*wash+.006*pulse))
    target(wind.freq,88+148*gust+60*Math.max(0,wWind-1))
    target(wind.level,(aboard ? .018 : .046)*Math.min(2.6,wWind)*(.82+gust)*(1+clamp((y-5)/25)*.51))
    target(rain.freq,aboard ? 920 : 1950+450*gust)
    target(rain.level,wRain*(aboard ? .026 : .074))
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
    target(brake.level,deltaX>0 && onLegacyStraight && trainX> -11 ? .012*Math.sin(Math.PI*clamp(v/6)) : 0)
  }

  function volume(on:boolean) {
    main.gain.cancelScheduledValues(now())
    main.gain.setTargetAtTime(on ? .84 : 0,now(),on ? .13 : .024)
    oldX=NaN
    oldZ=NaN
  }
  function triggerHorn() {
    horn(now())
  }
  function triggerBell() {
    const t=now()
    for (const offset of [0, .20]) {
      strike(t+offset, 1046, .095, .003, .62, .998)
      strike(t+offset, 2098, .036, .002, .42, .997)
      strike(t+offset, 3145, .016, .002, .26, .996)
    }
  }
  function triggerNotch(up:boolean) {
    const t=now()
    strike(t, up ? 640 : 480, .055, .002, .055, .58)
    strike(t+.012, up ? 1480 : 1120, .028, .001, .032, .72)
  }
  function triggerBrakeHiss(intensity:number) {
    const t=now()
    const level=clamp(intensity)
    if (level<=.01 || ambientNodes.size>=18) return
    const dur=.38+.42*level
    const src=ctx.createBufferSource()
    const filter=ctx.createBiquadFilter()
    const gain=ctx.createGain()
    src.buffer=bed
    filter.type='bandpass'
    filter.Q.value=.85
    filter.frequency.setValueAtTime(2400+900*level, t)
    filter.frequency.exponentialRampToValueAtTime(1150, t+dur)
    gain.gain.setValueAtTime(.0001, t)
    gain.gain.linearRampToValueAtTime(.095*level, t+.022)
    gain.gain.exponentialRampToValueAtTime(.0001, t+dur)
    src.connect(filter).connect(gain).connect(rail)
    const entry={src,nodes:[src,filter,gain]}
    ambientNodes.add(entry)
    src.onended=()=>{ for (const n of entry.nodes) n.disconnect(); ambientNodes.delete(entry) }
    src.start(t, (t*1.3)%8, dur+.02)
    src.stop(t+dur+.02)
  }
  function triggerDoorChime(closing:boolean) {
    chime(now(), closing)
  }
  function triggerStationChime() {
    const t=now()
    for (const [note, offset] of [[523.25, 0], [659.25, .18], [783.99, .36]]) {
      strike(t+offset, note, .072, .012, 1.08)
      strike(t+offset, note*2.005, .018, .008, .55)
    }
  }
  function triggerShopChime() {
    const t=now()
    // Subtle wooden sliding-door whisper + warm brass shop bell (カランコロン).
    if (ambientNodes.size<18) {
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
      src.buffer=bed
      filter.type='bandpass'
      filter.Q.value=.9
      filter.frequency.setValueAtTime(520,t)
      filter.frequency.exponentialRampToValueAtTime(280,t+.28)
      gain.gain.setValueAtTime(.0001,t)
      gain.gain.linearRampToValueAtTime(.045,t+.03)
      gain.gain.exponentialRampToValueAtTime(.0001,t+.32)
      src.connect(filter).connect(gain).connect(main)
      const entry={src,nodes:[src,filter,gain]}
      ambientNodes.add(entry)
      src.onended=()=>{ for (const n of entry.nodes) n.disconnect(); ambientNodes.delete(entry) }
      src.start(t,(t*1.7)%8,.35)
      src.stop(t+.35)
    }
    for (const [note, offset] of [[1174.66, .08], [1567.98, .22]]) {
      strike(t+offset, note, .058, .004, .92, .998)
      strike(t+offset, note*2.42, .016, .003, .45, .997)
    }
  }
  function dispose() {
    for (const src of [...sources,...voices.keys()]) {
      try { src.stop() } catch { /* already ended */ }
      src.disconnect()
    }
    sources.length=0
    voices.clear()
    for (const entry of ambientNodes) {
      try { entry.src.stop() } catch { /* already ended */ }
      for (const n of entry.nodes) n.disconnect()
    }
    ambientNodes.clear()
    pianoTone.disconnect()
    ambientBus.disconnect()
    sea.disconnect()
    rail.disconnect()
    railLevel.disconnect()
    main.disconnect()
    compressor.disconnect()
  }
  return {
    update, volume, dispose,
    triggerHorn, triggerBell, triggerNotch, triggerBrakeHiss, triggerDoorChime, triggerStationChime, triggerShopChime,
  }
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
  const canTrigger = () => wanted && !disposed && !document.hidden && ctx?.state==='running' && !!sound
  return {
    setEnabled(enabled:boolean) {
      if (disposed) return
      wanted=enabled
      sync()
    },
    update(dt:number,camera:PerspectiveCamera,trainX:number,speed:number,doorOpen:number,step=0,trainZ=-1.34,daylight=1,stationEvent=0,weather?:WeatherAudio) {
      if (canTrigger()) sound!.update(dt,camera,trainX,speed,doorOpen,step,trainZ,daylight,stationEvent,weather)
    },
    triggerHorn() {
      if (!canTrigger()) return
      try { sound!.triggerHorn() } catch { /* ignore */ }
    },
    triggerBell() {
      if (!canTrigger()) return
      try { sound!.triggerBell() } catch { /* ignore */ }
    },
    triggerNotch(up:boolean) {
      if (!canTrigger()) return
      try { sound!.triggerNotch(up) } catch { /* ignore */ }
    },
    triggerBrakeHiss(intensity:number) {
      if (!canTrigger()) return
      try { sound!.triggerBrakeHiss(intensity) } catch { /* ignore */ }
    },
    triggerDoorChime(closing:boolean) {
      if (!canTrigger()) return
      try { sound!.triggerDoorChime(closing) } catch { /* ignore */ }
    },
    triggerStationChime() {
      if (!canTrigger()) return
      try { sound!.triggerStationChime() } catch { /* ignore */ }
    },
    triggerShopChime() {
      if (!canTrigger()) return
      try { sound!.triggerShopChime() } catch { /* ignore */ }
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
