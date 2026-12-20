import {
  MathUtils, BufferAttribute, BufferGeometry, Group, Mesh, MeshStandardMaterial, Vector3, type Object3D, type Scene
} from 'three'
import { materials, recipe, type Finish } from './materials'
import { railHeight } from './track'
import { createRail } from './rail'
import { entranceDoors } from './doors'
import { inRoomShellCutout } from './enterableSpec'

type Part = { geo:BufferGeometry, sliding:boolean, cutout:boolean, ao?:Uint8Array, paint:ReturnType<typeof recipe> }
type Batch = { parent:Group, finish:Finish, region:string, parts:Part[] }

function district(name:string) {
  if (name.startsWith('Train_')) return 'train'
  if (name.startsWith('Station_')) return /Station_(Plaza|RearGate)/.test(name)?'plaza':name.includes('Roof')?'roof':'station'
  if (name.startsWith('Sakura_FG')) return 'cherries'
  if (name.startsWith('Sakura_BG')) return 'grove'
  if (name.startsWith('Enoshima_')) {
    if (/Woods|Shrub/.test(name)) return 'woodland'
    if (/Nakamise|Torii|Accent|Shrine/.test(name)) return 'steps'
    if (/Town/.test(name)) return 'town'
    if (/Terrain/.test(name)) return 'terrain'
    return 'harbor'
  }
  if (name.startsWith('Coast_')) return 'distant'
  if (/^Catenary_|^UtilityPole_/.test(name)) return 'wires'
  if (/^Track_/.test(name)) return 'tracks'
  return 'deck'
}

