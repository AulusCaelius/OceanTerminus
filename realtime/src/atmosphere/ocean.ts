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
  varying vec3 vSea;
  varying vec2 vSlope;

  // Gravity wave dispersion and Gerstner horizontal drift in world XZ.
  vec2 drift, compression;
  vec3 wave(vec2 xz, vec2 k, float amplitude, float phase, float fade) {
    float a = dot(xz, k) - sqrt(9.81 * length(k)) * uSeconds + phase;
    vec2 push=.76*amplitude*normalize(k)*fade;
    drift+=push*cos(a);
    compression+=k*push*sin(a);
    return amplitude * fade * vec3(sin(a), k * cos(a));
  }
  void main() {
    vec2 xz = position.xz + cameraPosition.xz;
    float dist = length(position.xz);
    float nearFade = 1.0 - smoothstep(14.0, 68.0, dist);
    float farFade = 1.0 - smoothstep(75.0, 240.0, dist);
    drift=vec2(0.);
    compression=vec2(0.);
    vec3 swell = wave(xz,vec2(0.22,0.67),0.061,0.3,farFade);
    swell += wave(xz,vec2(-0.47,0.37),0.041,2.9,farFade);
    swell += wave(xz,vec2(0.63,1.65),0.021,2.1,nearFade);
    swell += wave(xz,vec2(-1.63,1.43),0.015,1.1,nearFade);
    float rail = abs(xz.y + 1.34) + max(0.0, xz.x - 17.0);
    float damping = mix(0.20, 1.0, smoothstep(0.6, 5.8, rail));
    xz+=drift*damping;
    vSea = vec3(xz.x, damping * swell.x, xz.y);
    vSlope = damping * swell.yz/(1.-compression*damping);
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
    float shelfWidth = 13.5 + outer * (shelf * 10.0 - 2.3) + 7.0 * headland;
    float shallow = 1.0 - smoothstep(0.28,shelfWidth,shoal);
    float fade = 1.0 - smoothstep(18.0, 210.0, dist);
    vec4 c = texture2D(uField, p * vec2(0.019,0.035) + vec2(0.083,-0.021) * t * 0.17);
    vec2 bend = (c.ar - 0.5) * vec2(0.69,0.34);
    vec4 a = texture2D(uField, (p + bend) * vec2(0.071,0.103) + t * vec2(0.011,-0.076));
    mat2 crosswind = mat2(0.81,0.59,-0.59,0.81);
    vec4 b = texture2D(uField, crosswind * (p - bend * 0.35) * vec2(0.21,0.32)
                                 - t * vec2(0.076,0.082));
    float gust = smoothstep(.19,.85,c.a);
    vec2 micro = ((a.rg - 0.5)*.30 + (b.rg - .5)*crosswind*.20)*(.60+.72*gust);
    float farSea = smoothstep(14.0,85.0,dist);
    vec2 slope = vSlope * (1.0 - 0.64 * farSea) + micro * fade + (c.rg - 0.5) * 0.16;
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    float nv = clamp(mix(dot(n,v),v.y,0.58*farSea),0.0,1.0);
    float shadow = getShadowMask();
    float waterLight = 0.15 + 0.85 * uDay;
    vec3 tint = mix(vec3(0.22,0.39,0.73), vec3(1.0),shadow);
    tint = mix(tint, tint * vec3(1.24,0.49,0.39),uDusk);
    float depth = clamp(shallow + (c.a - 0.5) * 0.23, 0.0, 1.0);
    vec3 body = mix(vec3(0.004,0.059,0.215),vec3(0.009,0.219,0.39),
                    smoothstep(0.0,0.50,depth));
    body = mix(body,vec3(0.013,0.465,0.476),smoothstep(0.43,1.0,depth));
    body *= 0.96 + 0.17*(a.a + b.a - 1.0) + 0.7 * n.z + 0.24 * outer * shelf;
    body *= vec3(1.0,1.0 - outer * shallow * 0.18,1.0 - outer * shallow * 0.10);
    body *= tint * waterLight * mix(vec3(0.73,0.53,1.04),vec3(1.0),uDay);

    vec3 r = reflect(-v,n);
    // Distant wave facets are unresolved. Broaden their reflected lobe and let the
    // deeper blue show through instead of reflecting a solid strip of bright horizon.
    float deep = smoothstep(5.0, 23.0, shore + (c.a - 0.5) * 5.4) * (1.0 - shallow);
    float fresnel = 0.039 + (0.92 - deep * 0.32) * pow(1.0 - nv, 4.4);
    vec3 reflection = reflected(r,v,dist);
    reflection *= mix(vec3(1.0), vec3(0.22,0.58,0.95), deep * (1.0 - uDusk * 0.72));
    vec3 color = mix(body, reflection, mix(fresnel,.42+.58*fresnel,uDusk*.79));
    // Narrow sun glints and a wider, broken band of sky highlights.
    float alignment = max(0.0,dot(r,uSunDir));
    float sunDisc = 8.2 * pow(alignment, 930.0) + 0.77 * pow(alignment, 72.0);
    float crest = a.g * 0.49 + b.g * 0.36 + c.g * 0.15;
    float threshold = max(0.013, fwidth(crest) * 0.26);
    float sparkle = smoothstep(0.754 - threshold, 0.805 + threshold, crest)
        * (0.47 + 1.45 * a.b) * fade;
    float strokes = smoothstep(0.69,0.84,crest) * (0.32 + 0.3 * c.a);
    color += uSunTint * (sunDisc + (sparkle + strokes)*(.23+.72*alignment)) * shadow * uDay;
    float lunar = pow(max(0.0,dot(r,-uSunDir)),270.0);
    color += vec3(0.53,0.73,1.0) * (lunar * 0.64 + sparkle * 0.081) * shadow * (1.0 - uDay);
    // The moving wash follows the mesh at the still-water datum, not a screen-space edge.
    // Resolve the last centimetres around the sleeper ends directly from their spacing
    // in mod_track_sea, below the resolution of the island-wide distance field.
    float timberX = mod(p.x - 25.0 + 0.325,0.65) - 0.325;
    float sleeper = length(max(abs(vec2(timberX,p.y+1.34)) - vec2(0.10,0.70), vec2(0.0)));
    float track = smoothstep(-36.0,-34.0,p.x) * (1.0-smoothstep(14.35,14.75,p.x));
    shore = mix(shore,sleeper,track * (1.0-smoothstep(0.11,0.24,sleeper)));
    float churn = b.b * 0.54 + a.b * 0.32 + a.a * 0.14;
    float tide = sin(p.x * 1.92 + p.y * 2.8 - t * 3.1 + c.a * 5.8);
    float runup = shore + (a.a - 0.5) * 0.14 - vSea.y * 0.9 + tide * 0.026;
    float ripple = sin(runup * 21.0 + t * 3.6 + c.a * 9.3 + b.a * 2.0);
    float rim = 1.0 - smoothstep(0.011,0.134,runup);
    float breaker = smoothstep(0.34,1.0,ripple) * (1.0 - smoothstep(0.035,0.71,runup));
    float foam = clamp((rim * 0.87 + breaker * 0.57) * smoothstep(0.39,0.72,churn), 0.0,1.0);
    foam += (1.0 - foam) * 0.43 * (1.0 - smoothstep(0.006,0.033,shore)) * (0.69 + 0.31 * tide);
    // At the outer promontories one pixel can cover several metres of surf.
    // Blend unresolved breakers along the surveyed waterline into a broken wash.
    float reach = shore + 2.0 * shelf;
    float wash = (1.0 - smoothstep(0.25,7.0,reach)) * (0.26 + 0.31 * c.a);
    foam += (1.0 - foam) * headland * smoothstep(80.0,320.0,dist) * wash;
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
        float net = 1.0 - smoothstep(0.009,0.066,abs(a.a - b.a));
        net *= .47+1.32*smoothstep(.2,.75,a.b+b.b-.52);
        float zone = 1.0 - smoothstep(0.3,11.0,coastDistance(vFloor));
        vec3 sand = mix(vec3(0.012,0.26,0.37),vec3(0.17,0.65,0.52),zone);
        sand *= 0.56 + a.b * 0.5 + b.b * 0.43;
        sand += vec3(0.22,0.55,0.49) * net * zone;
        gl_FragColor = vec4(sand * (0.08 + 0.92 * uDay),1.0);
      }`,
  })
  const bed = new Mesh(new PlaneGeometry(640, 220).rotateX(-Math.PI / 2), bedMaterial)
  bed.name = 'Terminus • tidal shelf'
  bed.position.set(-188, -1.33, 49)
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
