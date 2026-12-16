import {
  Color, DirectionalLight, FogExp2, HemisphereLight, MathUtils,
  PCFShadowMap, Vector3,
  type PerspectiveCamera, type Scene, type WebGLRenderer,
} from 'three'

export type Quality = 'low' | 'medium' | 'high'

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

  const uniforms = {
    uSeconds: { value: 0 },
    uSunDir: { value: new Vector3() },
    uSunTint: { value: new Color() },
    uDay: { value: 1 },
    uDusk: { value: 0 },
    uHorizon: { value: fog.color.clone() },
    uZenith: { value: new Color() },
  }
  const key = new Vector3()
  const tmp = new Color()
  function mix(out: Color, night: number, twilight: number, day: number, light: number, warm: number) {
    return out.setHex(night).lerp(tmp.setHex(day), light).lerp(tmp.setHex(twilight), warm)
  }
  let lastHour = NaN
  let lastShadowUpdate = -Infinity
  let quality: Quality = 'high'
  function markShadowsDirty() {
    renderer.shadowMap.needsUpdate = true
  }
  function setTime(hour: number) {
    if (!Number.isFinite(hour) || hour === lastHour) return
    lastHour = hour
    const angle = (hour - 12) * Math.PI / 12
    // South-facing arc. Keep the afternoon glint and woodwork lit from the seaward side.
    const sx = -Math.sin(angle)
    const sy = Math.cos(angle) * 0.84 + 0.045
    const sz = 0.042 - Math.cos(angle) * 1.05
    const ray = uniforms.uSunDir.value.set(sx, sy, sz).normalize()
    const day = MathUtils.smoothstep(ray.y, -0.26, 0.26)
    const dusk = MathUtils.smoothstep(ray.y, -0.26, 0.06) * (1 - MathUtils.smoothstep(ray.y, 0.06, 0.55))
    const daylight = MathUtils.smoothstep(ray.y, -0.06, 0.15)
    uniforms.uDay.value = day
    uniforms.uDusk.value = dusk
    mix(uniforms.uHorizon.value, 0x35456d, 0xffcd99, 0xbde2fc, day, dusk)
    mix(uniforms.uZenith.value, 0x07132d, 0x394f85, 0x165aba, day, dusk)
    mix(uniforms.uSunTint.value, 0x9cbfff, 0xffb663, 0xffe9cc, day, dusk)
    mix(fill.color, 0x92bbff, 0xe5baad, 0xafcfff, day, dusk * 0.36)
    mix(fill.groundColor, 0x7785bd, 0xdc8453, 0xe7bd97, day, dusk)
    fill.intensity = 0.15 + 0.86 * day - 0.25 * dusk
    scene.environmentIntensity = 0.039 + 0.235 * day - 0.135 * dusk
    sun.color.copy(uniforms.uSunTint.value)
    // Hand off the one shadow map only when neither light is contributing.
    // Fade the shadow mask too: the sea and contact pass read it independently.
    const moonlight = (1 - day) * (1 - MathUtils.smoothstep(ray.y, -0.19, -0.06))
    sun.intensity = 0.22 * moonlight + daylight * (3.92 - 0.38 * dusk)
    shadow.intensity = MathUtils.smoothstep(sun.intensity, 0, 0.095)
    key.copy(ray)
    if (ray.y < -0.06) key.negate()
    key.y = Math.max(0.07, key.y)
    key.normalize()
    markShadowsDirty()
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
  function update(elapsed: number) {
    uniforms.uSeconds.value = elapsed
    camera.getWorldPosition(eye)
    // Keep the same texels under the station when walking. As the camera climbs,
    // expand the footprint and move its centre continuously towards the look point.
    const flight = MathUtils.smoothstep(eye.y, 20, 64)
    // The upper part of a downward viewing ray is above the warm marine haze.
    const warm = uniforms.uDusk.value
    fog.density = (0.00273 + 0.0018 * warm) * (1 - flight * (0.15 + 0.22 * warm))
    fog.color.copy(uniforms.uHorizon.value).lerp(uniforms.uZenith.value, 0.20 * flight * warm)
    const half = 27 + 85 * flight
    const step = (2 * half) / shadow.mapSize.x
    const slack = (n: number, margin: number) => n - MathUtils.clamp(n, -margin, margin)
    anchor.set(slack(eye.x, 13), Math.max(2, eye.y - 1.3), 3 + slack(eye.z - 3, 15))
    if (flight > 0) {
      camera.getWorldDirection(focus)
      const limit = half * (0.86 + 0.64 * MathUtils.smoothstep(-focus.y, 0.05, 0.36))
      const distance = Math.min(limit, (eye.y - 7) / Math.max(0.28, -focus.y))
      focus.multiplyScalar(distance).add(eye)
      focus.y = 7
      anchor.lerp(focus, flight)
    }
    right.crossVectors(north, key).normalize()
    up.crossVectors(key, right)
    const snap = step * (flight > 0 ? 4 : 20)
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

  setQuality('high')
  setTime(15)
  update(0)
  return {
    sun, uniforms, markShadowsDirty, setTime, setQuality, update,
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
