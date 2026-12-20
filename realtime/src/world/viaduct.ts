import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  Points,
  ShaderMaterial,
  SphereGeometry,
  type Scene,
} from 'three'
import { EXISTING_STRAIGHT_WEST_X, loopLength, sampleLoop, stations } from './loopRoute.ts'
import { applyWaterlineWetness, makeWorldPatinaMaterial } from './coastalMaterials.ts'
import type { Service } from './rail'

// Simple indexed mesh accumulator with vertex colors so the entire curved viaduct
// renders in just 5 static batched draw calls (+ tiny emissive signal lenses).
class GeoBatch {
  pos: number[] = []
  norm: number[] = []
  col: number[] = []
  idx: number[] = []
  private tmp = new Color()

  quad(
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
    nx: number,
    ny: number,
    nz: number,
    hex: number,
  ) {
    this.tmp.setHex(hex)
    const r = this.tmp.r, g = this.tmp.g, bl = this.tmp.b
    const base = this.pos.length / 3
    this.pos.push(...a, ...b, ...c, ...d)
    for (let i = 0; i < 4; i++) {
      this.norm.push(nx, ny, nz)
      this.col.push(r, g, bl)
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  // Oriented box in track frame centered at (cx, cy, cz) with local axes:
  // u = tangent (tx, tz), v = normal (nx, nz), y = up.
  orientedBox(
    cx: number, cy: number, cz: number,
    tx: number, tz: number,
    nx: number, nz: number,
    halfL: number, halfH: number, halfW: number,
    hex: number,
    topHex = hex,
    sideHex = hex,
  ) {
    const pt = (lu: number, ly: number, lv: number): [number, number, number] => [
      cx + tx * lu + nx * lv,
      cy + ly,
      cz + tz * lu + nz * lv,
    ]
    const p000 = pt(-halfL, -halfH, -halfW)
    const p100 = pt(halfL, -halfH, -halfW)
    const p101 = pt(halfL, -halfH, halfW)
    const p001 = pt(-halfL, -halfH, halfW)
    const p010 = pt(-halfL, halfH, -halfW)
    const p110 = pt(halfL, halfH, -halfW)
    const p111 = pt(halfL, halfH, halfW)
    const p011 = pt(-halfL, halfH, halfW)

    this.quad(p010, p011, p111, p110, 0, 1, 0, topHex)       // top
    this.quad(p000, p100, p101, p001, 0, -1, 0, sideHex)     // bottom
    this.quad(p001, p101, p111, p011, nx, 0, nz, sideHex)    // +normal
    this.quad(p100, p000, p010, p110, -nx, 0, -nz, sideHex)  // -normal
    this.quad(p101, p100, p110, p111, tx, 0, tz, sideHex)    // +tangent
    this.quad(p000, p001, p011, p010, -tx, 0, -tz, sideHex)  // -tangent
  }

  // Axis-aligned oriented beam between two 3D points (thin square prism).
  beam(
    x0: number, y0: number, z0: number,
    x1: number, y1: number, z1: number,
    radius: number,
    hex: number,
  ) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0
    const len = Math.hypot(dx, dy, dz)
    if (len < 1e-4) return
    const ux = dx / len, uy = dy / len, uz = dz / len
    // Pick stable perpendicular basis.
    let rx = -uz, ry = 0, rz = ux
    const rLen = Math.hypot(rx, rz)
    if (rLen < 0.01) { rx = 1; ry = 0; rz = 0 }
    else { rx /= rLen; rz /= rLen }
    const sx = uy * rz - uz * ry
    const sy = uz * rx - ux * rz
    const sz = ux * ry - uy * rx

    const pt = (bx: number, by: number, bz: number, a: number, b: number): [number, number, number] => [
      bx + (rx * a + sx * b) * radius,
      by + (ry * a + sy * b) * radius,
      bz + (rz * a + sz * b) * radius,
    ]
    const a0 = pt(x0, y0, z0, -1, -1), a1 = pt(x0, y0, z0, 1, -1), a2 = pt(x0, y0, z0, 1, 1), a3 = pt(x0, y0, z0, -1, 1)
    const b0 = pt(x1, y1, z1, -1, -1), b1 = pt(x1, y1, z1, 1, -1), b2 = pt(x1, y1, z1, 1, 1), b3 = pt(x1, y1, z1, -1, 1)
    this.quad(a0, a1, b1, b0, -sx, -sy, -sz, hex)
    this.quad(a1, a2, b2, b1, rx, ry, rz, hex)
    this.quad(a2, a3, b3, b2, sx, sy, sz, hex)
    this.quad(a3, a0, b0, b3, -rx, -ry, -rz, hex)
  }

  // Swept extruded rectangle along centerline from s0 to s1 in step increments.
  ribbon(
    sStart: number,
    sEnd: number,
    step: number,
    offsetN: number,
    y0: number,
    y1: number,
    halfW: number,
    topHex: number,
    sideHex: number,
    bottomHex = sideHex,
  ) {
    const count = Math.max(2, Math.ceil((sEnd - sStart) / step))
    const ring = (s: number) => {
      const p = sampleLoop(s)
      const cx = p.x + p.nx * offsetN
      const cz = p.z + p.nz * offsetN
      return {
        nx: p.nx,
        nz: p.nz,
        bl: [cx - p.nx * halfW, y0, cz - p.nz * halfW] as [number, number, number],
        br: [cx + p.nx * halfW, y0, cz + p.nz * halfW] as [number, number, number],
        tr: [cx + p.nx * halfW, y1, cz + p.nz * halfW] as [number, number, number],
        tl: [cx - p.nx * halfW, y1, cz - p.nz * halfW] as [number, number, number],
      }
    }
    let prev = ring(sStart)
    for (let i = 1; i <= count; i++) {
      const curr = ring(sStart + ((sEnd - sStart) * i) / count)
      const mnX = (prev.nx + curr.nx) * 0.5
      const mnZ = (prev.nz + curr.nz) * 0.5
      this.quad(prev.tl, curr.tl, curr.tr, prev.tr, 0, 1, 0, topHex)
      this.quad(prev.br, curr.br, curr.tr, prev.tr, mnX, 0, mnZ, sideHex)
      this.quad(curr.bl, prev.bl, prev.tl, curr.tl, -mnX, 0, -mnZ, sideHex)
      this.quad(prev.bl, prev.br, curr.br, curr.bl, 0, -1, 0, bottomHex)
      prev = curr
    }
  }

  build(name: string, material: MeshStandardMaterial, castShadow = true, receiveShadow = true): Mesh {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3))
    geo.setAttribute('normal', new BufferAttribute(new Float32Array(this.norm), 3))
    geo.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3))
    geo.setIndex(this.idx)
    geo.computeBoundingSphere()
    const mesh = new Mesh(geo, material)
    mesh.name = name
    mesh.castShadow = castShadow
    mesh.receiveShadow = receiveShadow
    return mesh
  }
}

