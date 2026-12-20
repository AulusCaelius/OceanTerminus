import {
  Mesh, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils,
  type Texture, type Object3D, type PerspectiveCamera, type Scene, type WebGLRenderer,
} from 'three'
import type { Climate, Quality } from './climate'
import { createReflection } from './reflection'
import { buildCoast, buildHeadlands, coastGLSL } from './shore'
import { skyGLSL } from './sky'

const surfaceVertex = /* glsl */ `
  #include <common>
  #include <shadowmap_pars_vertex>
  uniform float uSeconds;
  uniform float uWaveAmp;
  varying vec3 vSea;
  varying vec2 vSlope;

  // Gravity wave dispersion, omega^2 = g k. Slopes are analytical in world XZ.
  vec3 wave(vec2 xz, vec2 k, float amplitude, float phase) {
    float a = dot(xz, k) - sqrt(9.81 * length(k)) * uSeconds + phase;
    return amplitude * vec3(sin(a), k * cos(a));
  }
  void main() {
    vec2 xz = position.xz + cameraPosition.xz;
    float dist = length(position.xz);
    float nearFade = 1.0 - smoothstep(14.0, 68.0, dist);
    float farFade = 1.0 - smoothstep(75.0, 240.0, dist);
    float amp = max(0.35, uWaveAmp);
    vec3 swell = wave(xz, vec2(0.22,0.67),0.051 * amp,0.3)
               + wave(xz, vec2(-0.47,0.37),0.037 * amp,2.9);
    // Long-period rolling swell when seas build up (> 1.15).
    float heavy = smoothstep(1.15, 2.95, amp);
    swell += heavy * (wave(xz, vec2(0.09, 0.24), 0.24 * amp * 0.65, 1.4)
                    + wave(xz, vec2(-0.14, 0.17), 0.14 * amp * 0.55, 4.1));
    swell *= farFade;
    swell += nearFade * (wave(xz,vec2(0.63,1.65),0.018 * amp,2.1)
                     + wave(xz,vec2(-1.63,1.43),0.012 * amp,1.1));
    float rail = abs(xz.y + 1.34) + max(0.0, xz.x - 17.0);
    // Keep damping low near the track & sleepers so storm swells never clip the rail.
    float damping = mix(0.16, 1.0, smoothstep(0.9, 9.5, rail));
    vSea = vec3(xz.x, damping * swell.x, xz.y);
    vSlope = damping * swell.yz;
    vec4 worldPosition = vec4(vSea, 1.0);
    vec4 mvPosition = viewMatrix * worldPosition;
    vec3 transformedNormal = mat3(viewMatrix) * normalize(vec3(-vSlope.x,1.0,-vSlope.y));
    gl_Position = projectionMatrix * mvPosition;
    #include <shadowmap_vertex>
  }`

