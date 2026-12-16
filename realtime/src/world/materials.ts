import {
  Color, DoubleSide, BackSide, MeshStandardMaterial, MeshDepthMaterial, RGBADepthPacking,
  type Vector3, type DataTexture, type Texture, type WebGLProgramParametersWithUniforms,
} from 'three'
import { leafLitter, makePatina } from './field'
import { trail } from './trail'
import surfaceGLSL from './surface.glsl?raw'

// Normalized byte, 18 equally spaced codes. Glass uses this byte for opacity.
export const solidStride=15
export type Finish = 'solid' | 'leaf' | 'cloth' | 'glass' | 'contact' | 'boat' | 'wake'
type Recipe = { finish:Finish, color:Color, rough:number, metal:number, style:number, glow:number }

export function recipe(name:string, source:MeshStandardMaterial, node:string):Recipe {
  const m=name.replace('Mat_','')
  let rough=source.roughness, metal=source.metalness, style=7, glow=0
  let finish:Finish='solid'
  const color=source.color.clone()
  if (/Train_(Contact|Sleeper)AO/.test(m)) finish='contact'
  else if (/Glass/.test(m) && !/Eno_/.test(m)) {
    finish='glass'
    rough=.115;metal=.18;style=source.opacity
    if (m.includes('Station_Glass')) { color.set(0xffcc98); style=.29 }
    if (m.includes('SkyGlass')) { color.set(0x7ba7bc); style=.255 }
    if (/Clock|Timetable|Headsign/.test(m)) style=.07
  }
  else if (/Noren/.test(m)) { finish='cloth';rough=.97 }
  else if (/Canopy|Fronds|Sakura_BG_Core|PineDark|CamphorLit|SunOlive|ShrubGreen|Foliage|Hydrangea|CoastalGrass/.test(m)) {
    finish='leaf'; rough=.93; metal=0
    style=m.includes('Sakura') ? 2:1
    if (/Sakura_.*(Core|Shadow)/.test(m)) color.set(/Shadow/.test(m)?0xf495b9:0xefa0bf)
    if (m.includes('Mid')) color.set(0xffc4d7)
    if (m.includes('Highlight')) color.set(0xffdfeb)
  }
  else if (/EnodenGreen|UpperCream|RoofTealGreen|PostboxRed|VendBlue|VendWhite|BodyPaint/.test(m)) {
    style=4; rough=.245;metal=.21
    if (m.includes('EnodenGreen')) color.set(0x15704e)
  }
  else if (m==='Platform_Tactile') {style=13;rough=.66;metal=0}
  else if (m==='Track_Sleeper') {style=14;rough=.8;metal=0;color.multiplyScalar(.68)}
  else if (m==='Track_RailHead') {style=15;rough=.28;metal=.78}
  else if (/Track_(RailBody|RailWeb|TiePlate)/.test(m)) {style=16;rough=.54;metal=.42}
  else if (/Clapboard|Wood|Timber|Trunk|Bark|WallCedar|Floor/.test(m)) {
    style=/Bark|Trunk|DarkTimber|WallCedar/.test(m)?1:0; rough=.71
    metal=0
  }
  else if (/Kawara|Eno_Roof|RoofTealDark|Gutter/.test(m)) {style=5;rough=.54;metal=.07}
  else if (/Platform_Deck|PlazaPaver|NakamisePave|ParkWalkway|Seawall$/.test(m)) {
    style=m.includes('PlazaPaver')?17:3;rough=.8;metal=0
    if(m==='Platform_Deck')color.multiplyScalar(.83)
    color.lerp(new Color(0x91897e),.27)
  }
  else if (/Plaster|Plinth|Ceramic|Concrete|Coping|Stone|Quay|Tetrapod|SeaRock|PlazaCurb|WallWhite/.test(m)) {style=2;rough=.88}
  else if (m.includes('Terrain')) {style=6;rough=.97}
  else if (/Chrome|RailHead|Silver|PlaqueGold|Steel|Panto|Iron|Copper|Panel|Galv|CreamGold/.test(m)) {
    rough=/Chrome|Gold|Silver|RailHead/.test(m)?.245:.51
    metal=rough<.4?.62:.44
  }
  if (/Enoshima_(Town_Foundations|Shrine_Hetsumiya)/.test(node) && /Stone/.test(m)) style=8
  if (node==='Enoshima_CoastalPark_Ramp') style=8
  if (node.includes('Nakamise_Street') && /NakamisePave/.test(m)) style=9
  if (node.includes('Town_Roofs') || /Eno_Roof/.test(m)) style=10
  if (/WindowGlass|CandleGlass/.test(m)) {
    color.set(0x517894);metal=.35;rough=.2
    if(m.includes('WindowGlass'))style=12
  }
  if (/LampBulb|LanternWhite|LanternCoral|BufferStop_LampGlow|WarmLamp|Beacon|InteriorDomeLight|VendGlow|HeadlightLens|ICCardGlow/.test(m)) {
    glow=/LanternWhite|HeadlightLens|LampBulb/.test(m)?1.62:.84
    if (m.includes('VendGlow')) glow=.38
    if (node.includes('Town_ShopGlow')) {glow=.34;color.set(0xe5a264)}
  }
  if (/TailRed|MarkerDarkRuby/.test(m)) glow=.68
  if (/InteriorGlow/.test(m)) { glow=.68;color.set(0xffaf62) }
  if (/HeadsignText|TextCream|SignTextWhite/.test(m)) glow=.23
  if (!glow && /Train_Interior|SeatMoquette|HandStrap/.test(m)) glow=.12
  if (m.includes('SeatMoquette')) {style=11;glow=.17;rough=.94}
  if (/Sailboat_Wake/.test(m)) finish='wake'
  else if (/Enoshima_Harbor_Boats|Coast_Sailboats/.test(node)) finish='boat'
  return {finish,color,rough,metal,style,glow}
}

