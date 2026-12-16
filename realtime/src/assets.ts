import { FileLoader, type Group, Mesh, type Material, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

export async function loadWorld(progress:(path:string,loaded:number,total:number,done?:boolean)=>void, visibility?:WeakMap<Mesh,Uint8Array>): Promise<Group> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const base=import.meta.env.BASE_URL+'assets/'
  const read=async (path:string)=>{
    const data=await new FileLoader().setResponseType('arraybuffer').loadAsync(base+path,e=>{
      progress(path,e.loaded,e.total)
    })
    if(!(data instanceof ArrayBuffer)) throw new Error('资产读取异常 '+path)
    progress(path,data.byteLength,data.byteLength,true)
    return data
  }
  const [raw,ao]=await Promise.all([read('ocean.glb'),visibility?read('occlusion.bin'):undefined])
  const [model,digest]=await Promise.all([loader.parseAsync(raw,base),ao&&crypto.subtle?.digest('SHA-256',raw)])
  const {scene}=model
  if(ao && visibility) {
    const len=new DataView(ao).getUint32(0,true)
    const header=JSON.parse(new TextDecoder().decode(new Uint8Array(ao,4,len)))
    const hex=digest&&Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
    if(header.version!==1 || (hex && header.sha256!==hex)) throw Error('模型与烘焙版本不一致，请成对更新资产。')
    for(const node of scene.children) {
      const list=node instanceof Mesh?[node]:node.children
      const ranges=header.meshes[node.name]
      if(!ranges || list.length!==ranges.length) throw Error('烘焙对象不匹配 '+node.name)
      list.forEach((mesh,i)=>{
        const [offset,count]=ranges[i]
        if(!(mesh instanceof Mesh) || mesh.geometry.getAttribute('position').count!==count) throw Error('烘焙顶点不匹配 '+node.name)
        visibility.set(mesh,new Uint8Array(ao,4+len+offset,count))
      })
    }
  }
  for(const name of ['Platform_Deck','Station_Main_Plaster','Train_Car1_Side_Green','Enoshima_Terrain','Sakura_FG_Trunk']){
    if(!scene.getObjectByName(name)) throw new Error('资源不完整，缺少 ' + name)
  }
  scene.updateMatrixWorld(true)
  return scene
}

export function disposeWorld(root:Object3D) {
  const materials = new Set<Material>(), geometries = new Set<Mesh['geometry']>()
  root.traverse(o=>{
    if(!(o instanceof Mesh)) return
    geometries.add(o.geometry)
    if (Array.isArray(o.material)) o.material.forEach(m=>materials.add(m))
    else materials.add(o.material)
    if ('isInstancedMesh' in o && 'dispose' in o && typeof o.dispose==='function') o.dispose()
  })
  materials.forEach(m=>m.dispose())
  geometries.forEach(g=>g.dispose())
}
