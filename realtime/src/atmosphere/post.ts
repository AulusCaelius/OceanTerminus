import {
  BufferGeometry, DepthTexture, Float32BufferAttribute, HalfFloatType, Mesh,
  NearestFilter, NoBlending, OrthographicCamera, RGFormat, RGBAFormat, RGBFormat, Scene, ShaderMaterial,
  UnsignedInt101111Type, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget,
  type IUniform, type PerspectiveCamera, type WebGLRenderer,
} from 'three'
import type { Climate, Quality } from './climate'

const vertex = /* glsl */ `
  varying vec2 tex;
  void main(){
    tex = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy,0.0,1.0);
  }`

const depthFunctions = /* glsl */ `
  varying vec2 tex;
  uniform sampler2D uZ;
  uniform vec2 uCamera, uPixel;
  float depthAt(vec2 uv) {
    float z = texture2D(uZ,uv).r;
    return uCamera.x * uCamera.y / (uCamera.y - z * (uCamera.y - uCamera.x));
  }
`

const obscurance = /* glsl */ `
  ${depthFunctions}
  uniform vec2 uCone;
  uniform vec3 uViewSun;
  uniform float uContact;
  uniform int uCount;

  vec3 pointAt(vec2 uv) {
    return vec3((2.0*uv - 1.0) * uCone, -1.0) * depthAt(uv);
  }

  void main() {
    vec2 uv = (floor(tex / uPixel) + 0.5) * uPixel;
    vec3 p = pointAt(uv);
    float z = -p.z;
    if (z > 80.0) {
      gl_FragColor = vec4(0.0,z,0.0,1.0);
      return;
    }
    // At silhouettes choose the neighbour closest in depth, not the background.
    vec3 l = p - pointAt(uv - vec2(uPixel.x,0.0));
    vec3 r = pointAt(uv + vec2(uPixel.x,0.0)) - p;
    vec3 d = p - pointAt(uv - vec2(0.0,uPixel.y));
    vec3 u = pointAt(uv + vec2(0.0,uPixel.y)) - p;
    vec3 raw = cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u);
    vec3 n = raw * inversesqrt(max(1e-16,dot(raw,raw)));
    float radius = min(0.62,0.24 + z * 0.025);
    float pix = min(76.0, radius / (z * 2.0 * uCone.y * uPixel.y));
    float phase = fract(52.9829189 * fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));
    vec2 axis = vec2(cos(phase*6.2831853),sin(phase*6.2831853));
    float ao = 0.0;
    for (int j = 0; j < 12; j++) {
      if (j >= uCount) break;
      float f = (float(j) + 0.65) / float(uCount);
      vec2 tap = uv + uPixel * round(axis * (1.5 + pix * f * f));
      vec3 delta = pointAt(tap) - p;
      float sq = dot(delta,delta);
      float horizon = max(0.0,(dot(delta,n) - 0.002) * inversesqrt(sq + 0.00003) - 0.07);
      ao += horizon * (1.0 - smoothstep(0.0,radius*radius,sq));
      axis = mat2(-0.73737,0.67549,-0.67549,-0.73737)*axis;
    }
    ao *= 1.64 / float(uCount);
    float contact = 0.0;
    if (uContact > 0.0 && z < 23.0 && dot(n,uViewSun) > 0.06) {
      // Short screen-space ray supplements the directional map around rails and fine trim.
      for (int k = 1; k <= 5; k++) {
        float s = float(k);
        vec3 q = p + n * 0.011 + uViewSun * (0.011 * s * s);
        vec2 tap = 0.5 - 0.5 * q.xy / (uCone * min(-0.025,q.z));
        float sep = -q.z - depthAt(tap);
        float hit = smoothstep(0.009,0.029,sep) * (1.0 - smoothstep(0.04,0.13,sep));
        float inset = max(abs(tap.x-0.5),abs(tap.y-0.5));
        contact = max(contact,hit * (1.0 - smoothstep(0.465,0.5,inset)) * (1.0 - s * 0.1));
      }
    }
    float shadow = min(0.49,ao + contact * uContact * 0.25);
    gl_FragColor = vec4(shadow * (1.0 - smoothstep(33.0,80.0,z)),z,0.0,1.0);
  }`

