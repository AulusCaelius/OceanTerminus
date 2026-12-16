// Dev-only control rendering. No runtime material substitutions or postprocessing.
import { Scene, WebGLRenderer, PerspectiveCamera, HemisphereLight, DirectionalLight, Mesh, PlaneGeometry, MeshBasicMaterial, Color, PCFShadowMap } from 'three'
import { views,frame } from './cameras'
import { loadWorld } from './assets'
const camera = new PerspectiveCamera(54, innerWidth/innerHeight,.06,1550)
const renderer = new WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(innerWidth,innerHeight)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=PCFShadowMap
document.body.append(renderer.domElement)
const scene=new Scene()
scene.background = new Color(0x8ec9f6)
scene.add(new HemisphereLight(0xd6eaff,0xeabda0,1.34))
const light=new DirectionalLight(0xfff2d9,2.52)
light.position.set(34,28.5,-23)
light.castShadow=true
light.shadow.mapSize.set(2048,2048)
Object.assign(light.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.1,far:130})
light.shadow.normalBias=.015
light.shadow.bias=-.00023
scene.add(light)
const floor=new Mesh(new PlaneGeometry(1900,1900), new MeshBasicMaterial({color:0x3ebed2}))
floor.rotation.x=-Math.PI/2
scene.add(floor)
const world=await loadWorld(()=>{})
world.traverse(o=>{if(o instanceof Mesh){o.castShadow=!o.material.transparent;o.receiveShadow=true}})
scene.add(world)
const shoot=(id:string)=>{
  const view=views.find(v=>v.id===id) || views[0]
  frame(camera,view)
  renderer.render(scene,camera)
  return { view, fov:camera.fov, render:renderer.info.render, memory:renderer.info.memory, elapsed:5, hour:15, seed:54201 }
}
Object.assign(window,{ocean:{shoot,ready:true,views}})
shoot('platform')
