import { DoubleSide, MeshLambertMaterial, Vector3, type BufferGeometry, type Texture } from 'three'

// Stratified barycentric sampling avoids repeated sprays at the same vertex. The
// source batches are rounded icosahedra and fan-shaped florets with similar areas.
export function surfaceSampler(geo:BufferGeometry,rnd:()=>number) {
  const pos=geo.getAttribute('position'),norm=geo.getAttribute('normal'),indices=geo.index
  const faces=(indices?.count??pos.count)/3
  const edge=new Vector3()
  return (point:Vector3,normal:Vector3,slot:number,total:number)=>{
    const start=3*Math.floor((slot+rnd())*faces/total)
    const a=indices?indices.getX(start):start
    const b=indices?indices.getX(start+1):start+1
    const c=indices?indices.getX(start+2):start+2
    let u=rnd(),v=rnd()
    if(u+v>1){u=1-u;v=1-v}
    point.fromBufferAttribute(pos,a).multiplyScalar(1-u-v)
      .addScaledVector(edge.fromBufferAttribute(pos,b),u).addScaledVector(edge.fromBufferAttribute(pos,c),v)
    normal.fromBufferAttribute(norm,a).multiplyScalar(1-u-v)
      .addScaledVector(edge.fromBufferAttribute(norm,b),u).addScaledVector(edge.fromBufferAttribute(norm,c),v).normalize()
  }
}

// One wind field for flowers, grass and forest, phase-locked to the opaque
// crown's movingPosition. Displace both the projected vertex and its shadow UV.
export function plantMaterial(map:Texture,kind:'grass'|'branches'|'sprigs'|'sakura') {
  const flower=kind==='sakura',grass=kind==='grass'
  const mat=new MeshLambertMaterial({map,side:DoubleSide,alphaTest:flower?.32:.34})
  const wind={value:0},range={value:1},light={value:1}
  mat.customProgramCacheKey=()=>'coastalPlant-'+kind
  mat.onBeforeCompile=s=>{
    s.uniforms.uTime=wind;s.uniforms.uReach=range;s.uniforms.uLight=light
    s.vertexShader='uniform float uTime; uniform float uReach;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec3 anchor=instanceMatrix[3].xyz;
      float d=length(anchor-cameraPosition);
      float fade=(1.-smoothstep(uReach*.61,uReach,d))*smoothstep(.22,.76,d);
      float wave=sin(anchor.x*.78+anchor.z*.52+uTime*1.48)+.46*sin(anchor.x*1.63-anchor.z*.33+uTime*2.36);
      float ripple=sin(uTime*4.24+anchor.z*5.3+anchor.y*4.);
      float weight=fade*${grass?'uv.y':'(.42+.58*uv.y)'};
      float gust=(wave*.023+ripple*.007)*${grass?'1.22*weight':'smoothstep(.35,3.,anchor.y)'};
      float flutter=weight*(.009*wave+.008*ripple);
      vec4 plantPosition=instanceMatrix*vec4(transformed*fade,1.);
      plantPosition.xyz+=vec3(gust+flutter,.31*gust-.57*flutter,.48*gust+.37*flutter);
      vec4 mvPosition=modelViewMatrix*plantPosition;
      gl_Position=projectionMatrix*mvPosition;
    `).replace('#include <worldpos_vertex>','vec4 worldPosition=modelMatrix*plantPosition;')
    if(flower)s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      float tile=mod(float(gl_InstanceID),4.);
      vMapUv=.5*(vMapUv+vec2(mod(tile,2.),floor(tile*.5)));
    `)
    // Thin petals and leaf edges brighten when viewed towards the key light.
    s.fragmentShader='uniform float uLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*(.022+uLight*${flower?'.185':'.152'});
      #if NUM_DIR_LIGHTS > 0
        vec3 sunRay=directionalLights[0].direction;
        float through=max(0.,-dot(normal,sunRay));
        float scatter=max(0.,-dot(normalize(vViewPosition),sunRay));
        vec3 tint=${flower?'vec3(1.,.74,.71)':'vec3(1.,.93,.44)'};
        outgoingLight+=tint*diffuseColor.rgb*directionalLights[0].color*uLight*
          (.045*through+.125*scatter*scatter*(.25+.75*through));
      #endif
      #include <opaque_fragment>`)
  }
  return {mat,wind,range,light}
}
