import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  LineBasicMaterial,
  LineSegments,
  NormalBlending,
  Points,
  ShaderMaterial,
  Vector3,
  type PerspectiveCamera,
  type Scene,
} from 'three'
import type { Climate } from './climate'

function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return s / 4294967296
  }
}

/**
 * Lightweight camera-anchored GPU weather particle effects (5 draw calls max).
 * Includes rain streaks, sea-surface rain ripples, snowflakes, autumn maple leaves,
 * and storm sea-spray mist.
 */
export function createWeatherFX(scene: Scene, camera: PerspectiveCamera, climate: Climate) {
  const shared = {
    uSeconds: climate.uniforms.uSeconds,
    uDay: climate.uniforms.uDay,
    uSeasonMix: climate.uniforms.uSeasonMix,
    uOvercast: climate.uniforms.uOvercast,
    uWetness: climate.uniforms.uWetness,
    uSnow: climate.uniforms.uSnow,
    uWhitecap: climate.uniforms.uWhitecap,
    uWind: climate.uniforms.uWind,
    uFocus: { value: new Vector3() },
  }

  // 1. Slanted wind-blown rain streaks (1400 segments, 1 draw call)
  const rainCount = 1400
  const rainPos = new Float32Array(rainCount * 2 * 3)
  const rainSeed = new Float32Array(rainCount * 2)
  const rainTail = new Float32Array(rainCount * 2)
  const rRnd = seeded(7101)
  for (let i = 0; i < rainCount; i++) {
    const x = (rRnd() - 0.5) * 44
    const y = rRnd() * 24
    const z = (rRnd() - 0.5) * 44
    const s = rRnd()
    const i0 = i * 2
    rainPos[i0 * 3] = x
    rainPos[i0 * 3 + 1] = y
    rainPos[i0 * 3 + 2] = z
    rainSeed[i0] = s
    rainTail[i0] = 0

    rainPos[(i0 + 1) * 3] = x
    rainPos[(i0 + 1) * 3 + 1] = y
    rainPos[(i0 + 1) * 3 + 2] = z
    rainSeed[i0 + 1] = s
    rainTail[i0 + 1] = 1
  }
  const rainGeo = new BufferGeometry()
  rainGeo.setAttribute('position', new BufferAttribute(rainPos, 3))
  rainGeo.setAttribute('aSeed', new BufferAttribute(rainSeed, 1))
  rainGeo.setAttribute('aTail', new BufferAttribute(rainTail, 1))

  const rainMat = new ShaderMaterial({
    name: 'Weather • rain streaks',
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    uniforms: shared,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute float aTail;
      uniform float uSeconds, uWind;
      uniform vec3 uFocus;
      varying float vAlpha;
      void main() {
        float box = 44.0;
        float height = 24.0;
        float speed = 15.0 + aSeed * 6.0;
        float slant = uWind * 1.15;
        vec3 p = position;
        float t = uSeconds;
        p.x = mod(p.x + t * slant * 2.2 - uFocus.x + box * 0.5, box) - box * 0.5 + uFocus.x;
        p.z = mod(p.z + t * slant * 0.9 - uFocus.z + box * 0.5, box) - box * 0.5 + uFocus.z;
        p.y = mod(p.y - t * speed - uFocus.y + 4.0, height) + max(0.0, uFocus.y - 4.0);
        // Stretch streak along falling velocity vector.
        float len = 0.72 + uWind * 0.22;
        p.x -= aTail * slant * 0.11;
        p.z -= aTail * slant * 0.045;
        p.y += aTail * len;
        float dist = length(p.xz - uFocus.xz);
        vAlpha = (1.0 - smoothstep(14.0, 22.0, dist)) * (0.28 + 0.34 * aTail);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDay, uWetness, uSnow;
      varying float vAlpha;
      void main() {
        float vis = smoothstep(0.12, 0.55, uWetness) * (1.0 - smoothstep(0.35, 0.75, uSnow));
        if (vis < 0.01) discard;
        vec3 col = mix(vec3(0.55, 0.65, 0.80), vec3(0.84, 0.90, 0.96), uDay);
        gl_FragColor = vec4(col, vAlpha * vis * 0.58);
      }`,
  })
  const rain = new LineSegments(rainGeo, rainMat)
  rain.frustumCulled = false
  rain.renderOrder = 520

  // Keep a dummy ref for clean disposal check
  void LineBasicMaterial

  // 2. Sea-surface rain ripples (220 expanding pale rings at y = 0.04)
  const rippleCount = 220
  const ripplePos = new Float32Array(rippleCount * 3)
  const rippleSeed = new Float32Array(rippleCount)
  const pRnd = seeded(7207)
  for (let i = 0; i < rippleCount; i++) {
    ripplePos[i * 3] = (pRnd() - 0.5) * 48
    ripplePos[i * 3 + 1] = 0.04
    ripplePos[i * 3 + 2] = (pRnd() - 0.5) * 48
    rippleSeed[i] = pRnd()
  }
  const rippleGeo = new BufferGeometry()
  rippleGeo.setAttribute('position', new BufferAttribute(ripplePos, 3))
  rippleGeo.setAttribute('aSeed', new BufferAttribute(rippleSeed, 1))
  const rippleMat = new ShaderMaterial({
    name: 'Weather • rain ripples',
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: shared,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uSeconds;
      uniform vec3 uFocus;
      varying float vLife;
      void main() {
        float life = fract(uSeconds * (0.95 + aSeed * 0.55) + aSeed * 13.7);
        vLife = life;
        vec3 p = position;
        p.x = mod(p.x - uFocus.x + 24.0, 48.0) - 24.0 + uFocus.x;
        p.z = mod(p.z - uFocus.z + 24.0, 48.0) - 24.0 + uFocus.z;
        p.y = 0.06;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float size = (10.0 + 36.0 * life) / max(1.0, -mv.z * 0.08);
        gl_PointSize = clamp(size, 4.0, 42.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDay, uWetness, uSnow;
      varying float vLife;
      void main() {
        float vis = smoothstep(0.15, 0.55, uWetness) * (1.0 - smoothstep(0.35, 0.75, uSnow));
        if (vis < 0.01) discard;
        vec2 uv = gl_PointCoord - 0.5;
        float r = length(uv) * 2.0;
        float ring = smoothstep(0.62, 0.78, r) * (1.0 - smoothstep(0.84, 1.0, r));
        float alpha = ring * (1.0 - vLife) * vis * (0.28 + 0.16 * uDay);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(vec3(0.75, 0.86, 0.96), alpha);
      }`,
  })
  const ripples = new Points(rippleGeo, rippleMat)
  ripples.frustumCulled = false
  ripples.renderOrder = 515

  // 3. Soft bokeh snowflakes (1500 drifting flakes)
  const snowCount = 1500
  const snowPos = new Float32Array(snowCount * 3)
  const snowSeed = new Float32Array(snowCount)
  const sRnd = seeded(7309)
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (sRnd() - 0.5) * 46
    snowPos[i * 3 + 1] = sRnd() * 24
    snowPos[i * 3 + 2] = (sRnd() - 0.5) * 46
    snowSeed[i] = sRnd()
  }
  const snowGeo = new BufferGeometry()
  snowGeo.setAttribute('position', new BufferAttribute(snowPos, 3))
  snowGeo.setAttribute('aSeed', new BufferAttribute(snowSeed, 1))
  const snowMat = new ShaderMaterial({
    name: 'Weather • snow',
    transparent: true,
    depthWrite: false,
    uniforms: shared,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uSeconds, uWind;
      uniform vec3 uFocus;
      varying float vFade;
      void main() {
        float box = 46.0;
        float height = 24.0;
        float t = uSeconds;
        vec3 p = position;
        float swayX = sin(t * (0.7 + aSeed * 0.9) + aSeed * 19.0) * 1.4;
        float swayZ = cos(t * (0.6 + aSeed * 0.8) + aSeed * 27.0) * 1.2;
        p.x = mod(p.x + swayX + t * uWind * 0.85 - uFocus.x + box * 0.5, box) - box * 0.5 + uFocus.x;
        p.z = mod(p.z + swayZ + t * uWind * 0.35 - uFocus.z + box * 0.5, box) - box * 0.5 + uFocus.z;
        p.y = mod(p.y - t * (1.2 + aSeed * 1.1) - uFocus.y + 4.0, height) + max(0.0, uFocus.y - 4.0);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float dist = length(mv.xyz);
        vFade = 1.0 - smoothstep(14.0, 25.0, length(p.xz - uFocus.xz));
        gl_PointSize = clamp((42.0 + aSeed * 38.0) / max(1.0, dist), 2.5, 16.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDay, uSnow;
      varying float vFade;
      void main() {
        float vis = smoothstep(0.08, 0.45, uSnow);
        if (vis < 0.01) discard;
        vec2 uv = gl_PointCoord - 0.5;
        float r = length(uv) * 2.0;
        float disc = 1.0 - smoothstep(0.25, 1.0, r);
        if (disc < 0.02) discard;
        vec3 col = mix(vec3(0.68, 0.78, 0.92), vec3(0.98, 0.99, 1.0), uDay);
        gl_FragColor = vec4(col, disc * vFade * vis * 0.84);
      }`,
  })
  const snow = new Points(snowGeo, snowMat)
  snow.frustumCulled = false
  snow.renderOrder = 525

  // 4. Autumn tumbling maple leaves (260 red/gold leaves)
  const leafCount = 260
  const leafPos = new Float32Array(leafCount * 3)
  const leafSeed = new Float32Array(leafCount)
  const lRnd = seeded(7411)
  for (let i = 0; i < leafCount; i++) {
    leafPos[i * 3] = (lRnd() - 0.5) * 42
    leafPos[i * 3 + 1] = lRnd() * 18
    leafPos[i * 3 + 2] = (lRnd() - 0.5) * 42
    leafSeed[i] = lRnd()
  }
  const leafGeo = new BufferGeometry()
  leafGeo.setAttribute('position', new BufferAttribute(leafPos, 3))
  leafGeo.setAttribute('aSeed', new BufferAttribute(leafSeed, 1))
  const leafMat = new ShaderMaterial({
    name: 'Weather • autumn leaves',
    transparent: true,
    depthWrite: false,
    uniforms: shared,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uSeconds, uWind;
      uniform vec3 uFocus;
      varying float vSeed;
      varying float vFade;
      void main() {
        vSeed = aSeed;
        float box = 42.0;
        float height = 18.0;
        float t = uSeconds;
        vec3 p = position;
        float sway = sin(t * (1.2 + aSeed) + aSeed * 15.0) * 1.9;
        p.x = mod(p.x + sway + t * uWind * 1.6 - uFocus.x + box * 0.5, box) - box * 0.5 + uFocus.x;
        p.z = mod(p.z + cos(t * 1.1 + aSeed * 21.0) * 1.4 - uFocus.z + box * 0.5, box) - box * 0.5 + uFocus.z;
        p.y = mod(p.y - t * (0.95 + aSeed * 0.7) - uFocus.y + 3.0, height) + max(0.0, uFocus.y - 3.0);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float dist = length(mv.xyz);
        vFade = 1.0 - smoothstep(14.0, 22.0, length(p.xz - uFocus.xz));
        gl_PointSize = clamp((66.0 + aSeed * 44.0) / max(1.0, dist), 4.0, 20.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDay, uOvercast;
      uniform vec4 uSeasonMix;
      varying float vSeed;
      varying float vFade;
      void main() {
        float vis = smoothstep(0.2, 0.7, uSeasonMix.z) * (1.0 - smoothstep(0.75, 0.92, uOvercast));
        if (vis < 0.01) discard;
        vec2 uv = gl_PointCoord - 0.5;
        // Soft maple-leaf oval silhouette rotating subtly.
        float r = length(vec2(uv.x * 1.15, uv.y * 1.6)) * 2.0;
        float mask = 1.0 - smoothstep(0.65, 1.0, r);
        if (mask < 0.04) discard;
        vec3 crimson = vec3(0.82, 0.22, 0.14);
        vec3 gold = vec3(0.95, 0.64, 0.18);
        vec3 col = mix(crimson, gold, smoothstep(0.25, 0.85, vSeed));
        col *= 0.35 + 0.65 * uDay;
        gl_FragColor = vec4(col, mask * vFade * vis * 0.92);
      }`,
  })
  const leaves = new Points(leafGeo, leafMat)
  leaves.frustumCulled = false
  leaves.renderOrder = 528

  // 5. Storm sea-spray mist puffs skimming the water (120 soft puffs)
  const mistCount = 120
  const mistPos = new Float32Array(mistCount * 3)
  const mistSeed = new Float32Array(mistCount)
  const mRnd = seeded(7517)
  for (let i = 0; i < mistCount; i++) {
    mistPos[i * 3] = (mRnd() - 0.5) * 68
    mistPos[i * 3 + 1] = 0.6 + mRnd() * 2.6
    mistPos[i * 3 + 2] = (mRnd() - 0.5) * 68
    mistSeed[i] = mRnd()
  }
  const mistGeo = new BufferGeometry()
  mistGeo.setAttribute('position', new BufferAttribute(mistPos, 3))
  mistGeo.setAttribute('aSeed', new BufferAttribute(mistSeed, 1))
  const mistMat = new ShaderMaterial({
    name: 'Weather • storm spray mist',
    transparent: true,
    depthWrite: false,
    uniforms: shared,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uSeconds, uWind;
      uniform vec3 uFocus;
      varying float vFade;
      void main() {
        float box = 68.0;
        vec3 p = position;
        p.x = mod(p.x + uSeconds * uWind * 3.8 - uFocus.x + box * 0.5, box) - box * 0.5 + uFocus.x;
        p.z = mod(p.z + uSeconds * uWind * 1.4 - uFocus.z + box * 0.5, box) - box * 0.5 + uFocus.z;
        p.y = 0.4 + aSeed * 2.6 + sin(uSeconds * 0.9 + aSeed * 11.0) * 0.45;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float dist = length(mv.xyz);
        vFade = (1.0 - smoothstep(18.0, 34.0, length(p.xz - uFocus.xz))) * smoothstep(2.0, 6.0, dist);
        gl_PointSize = clamp((340.0 + aSeed * 190.0) / max(1.0, dist), 18.0, 120.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDay, uWhitecap;
      varying float vFade;
      void main() {
        float vis = smoothstep(0.55, 0.95, uWhitecap);
        if (vis < 0.01) discard;
        vec2 uv = gl_PointCoord - 0.5;
        float r = length(uv) * 2.0;
        float puff = pow(max(0.0, 1.0 - r), 2.1);
        if (puff < 0.01) discard;
        vec3 col = mix(vec3(0.42, 0.50, 0.58), vec3(0.84, 0.90, 0.94), uDay);
        gl_FragColor = vec4(col, puff * vFade * vis * 0.16);
      }`,
  })
  const mist = new Points(mistGeo, mistMat)
  mist.frustumCulled = false
  mist.renderOrder = 510

  const all = [rain, ripples, snow, leaves, mist]
  for (const obj of all) scene.add(obj)

  function update() {
    camera.getWorldPosition(shared.uFocus.value)
    const u = climate.uniforms
    rain.visible = u.uWetness.value > 0.12 && u.uSnow.value < 0.75
    ripples.visible = rain.visible
    snow.visible = u.uSnow.value > 0.08
    leaves.visible = u.uSeasonMix.value.z > 0.2 && u.uOvercast.value < 0.92
    mist.visible = u.uWhitecap.value > 0.55
  }

  return {
    update,
    dispose() {
      for (const obj of all) scene.remove(obj)
      rainGeo.dispose(); rainMat.dispose()
      rippleGeo.dispose(); rippleMat.dispose()
      snowGeo.dispose(); snowMat.dispose()
      leafGeo.dispose(); leafMat.dispose()
      mistGeo.dispose(); mistMat.dispose()
    },
  }
}