interface SignalEntry {
  departTime: number
  red: MeshStandardMaterial
  green: MeshStandardMaterial
}

export function createViaduct(scene: Scene) {
  const root = new Group()
  root.name = 'Coastal loop viaduct'
  scene.add(root)

  // Overlap ocean.glb straight segment by 0.5m at both joins for zero gap.
  const sStart = -EXISTING_STRAIGHT_WEST_X - 0.5 // x ≈ -144.5
  const sEnd = loopLength - 16.0                 // x = +16.0

  const railsBatch = new GeoBatch()
  const deckBatch = new GeoBatch()
  const piersBatch = new GeoBatch()
  const catenaryBatch = new GeoBatch()
  const wiresBatch = new GeoBatch()

  const gaugeHalf = 0.5335

  // 1. Twin continuous steel rails (rail head y = 0.30).
  for (const side of [-1, 1]) {
    railsBatch.ribbon(sStart, sEnd, 2.2, side * gaugeHalf, 0.16, 0.30, 0.036, 0xadb8c2, 0x5c6670, 0x3b4147)
  }

  // 2. Coastal ballast / concrete deck slab (y ∈ [-0.15, 0.14]) + curbs.
  deckBatch.ribbon(sStart, sEnd, 2.5, 0, -0.15, 0.14, 1.56, 0x8f8b82, 0x7b7870, 0x5e5c56)
  // Low concrete edge curbs + slim galvanized side maintenance handrail/walkway trim.
  for (const side of [-1, 1]) {
    deckBatch.ribbon(sStart, sEnd, 2.5, side * 1.48, 0.12, 0.24, 0.11, 0xaba79d, 0x8a867e, 0x6c6860)
    // Slim galvanized upper & mid handrail bars along seaward edge (-1) and non-station inland edge (+1)
    catenaryBatch.ribbon(sStart, sEnd, 4.0, side * 1.54, 0.88, 0.92, 0.022, 0x9aa6b2, 0x7b8792)
    catenaryBatch.ribbon(sStart, sEnd, 4.0, side * 1.54, 0.56, 0.59, 0.016, 0x8c98a3, 0x6f7b86)
  }
  for (let s = sStart + 3; s <= sEnd - 3; s += 6) {
    const p = sampleLoop(s)
    // Skip inland handrail stanchions right alongside station platforms (SK02–SK05)
    let nearPlatform = false
    for (let i = 1; i < stations.length; i++) {
      const ds = Math.min(Math.abs(s - stations[i].s), loopLength - Math.abs(s - stations[i].s))
      if (ds < 17) { nearPlatform = true; break }
    }
    for (const side of [-1, 1]) {
      if (side === 1 && nearPlatform) continue
      const rx = p.x + p.nx * side * 1.54
      const rz = p.z + p.nz * side * 1.54
      catenaryBatch.orientedBox(rx, 0.56, rz, p.tx, p.tz, p.nx, p.nz, 0.024, 0.35, 0.024, 0x7d8994)
    }
  }

  // Timber sleepers + steel tie-plates every ~0.68m.
  for (let s = sStart; s <= sEnd; s += 0.68) {
    const p = sampleLoop(s)
    const tint = (Math.floor(s * 1.7) % 3 === 0) ? 0x5a4635 : 0x4f3d2f
    deckBatch.orientedBox(p.x, 0.15, p.z, p.tx, p.tz, p.nx, p.nz, 0.105, 0.045, 1.05, tint, tint, 0x3d2f24)
    for (const side of [-1, 1]) {
      const cx = p.x + p.nx * side * gaugeHalf
      const cz = p.z + p.nz * side * gaugeHalf
      railsBatch.orientedBox(cx, 0.185, cz, p.tx, p.tz, p.nx, p.nz, 0.09, 0.015, 0.075, 0x464f57)
    }
  }

  // 3. Sea piers every 12m (down to y = -2.2) with dark tidal waterline bands,
  // plus cross-braced wooden trestle spans approaching SK05.
  const sk05 = stations[4]
  for (let s = sStart + 4; s <= sEnd - 4; s += 12) {
    const p = sampleLoop(s)
    const distSK05 = Math.min(Math.abs(s - sk05.s), loopLength - Math.abs(s - sk05.s))
    if (distSK05 < 56) {
      // Cross-braced wooden trestle bent (two bays per 12m span: at s and s+6).
      for (const ds of [0, 6]) {
        if (s + ds > sEnd - 2) continue
        const tp = sampleLoop(s + ds)
        // Horizontal cap beam under deck
        piersBatch.orientedBox(tp.x, -0.26, tp.z, tp.tx, tp.tz, tp.nx, tp.nz, 0.22, 0.14, 1.68, 0x5d4632, 0x6b523b, 0x4a3827)
        // Battered timber piles
        for (const side of [-1, 1]) {
          const topX = tp.x + tp.nx * side * 1.15
          const topZ = tp.z + tp.nz * side * 1.15
          const botX = tp.x + tp.nx * side * 1.48
          const botZ = tp.z + tp.nz * side * 1.48
          piersBatch.beam(topX, -0.26, topZ, botX, -2.2, botZ, 0.12, 0x4c3a2b)
          // Dark tidal waterline collar on each pile
          const midX = topX + (botX - topX) * 0.48
          const midZ = topZ + (botZ - topZ) * 0.48
          piersBatch.beam(
            midX + (botX - topX) * -0.14, -0.58, midZ + (botZ - topZ) * -0.14,
            midX + (botX - topX) * 0.18, 0.14, midZ + (botZ - topZ) * 0.18,
            0.132, 0x2a2620,
          )
        }
        // X cross-bracing between left & right piles
        piersBatch.beam(
          tp.x - tp.nx * 1.18, -0.42, tp.z - tp.nz * 1.18,
          tp.x + tp.nx * 1.40, -1.78, tp.z + tp.nz * 1.40,
          0.055, 0x5a432f,
        )
        piersBatch.beam(
          tp.x + tp.nx * 1.18, -0.42, tp.z + tp.nz * 1.18,
          tp.x - tp.nx * 1.40, -1.78, tp.z - tp.nz * 1.40,
          0.055, 0x5a432f,
        )
      }
      continue
    }

    // Standard concrete/stone sea pier cap + shaft + dark tidal band.
    piersBatch.orientedBox(p.x, -0.29, p.z, p.tx, p.tz, p.nx, p.nz, 0.62, 0.16, 1.72, 0x9b988f, 0xa8a59b, 0x827f77)
    piersBatch.orientedBox(p.x, -1.32, p.z, p.tx, p.tz, p.nx, p.nz, 0.48, 0.88, 1.18, 0x8e8b83, 0x8e8b83, 0x7d7a72)
    // Tidal waterline band (y ∈ [-0.62, 0.28] around sea level)
    piersBatch.orientedBox(p.x, -0.46, p.z, p.tx, p.tz, p.nx, p.nz, 0.50, 0.24, 1.21, 0x3b403c, 0x454a45, 0x313632)
  }

  // 4. Catenary steel masts every 22m + cantilevers + ceramic insulators + wires.
  const mastS: number[] = []
  for (let s = sStart + 8; s <= sEnd - 6; s += 22) mastS.push(s)
  for (const s of mastS) {
    const p = sampleLoop(s)
    // Outer (seaward) side offset: -2.05m along normal
    const mx = p.x - p.nx * 2.05
    const mz = p.z - p.nz * 2.05
    // Steel mast shaft
    catenaryBatch.orientedBox(mx, 2.75, mz, p.tx, p.tz, p.nx, p.nz, 0.11, 2.90, 0.11, 0x4b5863, 0x5c6b77, 0x3d4852)
    // Concrete footing pedestal on outer edge
    piersBatch.orientedBox(mx, 0.05, mz, p.tx, p.tz, p.nx, p.nz, 0.26, 0.24, 0.26, 0x8f8c84)
    // Upper horizontal cantilever arm toward centerline
    catenaryBatch.beam(mx, 5.20, mz, p.x + p.nx * 0.18, 5.20, p.z + p.nz * 0.18, 0.045, 0x4b5863)
    // Lower diagonal steady arm supporting contact wire at y = 4.55
    catenaryBatch.beam(mx, 4.35, mz, p.x + p.nx * 0.08, 4.58, p.z + p.nz * 0.08, 0.032, 0x55626e)
    // Diagonal stay rod from top of mast to upper cantilever
    catenaryBatch.beam(mx, 5.62, mz, p.x - p.nx * 0.35, 5.20, p.z - p.nz * 0.35, 0.022, 0x5f6d78)
    // Ceramic insulators (porcelain pale blue-grey)
    catenaryBatch.orientedBox(mx + p.nx * 0.38, 5.20, mz + p.nz * 0.38, p.tx, p.tz, p.nx, p.nz, 0.09, 0.09, 0.12, 0xd8e2e8)
    catenaryBatch.orientedBox(mx + p.nx * 0.36, 4.41, mz + p.nz * 0.36, p.tx, p.tz, p.nx, p.nz, 0.08, 0.08, 0.11, 0xd8e2e8)
  }

  // Contact wire (y = 4.55) continuous ribbon + sagging messenger wire + droppers.
  wiresBatch.ribbon(sStart, sEnd, 3.0, 0, 4.54, 4.56, 0.014, 0x3b352d, 0x3b352d)
  for (let i = 0; i < mastS.length - 1; i++) {
    const a = mastS[i], b = mastS[i + 1]
    const span = b - a
    const segs = 4
    for (let k = 0; k < segs; k++) {
      const s0 = a + (span * k) / segs
      const s1 = a + (span * (k + 1)) / segs
      const u0 = k / segs, u1 = (k + 1) / segs
      const y0 = 5.20 - 0.34 * Math.sin(u0 * Math.PI)
      const y1 = 5.20 - 0.34 * Math.sin(u1 * Math.PI)
      const p0 = sampleLoop(s0), p1 = sampleLoop(s1)
      wiresBatch.beam(p0.x, y0, p0.z, p1.x, y1, p1.z, 0.014, 0x2f353b)
      if (k > 0) {
        wiresBatch.beam(p0.x, y0, p0.z, p0.x, 4.55, p0.z, 0.008, 0x3d434a)
      }
    }
  }

  // 5. Departure block signals at SK02–SK05 (static pole/housing batched; emissive lenses live).
  const signals: SignalEntry[] = []
  const disposables: (BufferGeometry | MeshStandardMaterial)[] = []
  const lensGeo = new SphereGeometry(0.095, 12, 8)
  disposables.push(lensGeo)

  for (let i = 1; i < stations.length; i++) {
    const st = stations[i]
    const sp = sampleLoop(st.s + 16.5)
    const sx = sp.x + sp.nx * 1.95
    const sz = sp.z + sp.nz * 1.95
    catenaryBatch.orientedBox(sx, 1.65, sz, sp.tx, sp.tz, sp.nx, sp.nz, 0.06, 1.65, 0.06, 0x394456)
    catenaryBatch.orientedBox(sx, 3.06, sz, sp.tx, sp.tz, sp.nx, sp.nz, 0.12, 0.35, 0.17, 0x1e232b)
    piersBatch.orientedBox(sx, 0.19, sz, sp.tx, sp.tz, sp.nx, sp.nz, 0.20, 0.20, 0.20, 0xaaa9a2)

    const red = new MeshStandardMaterial({ color: 0x571318, emissive: 0xff311b, emissiveIntensity: 2.0 })
    const green = new MeshStandardMaterial({ color: 0x135844, emissive: 0x00ff8e, emissiveIntensity: 0.025 })
    disposables.push(red, green)

    const gMesh = new Mesh(lensGeo, green)
    gMesh.position.set(sx - sp.tx * 0.12, 3.198, sz - sp.tz * 0.12)
    gMesh.scale.set(0.65, 1, 0.65)
    const rMesh = new Mesh(lensGeo, red)
    rMesh.position.set(sx - sp.tx * 0.12, 2.913, sz - sp.tz * 0.12)
    rMesh.scale.set(0.65, 1, 0.65)
    root.add(gMesh, rMesh)
    signals.push({ departTime: st.departTime, red, green })
  }

  // 5b. Eastern Coastal Signal Portal Gantry at x = +17.5 (SK01 transition onto sea bridge).
  const gp = sampleLoop(loopLength - 17.5)
  // Twin concrete sea footings + steel H-beam portal columns
  for (const side of [-1, 1]) {
    const colX = gp.x + gp.nx * side * 2.28
    const colZ = gp.z + gp.nz * side * 2.28
    piersBatch.orientedBox(colX, -1.02, colZ, gp.tx, gp.tz, gp.nx, gp.nz, 0.38, 1.24, 0.38, 0x8a877f, 0x9c9990, 0x737068)
    piersBatch.orientedBox(colX, -0.45, colZ, gp.tx, gp.tz, gp.nx, gp.nz, 0.40, 0.24, 0.40, 0x363b37)
    // H-beam flanges + web
    catenaryBatch.orientedBox(colX, 2.95, colZ, gp.tx, gp.tz, gp.nx, gp.nz, 0.16, 2.85, 0.04, 0x3f4c59, 0x4f5e6d, 0x333e48)
    catenaryBatch.orientedBox(colX + gp.nx * 0.11, 2.95, colZ + gp.nz * 0.11, gp.tx, gp.tz, gp.nx, gp.nz, 0.04, 2.85, 0.14, 0x4d5b69)
    catenaryBatch.orientedBox(colX - gp.nx * 0.11, 2.95, colZ - gp.nz * 0.11, gp.tx, gp.tz, gp.nx, gp.nz, 0.04, 2.85, 0.14, 0x4d5b69)
    // Diagonal steel knee braces
    catenaryBatch.beam(
      colX, 4.45, colZ,
      gp.x + gp.nx * side * 1.15, 5.48, gp.z + gp.nz * side * 1.15,
      0.048, 0x465462,
    )
  }
  // Overhead portal cross-beam + truss chord + ceramic insulators
  catenaryBatch.orientedBox(gp.x, 5.56, gp.z, gp.tx, gp.tz, gp.nx, gp.nz, 0.19, 0.14, 2.52, 0x3f4c59, 0x526170, 0x333d47)
  catenaryBatch.orientedBox(gp.x, 5.88, gp.z, gp.tx, gp.tz, gp.nx, gp.nz, 0.09, 0.06, 2.48, 0x4c5b6a)
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.65
    catenaryBatch.beam(
      gp.x + gp.nx * a, 5.56, gp.z + gp.nz * a,
      gp.x + gp.nx * (a + 0.32), 5.88, gp.z + gp.nz * (a + 0.32),
      0.024, 0x5c6b7a,
    )
    catenaryBatch.beam(
      gp.x + gp.nx * (a + 0.32), 5.88, gp.z + gp.nz * (a + 0.32),
      gp.x + gp.nx * (a + 0.65), 5.56, gp.z + gp.nz * (a + 0.65),
      0.024, 0x5c6b7a,
    )
  }
  // Ceramic insulators holding the contact/messenger wires under the portal
  catenaryBatch.orientedBox(gp.x, 5.18, gp.z, gp.tx, gp.tz, gp.nx, gp.nz, 0.09, 0.14, 0.11, 0xdce6ec)
  catenaryBatch.orientedBox(gp.x - gp.nx * 0.55, 5.26, gp.z - gp.nz * 0.55, gp.tx, gp.tz, gp.nx, gp.nz, 0.08, 0.10, 0.10, 0xdce6ec)
  // Working departure signal head mounted on inland gantry shoulder (facing incoming/eastbound traffic)
  const gsX = gp.x + gp.nx * 1.65
  const gsZ = gp.z + gp.nz * 1.65
  catenaryBatch.orientedBox(gsX, 3.68, gsZ, gp.tx, gp.tz, gp.nx, gp.nz, 0.13, 0.38, 0.19, 0x1c2128)
  const gantryRed = new MeshStandardMaterial({ color: 0x571318, emissive: 0xff311b, emissiveIntensity: 2.0 })
  const gantryGreen = new MeshStandardMaterial({ color: 0x135844, emissive: 0x00ff8e, emissiveIntensity: 0.025 })
  disposables.push(gantryRed, gantryGreen)
  const ggMesh = new Mesh(lensGeo, gantryGreen)
  ggMesh.position.set(gsX - gp.tx * 0.14, 3.82, gsZ - gp.tz * 0.14)
  ggMesh.scale.set(0.65, 1, 0.65)
  const grMesh = new Mesh(lensGeo, gantryRed)
  grMesh.position.set(gsX - gp.tx * 0.14, 3.53, gsZ - gp.tz * 0.14)
  grMesh.scale.set(0.65, 1, 0.65)
  root.add(ggMesh, grMesh)
  signals.push({ departTime: stations[0].departTime, red: gantryRed, green: gantryGreen })
  // Seaward coastal windsock/kilopost mast + amber warning beacon
  const wx = gp.x - gp.nx * 2.28
  const wz = gp.z - gp.nz * 2.28
  catenaryBatch.beam(wx, 5.88, wz, wx, 7.35, wz, 0.036, 0x8b97a2)
  // Striped orange/white windsock segments streaming slightly seaward/west
  for (let i = 0; i < 4; i++) {
    const col = i % 2 === 0 ? 0xe05d28 : 0xf4eee4
    catenaryBatch.orientedBox(wx - 0.18 - i * 0.22, 7.05 - i * 0.04, wz - 0.08 * i, gp.tx, gp.tz, gp.nx, gp.nz, 0.11, 0.11 - i * 0.015, 0.11 - i * 0.015, col)
  }
  // Warning beacon globe
  const beaconMat = new MeshStandardMaterial({ color: 0xffc66b, emissive: 0xffa638, emissiveIntensity: 1.4 })
  disposables.push(beaconMat)
  const beacon = new Mesh(lensGeo, beaconMat)
  beacon.scale.setScalar(0.85)
  beacon.position.set(wx, 7.45, wz)
  root.add(beacon)

  // Soft low-intensity warm deck-edge marker dots at night (necklace of light along the sea curve).
  const markerPos: number[] = []
  for (let s = sStart + 4; s <= sEnd - 4; s += 8) {
    const p = sampleLoop(s)
    for (const side of [-1, 1]) {
      markerPos.push(p.x + p.nx * side * 1.54, 0.28, p.z + p.nz * side * 1.54)
    }
  }
  const markerGeo = new BufferGeometry()
  markerGeo.setAttribute('position', new BufferAttribute(new Float32Array(markerPos), 3))
  const markerUniforms = { uNight: { value: 0 } }
  const markerMat = new ShaderMaterial({
    uniforms: markerUniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: `
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float d = max(8.0, -mv.z);
        gl_PointSize = clamp(240.0 / d, 2.2, 8.5);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uNight;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        if (r > 1.0) discard;
        float glow = pow(1.0 - r, 2.2);
        vec3 col = mix(vec3(1.0, 0.72, 0.34), vec3(1.0, 0.92, 0.72), glow);
        gl_FragColor = vec4(col, glow * (0.04 + 0.78 * uNight));
      }
    `,
  })
  const markers = new Points(markerGeo, markerMat)
  markers.name = 'Viaduct / night edge markers'
  markers.frustumCulled = false
  root.add(markers)
  disposables.push(markerGeo)
  // Materials for the 5 static batched meshes (concrete piers & deck use world patina + tidal wetness).
  const railMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.30, metalness: 0.82 })
  const deckMat = makeWorldPatinaMaterial('concrete', 0xffffff, { roughness: 0.88, metalness: 0.05, vertexColors: true, wetHeight: 0.25 })
  const pierMat = applyWaterlineWetness(
    makeWorldPatinaMaterial('concrete', 0xffffff, { roughness: 0.90, metalness: 0.04, vertexColors: true }),
    0.55,
  )
  const catMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.55 })
  const wireMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.72 })
  disposables.push(railMat, deckMat, pierMat, catMat, wireMat)

  const mRails = railsBatch.build('Viaduct / rails', railMat, true, true)
  const mDeck = deckBatch.build('Viaduct / deck & sleepers', deckMat, true, true)
  const mPiers = piersBatch.build('Viaduct / piers & trestles', pierMat, true, true)
  const mCat = catenaryBatch.build('Viaduct / catenary masts', catMat, true, true)
  const mWires = wiresBatch.build('Viaduct / overhead wires', wireMat, false, false)

  disposables.push(mRails.geometry, mDeck.geometry, mPiers.geometry, mCat.geometry, mWires.geometry)
  root.add(mRails, mDeck, mPiers, mCat, mWires)

  return {
    update(run: Service, daylight: number) {
      const night = Math.max(0, Math.min(1, 1 - daylight))
      const gain = 0.8 + 0.55 * night
      for (const sig of signals) {
        const go = run.t >= sig.departTime - 1.6 && run.t < sig.departTime + 9
        sig.red.emissiveIntensity = (go ? 0.025 : 2.0) * gain
        sig.green.emissiveIntensity = (go ? 2.15 : 0.025) * gain
      }
      markerUniforms.uNight.value = night
      beaconMat.emissiveIntensity = (0.45 + 1.9 * night) * (0.72 + 0.28 * Math.sin(run.t * 3.1))
    },
    dispose() {
      scene.remove(root)
      markerMat.dispose()
      for (const d of disposables) d.dispose()
    },
  }
}