const bright = /* glsl */ `
  uniform sampler2D uColor;
  varying vec2 tex;
  uniform vec2 uPixel;
  vec3 extractLight(vec2 uv){
    vec3 rgb = texture2D(uColor,uv).rgb;
    float peak = max(max(rgb.r,rgb.g),rgb.b);
    return min(rgb,vec3(8.0)) * smoothstep(1.05,1.92,peak);
  }
  void main(){
    vec2 a = uPixel;
    vec2 b = vec2(a.x,-a.y);
    vec3 glow = (extractLight(tex+a)+extractLight(tex-a)+extractLight(tex+b)+extractLight(tex-b))*0.25;
    gl_FragColor = vec4(glow,1.0);
  }`

const blur = /* glsl */ `
  uniform sampler2D uSource;
  uniform vec2 uAxis;
  varying vec2 tex;
  void main(){
    vec3 sum = texture2D(uSource,tex).rgb * 0.227027;
    sum += (texture2D(uSource,tex + 1.384615*uAxis).rgb + texture2D(uSource,tex - 1.384615*uAxis).rgb)*0.316216;
    sum += (texture2D(uSource,tex + 3.230769*uAxis).rgb + texture2D(uSource,tex - 3.230769*uAxis).rgb)*0.070270;
    gl_FragColor = vec4(sum,1.0);
  }`

const composite = /* glsl */ `
  ${depthFunctions}
  uniform sampler2D uColor, uAO, uGlow;
  uniform vec2 uAOSize;
  uniform float uHasAO, uBloom, uDay, uGrade, uAA;
  float luma(vec3 c) { return dot(c,vec3(0.2126,0.7152,0.0722)); }

  vec2 bilateral(vec2 xy, float z, float weight) {
    vec2 s = texture2D(uAO,xy/uAOSize).rg;
    float delta = (s.g - z) / (0.045 + z*0.009);
    float w = weight / (1.0 + delta * delta);
    return vec2(s.r * w, w);
  }

  float ambient() {
    vec2 pos = tex * uAOSize - 0.5;
    vec2 i = floor(pos) + 0.5, f = fract(pos);
    float z = depthAt(tex);
    vec2 sum = bilateral(i, z, (1.0-f.x)*(1.0-f.y)) +
      bilateral(i + vec2(1.0,0.0), z, f.x*(1.0-f.y)) +
      bilateral(i + vec2(0.0,1.0), z, (1.0-f.x)*f.y) +
      bilateral(i + vec2(1.0,1.0), z, f.x*f.y);
    return sum.x / max(0.09,sum.y);
  }

  vec3 edgeFilter(vec3 c) {
    vec2 x = vec2(uPixel.x,0.0), y = vec2(0.0,uPixel.y);
    float l = luma(texture2D(uColor,tex-x).rgb);
    float r = luma(texture2D(uColor,tex+x).rgb);
    float t = luma(texture2D(uColor,tex+y).rgb);
    float b = luma(texture2D(uColor,tex-y).rgb);
    vec2 tangent = vec2(t-b,r-l);
    float energy = length(tangent);
    vec2 offset = tangent * uPixel * 0.64 / max(0.001,energy);
    vec3 pair = (texture2D(uColor,tex-offset).rgb + texture2D(uColor,tex+offset).rgb)*0.5;
    return mix(c, pair, 0.74 * smoothstep(0.035,0.18,energy));
  }

  void main() {
    vec3 rgb = texture2D(uColor,tex).rgb;
    if (uAA > 0.0) rgb = edgeFilter(rgb);
    if (uHasAO > 0.0) rgb *= 1.0 - vec3(1.0,0.94,0.84) * ambient();
    if (uBloom > 0.0) rgb += texture2D(uGlow,tex).rgb * uBloom;
    rgb = max(rgb, vec3(0.0));
    if (uGrade > 0.0) {
      float y = luma(rgb);
      rgb = mix(vec3(y),rgb,1.048);
      rgb = max(rgb,vec3(0.0));
      rgb += vec3(0.002,0.0033,0.0075) * (1.0-smoothstep(0.03,0.42,y));
      rgb *= mix(vec3(1.02,1.015,1.09),vec3(1.025,1.003,0.991),uDay);
      vec2 q = tex - 0.5;
      rgb *= 1.0 - 0.11 * dot(q,q);
    }
    // Shoulder only: preserve the chromaticity of wood, green paint and sky in the midtones.
    float peak = max(max(rgb.r,rgb.g),rgb.b);
    if (peak > 0.68) {
      float roll = 1.0 - 0.32 * exp(-(peak-0.68)/0.32);
      rgb *= roll / peak;
      rgb = mix(rgb, vec3(roll), 1.0-exp(-(peak-roll)*0.33));
    }
    gl_FragColor = vec4(rgb,1.0);
    #include <colorspace_fragment>
    float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))) - 0.5;
    gl_FragColor.rgb += dither / 255.0;
  }`

