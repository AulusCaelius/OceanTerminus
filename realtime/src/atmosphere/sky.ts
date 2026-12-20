import {
  BackSide, BoxGeometry, Mesh, PMREMGenerator, Scene, ShaderMaterial, type Texture, type WebGLRenderer,
} from 'three'
import type { Climate } from './climate'
import { makeCumulus } from './fields'

export const skyGLSL = /* glsl */ `
  uniform vec3 uSunDir, uHorizon, uZenith, uSunTint;
  uniform float uDay, uDusk, uSeconds;
  uniform vec4 uSeasonMix;
  uniform float uOvercast, uWetness, uSnow, uWaveAmp, uWhitecap, uWind, uLightning;

  // Shared by the ocean and the strip of sea beyond the camera's far plane.
  vec3 distantSea(vec3 d) {
    vec3 haze = uHorizon * mix(vec3(0.84,0.91,0.98),vec3(0.74,0.84,0.94),
                              smoothstep(0.0,0.13,-d.y));
    float forward = pow(max(0.0,dot(uSunDir,d)),12.0);
    return haze + uSunTint * uDay * (1.0 - uOvercast * 0.78) * forward * (0.03 + uDusk * 0.28);
  }

  vec3 clearSky(vec3 d) {
    float h = max(0.0, d.y);
    vec3 middle = mix(vec3(0.017, 0.038, 0.116), vec3(0.041, 0.323, 0.89), uDay);
    middle = mix(middle, vec3(0.40,0.32,0.56), uDusk * 0.93);
    // Seasonal mid-sky nuance (spring untouched).
    middle = mix(middle, vec3(0.024, 0.34, 0.94), uSeasonMix.y * uDay * 0.32);
    middle = mix(middle, vec3(0.24, 0.36, 0.64), uSeasonMix.z * uDay * 0.22);
    middle = mix(middle, vec3(0.14, 0.28, 0.56), uSeasonMix.w * uDay * 0.30);
    vec3 sky = mix(uHorizon, middle, 1.0 - exp(-h * 7.8));
    sky = mix(sky, uZenith, smoothstep(0.16, 0.94, h));
    float mu = max(0.0, dot(uSunDir, d));
    // Warm forward scattering and the cooler Rayleigh tail of a clear marine sky.
    float scatter = 0.0024 / pow(max(0.002, 1.012 - mu), 1.38);
    sky += uSunTint * uDay * (1.0 - uOvercast * 0.82) * (scatter + pow(mu, 5.0) * (0.23 + 0.3 * uDusk));
    // Overcast cloud ceiling tint + storm lightning sheen.
    vec3 deck = mix(uHorizon, uZenith, smoothstep(0.0, 0.85, h));
    sky = mix(sky, deck, uOvercast * 0.68);
    sky += vec3(0.28, 0.36, 0.52) * uLightning * smoothstep(0.0, 0.4, h);
    return sky;
  }
`

