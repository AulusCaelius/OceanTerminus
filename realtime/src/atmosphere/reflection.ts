import {
  HalfFloatType, Matrix4, PerspectiveCamera, Plane, Quaternion, Vector3, Vector4,
  WebGLRenderTarget, type Scene, type WebGLRenderer,
} from 'three'
import type { Quality } from './climate'

// Mirror around the datum y=0. Reflected coordinates stay in world space between
// refreshes, so the image does not stick to the screen on a moving camera.
export function createReflection(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType })
  target.texture.name = 'Terminus • planar reflection'
  const projector = new Matrix4(), previousLens = new Matrix4()
  const mirror = new PerspectiveCamera()
  const clip = new Vector4(), corner = new Vector4(), plane = new Plane()
  const dir = new Vector3(), eye = new Vector3(), aim = new Vector3()
  const previousEye = new Vector3(), previousRotation = new Quaternion(), rotation = new Quaternion()
  let last = -Infinity
  let quality: Quality = 'high'
  let width = 1, height = 1
  const uniforms = {
    uMirror: { value: target.texture },
    uMirrorProjection: { value: projector },
    uPlanar: { value: 0 },
  }
  function resize(w: number, h: number) {
    width = w
    height = h
    const ratio = quality === 'high' ? Math.min(0.5, 1024 / Math.max(w,h))
      : quality === 'medium' ? Math.min(0.33, 576 / Math.max(w,h)) : 0
    target.setSize(Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio)))
    last = -Infinity
    uniforms.uPlanar.value = 0
  }
  function setQuality(value: Quality) {
    if (quality === value) return
    quality = value
    resize(width, height)
  }
  function capture(elapsed: number) {
    camera.getWorldDirection(dir)
    camera.getWorldPosition(eye)
    camera.getWorldQuaternion(rotation)
    if (quality === 'low' || eye.y <= 0.03 || dir.y > Math.sin(camera.fov * Math.PI / 360) + 0.06) {
      uniforms.uPlanar.value = 0
      return
    }
    const interval = quality === 'high' ? 1 / 24 : 1 / 12
    // A paused shot can change its lens or pose without advancing the wave clock.
    // While playing, tolerate a small zoom so a dolly does not render twice per frame.
    const lens = camera.projectionMatrix.elements, before = previousLens.elements
    const sameLens = elapsed === last ? previousLens.equals(camera.projectionMatrix)
      : Math.abs(lens[0] - before[0]) < lens[0] * 0.01 && Math.abs(lens[5] - before[5]) < lens[5] * 0.01
        && lens[8] === before[8] && lens[9] === before[9]
    const samePose = elapsed === last ? previousEye.equals(eye) && previousRotation.equals(rotation)
      : previousEye.distanceToSquared(eye) < 0.25 && previousRotation.angleTo(rotation) < 0.035
    if (uniforms.uPlanar.value && elapsed >= last && samePose && sameLens) {
      const age = elapsed - last
      if (age < interval) return
      // Separate the periodic mirror and shadow work on a steady camera.
      // Bound the delay. Cuts, moving trains and forced invalidations bypass it.
      if (renderer.shadowMap.needsUpdate && age < interval + 1 / 57) return
    }
    previousLens.copy(camera.projectionMatrix)
    previousEye.copy(eye)
    previousRotation.copy(rotation)
    last = elapsed
    mirror.position.copy(eye)
    mirror.position.y *= -1
    mirror.up.set(0, 1, 0).applyQuaternion(rotation)
    mirror.up.y *= -1
    dir.y *= -1
    mirror.lookAt(aim.copy(mirror.position).add(dir))
    mirror.layers.mask = camera.layers.mask
    mirror.near = camera.near
    mirror.far = camera.far
    mirror.updateMatrixWorld()
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    projector.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)

    // Oblique near-plane projection (Eric Lengyel). Remove submerged geometry from
    // the mirror without changing any of the world's materials or clipping planes.
    plane.setComponents(0, 1, 0, -0.01).applyMatrix4(mirror.matrixWorldInverse)
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    corner.set(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(camera.projectionMatrixInverse)
    const dot = corner.dot(clip)
    if (dot < 0.0001) {
      uniforms.uPlanar.value = 0
      return
    }
    clip.multiplyScalar(2 / dot)
    const p = mirror.projectionMatrix.elements
    p[2] = clip.x
    p[6] = clip.y
    p[10] = clip.z + 1
    p[14] = clip.w
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    const previousTarget = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(target)
      renderer.render(scene, mirror)
      uniforms.uPlanar.value = 1
    } finally {
      renderer.setRenderTarget(previousTarget)
    }
  }
  return {
    uniforms, resize, setQuality, capture,
    invalidate() { last = -Infinity },
    settings() {
      return {
        reflection: quality, reflectionSize: [target.width, target.height],
        planarActive: uniforms.uPlanar.value === 1,
      }
    },
    dispose() { target.dispose() },
  }
}
