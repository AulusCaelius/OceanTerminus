import { DataTexture, LinearFilter, Mesh, RedFormat, Vector3, type Object3D } from 'three'

// Rasterize only triangles intersecting y=0. Two footprints keep the 12.5 cm
// island resolution without reserving that density for kilometres of empty sea.
const coast = {
  width: 1536, height: 1280, scale: 8, minX: -112, minZ: -20,
  pattern: /^(Platform_Breakwater|Seawall_|Track_(Sleepers|Terminus|MarineBallast|Kilopost|Whistle|Speed|HalfKm)|Catenary_|Enoshima_(Terrain|SeaRocks|Tetrapods|Breakwater|Harbor_Boats))/,
  name: 'Terminus • shore distance',
}
const headlands = {
  width: 512, height: 1024, scale: 2, minX: -544, minZ: -256,
  pattern: /^Coast_(Island_Enoshima|Peninsula_Izu)/,
  name: 'Terminus • headland distance',
}
function footprint({ width, height, scale, minX, minZ }: typeof coast) {
  return `(p - vec2(${minX}.0,${minZ}.0)) / vec2(${width/scale}.0,${height/scale}.0)`
}

export const coastGLSL = /* glsl */ `
  uniform sampler2D uCoast, uHeadlands;
  float coastDistance(vec2 p) {
    if (p.x < -288.0) {
      vec2 uv = ${footprint(headlands)};
      float encoded = texture2D(uHeadlands, uv).r;
      return encoded * encoded * 25.0;
    }
    vec2 uv = ${footprint(coast)};
    float encoded = texture2D(uCoast, uv).r;
    float shoreline = encoded * encoded * 25.0;
    float outside = length(max(abs(uv - 0.5) - 0.5, vec2(0.0)));
    return mix(shoreline, 25.0, smoothstep(0.0, 0.08, outside));
  }
`

export function buildCoast(scene: Object3D) {
  return buildDistance(scene, coast)
}

export function buildHeadlands(scene: Object3D) {
  return buildDistance(scene, headlands)
}

function buildDistance(scene: Object3D, { width, height, scale, minX, minZ, pattern, name }: typeof coast) {
  const cap = 25 * scale * 3
  const field = new Uint16Array(width * height).fill(cap)
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  const start = new Vector3(), end = new Vector3()
  const cross = (out: Vector3, p: Vector3, q: Vector3) => out.lerpVectors(p, q, p.y / (p.y - q.y))
  function segment(one: Vector3, two: Vector3, three: Vector3) {
    cross(start, one, two)
    cross(end, one, three)
    const x = (start.x - minX) * scale, z = (start.z - minZ) * scale
    const dx = (end.x - start.x) * scale, dz = (end.z - start.z) * scale
    const count = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz))) + 1
    for (let i = 0; i <= count; i++) {
      const sx = Math.floor(x + i * dx / count), sy = Math.floor(z + i * dz / count)
      if (sx >= 0 && sx < width && sy >= 0 && sy < height) field[sy * width + sx] = 0
    }
  }
  scene.updateMatrixWorld(true)
  scene.traverse(object => {
    if (!(object instanceof Mesh) ||
        !(pattern.test(object.name) || pattern.test(object.parent?.name || ''))) return
    const { geometry, matrixWorld } = object
    const vertices = geometry.getAttribute('position')
    const index = geometry.index
    const n = index ? index.count : vertices.count
    for (let i = 0; i + 2 < n; i += 3) {
      a.fromBufferAttribute(vertices, index ? index.getX(i) : i).applyMatrix4(matrixWorld)
      b.fromBufferAttribute(vertices, index ? index.getX(i + 1) : i + 1).applyMatrix4(matrixWorld)
      c.fromBufferAttribute(vertices, index ? index.getX(i + 2) : i + 2).applyMatrix4(matrixWorld)
      const topA = a.y > 0, topB = b.y > 0, topC = c.y > 0
      if (topA === topB && topB === topC) continue
      if (topB === topC) segment(a, b, c)
      else if (topA === topC) segment(b, a, c)
      else segment(c, a, b)
    }
  })

  // The coast is a finite map. In particular the railway leaves its west edge.
  // Letting a linear index wrap to the next row creates a phantom eastern shoal.
  for (let z = 0; z < height; z++) {
    for (let x = 0, i = z * width; x < width; x++, i++) {
      let d = field[i]
      if (x > 0) d = Math.min(d, field[i - 1] + 3)
      if (z > 0) {
        d = Math.min(d, field[i - width] + 3)
        if (x > 0) d = Math.min(d, field[i - width - 1] + 4)
        if (x + 1 < width) d = Math.min(d, field[i - width + 1] + 4)
      }
      field[i] = d
    }
  }
  const bytes = new Uint8Array(field.length)
  for (let z = height - 1; z >= 0; z--) {
    for (let x = width - 1, i = z * width + x; x >= 0; x--, i--) {
      let d = field[i]
      if (x + 1 < width) d = Math.min(d, field[i + 1] + 3)
      if (z + 1 < height) {
        d = Math.min(d, field[i + width] + 3)
        if (x + 1 < width) d = Math.min(d, field[i + width + 1] + 4)
        if (x > 0) d = Math.min(d, field[i + width - 1] + 4)
      }
      field[i] = d
      bytes[i] = Math.round(Math.sqrt(d / cap) * 255)
    }
  }
  const map = new DataTexture(bytes, width, height, RedFormat)
  map.name = name
  map.minFilter = map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}
