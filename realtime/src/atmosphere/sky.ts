import {
  BackSide, BoxGeometry, Mesh, PMREMGenerator, Scene, ShaderMaterial, type Texture, type WebGLRenderer,
} from 'three'
import type { Climate } from './climate'
import { makeCumulus } from './fields'

export const skyGLSL = /* glsl */ `
  uniform vec3 uSunDir, uHorizon, uZenith, uSunTint;
  uniform float uDay, uDusk, uSeconds;

  // Shared by the ocean and the strip of sea beyond the camera's far plane.
  vec3 distantSea(vec3 d) {
    vec3 haze = uHorizon * mix(vec3(0.84,0.91,0.98),vec3(0.74,0.84,0.94),
                              smoothstep(0.0,0.13,-d.y));
    float forward = pow(max(0.0,dot(uSunDir,d)),12.0);
    return haze + uSunTint * uDay * forward * (0.03 + uDusk * 0.28);
  }

  vec3 clearSky(vec3 d) {
    float h = max(0.0, d.y);
    vec3 middle = mix(vec3(0.017, 0.038, 0.116), vec3(0.073, 0.335, 0.77), uDay);
    middle = mix(middle, vec3(0.38,0.385,0.51), uDusk * 0.96);
    vec3 sky = mix(uHorizon, middle, 1.0 - exp(-h * (6.1-1.7*uDusk)));
    sky = mix(sky, uZenith, smoothstep(0.16, 0.94, h));
    float mu = max(0.0, dot(uSunDir, d));
    // Warm forward scattering and the cooler Rayleigh tail of a clear marine sky.
    float scatter = 0.0037 / pow(max(0.002, 1.012 - mu), 1.38);
    sky += uSunTint * uDay * (scatter + pow(mu, 5.0) * (0.18 + 0.57 * uDusk));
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

      float stars(vec3 d) {
        vec3 tile = d * 180.0;
        vec3 local = fract(tile) - 0.5;
        vec3 cell = fract(floor(tile) * vec3(0.1973, 0.1136, 0.1639));
        cell += dot(cell, cell.zxy + 29.243);
        float seed = fract((cell.x + cell.y) * cell.z);
        float sparkle = 1.0 - smoothstep(0.018, 0.21, length(local));
        return sparkle * smoothstep(0.84, 1.0, seed) * smoothstep(0.0, 0.4, d.y);
      }

      void main() {
        vec3 d = normalize(vRay);
        vec3 sky = clearSky(d);
        float solar = dot(d, uSunDir);
        sky += uSunTint * uDay * (12.0 * smoothstep(0.999905, 0.99994, solar)
                                     + 1.68 * pow(max(0.0, solar), 850.0));
        if (uDay < 0.95) {
          float moon = smoothstep(0.99980, 0.99986, -solar);
          sky += (1.0 - uDay) * vec3(0.77, 0.88, 1.0) * (
              stars(d) + moon * 1.2 + 0.13 * pow(max(0.0, -solar), 130.0));
        }
        float phase = uSeconds * 0.00039;
        vec2 highUV = d.xz / (max(0.0, d.y) + 0.075);
        highUV = highUV * vec2(0.19, 0.71) + vec2(3.0,0.31) * phase;
        vec4 streak = texture2D(uField, highUV);
        float veil = smoothstep(0.61,0.92,streak.a + 0.18 * (streak.b - 0.5))
            * smoothstep(0.02, 0.26, d.y);
        vec3 cloudLight = mix(vec3(0.16, 0.21, 0.35), vec3(1.26,1.28,1.27), uDay);
        cloudLight = mix(cloudLight, vec3(1.55, 0.90, 0.5), uDusk);
        // A second, finer layer crosses the broad high-altitude streaks.
        vec4 filament = texture2D(uField, highUV * vec2(1.93,3.12) + vec2(phase*2.0,0.4));
        float silk = smoothstep(0.62,0.93,filament.a + (streak.a - 0.5) * 0.48)
                    * smoothstep(0.035,0.2,d.y);
        sky = mix(sky, cloudLight, veil * 0.19 + silk * 0.10);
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
        vec3 east = normalize(vec3(d.z + 0.0001, 0.0, -d.x));
        vec2 n = (cloud.rg - 0.5) * 2.0;
        float facing = sqrt(max(0.0, 1.0 - dot(n,n)));
        vec3 normal = east * n.x + vec3(0.0,n.y,0.0) - d * facing;
        vec3 source = mix(-uSunDir, uSunDir, uDay);
        float relief = dot(normal, source);
        float thickness = cloud.b + (a.a - 0.5) * 0.22 + (b.a - 0.5) * 0.16;
        // The sky-facing component keeps a cool underside even when viewing away from the sun.
        float light = smoothstep(-0.34, 0.93, relief * 0.39 + n.y * 0.54 + thickness * 0.48 - 0.37);
        float rim = (1.0 - facing) * 0.24 * max(0.0, solar);
        vec3 shade = mix(vec3(0.039,0.061,0.13), vec3(0.34,0.525,0.84),uDay);
        shade = mix(shade,vec3(0.48,0.30,0.32),uDusk);
        // Local optical thickness varies inside the large puffs, leaving a thin sunlit edge.
        light *= 0.93 + 0.10 * a.a + 0.055 * (b.a - 0.5);
        vec3 cumulus = mix(shade, cloudLight, min(1.0, light + rim));
        cumulus += uDay * (0.12 * (b.a - 0.5) + 0.07 * (a.a - 0.5));
        float cloudCover = cloud.a * smoothstep(0.008, 0.082, d.y)
            * (1.0 - smoothstep(0.43, 0.53, d.y));
        // Low banks on the horizon move more slowly than the near cumulus.
        vec2 bankUV = vec2(az * 3.0 + 0.124 + 2.3 * phase, d.y * 7.25) + drift * 0.48;
        vec4 bank = textureGrad(uClouds,bankUV,gx * vec2(3.0,3.8),gy * vec2(3.0,3.8));
        float bankCover = smoothstep(0.002,0.026,d.y) * (1.0 - smoothstep(0.046,0.075,d.y));
        vec3 bankTint = mix(shade,cloudLight,0.20 + 0.58 * bank.g + 0.14 * bank.b);
        sky = mix(sky,bankTint,bank.a * bankCover * 0.43);
        float lining = pow(max(0.,solar),9.) * uDay;
        cumulus += uSunTint * lining * (0.26+1.1*(1.-cloud.a)+0.32*rim);
        sky = mix(sky, cumulus, cloudCover * (0.965 - 0.34 * lining));
        sky += uSunTint * uDay * uDusk * (.15 + .36*lining) * exp(-max(d.y,0.)*8.);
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