const wind=/* glsl */ `
uniform float uBreeze;
vec3 movingPosition(vec3 p) {
  float wave=sin(.78*p.x+.52*p.z+uBreeze*1.48)+.46*sin(p.x*1.63-.33*p.z+uBreeze*2.36);
  #if defined(PLANT)
    float gust=wave*.023+sin(uBreeze*4.24+p.z*5.3+p.y*4.)*.007;
    p+=vec3(gust,.31*gust,gust*.48)*smoothstep(.35,3.,p.y);
  #elif defined(CURTAIN)
    p.x+=custom.w*wave*.054;
    p.z+=custom.w*sin(p.x*2.5+p.z*4.+uBreeze*3.)*.025;
  #elif defined(BOAT)
    p.y+=.026*wave;
  #endif
  return p;
}`

function deform(shader:WebGLProgramParametersWithUniforms,finish:Finish) {
  const def=finish==='leaf'?'PLANT':finish==='cloth'?'CURTAIN':'BOAT'
  shader.vertexShader=`#define ${def}
attribute vec4 custom;
${wind}
`+shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=movingPosition(position);')
}

export function materials(lanterns:Vector3[]) {
  const noise:DataTexture=makePatina(), tile=leafLitter()
  const spill={value:0},time={ value:5 }, day={ value:1 }, grain={ value:noise as Texture }
  const instances=new Map<Finish,MeshStandardMaterial>()
  const depths=new Map<Finish,MeshDepthMaterial>()
  function depth(f:Finish) {
    if (f!=='cloth' && f!=='leaf') return
    if (!depths.has(f)) {
      const d=new MeshDepthMaterial({depthPacking:RGBADepthPacking,side:DoubleSide})
      d.onBeforeCompile=s=>{s.uniforms.uBreeze=time;deform(s,f)}
      d.customProgramCacheKey=()=> 'sea-depth-'+f
      depths.set(f,d)
    }
    return depths.get(f)
  }
  function get(f:Finish) {
    const known=instances.get(f)
    if (known) return known
    const glass=f==='glass', translucent=glass||f==='contact'||f==='wake'
    const m=new MeshStandardMaterial({
      name:'Coast • '+f, side:DoubleSide, vertexColors:true, transparent:translucent,
      depthWrite:!translucent, roughness:1, metalness:0, envMapIntensity:glass?1.6:1,
    })
    m.forceSinglePass=true
    m.shadowSide=(f==='solid'||f==='boat')?BackSide:DoubleSide
    m.customProgramCacheKey=()=> 'coast-v2-'+f
    m.onBeforeCompile=shader=>{
      shader.uniforms.uBreeze=time
      shader.uniforms.uDaylight=day
      shader.uniforms.uGrain=grain
      if(f==='solid'){
        shader.uniforms.uDoorSpill=spill
        shader.uniforms.uTrail={value:trail}
        shader.uniforms.uPark={value:lanterns}
      }
      if(f==='leaf')shader.uniforms.uLeafTone={value:tile}
      const varying='varying vec3 vPoint; varying vec3 vSurfN; varying vec4 vStyle;\n'
      if(/leaf|boat|cloth|wake/.test(f)) deform(shader,f)
      else shader.vertexShader='attribute vec4 custom;\n'+shader.vertexShader
      shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',`
        vPoint=position;
        vSurfN=normal;
        vStyle=custom;
        #include <project_vertex>`)
      shader.fragmentShader=varying+'uniform float uDaylight; uniform sampler2D uGrain;\n'+
        (f==='solid'?'uniform float uDoorSpill;'+surfaceGLSL:f==='leaf'?'uniform sampler2D uLeafTone;':'')+'\n'+shader.fragmentShader
      shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
        float metalnessFactor=vStyle.y;
        roughnessFactor=vStyle.x;
        ${f==='solid'?`
        float finishID=vStyle.z*(255./${solidStride}.);
        float reliefMM;
        paintFinish(diffuseColor.rgb,roughnessFactor,metalnessFactor,reliefMM,vPoint,normalize(vSurfN),finishID);
        roughnessFactor=clamp(roughnessFactor,.065,1.);
        totalEmissiveRadiance+=diffuseColor.rgb*(vStyle.w*2.)*mix(1.52,.77,uDaylight);
        // Low-cost evening bounce from the row of lamps under the eave and carriage tubes.
        if (uDaylight<.99) {
          vec3 light=vec3(0.);
          vec3 q=vPoint;
          if (q.z<0. && q.z>-1.78 && q.y>1.07 && q.y<3.12 && q.x>-12.9 && q.x<.72) {
            float interior=1.-smoothstep(.72,.855,abs(q.z+.9));
            light+=vec3(1.,.73,.44)*(.045+.64*interior)*smoothstep(.73,2.2,q.y);
          }
          if (q.z>=0. && q.z<14. && q.y<6.) {
            // A fan of cabin light travels across the deck as each leaf opens.
            if(q.z<3.1 && q.y<.69 && uDoorSpill>.001){
              float dx=abs(q.x);
              float d=min(abs(dx-1.55),abs(dx-9.45));
              float width=.51*uDoorSpill+q.z*.24;
              float aperture=1.-smoothstep(width-.12,width+.17,d);
              light+=vec3(.97,.74,.48)*uDoorSpill*aperture*.6*exp(-.71*q.z*q.z);
            }
            vec3 p=q-vec3(1.3,2.8,3.65);
            p.x*=.52;
            float lamps=exp(-.37*dot(p,p));
            p=q-vec3(5.3,2.36,3.36);
            lamps+=.56*exp(-.49*dot(p,p));
            p=q-vec3(-5.65,1.42,3.9);
            light+=vec3(.38,.64,1.)*.36*exp(-.68*dot(p,p));
            p=q-vec3(-1.5,2.4,4.0);
            lamps+=.53*exp(-.36*dot(p,p));
            p=q-vec3(1.25,2.79,8.86);
            lamps+=.81*exp(-.26*dot(p,p));
            light+=vec3(1.,.57,.224)*lamps;
          }
          if(q.x< -33. && q.x> -74. && q.z>8. && q.z<50. && q.y<7.){
            float pool=0.;
            for(int i=0;i<5;i++){
              vec3 lamp=q-uPark[i];
              float r2=dot(lamp.xz,lamp.xz);
              float floorLight=exp(-.157*r2)*(1.-smoothstep(-1.8,.13,lamp.y));
              pool+=floorLight+.68*exp(-.56*(r2+lamp.y*lamp.y));
            }
            light+=vec3(.96,.572,.265)*pool;
          }
          if(abs(finishID-12.)<.5){
            float lit=sin(q.x*.56+q.z*1.24+floor(q.y*.4)*2.4);
            vec3 lamp=vec3(1.,.42,.14)*(.08+.88*smoothstep(-.21,.19,lit));
            light+=lamp*2.;
          }
          // Two banks of lamps set every sixth tread. Resolve the nearest
          // pair in the lane's bent frame rather than adding 14 shadow lights.
          if(q.z>12. && q.z<70. && q.x>-13. && q.x<10.){
            float f=clamp((q.z-12.8)/55.2,.0,1.);
            float cx=1.30-3.20*sin(3.141593*f)-5.5*pow(f,1.35);
            float sx=q.x-cx;
            float curve=.18213*cos(3.141593*f)+.1345*pow(f,.35);
            float lane=q.z+sx*curve;
            float lamps=clamp(floor((lane-18.466)/7.55455+.5),0.,6.);
            float dz=lane-18.466-lamps*7.55455;
            float dist=abs(sx)-2.66;
            float level=q.y-.6-13.*pow(f,1.25);
            float radius=dist*dist+.72*dz*dz;
            float ground=exp(-.185*radius);
            float height=level-3.24;
            float halo=exp(-.7*(radius+height*height));
            float shop=exp(-.56*(dist-.40)*(dist-.40)-.57*(level-1.5)*(level-1.5));
            light+=vec3(1.,.586,.272)*(.46*ground*exp(-.073*height*height)+.76*halo+.36*shop);
          }
          totalEmissiveRadiance+=diffuseColor.rgb*light*(1.-uDaylight);
        }
        `:''}
        ${f==='leaf'?`
        float cover=texture(uGrain,vPoint.xz*.39+vPoint.y*.21).g;
        float detail=texture(uGrain,vPoint.xz*.73+vPoint.y*vec2(.41,-.55)).a;
        float dapple=smoothstep(.23,.75,detail+.6*(cover-.5));
        if(vStyle.z<.15){
          float top=smoothstep(-.9,.74,vSurfN.y);
          diffuseColor.rgb*=mix(vec3(.39,.50,.55),vec3(1.12,.97,.86),top);
          vec3 axis=vSurfN*vSurfN;
          vec3 st=vPoint*.54;
          float leaves=dot(axis,vec3(texture(uLeafTone,st.zy).r,texture(uLeafTone,st.xz).r,texture(uLeafTone,st.xy).r));
          float cuts=smoothstep(.23,.79,leaves);
          float edge=abs(dot(normalize(vViewPosition),normalize(vNormal)));
          float close=1.-smoothstep(15.,69.,length(vViewPosition));
          if(edge<.49*close && cuts*.41+.12*dapple+edge<.372*close)discard;
          diffuseColor.rgb*=.34+.62*cover+.255*dapple+.48*cuts;
          diffuseColor.rgb=mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.22,1.07,.73),.61*cuts);
        }else{
          // Open only the silhouette of the blossom core, beneath the
          // instanced sprays. The cutout pattern follows the branch in wind.
          float tips=texture(uLeafTone,vPoint.xz*.42+vPoint.y*vec2(-.23,.34)).r;
          float petals=smoothstep(.28,.78,tips+.27*(dapple-.5));
          float facing=abs(dot(normalize(vViewPosition),normalize(vNormal)));
          float nearTree=1.-smoothstep(9.,32.,length(vViewPosition));
          if(facing+.31*petals+.08*dapple<.225*nearTree)discard;
          diffuseColor.rgb*=.68+.50*cover+.13*dapple;
          diffuseColor.rgb*=mix(vec3(.94,.83,.92),vec3(1.14,1.23,1.12),petals);
        }
        totalEmissiveRadiance+=diffuseColor.rgb*(.025+uDaylight*mix(.13,.24,step(.15,vStyle.z)));
        `:''}
        ${f==='boat'?'totalEmissiveRadiance+=diffuseColor.rgb*.036*uDaylight;':''}
        ${f==='wake'?'diffuseColor.a=.53;':''}
        ${glass?`
          float facing=abs(dot(normalize(vViewPosition),normalize(vNormal)));
          float fresnel=pow(1.-facing,3.);
          diffuseColor.a=clamp(vStyle.z+fresnel*.55,.06,.86);
          vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normalize(vNormal)), viewMatrix);
          float sky=.5+.5*smoothstep(-.2,.21,reflected.y);
          float relief=texture(uGrain,reflected.xz*.32+reflected.y*vec2(.11,.9)).g;
          totalEmissiveRadiance+=mix(vec3(.06,.17,.25),vec3(.43,.64,.85),sky)*(.44+.55*smoothstep(.54,.75,relief))*uDaylight;
          if(vPoint.z>3.93 && vPoint.z<4.13 && vPoint.x>-.98 && vPoint.x<3.56){
            totalEmissiveRadiance+=vec3(.38,.175,.059)*(1.-.72*uDaylight);
          }
          if(vPoint.z<0.){
            float cabin=1.-smoothstep(2.72,2.85,vPoint.y);
            // A passenger should see the coast, with just the dim reflection
            // of the cabin light. Outside, the same glass reads as lit windows.
            float passenger=(1.-smoothstep(.66,.85,abs(cameraPosition.z+.9)))*
              smoothstep(1.05,1.4,cameraPosition.y)*(1.-smoothstep(2.77,2.91,cameraPosition.y));
            diffuseColor.a*=1.-passenger*(.35+.36*(1.-uDaylight));
            totalEmissiveRadiance+=(1.-uDaylight)*cabin*vec3(.78,.49,.19)*(1.-.93*passenger);
          }
        `:''}
        ${f==='contact'?`
          vec2 d=vStyle.zw*2.-1.;
          diffuseColor.a=.43*(1.-smoothstep(.18,1.,dot(d,d)));
        `:''}
      `)
      if(f==='solid')shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=finishNormal(-vViewPosition,normal,reliefMM*faceDirection);
      `)
      // Retain the colour of the low sun on the glazing and enamel. The knee
      // starts above diffuse white and affects direct specular energy only.
      if(f==='solid'||glass)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        vec3 sunSpec=reflectedLight.directSpecular;
        float peak=max(max(sunSpec.r,sunSpec.g),sunSpec.b);
        if(peak>1.08){
          float over=peak-1.08;
          reflectedLight.directSpecular*=(1.08+2.05*over/(2.05+over))/peak;
        }
      `)
    }
    instances.set(f,m)
    return m
  }
  return {get,depth,noise,update(seconds:number,daylight:number,opening:number) {
    time.value=seconds;day.value=daylight;spill.value=opening
  },
    dispose(){noise.dispose();tile.dispose();depths.forEach(m=>m.dispose());instances.forEach(m=>m.dispose())}}
}
