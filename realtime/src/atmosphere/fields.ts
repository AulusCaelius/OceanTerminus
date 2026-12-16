import {
  ClampToEdgeWrapping, DataTexture, LinearFilter, LinearMipmapLinearFilter,
  RepeatWrapping,
} from 'three'

function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function texture(bytes: Uint8Array<ArrayBuffer>, w: number, h: number, repeatY = true) {
  const map = new DataTexture(bytes, w, h)
  map.wrapS = RepeatWrapping
  map.wrapT = repeatY ? RepeatWrapping : ClampToEdgeWrapping
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}

const byte = (x: number) => Math.max(0, Math.min(255, Math.round(x * 255)))

// Periodic directional slopes (RG), spray (B) and broad soft turbulence (A).
// All four channels are mipmapped; the very short ripples disappear in the distance.
export function makeField() {
  const n = 256, count = n * n
  const bytes = new Uint8Array(count * 4)
  const random = randomSource(0x24a383)
  function noise(layers: number[]) {
    const out = new Float32Array(count)
    let cells = 4
    for (const weight of layers) {
      const lattice = Float32Array.from({ length: cells * cells }, () => random() - 0.5)
      for (let y = 0; y < n; y++) {
        const row = y * cells / n, j = Math.floor(row), dy = row - j
        const a = j * cells, b = ((j + 1) % cells) * cells
        const fy = dy * dy * (3 - 2 * dy)
        for (let x = 0; x < n; x++) {
          const col = x * cells / n, i = Math.floor(col), dx = col - i, k = (i + 1) % cells
          const fx = dx * dx * (3 - 2 * dx)
          const v0 = lattice[a + i] * (1 - fx) + lattice[a + k] * fx
          const v1 = lattice[b + i] * (1 - fx) + lattice[b + k] * fx
          out[y * n + x] += (v0 * (1 - fy) + v1 * fy) * weight
        }
      }
      cells *= 2
    }
    return out
  }
  const small = noise([0.05, 0.18, 0.35, 0.5, 0.4, 0.24])
  const large = noise([0.72, 0.45, 0.25, 0.125, 0.07, 0.035])
  const slopeX = new Float32Array(count), slopeY = new Float32Array(count)
  const lut = Float32Array.from({ length: n }, (_, j) => Math.sin(2 * Math.PI * j / n))
  for (let i = 0; i < 33; i++) {
    const f = 3 + Math.floor(46 * (i / 33) ** 1.8)
    const kx = Math.round((random() - 0.5) * 1.75 * f)
    const phase = Math.floor(random() * n)
    const weight = 0.05 * (0.65 + 0.75 * random())
    for (let p = 0; p < count; p++) {
      const value = weight * lut[(phase + (p & 255) * kx + (p >> 8) * f) & 255]
      slopeX[p] += kx / f * value
      slopeY[p] += value
    }
  }
  for (let i = 0; i < count; i++) {
    bytes[4 * i] = byte(0.5 + slopeX[i] * 1.65)
    bytes[4 * i + 1] = byte(0.5 + slopeY[i])
    bytes[4 * i + 2] = byte(0.5 + small[i] * 1.12)
    bytes[4 * i + 3] = byte(0.5 + large[i])
  }
  const result = texture(bytes, n, n)
  result.name = 'Terminus • wind and ripples'
  // Anisotropic filtering preserves lateral detail when a single pixel spans metres of water.
  result.anisotropy = 4
  return result
}

// A seamless belt of artistic cumulus banks. Encode the view-facing surface normals and
// optical thickness instead of RGB so the clouds respond to the moving key light.
export function makeCumulus() {
  const w = 3072, h = 256
  const random = randomSource(0x1fe348)
  const bytes = new Uint8Array(w * h * 4)
  const depth = new Float32Array(w * h)
  function puff(cx: number, cy: number, z: number, rx: number, ry: number, base: number) {
    for (let y = Math.max(0, Math.floor(cy - ry), Math.floor(base)); y <= Math.min(h - 1, cy + ry); y++) {
      const v = (y - cy) / ry, under = Math.min(1, (y - base + 1) / (ry * 0.42))
      for (let x = Math.floor(cx - rx); x < cx + rx; x++) {
        const u = (x - cx) / rx
        const s = 1 - v * v - u * u
        if (s <= 0) continue
        const d = Math.sqrt(s)
        const idx = y * w + ((x + w) % w)
        const dz = (z + d * ry) * under
        const mix = Math.max(0, Math.min(1, 0.5 + (dz - depth[idx]) / (ry * 0.24 + 1)))
        const margin = Math.min(d * ry * 0.23, s * ry * 0.86, y - base + 1)
        const alpha = byte(margin * 0.34)
        if (mix > 0 || bytes[4 * idx + 3] === 0) {
          const k = bytes[4 * idx + 3] === 0 ? 0 : 1 - mix
          bytes[4 * idx] = bytes[4 * idx] * k + byte(0.5 + 0.5 * u) * (1 - k)
          bytes[4 * idx + 1] = bytes[4 * idx + 1] * k + byte(0.5 + 0.5 * v * under - 0.48 * (1 - under)) * (1 - k)
          bytes[4 * idx + 2] = bytes[4 * idx + 2] * k + byte(0.1 + (y - base) / 90 + d * 0.24) * (1 - k)
          depth[idx] = Math.max(depth[idx], dz)
        }
        bytes[4 * idx + 3] = Math.max(alpha, bytes[4 * idx + 3])
      }
    }
  }

  // Angles in turns, ordered so the main skyline has a break above the station roof.
  const banks = [
    [0.034, 240, 74], [0.131, 190, 33], [0.179, 228, 92],
    [0.233, 114, 24], [0.295, 300, 100], [0.334, 108, 27],
    [0.427, 150, 42], [0.479, 270, 83], [0.585, 153, 31],
    [0.662, 340, 133], [0.72, 125, 36], [0.801, 240, 73],
    [0.91, 260, 92], [0.981, 85, 24],
  ]
  for (const [azimuth, size, height] of banks) {
    const center = azimuth * w
    const floor = random() * 15 + 13
    const skew = random() * 0.48 - 0.24
    for (let j = 0; j < 16; j++) {
      const t = (j - 7.5) / 8
      const envelope = Math.max(0, 1 - Math.abs(t - skew) ** 1.35)
      const x = center + t * size * 0.51
      const base = floor + random() * 3
      const radius = height * (0.12 + envelope * (0.24 + random() * 0.4))
      const y = base + radius * (0.6 + random() * 0.24)
      const z = 5 + radius * (random() - 0.08)
      puff(x, y, z, radius * 1.24, radius, base)
      for (let k = 0; k < 9; k++) {
        const a = random() * 3.9 - 0.38
        const r = radius * (0.08 + random() * 0.35)
        const dx = x + radius * Math.cos(a) * 0.99
        const dy = y + radius * Math.sin(a) * 0.78
        puff(dx, dy, z + radius * (0.2 + 0.46 * random()), r * 1.1, r, base)
      }
    }
  }
  const result = texture(bytes, w, h, false)
  result.name = 'Terminus • cumulus relief'
  return result
}