// Mesh colours, finishes and emissive gains become normalized vertex attributes.
// Keep moving pivots independent. The unmodified GLB is still used to derive colliders and waterline.
export function assemble(scene:Scene,source:Group,visibility:WeakMap<Mesh,Uint8Array>,lanterns:Vector3[]) {
  const mat=materials(lanterns), rail=createRail(), staticRoot=new Group(),doors=entranceDoors()
  const groups=new Map<string,Batch>()
  scene.add(rail.root,rail.signal,staticRoot)
  const kinds:Record<string,number>={}
  const detail:Mesh[]=[]

  staticRoot.name='Station and island'
  source.updateMatrixWorld(true)
  source.traverse(obj=>{
    if (!(obj instanceof Mesh) || !(obj.material instanceof MeshStandardMaterial)) return
    let node:Object3D=obj
    while(node.parent && node.parent!==source) node=node.parent
    const name=node.userData.name || node.name
    if (/^(Sea_FoamCollars|Enoshima_ShoreFoam|Enoshima_Town_Noren)$/.test(name)) return
    if (/^(Enoshima_Harbor_(Boats|KeiTruck)|Station_Plaza_Bikes|Station_Main_InteriorGlow)$/.test(name)) return
    if (/^Track_(BufferStop|Terminus_Subgrade)$/.test(name)) return
    if(name==='Enoshima_Breakwater_Harbor' && obj.material.name.endsWith('FishCrateBlue'))return
    // Keep the crown volume, replace the flat solid front florets with cutout sprays at their vertices.
    if (/^Sakura_FG_Blossoms_|^Sakura_BG_FloretCards$|^Enoshima_AccentSakura_Blossoms$/.test(name)) return
    const paint=recipe(obj.material.name,obj.material,name)
    const region=district(name)
    if(region==='train')return
    const parent=staticRoot
    const key=region+'/'+parent.id+'/'+paint.finish
    if(!groups.has(key)) groups.set(key,{parent,finish:paint.finish,region,parts:[]})
    const geo=obj.geometry
    // Original positions are in the scene frame except for converted text.
    if(!obj.matrixWorld.equals(staticRoot.matrix)) geo.applyMatrix4(obj.matrixWorld)
    if(/^Track_(Rail_|Fishplates)/.test(name)){
      const p=geo.getAttribute('position')
      for(let i=0;i<p.count;i++)p.setY(i,railHeight(p.getY(i)))
    }
    if(/^Catenary_(ContactWire|MessengerWire|Droppers|FeederWires)/.test(name))geo.translate(0,0,-.44)
    if(/^Catenary_(Cantilevers|Insulators)/.test(name)){
      const p=geo.getAttribute('position')
      for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-.44*MathUtils.clamp((.3-p.getZ(i))/1.1,0,1))
    }
    const cutout=/^Enoshima_Town_(WallsWhite|WallsCedar|Windows|ShopGlow|TimberDetails)$/.test(name)
    groups.get(key)!.parts.push({geo,paint,cutout,ao:visibility.get(obj),sliding:name==='Station_Main_DoorsWindows'})
    kinds[region]=(kinds[region]||0)+1
  })

  const acc=new Vector3()
  for(const {parent,finish,region,parts} of groups.values()) {
    let count=0,triIndices=0
    for(const {geo} of parts) {
      count+=geo.getAttribute('position').count
      triIndices+=geo.index?.count || geo.getAttribute('position').count
    }
    const result=new BufferGeometry()
    const p=new Float32Array(count*3), n=new Int16Array(count*3), c=new Uint16Array(count*3)
    const style=new Uint8Array(count*4)
    const idx=count>65534 ? new Uint32Array(triIndices) : new Uint16Array(triIndices)
    let off=0,tail=0
    const positions=new BufferAttribute(p,3)
    for (const {geo,paint,cutout,ao,sliding} of parts) {
      const pos=geo.getAttribute('position'),normal=geo.getAttribute('normal'),uv=geo.getAttribute('uv')
      const nidx=geo.index, total=nidx?nidx.count:pos.count
      const triStart=tail
      for(let i=0;i<total;i+=3){
        const ia=nidx?nidx.getX(i):i
        const ib=nidx?nidx.getX(i+1):i+1
        const ic=nidx?nidx.getX(i+2):i+2
        if(cutout){
          const cx=(pos.getX(ia)+pos.getX(ib)+pos.getX(ic))/3
          const cy=(pos.getY(ia)+pos.getY(ib)+pos.getY(ic))/3
          const cz=(pos.getZ(ia)+pos.getZ(ib)+pos.getZ(ic))/3
          if(inRoomShellCutout(cx,cy,cz))continue
        }
        idx[tail++]=off+ia
        idx[tail++]=off+ib
        idx[tail++]=off+ic
      }
      // The short-range bake is static within each moving assembly. Avoid dark wedges on large faces.
      const strength=paint.glow>.2 || finish==='glass' || finish==='contact' ? 0 :
        finish==='leaf'?.17 : paint.style===3||paint.style===6?.09 : paint.style===4?.15 : .284
      const tint=geo.getAttribute('color')
      const r=paint.color.r*65535,g=paint.color.g*65535,b=paint.color.b*65535
      for (let i=0;i<pos.count;i++) {
        const j=(off+i)*3, k=(off+i)*4
        p[j]=pos.getX(i);p[j+1]=pos.getY(i);p[j+2]=pos.getZ(i)
        n[j]=normal.getX(i)*32767;n[j+1]=normal.getY(i)*32767;n[j+2]=normal.getZ(i)*32767
        const shade=ao ? 1-strength*(1-ao[i]/255) : 1
        c[j]=r*shade;c[j+1]=g*shade;c[j+2]=b*shade
        if(tint&&region==='harbor'){
          c[j]*=tint.getX(i);c[j+1]*=tint.getY(i);c[j+2]*=tint.getZ(i)
        }
        style[k]=Math.round(255*paint.rough)
        style[k+1]=Math.round(255*paint.metal)
        style[k+2]=Math.round(paint.style*(finish==='glass'?255:finish==='solid'?21:25.5))
        style[k+3]=Math.round(paint.glow*127.5)
        if (finish==='contact' && uv) { style[k+2]=uv.getX(i)*255;style[k+3]=uv.getY(i)*255 }
      }
      if(sliding)doors.register(positions,idx,triStart,tail)
      if(finish==='cloth') {
        // Every rectangular curtain is 68 cm tall. A panel's upper edge stays tied to its rod.
        for(let i=triStart;i<tail;i+=3) {
          const a=idx[i],b=idx[i+1],c=idx[i+2]
          const top=Math.max(p[a*3+1],p[b*3+1],p[c*3+1])
          for(const v of [a,b,c]) if(top-p[v*3+1]>.34) style[4*v+3]=255
        }
      }
      off+=pos.count
    }
    result.setAttribute('position',positions)
    result.setAttribute('normal',new BufferAttribute(n,3,true))
    result.setAttribute('color',new BufferAttribute(c,3,true))
    result.setAttribute('custom',new BufferAttribute(style,4,true))
    result.setIndex(new BufferAttribute(tail<idx.length?idx.subarray(0,tail):idx,1))
    if(parent.name.startsWith('Axle ')) {
      result.computeBoundingBox()
      result.boundingBox!.getCenter(acc)
      parent.position.set(acc.x,.67,-.9)
      result.translate(-acc.x,-.67,.9)
    }
    result.computeBoundingSphere()
    if(finish==='leaf'||finish==='cloth') result.boundingSphere!.radius+=.14
    const mesh=new Mesh(result,mat.get(finish))
    mesh.name=region+' / '+finish
    mesh.castShadow=!mesh.material.transparent && !['terrain','distant'].includes(region)
    mesh.receiveShadow=finish!=='contact'
    mesh.customDepthMaterial=mat.depth(finish)
    if(finish==='glass') mesh.renderOrder=3
    if(region==='cherries'&&finish==='leaf') detail.push(mesh)
    parent.add(mesh)
  }
  return {staticRoot,mat,rail,kinds,detail,doors:doors.bind()}
}
