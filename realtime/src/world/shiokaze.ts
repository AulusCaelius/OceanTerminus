import {finish} from './cabinFinish'
import {BufferAttribute,DoubleSide,Group,MathUtils,Mesh,MeshStandardMaterial,type BufferGeometry,type Vector3} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import {railwayPrint} from './shiokazePrint'
import {joinery} from './kit'
import type {Service} from './rail'
import {doors} from '../explore/walk'
import {buildTrainExteriorCraft} from './trainCraft'
import {buildCabInteriors} from './cabInterior'
import type {CabState} from './trainDrive'

export async function loadTrain(progress:(e:ProgressEvent)=>void){
  const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(import.meta.env.BASE_URL+'assets/shiokaze.glb',progress)
  return gltf.scene
}

// Remove legacy thick static windshield wipers and old hollow circular cab console shell
// from shiokaze.glb meshes while keeping all other cabin/exterior triangles untouched.
function stripLegacyCabClutter(geo:BufferGeometry,meshName:string){
  const pos=geo.getAttribute('position')
  if(!pos)return
  const stripConsole=meshName==='detail__dark'||meshName==='detail__paint'||meshName==='detail__metal'
  const stripWipers=meshName==='body__metal'||meshName==='detail__metal'
  if(!stripConsole&&!stripWipers)return
  const isClutter=(a:number,b:number,c:number)=>{
    const cx=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3
    const cy=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3
    const cz=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3
    const ax=Math.abs(cx), az=Math.abs(cz+1.34)
    if(stripWipers && ax>11.80 && cy>2.02 && cy<2.96 && az<0.94)return true
    if(stripConsole && ax>10.75 && ax<11.74 && cy>1.05 && cy<2.10 && az<0.88)return true
    return false
  }
  const idx=geo.getIndex()
  if(idx){
    const kept:number[]=[]
    for(let i=0;i+2<idx.count;i+=3){
      const a=idx.getX(i), b=idx.getX(i+1), c=idx.getX(i+2)
      if(!isClutter(a,b,c))kept.push(a,b,c)
    }
    if(kept.length!==idx.count){
      geo.setIndex(kept)
      geo.computeBoundingSphere()
    }
    return
  }
  const keepVerts:number[]=[]
  for(let i=0;i+2<pos.count;i+=3){
    if(!isClutter(i,i+1,i+2))keepVerts.push(i,i+1,i+2)
  }
  if(keepVerts.length!==pos.count){
    for(const name of ['position','normal','color','uv']){
      const attr=geo.getAttribute(name)
      if(!attr)continue
      const itemSize=attr.itemSize
      const arr=new Float32Array(keepVerts.length*itemSize)
      for(let i=0;i<keepVerts.length;i++){
        const src=keepVerts[i]
        for(let k=0;k<itemSize;k++)arr[i*itemSize+k]=attr.array[src*itemSize+k]
      }
      geo.setAttribute(name,new BufferAttribute(arr,itemSize,attr.normalized))
    }
    geo.computeBoundingSphere()
  }
}
export function fitShiokaze(root:Group,model:Group){
  const atlas=railwayPrint(root)
  const exterior=buildTrainExteriorCraft(root)
  const cabs=buildCabInteriors(root)
  const steps=joinery()
  for(const x of doors){
    steps.box([x,.823,-.27],1.086,.054,.396,0,0x424d51)
    steps.box([x,.845,-.085],1.084,.02,.032,0,0xffc752)
    for(let i=0;i<9;i++)steps.box([x,.853,-.125-.037*i],1.06,.008,.013,0,0x99a1a2)
  }
  const sill=steps.build(root,'Shioden • threshold')
  const flash={value:0},night={value:0},swing={value:0},phase={value:0}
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
    if(obj.name==='detail__lamp'){obj.visible=false;return}
    if(group==='detail'||group==='straps')trim.push(obj)
    stripLegacyCabClutter(obj.geometry,obj.name)
    const straps=group==='straps'
    const glass=kind==='glass',metal=kind==='metal',chrome=kind==='chrome',alloy=kind==='alloy'
    obj.castShadow=!glass&&!straps&&group!=='detail'
    obj.receiveShadow=!glass
    const key=kind+(straps?'Swing':'')
    let mat=lit.get(key)
    if(!mat){
      mat=new MeshStandardMaterial({vertexColors:true,roughness:glass?.11:chrome?.16:alloy?.38:metal?.3:kind==='cloth'?.94:kind==='wood'?.48:.51,
        metalness:chrome?.9:alloy?.59:metal?.53:0,transparent:glass,opacity:glass?.12:1,depthWrite:!glass,side:DoubleSide})
      mat.name='汐風 / '+key
      mat.forceSinglePass=true
      mat.customProgramCacheKey=()=>key
      mat.onBeforeCompile=s=>{
        Object.assign(s.uniforms,{night,swing,phase,flash})
        s.vertexShader='varying vec3 localP;uniform float swing, phase;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          localP=position;
          ${straps?`float hook=floor((abs(position.x)-2.35)/.4846+.5);
          float tilt=swing*(1.+.12*cos(hook*2.1))+.012*sin(phase*4.)*cos(hook*.93);
          vec2 p=position.xy-vec2(0.,3.004);
          transformed.xy+=vec2(-p.y*sin(tilt),p.y*(cos(tilt)-1.));`:''}
        `)
        s.fragmentShader='varying vec3 localP;uniform float night,flash;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          ${finish(kind)}
        `)
      }
      lit.set(key,mat)
    }
    obj.material=mat
  })
  let velocity=0,angle=0,last=0
  return {
    update(day:number,run:Service,dt:number,eye:Vector3,time:number,reduced:boolean,hour:number,cab?:CabState){
      const open=MathUtils.smoothstep(run.door,.2,1)
      const out=.09*MathUtils.smoothstep(run.door,0,.20)
      atlas.update(hour,run.speed,1.14*open,out)
      if(cab){exterior.update(time,day,cab);cabs.update(time,day,cab)}
      sill.position.z=.31*MathUtils.smoothstep(run.door,0,.62)
      for(const p of leaves)p.position.set((p.name.startsWith('doorPlus')?1:-1)*1.14*open,0,out)
      for(const w of wheels)w.rotation.z=run.s/.32
      const close=Math.hypot(eye.x-run.x,eye.z-run.z,eye.y-2)<48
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
      flash.value=run.t>18.8&&run.t<23.1?(reduced?1.8:1.9+1.6*Math.sin(run.t*8)):0
      night.value=1-day
      atlas.material.emissiveIntensity=.12+.49*(1-day)
    },
    dispose(){atlas.dispose();atlas.map.dispose();exterior.dispose();cabs.dispose()}
  }
}