export function createSky(renderer: WebGLRenderer, scene: Scene, climate: Climate, field: Texture) {
  const previousEnv = scene.environment
  const clouds = makeCumulus()
  const material = new ShaderMaterial({
    name: 'Terminus • marine atmosphere',
    side: BackSide,
    depthWrite: false,
    uniforms: {
      ...climate.uniforms,
      uField: { value: field },
      uClouds: { value: clouds },
    },
    vertexShader: /* glsl */ `
      varying vec3 vRay;
      void main() {
        vRay = position;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww;
      }`,
    fragmentShader: /* glsl */ `
      ${skyGLSL}
      varying vec3 vRay;
      uniform sampler2D uField, uClouds;

      float glitterID(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      float starSpeckle(vec2 uv, float scale, float cut, float pixel) {
        vec2 p = uv * scale;
        vec2 cell = floor(p);
        float j = glitterID(cell);
        vec2 q = fract(p) - 0.5 - 0.68 * (vec2(glitterID(cell + 5.27), glitterID(cell - 1.772)) - 0.5);
        float r = length(q) / max(scale * 0.00095, pixel * 0.68 * scale);
        float twinkle = 0.72 + 0.28 * sin(uSeconds * (0.55 + j * 1.4) + j * 178.0);
        float energy = 0.48 + 0.52 * glitterID(cell - 0.447);
        return step(cut, j) * twinkle * energy * (exp(-1.65 * r * r) + 0.15 * exp(-0.17 * r * r));
      }

      void main() {
        vec3 d = normalize(vRay);
        vec3 sky = clearSky(d);
        float solar = dot(d, uSunDir);
        float clearSun = 1.0 - smoothstep(0.18, 0.72, uOvercast);
        sky += uSunTint * uDay * clearSun * (4.2 * smoothstep(0.999905, 0.99994, solar)
                                     + 1.35 * pow(max(0.0, solar), 850.0));
        float phase = uSeconds * (0.00039 * (0.85 + 0.55 * uWind));
        vec2 highUV = d.xz / (max(0.0, d.y) + 0.075);
        highUV = highUV * vec2(0.19, 0.71) + vec2(3.0,0.31) * phase;
        vec4 streak = texture2D(uField, highUV);
        float veil = smoothstep(0.61,0.92,streak.a + 0.18 * (streak.b - 0.5))
            * smoothstep(0.02, 0.26, d.y);
        vec3 cloudLight = mix(vec3(0.16, 0.22, 0.37), vec3(1.26,1.28,1.27), uDay);
        cloudLight = mix(cloudLight, vec3(1.92, 0.88, 0.52), uDusk);
        cloudLight = mix(cloudLight, mix(uHorizon * 1.15, vec3(0.55, 0.62, 0.68), 0.35), uOvercast * 0.82);
        cloudLight += vec3(0.32, 0.42, 0.62) * uLightning;
        // A second, finer layer crosses the broad high-altitude streaks.
        vec4 filament = texture2D(uField, highUV * vec2(1.93,3.12) + vec2(phase*2.0,0.4));
        float silk = smoothstep(0.62,0.93,filament.a + (streak.a - 0.5) * 0.48)
                    * smoothstep(0.035,0.2,d.y);
        // Backlit coral-apricot glow near the sun on high cirrus at dusk.
        vec3 highTint = mix(cloudLight, vec3(2.15, 1.18, 0.64), uDusk * pow(max(0.0, solar), 3.0) * 0.55);
        // Use panorama gradients that remain local even at atan's seam.
        float az = atan(d.x + 0.000001, d.z) / 6.2831853 + 0.5 - phase;
        vec2 uv = vec2(az, d.y * 1.91);
        vec2 warp = vec2(uv.x * 11.0, uv.y * 0.97);
        vec4 a = texture2D(uField, warp + vec2(phase * 1.4,phase * 0.5));
        vec4 b = texture2D(uField, vec2(az * 42.0,uv.y * 3.2) - vec2(phase * 3.0,0.0));
        vec2 drift = (vec2(a.a,b.a) - 0.5) * vec2(0.018,0.056)
            + (vec2(b.b,a.b) - 0.5) * vec2(0.002,0.02);
        uv += drift;
        vec2 gx = dFdx(uv), gy = dFdy(uv);
        gx.x -= floor(gx.x + 0.5);
        gy.x -= floor(gy.x + 0.5);
        vec4 cloud = textureGrad(uClouds, uv, gx, gy);
        float clearCover = cloud.a * smoothstep(0.008, 0.082, d.y)
            * (1.0 - smoothstep(0.43, 0.53, d.y));
        float cloudCover = mix(clearCover, max(clearCover, smoothstep(0.0, 0.14, d.y) * (0.68 + 0.30 * cloud.a)), uOvercast);
        vec3 moonDir = -uSunDir;
        float moonGap = length(d - moonDir);
        if (uDay < 0.95) {
          float nightVis = (1.0 - uDay) * (1.0 - smoothstep(0.25, 0.82, uOvercast));
          float horizonFade = smoothstep(0.04, 0.22, d.y);
          // Subtle Milky Way stardust band across the velvet midnight zenith.
          float stripe = dot(d, normalize(vec3(-0.56, 0.74, 0.37)));
          vec4 dust = texture2D(uField, d.xz * 0.43 + d.zy * 0.261);
          float milky = exp(-12.5 * abs(stripe + 0.13 * (dust.b - 0.5))) * (0.34 + 0.72 * dust.a);
          sky += nightVis * vec3(0.055, 0.098, 0.185) * milky * horizonFade;
          // Rich multi-scale pixel-stable twinkling starfield, fading near moon & horizon.
          vec2 sUV = d.xz / max(0.08, 0.96 + d.y);
          float px = max(length(dFdx(sUV)), length(dFdy(sUV)));
          float field = starSpeckle(sUV, 34.0, 0.675, px)
                      + 0.67 * starSpeckle(sUV, 72.0, 0.835, px)
                      + 0.33 * starSpeckle(sUV, 121.0, 0.885, px);
          float starClear = horizonFade * (1.0 - 0.88 * cloudCover) * smoothstep(0.055, 0.18, moonGap);
          sky += nightVis * vec3(0.84, 0.92, 1.0) * field * starClear * 0.92;
          // Occasional shooting star streaking across the night sky every ~25s.
          float mPhase = fract((uSeconds + 6.0) / 25.0);
          float mArc = smoothstep(0.0, 0.018, mPhase) * (1.0 - smoothstep(0.044, 0.076, mPhase));
          vec2 stream = vec2(dot(d, vec3(0.91, 0.395, 0.079)), d.y - d.x * 0.362);
          float head = stream.x + mPhase * 4.8;
          float meteor = exp(-1400.0 * abs(stream.y - 0.31))
                       * smoothstep(-0.07, -0.062, head)
                       * exp(-12.5 * max(0.0, head + 0.062));
          sky += nightVis * vec3(0.62, 0.85, 1.0) * meteor * mArc * step(d.z, 0.05) * smoothstep(0.10, 0.28, d.y);
          // Textured pearl Moon with subtle crater/maria shading, crisp rim, and silver-blue halo.
          float radius = 0.025;
          vec3 mRef = abs(moonDir.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
          vec3 mRight = normalize(cross(mRef, moonDir));
          vec3 mUp = cross(moonDir, mRight);
          vec2 lunar = vec2(dot(d - moonDir, mRight), dot(d - moonDir, mUp)) / radius;
          vec4 maria = texture2D(uField, lunar * 0.24 + vec2(0.37, 0.19));
          float relief = smoothstep(0.34, 0.68, maria.a * 0.68 + maria.b * 0.32);
          float crater = smoothstep(0.55, 0.86, texture2D(uField, lunar * 0.62 + vec2(0.11, 0.73)).r);
          float rim = 1.0 - smoothstep(radius * 0.92, radius * 1.05, moonGap);
          vec3 pearl = vec3(1.04, 1.01, 0.92) - vec3(0.22, 0.21, 0.17) * relief - vec3(0.05, 0.05, 0.04) * crater;
          sky += nightVis * (vec3(0.11, 0.15, 0.23) * exp(-4.15 * moonGap)
                           + vec3(0.25, 0.28, 0.32) * exp(-21.0 * moonGap)
                           + vec3(0.14, 0.15, 0.16) * exp(-50.0 * abs(moonGap - radius)));
          float moonMask = rim * smoothstep(-0.01, 0.04, d.y);
          sky = mix(sky, pearl * (0.95 + 0.18 * nightVis), moonMask * nightVis);
        }
        sky = mix(sky, highTint, veil * 0.19 + silk * 0.10);
        vec3 east = normalize(vec3(d.z + 0.0001, 0.0, -d.x));
        vec2 n = (cloud.rg - 0.5) * 2.0;
        float facing = sqrt(max(0.0, 1.0 - dot(n,n)));
        vec3 normal = east * n.x + vec3(0.0,n.y,0.0) - d * facing;
        vec3 source = mix(-uSunDir, uSunDir, uDay);
        float relief = dot(normal, source);
        float thickness = cloud.b + (a.a - 0.5) * 0.22 + (b.a - 0.5) * 0.16;
        // The sky-facing component keeps a cool underside even when viewing away from the sun.
        float light = smoothstep(-0.34, 0.93, relief * 0.39 + n.y * 0.54 + thickness * 0.48 - 0.37);
        float rimLight = (1.0 - facing) * (0.24 + 0.42 * uDusk) * max(0.0, solar);
        vec3 shade = mix(vec3(0.043,0.068,0.145), vec3(0.34,0.525,0.84),uDay);
        float westGlow = pow(max(0.0, dot(d, normalize(vec3(uSunDir.x, 0.06, uSunDir.z)))), 3.0);
        vec3 duskShade = mix(vec3(0.33, 0.22, 0.44), vec3(0.72, 0.33, 0.36), westGlow * 0.72 + 0.12);
        shade = mix(shade, duskShade, uDusk);
        vec3 stormShade = mix(vec3(0.10, 0.14, 0.19), vec3(0.26, 0.32, 0.38), uDay);
        shade = mix(shade, stormShade, uOvercast * 0.85);
        shade += vec3(0.16, 0.22, 0.35) * uLightning;
        // Silver-blue lining on night clouds drifting near the moon.
        float moonEdge = exp(-4.15 * moonGap) * (1.0 - uDay) * (0.32 + 0.68 * light);
        // Local optical thickness varies inside the large puffs, leaving a thin sunlit edge.
        light *= 0.93 + 0.10 * a.a + 0.055 * (b.a - 0.5);
        vec3 duskEmber = mix(cloudLight, vec3(2.2, 1.32, 0.68), smoothstep(0.55, 1.0, light) * westGlow * 0.65);
        vec3 litCloud = mix(cloudLight, duskEmber, uDusk);
        vec3 cumulus = mix(shade, litCloud, min(1.0, light + rimLight));
        cumulus += uDay * (0.12 * (b.a - 0.5) + 0.07 * (a.a - 0.5));
        cumulus += vec3(0.18, 0.21, 0.26) * moonEdge;
        // Low banks on the horizon move more slowly than the near cumulus.
        vec2 bankUV = vec2(az * 3.0 + 0.124 + 2.3 * phase, d.y * 7.25) + drift * 0.48;
        vec4 bank = textureGrad(uClouds,bankUV,gx * vec2(3.0,3.8),gy * vec2(3.0,3.8));
        float bankCover = smoothstep(0.002,0.026,d.y) * (1.0 - smoothstep(0.046,0.075,d.y));
        vec3 bankTint = mix(shade,litCloud,0.20 + 0.58 * bank.g + 0.14 * bank.b);
        sky = mix(sky,bankTint,bank.a * bankCover * 0.43);
        sky = mix(sky, cumulus, cloudCover * 0.975);
        // The lower hemisphere supplies cool sea / warm pier bounce in the reflection probe.
        vec3 ground = mix(vec3(0.013,0.020,0.047),vec3(0.22,0.32,0.35),uDay);
        sky = mix(distantSea(d), sky, smoothstep(-0.001, 0.002, d.y));
        sky = mix(ground, sky, smoothstep(-0.36, -0.11, d.y));
        gl_FragColor = vec4(sky,1.0);
      }`,
  })
  const dome = new Mesh(new BoxGeometry(2, 2, 2), material)
  dome.name = 'Terminus • sky'
  dome.frustumCulled = false
  dome.renderOrder = 9900

  // Precompute only once. The animated sky remains independent of the small GGX lighting probe.
  const environmentScene = new Scene()
  environmentScene.add(dome)
  const generator = new PMREMGenerator(renderer)
  const environment = generator.fromScene(environmentScene)
  generator.dispose()
  scene.environment = environment.texture
  scene.add(dome)
  climate.markShadowsDirty()
  return {
    dispose() {
      scene.remove(dome)
      scene.environment = previousEnv
      material.dispose()
      dome.geometry.dispose()
      clouds.dispose()
      environment.dispose()
    },
  }
}
