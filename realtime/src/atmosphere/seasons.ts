import { Vector4 } from 'three'

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type Weather = 'clear' | 'overcast' | 'rain' | 'snow' | 'storm'

export interface ClimateUniforms {
  uSeasonMix: { value: Vector4 } // x=spring, y=summer, z=autumn, w=winter
  uOvercast: { value: number }
  uWetness: { value: number }
  uSnow: { value: number }
  uWaveAmp: { value: number }
  uWhitecap: { value: number }
  uWind: { value: number }
  uLightning: { value: number }
}

export interface ClimateState {
  season: Season
  weather: Weather
  waveScale: number
  waveOverride: number | null
  overcast: number
  wetness: number
  snow: number
  whitecap: number
  wind: number
  lightning: number
}

const SEASON_VECS: Record<Season, [number, number, number, number]> = {
  spring: [1, 0, 0, 0],
  summer: [0, 1, 0, 0],
  autumn: [0, 0, 1, 0],
  winter: [0, 0, 0, 1],
}

interface Targets {
  overcast: number
  wetness: number
  snow: number
  waveAmp: number
  whitecap: number
  wind: number
}

function computeTargets(season: Season, weather: Weather, waveOverride: number | null): Targets {
  const winterBaseSnow = season === 'winter' ? 0.55 : 0
  let t: Targets
  switch (weather) {
    case 'overcast':
      t = { overcast: 0.65, wetness: 0.14, snow: winterBaseSnow, waveAmp: 1.25, whitecap: 0.22, wind: 1.15 }
      break
    case 'rain':
      t = { overcast: 0.72, wetness: 0.92, snow: 0, waveAmp: 1.85, whitecap: 0.45, wind: 1.4 }
      break
    case 'snow':
      t = { overcast: 0.58, wetness: 0.18, snow: 0.95, waveAmp: 1.30, whitecap: 0.25, wind: 1.2 }
      break
    case 'storm':
      t = { overcast: 0.92, wetness: 1.0, snow: 0, waveAmp: 2.95, whitecap: 0.95, wind: 2.6 }
      break
    case 'clear':
    default:
      t = { overcast: 0, wetness: 0, snow: winterBaseSnow, waveAmp: 1.0, whitecap: 0.08, wind: 0.85 }
      break
  }
  if (waveOverride !== null && Number.isFinite(waveOverride)) {
    const clamped = Math.max(0.5, Math.min(3.2, waveOverride))
    t.waveAmp = clamped
    t.whitecap = Math.max(t.whitecap, Math.max(0, Math.min(1, (clamped - 1.15) / 1.8)))
  }
  return t
}

export function createSeasonController() {
  let season: Season = 'spring'
  let weather: Weather = 'clear'
  let waveOverride: number | null = null

  const uniforms: ClimateUniforms = {
    uSeasonMix: { value: new Vector4(1, 0, 0, 0) },
    uOvercast: { value: 0 },
    uWetness: { value: 0 },
    uSnow: { value: 0 },
    uWaveAmp: { value: 1.0 },
    uWhitecap: { value: 0.08 },
    uWind: { value: 0.85 },
    uLightning: { value: 0 },
  }

  let target = computeTargets(season, weather, waveOverride)
  const targetVec = new Vector4(1, 0, 0, 0)

  let nextLightning = 5.5
  let lightningTimer = 0
  let dirty = true

  function setSeason(next: Season) {
    if (next === season) return
    season = next
    const v = SEASON_VECS[season]
    targetVec.set(v[0], v[1], v[2], v[3])
    target = computeTargets(season, weather, waveOverride)
    dirty = true
  }

  function setWeather(next: Weather) {
    if (next === weather && waveOverride === null) return
    waveOverride = null
    weather = next
    target = computeTargets(season, weather, waveOverride)
    if (weather === 'storm') {
      nextLightning = 2.8
      lightningTimer = 0
    }
    dirty = true
  }

  function setWaveScale(scale: number | null) {
    if (scale === null || !Number.isFinite(scale)) {
      waveOverride = null
    } else {
      waveOverride = Math.max(0.5, Math.min(3.2, scale))
    }
    target = computeTargets(season, weather, waveOverride)
    dirty = true
  }

  function update(elapsed: number, dt: number): boolean {
    const snap = dt <= 0
    const alpha = snap ? 1 : 1 - Math.exp(-Math.min(dt, 0.25) * 2.2)

    const prevOvercast = uniforms.uOvercast.value
    const prevLightning = uniforms.uLightning.value

    uniforms.uSeasonMix.value.lerp(targetVec, alpha)
    uniforms.uOvercast.value += (target.overcast - uniforms.uOvercast.value) * alpha
    uniforms.uWetness.value += (target.wetness - uniforms.uWetness.value) * alpha
    uniforms.uSnow.value += (target.snow - uniforms.uSnow.value) * alpha
    uniforms.uWaveAmp.value += (target.waveAmp - uniforms.uWaveAmp.value) * alpha
    uniforms.uWhitecap.value += (target.whitecap - uniforms.uWhitecap.value) * alpha
    uniforms.uWind.value += (target.wind - uniforms.uWind.value) * alpha

    // Subtle occasional lightning pulse during storms.
    if (weather === 'storm' && !snap) {
      lightningTimer += Math.min(dt, 0.1)
      if (lightningTimer >= nextLightning) {
        lightningTimer = 0
        nextLightning = 5.5 + ((Math.sin(elapsed * 1.73) * 0.5 + 0.5) * 7.5)
        uniforms.uLightning.value = 1.0
      } else {
        uniforms.uLightning.value *= Math.exp(-dt * 7.5)
        if (uniforms.uLightning.value < 0.004) uniforms.uLightning.value = 0
      }
    } else if (weather !== 'storm') {
      uniforms.uLightning.value = 0
    }

    const changed = dirty
      || snap
      || Math.abs(uniforms.uOvercast.value - prevOvercast) > 0.0005
      || Math.abs(uniforms.uLightning.value - prevLightning) > 0.002
    dirty = false
    return changed
  }

  function getState(): ClimateState {
    return {
      season,
      weather,
      waveScale: uniforms.uWaveAmp.value,
      waveOverride,
      overcast: uniforms.uOvercast.value,
      wetness: uniforms.uWetness.value,
      snow: uniforms.uSnow.value,
      whitecap: uniforms.uWhitecap.value,
      wind: uniforms.uWind.value,
      lightning: uniforms.uLightning.value,
    }
  }

  return {
    uniforms,
    setSeason,
    setWeather,
    setWaveScale,
    update,
    getState,
  }
}

export type SeasonController = ReturnType<typeof createSeasonController>
