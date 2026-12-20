import {
  Color, DirectionalLight, FogExp2, HemisphereLight, MathUtils,
  PCFShadowMap, Vector3,
  type PerspectiveCamera, type Scene, type WebGLRenderer,
} from 'three'
import { createSeasonController, type Season, type Weather } from './seasons'

export type Quality = 'low' | 'medium' | 'high'
export type { Season, Weather } from './seasons'

// All radiance is linear. World space is in metres, with +Y up and the sea at y=0.
export function createClimate(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
  const oldFog = scene.fog
  const oldIntensity = scene.environmentIntensity
  const fog = new FogExp2(0xb6dafa, 0.00260)
  const sun = new DirectionalLight(0xffeed9, 3.2)
  const fill = new HemisphereLight(0xb6dafa, 0xddd2be, 1.25)
  const { shadow } = sun
  const previous = {
    enabled: renderer.shadowMap.enabled,
    type: renderer.shadowMap.type,
    autoUpdate: renderer.shadowMap.autoUpdate,
  }
  scene.add(sun, sun.target, fill)
  sun.name = 'Terminus • sun'
  fill.name = 'Terminus • sky and ground bounce'
  scene.fog = fog
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  sun.castShadow = true
  shadow.camera.near = 1
  shadow.camera.far = 300
  shadow.bias = -0.000022
  shadow.normalBias = 0.014
  shadow.radius = 1.2

  const seasonCtrl = createSeasonController()
  const uniforms = {
    uSeconds: { value: 0 },
    uSunDir: { value: new Vector3() },
    uSunTint: { value: new Color() },
    uDay: { value: 1 },
    uDusk: { value: 0 },
    uHorizon: { value: fog.color.clone() },
    uZenith: { value: new Color() },
    ...seasonCtrl.uniforms,
  }
  const key = new Vector3()
  const tmp = new Color()
  const tmpB = new Color()
  function mix(out: Color, night: number, twilight: number, day: number, light: number, warm: number) {
    return out.setHex(night).lerp(tmp.setHex(day), light).lerp(tmp.setHex(twilight), warm)
  }
  let currentHour = 15
  let lastShadowUpdate = -Infinity
  let quality: Quality = 'high'
  function markShadowsDirty() {
    renderer.shadowMap.needsUpdate = true
  }
  function applyAtmosphere(hour: number) {
    const angle = (hour - 12) * Math.PI / 12
    // South-facing arc. Keep the afternoon glint and woodwork lit from the seaward side.
    const sx = Math.sin(angle)
    const sy = Math.cos(angle) * 0.84 + 0.045
    const sz = -0.22 - Math.cos(angle) * 0.38
    const ray = uniforms.uSunDir.value.set(sx, sy, sz).normalize()
    const day = MathUtils.smoothstep(ray.y, -0.26, 0.26)
    const dusk = MathUtils.smoothstep(ray.y, -0.26, 0.06) * (1 - MathUtils.smoothstep(ray.y, 0.06, 0.55))
    const daylight = MathUtils.smoothstep(ray.y, -0.06, 0.15)
    uniforms.uDay.value = day
    uniforms.uDusk.value = dusk
    mix(uniforms.uHorizon.value, 0x2d4370, 0xf8a782, 0xaad7f8, day, dusk)
    mix(uniforms.uZenith.value, 0x081633, 0x2f3f7d, 0x176ac8, day, dusk)
    mix(uniforms.uSunTint.value, 0xc0d8ff, 0xffad6b, 0xfff3dc, day, dusk)
    mix(fill.color, 0x9bc4ff, 0xffc6ae, 0xb4d6ff, day, dusk * 0.55)
    mix(fill.groundColor, 0x5e76a8, 0xb87668, 0xeccbab, day, dusk)

    // Subtle seasonal atmosphere palette shifts (spring stays untouched as baseline).
    const sm = uniforms.uSeasonMix.value
    if (sm.y > 0.001) {
      // Summer: crisp azure zenith & brighter sunlit warmth
      uniforms.uZenith.value.lerp(tmpB.setHex(0x0c5cd6), sm.y * day * 0.45)
      uniforms.uHorizon.value.lerp(tmpB.setHex(0xbbe6ff), sm.y * day * 0.25)
    }
    if (sm.z > 0.001) {
      // Autumn: golden warm horizon & amber sun
      uniforms.uHorizon.value.lerp(tmpB.setHex(0xf3caa0), sm.z * day * 0.35)
      uniforms.uSunTint.value.lerp(tmpB.setHex(0xffd7a3), sm.z * day * 0.38)
    }
    if (sm.w > 0.001) {
      // Winter: cool crisp silver-blue
      uniforms.uHorizon.value.lerp(tmpB.setHex(0xc8dcf0), sm.w * day * 0.38)
      uniforms.uZenith.value.lerp(tmpB.setHex(0x2a4f8a), sm.w * day * 0.35)
      uniforms.uSunTint.value.lerp(tmpB.setHex(0xeaf2ff), sm.w * day * 0.4)
    }

    // Overcast / Rain / Snow / Storm cloud cover modulation
    const ov = uniforms.uOvercast.value
    const sn = uniforms.uSnow.value
    const flash = uniforms.uLightning.value
    if (ov > 0.001) {
      const stormDark = MathUtils.clamp((ov - 0.65) / 0.30, 0, 1) * (1 - sn * 0.8)
      const cloudHorizon = tmp.setHex(sn > 0.4 ? 0xcad6e2 : 0x8ea1ae).lerp(tmpB.setHex(0x41505e), stormDark)
      const cloudZenith = tmp.setHex(sn > 0.4 ? 0x8699ad : 0x5c7080).lerp(tmpB.setHex(0x212c38), stormDark)
      const cloudDayScale = 0.22 + 0.78 * day
      cloudHorizon.multiplyScalar(cloudDayScale)
      cloudZenith.multiplyScalar(cloudDayScale)
      uniforms.uHorizon.value.lerp(cloudHorizon, ov * 0.82)
      uniforms.uZenith.value.lerp(cloudZenith, ov * 0.86)
      fill.color.lerp(cloudHorizon, ov * 0.6)
      uniforms.uSunTint.value.lerp(tmp.setHex(0xd4e0eb), ov * 0.65)
    }

    if (flash > 0.005) {
      uniforms.uHorizon.value.lerp(tmpB.setHex(0xc8e0ff), flash * 0.45)
      uniforms.uZenith.value.lerp(tmpB.setHex(0x9ab8e8), flash * 0.35)
    }

    fill.intensity = (0.24 + 1.16 * day - 0.14 * dusk) * (1 - ov * 0.22) + flash * 0.65
    scene.environmentIntensity = (0.075 + 0.25 * day - 0.06 * dusk) * (1 - ov * 0.28)
    sun.color.copy(uniforms.uSunTint.value)
    // Hand off the one shadow map only when neither light is contributing.
    // Fade the shadow mask too: the sea and contact pass read it independently.
    const moonlight = (1 - day) * (1 - MathUtils.smoothstep(ray.y, -0.19, -0.06))
    const directAtten = 1 - ov * 0.72
    sun.intensity = (0.34 * moonlight + daylight * (3.38 - 0.62 * dusk)) * directAtten + flash * 1.4
    shadow.intensity = MathUtils.smoothstep(sun.intensity, 0, 0.095)
    key.copy(ray)
    if (ray.y < -0.06) key.negate()
    key.y = Math.max(0.07, key.y)
    key.normalize()
    markShadowsDirty()
  }
  function setTime(hour: number) {
    if (!Number.isFinite(hour) || hour === currentHour) return
    currentHour = hour
    applyAtmosphere(currentHour)
  }
  function setQuality(value: Quality) {
    quality = value
    const size = Math.min(renderer.capabilities.maxTextureSize, { high: 3072, medium: 2048, low: 1024 }[quality])
    shadow.mapSize.set(size, size)
    shadow.radius = { high: 1.08, medium: 0.94, low: 0.78 }[quality]
    markShadowsDirty()
  }

  const anchor = new Vector3()
  const focus = new Vector3()
  const right = new Vector3()
  const up = new Vector3()
  const north = new Vector3(0, 1, 0)
  const eye = new Vector3()
  function update(elapsed: number, dt = 0) {
    uniforms.uSeconds.value = elapsed
    if (seasonCtrl.update(elapsed, dt)) {
      applyAtmosphere(currentHour)
    }
    camera.getWorldPosition(eye)
    // Smoothly track camera & look-ahead focus across the entire ~1380m island loop.
    // Expand the footprint and shift further ahead as the camera climbs.
    const flight = MathUtils.smoothstep(eye.y, 20, 64)
    // The upper part of a downward viewing ray is above the warm marine haze.
    const warm = uniforms.uDusk.value
    const ov = uniforms.uOvercast.value
    const baseFog = 0.00260 + ov * 0.0014 + Math.max(0, ov - 0.65) * 0.0066
    fog.density = baseFog * (1 - flight * (0.15 + 0.22 * warm))
    fog.color.copy(uniforms.uHorizon.value).lerp(uniforms.uZenith.value, 0.20 * flight * warm)
    const half = 30 + 95 * flight
    const step = (2 * half) / shadow.mapSize.x
    camera.getWorldDirection(focus)
    const nearAhead = 12
    const maxNear = half * 0.45
    const aheadX = focus.x * nearAhead
    const aheadZ = focus.z * nearAhead
    const aheadLen = Math.hypot(aheadX, aheadZ)
    const nearScale = aheadLen > maxNear ? maxNear / aheadLen : 1
    anchor.set(
      eye.x + aheadX * nearScale,
      Math.max(1.5, Math.min(eye.y * 0.35 + 1.2, 10)),
      eye.z + aheadZ * nearScale,
    )
    if (flight > 0) {
      const limit = half * (0.86 + 0.64 * MathUtils.smoothstep(-focus.y, 0.05, 0.36))
      const distance = Math.min(limit, (eye.y - 7) / Math.max(0.28, -focus.y))
      focus.multiplyScalar(distance).add(eye)
      focus.y = 7
      anchor.lerp(focus, flight)
    }
    right.crossVectors(north, key).normalize()
    up.crossVectors(key, right)
    const snap = step * (flight > 0 ? 4 : 8)
    const tx = Math.round(anchor.dot(right) / snap) * snap
    const ty = Math.round(anchor.dot(up) / snap) * snap
    const tz = Math.round(anchor.dot(key) / 2) * 2
    anchor.copy(key).multiplyScalar(tz).addScaledVector(right, tx).addScaledVector(up, ty)
    // Reprojection and shadow rendering must happen together. Keep using the
    // previous transform between ticks, except on seeks, large motion and cuts.
    const age = elapsed - lastShadowUpdate
    const travel = anchor.distanceToSquared(sun.target.position)
    const spanChange = Math.abs(half - shadow.camera.right)
    if (age < 0 || age >= 1 / (quality === 'low' ? 12 : 24)
        || travel > (half * 0.13) ** 2 || spanChange > half * 0.08
        || (age === 0 && (travel > 0.0001 || spanChange > 0))) markShadowsDirty()
    if (!renderer.shadowMap.needsUpdate) return
    if (spanChange > 0) {
      Object.assign(shadow.camera, { left: -half, right: half, top: half, bottom: -half })
      shadow.camera.updateProjectionMatrix()
    }
    shadow.normalBias = Math.min(0.057, Math.max(0.01, step * 0.93))
    shadow.bias = -step * 0.00155
    sun.target.position.copy(anchor)
    sun.position.copy(anchor).addScaledVector(key, 150)
    lastShadowUpdate = elapsed
  }

  applyAtmosphere(currentHour)
  setQuality('high')
  update(0, 0)
  return {
    sun, uniforms, markShadowsDirty, setTime, setQuality, update,
    setSeason(s: Season) { seasonCtrl.setSeason(s) },
    setWeather(w: Weather) { seasonCtrl.setWeather(w) },
    setWaveScale(scale: number | null) { seasonCtrl.setWaveScale(scale) },
    getClimateState: seasonCtrl.getState,
    dispose() {
      scene.remove(sun, sun.target, fill)
      scene.fog = oldFog
      scene.environmentIntensity = oldIntensity
      sun.dispose()
      fill.dispose()
      Object.assign(renderer.shadowMap, previous)
    },
  }
}
export type Climate = ReturnType<typeof createClimate>
