import { Mesh, MeshStandardMaterial, type Group, type Scene, type Texture } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { timetable, blossomExpress } from './print'
import { cream, gold, green, paper, seaside } from './paper'

export async function loadHall(progress?:(event:ProgressEvent)=>void) {
  return (await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'assets/hall.glb',progress)).scene
}

function signs(room:Group) {
  const {draw,install}=paper(1536)
  draw(384,576,blossomExpress)(-.841,2.18,5.24,.606,.818,Math.PI/2)
  draw(384,576,p=>seaside(p,'潮風にのって','A seaside journey'))(-.841,2.18,6.08,.606,.818,Math.PI/2)
  for(let i=0;i<2;i++)draw(384,576,p=>timetable(p,!!i))(-.841,2.18,7.589-.558*i,.558,.818,Math.PI/2)
  function sign(jp:string,en:string) {
    return draw(704,128,({rect,text,path})=>{
      rect(0,0,400,600,green)
      text(jp,115,297,236,cream,196)
      path(gold,[225,121,225,479],1.3)
      text(en,310,310,162,cream,144)
    })
  }
  sign('きっぷうりば','TICKETS')(2.205,2.655,6.30,1.062,.196,-Math.PI/2)
  sign('出 口 ・ 商 店 街','WAY OUT')(1.3,2.82,8.365,.97,.152)
  sign('の り ば','PLATFORM')(1.3,2.82,4.235,.97,.152,0)
  const prints=install(room,'Waiting room • seasonal artwork and boards')
  prints.material.emissiveIntensity=.51
  return prints
}

// Local illumination of the cedar panels and washi. Three enamel pendants
// provide pools of warm indirect light, without adding lights to the island.
function lightRoom(material:MeshStandardMaterial,grain:Texture,gain:number){
  material.roughness=.69
  material.customProgramCacheKey=()=> 'cedar-01'
  material.onBeforeCompile=shader=>{
    shader.uniforms.uHall={value:gain}
    shader.uniforms.uTimber={value:grain}
    shader.vertexShader='varying vec3 vHall;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vHall=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`)
    shader.fragmentShader='varying vec3 vHall; uniform float uHall; uniform sampler2D uTimber;\n'+shader.fragmentShader
      .replace('#include <emissivemap_fragment>',`
        vec3 local=vHall-vec3(1.3,2.751,6.3);
        float pendant=clamp(floor(local.z/1.72+.5),-1.,1.);
        local.z-=pendant*1.72;
        local.x+=abs(pendant)*.76;
        float light=1.16/(1.+1.5*dot(local,local));
        vec3 desk=vHall-vec3(2.45,2.02,5.94);
        light+=.68/(1.+7.*dot(desk,desk));
        vec2 uv=vec2(vHall.x+vHall.y*.43,vHall.z+vHall.y*.56);
        float wood=texture(uTimber,uv*vec2(1.8,.64)).b;
        float occlusion=1.;
        if(vHall.y<.825) {
          vec2 xz=vHall.xz;
          vec2 d=abs(xz-vec2(-.56,6.225));
          float bench=length(max(d-vec2(.18,1.18),vec2(0.)));
          vec2 feet=vec2(abs(d.x-.1875),abs(mod(vHall.z-5.01+.405,.81)-.405));
          float cases=length(max(abs(xz-vec2(-.48,7.974))-vec2(.23,.38),vec2(0.)));
          float pot=distance(xz,vec2(.007,7.944));
          occlusion-=.36*(1.-smoothstep(.0,.39,bench));
          occlusion-=.43*(1.-smoothstep(.027,.144,length(feet)))*(1.-smoothstep(1.25,1.48,d.y));
          occlusion-=.69*(1.-smoothstep(.0,.145,cases));
          occlusion-=.51*(1.-smoothstep(.074,.229,pot));
          occlusion-=.45*(1.-smoothstep(.0,.29,abs(vHall.x-2.29)));
          occlusion=max(.18,occlusion);
        } else if(uHall>.1 && uHall<1.) {
          vec2 corner=min(vHall.xz-vec2(-.96,4.14),vec2(3.56,8.46)-vHall.xz);
          float edge=min(max(corner.x,corner.y),3.-vHall.y);
          occlusion*=.72+.25*smoothstep(.0,.49,edge);
          if(vHall.x<-.9) {
            // Cast of the three frames hung slightly proud of the plaster.
            vec2 offset=abs(vHall.zy-vec2(5.24,2.158));
            offset.x=min(offset.x,abs(vHall.z-6.08));
            offset.x=min(offset.x-.374,abs(vHall.z-7.31)-.625);
            occlusion*=.63+.37*smoothstep(0.,.094,max(offset.x,offset.y-.473));
          }
        }
        diffuseColor.rgb*=(.86+.26*wood)*occlusion;
        float falloff=mix(.57,1.,smoothstep(.81,1.52,vHall.y));
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.746,.504)*((light+.48)*falloff+uHall);
      `)
  }
}

export function waitingRoom(scene:Scene,room:Group,grain:Texture) {
  function take(id:string){
    const obj=room.getObjectByName('Hall_'+id)
    if(!(obj instanceof Mesh)||!(obj.material instanceof MeshStandardMaterial)||!obj.geometry.getAttribute('color'))
      throw Error('候车厅资产缺失 '+id)
    obj.castShadow=false;obj.receiveShadow=true
    lightRoom(obj.material,grain,id==='Lamps'?3.45:id==='Warm'?.65:0)
    return obj
  }
  for(const id of ['Floor','Timber','Furniture','Warm','Lamps'])take(id)
  const hands=[take('Hour'),take('Minute')]
  for(const hand of hands) {
    hand.position.set(2.205,2.2,7.656)
    hand.geometry.translate(-2.205,-2.2,-7.656)
  }
  scene.add(room)
  const prints=signs(room)
  return {
    update(hour:number) {
      const minutes=Math.round(hour*60)
      hands[0].rotation.x=minutes*Math.PI/360
      hands[1].rotation.x=minutes*Math.PI/30
    },
    dispose(){prints.map.dispose()}
  }
}