const surfaceFragment = /* glsl */ `
  #include <common>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  ${skyGLSL}
  ${coastGLSL}
  uniform sampler2D uField;
  uniform sampler2D uMirror;
  uniform mat4 uMirrorProjection;
  uniform float uPlanar;
  varying vec3 vSea;
  varying vec2 vSlope;

  vec3 reflected(vec3 ray, vec3 v, float dist) {
    vec3 sky = clearSky(vec3(ray.x, max(0.0, ray.y), ray.z));
    if (uPlanar < 0.5) return sky;
    vec4 p = uMirrorProjection * vec4(vSea.x, 0.0, vSea.z, 1.0);
    vec2 ndc = p.xy / max(0.0001,p.w);
    // Project the change in reflected direction in the mirror's own frame.
    // This includes yaw, roll and lens changes and remains stable between captures.
    vec3 flatRay = vec3(-v.x,v.y,-v.z);
    vec4 slope = uMirrorProjection * vec4(ray - flatRay,0.0);
    vec2 offset = (slope.xy - ndc * slope.w) * vec2(0.045,0.032);
    vec2 uv = ndc * 0.5 + 0.5 + offset * (0.4 + 0.6 / (1.0 + dist * 0.025));
    vec2 border = min(uv,1.0-uv);
    float visible = smoothstep(0.005,0.075,min(border.x,border.y));
    // Distant ripples scatter the cloud bank across many unresolvable facets.
    visible *= 1.0 - 0.90 * smoothstep(58.0,235.0,dist);
    return mix(sky, texture2D(uMirror,uv).rgb,visible);
  }

  void main() {
    vec3 fromSea = cameraPosition - vSea;
    float dist = length(fromSea);
    vec3 v = fromSea / max(0.0001, dist);
    vec2 p = vSea.xz;
    float t = uSeconds;
    float shore = coastDistance(p);
    float railDist = length(vec2(max(0.0, max(p.x - 16.72, -p.x - 420.0)), p.y + 1.34));
    // The ballast shelf narrows seaward. Match its analytic extension beyond
    // the coast map, and vary the depth of the natural seabed in world space.
    float outer = smoothstep(17.0,54.0,length(p - vec2(0.0,2.0)));
    float shelf = texture2D(uField, p * vec2(0.0062,0.0087)).a - 0.5;
    float route = smoothstep(35.0,95.0,-p.x) * (1.0-smoothstep(9.0,20.0,railDist));
    float shoal = mix(min(shore, railDist * 1.5),
                      min(shore * 1.95, max(0.0,railDist - 0.70) * 2.15),route);
    float headland = smoothstep(265.0,295.0,-p.x) * smoothstep(5.0,11.0,railDist);
    // Smooth analytical shoal/foam distances for the island-loop stations (matching loopRoute.ts).
    float sk02Causeway = length(max(abs(p - vec2(-112.0, -1.34)) - vec2(18.0, 3.2), vec2(0.0)));
    float sk03Quay = length(max(abs(p - vec2(-270.0, 98.66)) - vec2(10.0, 22.0), vec2(0.0)));
    float sk04Island = length((p - vec2(-22.0, 198.66)) * vec2(0.68, 1.0)) - 22.0;
    float sk05Pier = length(max(abs(p - vec2(160.0, 98.66)) - vec2(6.5, 16.0), vec2(0.0)));
    float loopLandmark = min(min(sk02Causeway, sk03Quay), min(max(0.0, sk04Island), sk05Pier));
    float shelfWidth = 13.5 + outer * (shelf * 10.0 - 2.3) + 7.0 * headland;
    float shallow = 1.0 - smoothstep(0.28,shelfWidth,min(shoal, loopLandmark * 1.15));
    float fade = 1.0 - smoothstep(18.0, 210.0, dist);
    vec4 c = texture2D(uField, p * vec2(0.019,0.035) + vec2(0.083,-0.021) * t * 0.17);
    vec2 bend = (c.ar - 0.5) * vec2(0.69,0.34);
    vec4 a = texture2D(uField, (p + bend) * vec2(0.071,0.103) + t * vec2(0.011,-0.076));
    mat2 crosswind = mat2(0.81,0.59,-0.59,0.81);
    vec4 b = texture2D(uField, crosswind * (p - bend * 0.35) * vec2(0.21,0.32)
                                 - t * vec2(0.076,0.082));
    vec2 micro = (a.rg - 0.5) * 0.33 + (b.rg - 0.5) * crosswind * 0.21;
    float farSea = smoothstep(14.0,85.0,dist);
    vec2 slope = vSlope * (1.0 - 0.64 * farSea) + micro * fade + (c.rg - 0.5) * 0.16;
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    float nv = clamp(mix(dot(n,v),v.y,0.58*farSea),0.0,1.0);
    float shadow = getShadowMask();
    float waterLight = 0.15 + 0.85 * uDay;
    vec3 tint = mix(vec3(0.22,0.39,0.73), vec3(1.0),shadow);
    tint = mix(tint, tint * vec3(1.14,0.70,0.69),uDusk);
    float depth = clamp(shallow + (c.a - 0.5) * 0.23, 0.0, 1.0);
    vec3 body = mix(vec3(0.006,0.094,0.46),vec3(0.009,0.28,0.64),
                    smoothstep(0.0,0.50,depth));
    body = mix(body,vec3(0.020,0.57,0.63),smoothstep(0.43,1.0,depth));
    // Seasonal water hue (spring/summer bright turquoise-azure, autumn deep emerald-indigo, winter cool steel-blue).
    body = mix(body, body * vec3(0.84, 0.94, 0.98) + vec3(0.008, 0.018, 0.036), uSeasonMix.z * 0.6);
    body = mix(body, body * vec3(0.76, 0.86, 1.02) + vec3(0.014, 0.024, 0.038), uSeasonMix.w * 0.65);
    body = mix(body, vec3(0.08, 0.14, 0.18), uOvercast * 0.55);
    body *= 0.96 + 0.17*(a.a + b.a - 1.0) + 0.7 * n.z + 0.24 * outer * shelf;
    body *= vec3(1.0,1.0 - outer * shallow * 0.18,1.0 - outer * shallow * 0.10);
    body *= tint * waterLight * mix(vec3(0.73,0.53,1.04),vec3(1.0),uDay);

    vec3 r = reflect(-v,n);
    // Distant wave facets are unresolved. Broaden their reflected lobe and let the
    // deeper blue show through instead of reflecting a solid strip of bright horizon.
    float deep = smoothstep(5.0, 23.0, shore + (c.a - 0.5) * 5.4) * (1.0 - shallow);
    float fresnel = 0.032 + (0.88 - deep * 0.34) * pow(1.0 - nv, 4.4);
    vec3 reflection = reflected(r,v,dist);
    reflection *= mix(vec3(1.0), vec3(0.22,0.58,0.95), deep * (1.0 - uDusk * 0.72));
    vec3 color = mix(body, reflection, fresnel);
    // Narrow sun glints and a wider, broken band of sky highlights.
    float alignment = max(0.0,dot(r,uSunDir));
    float sunDisc = 4.5 * pow(alignment, 460.0) + 0.59 * pow(alignment, 48.0);
    float crest = a.g * 0.49 + b.g * 0.36 + c.g * 0.15;
    float threshold = max(0.013, fwidth(crest) * 0.26);
    float sparkle = smoothstep(0.754 - threshold, 0.805 + threshold, crest)
        * (0.47 + 1.45 * a.b) * fade;
    float strokes = smoothstep(0.69,0.84,crest) * (0.32 + 0.3 * c.a);
    color += uSunTint * (sunDisc + sparkle + strokes) * shadow * uDay;
    float moonAlign = max(0.0, dot(r, -uSunDir));
    float lunarDisc = 1.35 * pow(moonAlign, 360.0) + 0.34 * pow(moonAlign, 42.0);
    float moonPath = smoothstep(0.66, 0.85, crest) * (0.38 + 0.42 * c.a) * (0.28 + 0.72 * pow(moonAlign, 10.0));
    color += vec3(0.62, 0.78, 1.0) * (lunarDisc + moonPath * 0.55 + sparkle * 0.16) * (0.35 + 0.65 * shadow) * (1.0 - uDay);
    // The moving wash follows the mesh at the still-water datum, not a screen-space edge.
    // Resolve the last centimetres around the sleeper ends directly from their spacing
    // in mod_track_sea, below the resolution of the island-wide distance field.
    float timberX = mod(p.x - 25.0 + 0.325,0.65) - 0.325;
    float sleeper = length(max(abs(vec2(timberX,p.y+1.34)) - vec2(0.10,0.70), vec2(0.0)));
    float track = smoothstep(-36.0,-34.0,p.x) * (1.0-smoothstep(14.35,14.75,p.x));
    shore = mix(shore,sleeper,track * (1.0-smoothstep(0.11,0.24,sleeper)));
    // Blend subtle surf foam around SK02-SK05 landmarks outside the SK01 distance field.
    shore = min(shore, loopLandmark + 0.35);
    float churn = b.b * 0.54 + a.b * 0.32 + a.a * 0.14;
    float tide = sin(p.x * 1.92 + p.y * 2.8 - t * 3.1 + c.a * 5.8);
    float runup = shore + (a.a - 0.5) * 0.14 - vSea.y * 0.9 + tide * 0.026;
    float ripple = sin(runup * 21.0 + t * 3.6 + c.a * 9.3 + b.a * 2.0);
    float rim = 1.0 - smoothstep(0.011,0.134,runup);
    float breaker = smoothstep(0.34,1.0,ripple) * (1.0 - smoothstep(0.035,0.71,runup));
    float foam = clamp((rim * 0.87 + breaker * 0.57) * smoothstep(0.39,0.72,churn) * (1.0 + uWhitecap * 0.55), 0.0,1.0);
    foam += (1.0 - foam) * 0.43 * (1.0 - smoothstep(0.006,0.033,shore)) * (0.69 + 0.31 * tide);
    // Open-ocean whitecaps (白波) across steep wave crests during windy/stormy seas.
    float steep = length(vSlope) * 3.2 + crest * 0.85;
    float capMask = smoothstep(0.62 - uWhitecap * 0.28, 0.92 - uWhitecap * 0.16, steep + (c.a - 0.5) * 0.35);
    float whitecap = capMask * uWhitecap * smoothstep(0.35, 0.85, churn) * (1.0 - smoothstep(140.0, 420.0, dist));
    foam = clamp(foam + (1.0 - foam) * whitecap * 0.82, 0.0, 1.0);
    // At the outer promontories one pixel can cover several metres of surf.
    // Blend unresolved breakers along the surveyed waterline into a broken wash.
    float reach = shore + 2.0 * shelf;
    float wash = (1.0 - smoothstep(0.25,7.0,reach)) * (0.26 + 0.31 * c.a);
    foam += (1.0 - foam) * headland * smoothstep(80.0,320.0,dist) * wash;
    color += vec3(0.22, 0.30, 0.44) * uLightning * pow(max(0.0, crest), 3.0);
    color = mix(color, vec3(1.14,1.33,1.35) * waterLight * tint, foam);
    float mist = 1.0 - exp(-0.0000049 * dist * dist);
    color = mix(color,distantSea(-v),mist);
    float bed = (1.0 - smoothstep(0.48,0.73,railDist));
    float transmission = (0.29 * shallow + bed * 0.32) * (1.0 - fresnel) * (1.0 - foam) * fade;
    gl_FragColor = vec4(color, 1.0 - transmission * (1.0 - headland));
  }`

