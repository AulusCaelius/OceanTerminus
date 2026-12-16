import {DoubleSide,Group,MathUtils,Mesh,MeshStandardMaterial,type Vector3} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import {railwayPrint} from './shiokazePrint'
import {joinery} from './kit'
import type {Service} from './rail'
import {doors} from '../explore/walk'

export async function loadTrain(progress:(e:ProgressEvent)=>void){
  const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(import.meta.env.BASE_URL+'assets/shiokaze.glb',progress)
  return gltf.scene
}
export function fitShiokaze(root:Group,model:Group){
  const atlas=railwayPrint(root)
  const steps=joinery()
  for(const x of doors){
    steps.box([x,.823,-.27],1.086,.054,.396,0,0x424d51)
    steps.box([x,.845,-.085],1.084,.02,.032,0,0xffc752)
    for(let i=0;i<9;i++)steps.box([x,.853,-.125-.037*i],1.06,.008,.013,0,0x99a1a2)
  }
  const sill=steps.build(root,'Shioden • threshold')
  const night={value:0},swing={value:0},phase={value:0}
  const wheels:Mesh[]=[],leaves:Mesh[]=[],trim:Mesh[]=[]
  const lit=new Map<string,MeshStandardMaterial>()
  root.add(model)
  model.traverse(obj=>{
    if(!(obj instanceof Mesh))return
    const [group,kind]=obj.name.split('__')
    if(group.startsWith('wheel')){
      const x=[-10.392,-8.808,-.792,.792,8.808,10.392][Number(group.slice(-1))]
      obj.position.set(x,.62,-1.34)
      obj.geometry.translate(-x,-.62,1.34)
      wheels.push(obj)
    }
    if(group.startsWith('door'))leaves.push(obj)
    if(group==='detail'||group==='straps')trim.push(obj)
    const straps=group==='straps'
    const glass=kind==='glass',metal=kind==='metal'
    obj.castShadow=!glass&&!straps&&group!=='detail'
    obj.receiveShadow=!glass
    const key=kind+(straps?'Swing':'')
    let mat=lit.get(key)
    if(!mat){
      mat=new MeshStandardMaterial({vertexColors:true,roughness:glass?.11:metal?.3:kind==='cloth'?.94:kind==='wood'?.48:.51,
        metalness:metal?.53:0,transparent:glass,opacity:glass?.12:1,depthWrite:!glass,side:DoubleSide})
      mat.name='汐風 / '+key
      mat.forceSinglePass=true
      mat.customProgramCacheKey=()=>key
      mat.onBeforeCompile=s=>{
        Object.assign(s.uniforms,{night,swing,phase})
        s.vertexShader='varying vec3 localP;uniform float swing, phase;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          localP=position;
          ${straps?`float tilt=swing+.014*sin(phase*4.+floor(position.x*2.)*.63);
          vec2 p=position.xy-vec2(0.,3.004);
          transformed.xy+=vec2(-p.y*sin(tilt),p.y*(cos(tilt)-1.));`:''}
        `)
        s.fragmentShader='varying vec3 localP;uniform float night;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          float cabin=smoothstep(.92,1.1,localP.y)*(1.-smoothstep(1.15,1.27,abs(localP.z+1.34)))*(1.-smoothstep(3.28,3.4,localP.y));
          ${kind==='wood'?`float line=localP.z*530.+sin(localP.x*2.5+localP.z*24.)*3.;
          diffuseColor.rgb*=.98+.045*sin(line)+.018*cos(line*1.39)+.029*sin(line*.27);`:''}
          ${kind==='cloth'?`diffuseColor.rgb*=.94+.06*sin(localP.x*860.)*sin((localP.z+localP.y)*857.);
          totalEmissiveRadiance+=vec3(.052,.12,.072)*rim*rim;`:''}
          ${glass?`diffuseColor.a=.07+.26*pow(rim,3.)+.046*night;
          totalEmissiveRadiance+=vec3(.24,.38,.48)*rim;`:''}
          ${metal?`totalEmissiveRadiance+=diffuseColor.rgb*(.085+.27*rim);`:''}
          ${kind==='lamp'?`totalEmissiveRadiance+=diffuseColor.rgb*(.55+1.75*night);`:''}
          ${kind==='red'?`totalEmissiveRadiance+=diffuseColor.rgb*(.25+.59*night);`:''}
          totalEmissiveRadiance+=diffuseColor.rgb*(.035+cabin*(.075+.50*night))*vec3(1.,.895,.73);
        `)
      }
      lit.set(key,mat)
    }
    obj.material=mat
  })
  let velocity=0,angle=0,last=0
  return {
    update(day:number,run:Service,dt:number,eye:Vector3,time:number,reduced:boolean){
      const open=MathUtils.smoothstep(run.door,.2,1)
      sill.position.z=.31*MathUtils.smoothstep(run.door,0,.62)
      for(const p of leaves)p.position.set((p.name.startsWith('doorPlus')?1:-1)*1.14*open,0,.09*MathUtils.smoothstep(run.door,0,.20))
      for(const w of wheels)w.rotation.z=-run.x/.32
      const close=Math.hypot(eye.x-run.x,eye.z+1.34,eye.y-2)<42
      for(const p of trim)p.visible=close
      if(dt>0){
        const accel=MathUtils.clamp((run.speed-last)/dt,-2,2)
        const n=Math.ceil(dt*80),h=dt/n
        for(let i=0;i<n;i++){
          velocity+=(-4.15*accel-43*angle-4.1*velocity)*h
          angle+=velocity*h
        }
      }
      last=run.speed
      swing.value=reduced?0:angle
      phase.value=reduced?0:time
      night.value=1-day
      atlas.material.emissiveIntensity=.12+.49*(1-day)
    },
    dispose(){atlas.map.dispose()}
  }
}