type Effects = { ao: boolean, contact: boolean, bloom: boolean, grade: boolean }
export function createPost(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, climate: Climate) {
  const screen = new Scene()
  const ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3))
  const z = new DepthTexture(1, 1, UnsignedIntType)
  const color = new WebGLRenderTarget(1,1,{ type: HalfFloatType, depthTexture: z })
  const ao = new WebGLRenderTarget(1,1,{
    type: HalfFloatType, format: RGFormat, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false,
  })
  const bloom = new WebGLRenderTarget(1,1,{ type: HalfFloatType, depthBuffer: false })
  const intermediate = bloom.clone()
  color.texture.name = 'Terminus • scene HDR'
  ao.texture.name = 'Terminus • occlusion & linear depth'
  bloom.texture.name = 'Terminus • bloom'
  intermediate.texture.name = 'Terminus • horizontal blur'
  const uniforms = {
    uPixel: { value: new Vector2() },
    uZ: { value: z },
    uColor: { value: color.texture },
    uCamera: { value: new Vector2() },
    uViewSun: { value: new Vector3() },
    uCone: { value: new Vector2() },
    uAOSize: { value: new Vector2() },
    uAO: { value: ao.texture },
    uGlow: { value: bloom.texture },
    uDay: climate.uniforms.uDay,
    uCount: { value: 12 },
    uContact: { value: 1 },
    uHasAO: { value: 1 },
    uBloom: { value: 0.09 },
    uAA: { value: 0 },
    uGrade: { value: 1 },
  }
  function pass(name: string, fragmentShader: string, inputs: Record<string, IUniform> = uniforms) {
    return new ShaderMaterial({
      name, uniforms: inputs, vertexShader: vertex, fragmentShader,
      depthWrite: false, depthTest: false, blending: NoBlending,
    })
  }
  const aoPass = pass('Terminus • SSAO and contact', obscurance)
  const brightPass = pass('Terminus • highlights', bright)
  const blurPass = pass('Terminus • bloom blur', blur, {
    uSource: { value: bloom.texture }, uAxis: { value: new Vector2() },
  })
  const output = pass('Terminus • print', composite)
  const tri = new Mesh(geometry, output)
  tri.frustumCulled = false
  screen.add(tri)
  const gl = renderer.getContext() as WebGL2RenderingContext
  const samples: Int32Array = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)
  const msaa = [...samples].find(n => n <= 4 && n > 1) || 0
  // Only offer the packed HDR target when it can retain the scene's full MSAA level.
  // Post-processing needs RGB and resolved depth. Alpha is used only as a source in blending.
  const packed: Int32Array | null = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.R11F_G11F_B10F, gl.SAMPLES)
  const canPack = msaa > 0 && !!packed?.includes(msaa)
  function setCompact(enabled: boolean) {
    const use = canPack && enabled
    if (use === (color.texture.type === UnsignedInt101111Type)) return
    color.dispose()
    color.texture.type = use ? UnsignedInt101111Type : HalfFloatType
    color.texture.format = use ? RGBFormat : RGBAFormat
  }
  let quality: Quality = 'high'
  const effects: Effects = { ao: true, contact: true, bloom: true, grade: true }

  function resize(width: number, height: number) {
    uniforms.uPixel.value.set(1/width,1/height)
    color.setSize(width,height)
    const div = quality === 'low' ? 4 : 2
    ao.setSize(Math.ceil(width/div),Math.ceil(height/div))
    uniforms.uAOSize.value.set(ao.width,ao.height)
    bloom.setSize(Math.ceil(width/4),Math.ceil(height/4))
    intermediate.setSize(bloom.width,bloom.height)
  }

  function setEffects(options: Partial<Effects>) {
    Object.assign(effects, options)
    uniforms.uHasAO.value = Number(effects.ao)
    uniforms.uBloom.value = effects.bloom && quality !== 'low' ? 0.092 : 0
    uniforms.uGrade.value = Number(effects.grade)
  }
  function setQuality(value: Quality) {
    quality = value
    const n = value === 'high' ? msaa : 0
    if (n !== color.samples) {
      color.dispose()
      color.samples = n
    }
    uniforms.uAA.value = n === 0 ? 1 : 0
    uniforms.uCount.value = { high: 12, medium: 8, low: 6 }[quality]
    resize(color.width,color.height)
    setEffects({})
  }
  // Prelink the working-space shaders, including surfaces outside the first
  // frustum. Compiling against the canvas would produce different sRGB variants.
  async function warmup() {
    const previous = renderer.getRenderTarget()
    renderer.setRenderTarget(color)
    try {
      await renderer.compileAsync(scene,camera)
    } finally {
      renderer.setRenderTarget(previous)
    }
  }
  function draw(shader: ShaderMaterial, target: WebGLRenderTarget | null) {
    tri.material = shader
    renderer.setRenderTarget(target)
    renderer.render(screen,ortho)
  }
  function render() {
    renderer.setRenderTarget(color)
    renderer.render(scene,camera)
    uniforms.uContact.value = effects.contact && quality === 'high' ? climate.sun.shadow.intensity : 0
    uniforms.uViewSun.value.subVectors(climate.sun.position, climate.sun.target.position).transformDirection(camera.matrixWorldInverse)
    uniforms.uCamera.value.set(camera.near,camera.far)
    uniforms.uCone.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5])
    if (uniforms.uHasAO.value) draw(aoPass,ao)
    if (uniforms.uBloom.value) {
      draw(brightPass,bloom)
      blurPass.uniforms.uSource.value = bloom.texture
      blurPass.uniforms.uAxis.value.set(1.5 / bloom.width, 0)
      draw(blurPass,intermediate)
      blurPass.uniforms.uSource.value = intermediate.texture
      blurPass.uniforms.uAxis.value.set(0, 1.5 / bloom.height)
      draw(blurPass,bloom)
    }
    draw(output,null)
  }
  setQuality(quality)
  return {
    resize, setEffects, setQuality, warmup, render, setCompact, canPack,
    get compact() { return color.texture.type === UnsignedInt101111Type },
    settings() {
      return {
        storage: color.texture.type === UnsignedInt101111Type ? 'R11F_G11F_B10F' : 'RGBA16F',
        samples: color.samples, edgeFilter: !color.samples, ambientTaps: uniforms.uHasAO.value * uniforms.uCount.value,
        aoSize: [ao.width, ao.height], contact: !!uniforms.uContact.value && !!uniforms.uHasAO.value,
        bloom: !!uniforms.uBloom.value, grade: !!uniforms.uGrade.value,
      }
    },
    dispose() {
      geometry.dispose()
      for (const item of [color, ao, bloom, intermediate, aoPass, brightPass, blurPass, output]) item.dispose()
    },
  }
}