function grid() {
  // Concentrate tessellation around the viewer. World-anchored phases avoid wave sliding.
  const geometry = new PlaneGeometry(2, 2, 160, 160).rotateX(-Math.PI / 2)
  const pos = geometry.getAttribute('position')
  function warp(t: number) {
    return 23 * t + 83 * t ** 5 + 1900 * t ** 25
  }
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, warp(pos.getX(i)), 0, warp(pos.getZ(i)))
  return geometry
}

export function createOcean(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, climate: Climate, field: Texture, shoreSource: Object3D) {
  const reflection = createReflection(renderer, scene, camera)
  const coast = { value: buildCoast(shoreSource) }
  const headlands = { value: buildHeadlands(shoreSource) }
  const shared = { ...climate.uniforms, uField: { value: field }, uCoast: coast, uHeadlands: headlands }
  const material = new ShaderMaterial({
    name: 'Terminus • tidal water',
    lights: true,
    transparent: true,
    depthWrite: true,
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.lights),
      ...shared,
      ...reflection.uniforms,
    },
    vertexShader: surfaceVertex,
    fragmentShader: surfaceFragment,
  })
  const sea = new Mesh(grid(), material)
  sea.frustumCulled = false
  sea.name = 'Terminus • ocean'
  sea.renderOrder = -1000
  sea.receiveShadow = true
  // Real parallax through the shallow water as the visitor leans over the track.
  const bedMaterial = new ShaderMaterial({
    name: 'Terminus • shoal',
    uniforms: shared,
    vertexShader: /* glsl */ `
      varying vec2 vFloor;
      void main(){
        vec4 world = modelMatrix * vec4(position,1.0);
        vFloor = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      ${coastGLSL}
      varying vec2 vFloor;
      uniform sampler2D uField;
      uniform float uSeconds, uDay;
      void main(){
        float t = uSeconds;
        vec4 a = texture2D(uField, vFloor * 0.205 + t * vec2(0.013,0.019));
        vec4 b = texture2D(uField, vFloor * 0.32 - t * vec2(0.018,0.003));
        float net = 1.0 - smoothstep(0.015,0.096,abs(a.a - b.a));
        float sk02Causeway = length(max(abs(vFloor - vec2(-112.0, -1.34)) - vec2(18.0, 3.2), vec2(0.0)));
        float sk03Quay = length(max(abs(vFloor - vec2(-270.0, 98.66)) - vec2(10.0, 22.0), vec2(0.0)));
        float sk04Island = max(0.0, length((vFloor - vec2(-22.0, 198.66)) * vec2(0.68, 1.0)) - 22.0);
        float sk05Pier = length(max(abs(vFloor - vec2(160.0, 98.66)) - vec2(6.5, 16.0), vec2(0.0)));
        float landmarkDist = min(min(sk02Causeway, sk03Quay), min(sk04Island, sk05Pier));
        float zone = 1.0 - smoothstep(0.3,11.0,min(coastDistance(vFloor), landmarkDist));
        vec3 sand = mix(vec3(0.012,0.26,0.37),vec3(0.17,0.65,0.52),zone);
        sand *= 0.56 + a.b * 0.5 + b.b * 0.43;
        sand += vec3(0.22,0.55,0.49) * net * zone;
        gl_FragColor = vec4(sand * (0.08 + 0.92 * uDay),1.0);
      }`,
  })
  const bed = new Mesh(new PlaneGeometry(1100, 900).rotateX(-Math.PI / 2), bedMaterial)
  bed.name = 'Terminus • tidal shelf'
  bed.position.set(-110, -1.33, 55)
  scene.add(bed, sea)
  function capture() {
    const wasVisible = sea.visible
    sea.visible = false
    try {
      if (wasVisible) reflection.capture(climate.uniforms.uSeconds.value)
    } finally {
      sea.visible = wasVisible
    }
  }
  return {
    capture,
    invalidate: reflection.invalidate,
    resize: reflection.resize,
    setReflection(q: Quality) { reflection.setQuality(q) },
    settings: reflection.settings,
    refreshShore(source: Object3D = shoreSource) {
      const oldCoast = coast.value, oldHeadlands = headlands.value
      coast.value = buildCoast(source)
      headlands.value = buildHeadlands(source)
      oldCoast.dispose()
      oldHeadlands.dispose()
    },
    dispose() {
      scene.remove(sea, bed)
      sea.geometry.dispose()
      bed.geometry.dispose()
      material.dispose()
      bedMaterial.dispose()
      coast.value.dispose()
      headlands.value.dispose()
      reflection.dispose()
    },
  }
}
