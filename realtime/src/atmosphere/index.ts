import {
  NoToneMapping, SRGBColorSpace, Vector2,
  type Object3D, type PerspectiveCamera, type Scene, type WebGLRenderer,
} from 'three'
import { createClimate, type Quality } from './climate'
import { makeField } from './fields'
import { createOcean } from './ocean'
import { createPost } from './post'
import { createSky } from './sky'

export type { Quality } from './climate'

/** One owner of the HDR render pipeline. Width and height refer to the drawing buffer. */
export function createAtmosphere(
  renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, shoreSource: Object3D = scene,
) {
  const oldColorSpace = renderer.outputColorSpace
  const oldToneMapping = renderer.toneMapping
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = NoToneMapping
  const climate = createClimate(renderer, scene, camera)
  const field = makeField()
  const sky = createSky(renderer, scene, climate, field)
  const ocean = createOcean(renderer, scene, camera, climate, field, shoreSource)
  const post = createPost(renderer, scene, camera, climate)
  const size = renderer.getDrawingBufferSize(new Vector2())
  let quality: Quality = 'high'
  let hour = 15
  let disposed = false

  function resize(width: number, height: number) {
    if (!(width > 0 && height > 0)) return
    size.set(Math.max(1,Math.round(width)),Math.max(1,Math.round(height)))
    post.resize(size.x,size.y)
    ocean.resize(size.x,size.y)
  }
  resize(size.x,size.y)
  return {
    sun: climate.sun,
    sunDirection: climate.uniforms.uSunDir.value,
    get daylight() { return climate.uniforms.uDay.value },
    markShadowsDirty() {
      climate.markShadowsDirty()
      ocean.invalidate()
    },
    setReflection: ocean.setReflection,
    refreshShore: ocean.refreshShore,
    setEffects: post.setEffects,
    canPack: post.canPack,
    get compact() { return post.compact },
    setCompact: post.setCompact,
    warmup: post.warmup,
    resize,
    setTime(value: number) {
      if (value === hour || !Number.isFinite(value)) return
      hour = value
      climate.setTime(hour)
      ocean.invalidate()
    },
    setQuality(value: Quality) {
      quality = value
      climate.setQuality(quality)
      ocean.setReflection(quality)
      post.setQuality(quality)
    },
    update(elapsed: number, _dt: number) {
      climate.update(elapsed)
    },
    render(bodycam=false,dt=0,reduced=false) {
      if (disposed) return
      ocean.capture()
      post.render(bodycam,dt,reduced)
    },
    getSettings() {
      return {
        quality, hour, resolution: size.toArray(), shadowSize: climate.sun.shadow.mapSize.x, shadowBuffer: climate.sun.shadow.map?.width,
        shadowSpan: 2 * climate.sun.shadow.camera.right,
        ...post.settings(), ...ocean.settings(),
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      post.dispose()
      ocean.dispose()
      sky.dispose()
      climate.dispose()
      field.dispose()
      renderer.outputColorSpace = oldColorSpace
      renderer.toneMapping = oldToneMapping
    },
  }
}

export type Atmosphere = ReturnType<typeof createAtmosphere>
