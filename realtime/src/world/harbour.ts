import { Color, InstancedMesh, Matrix4, Mesh, type Group, type Scene } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { joinery } from './kit'

export async function loadProps(progress?:(event:ProgressEvent)=>void){
  const gltf=await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'assets/harbour.glb',progress)
  return gltf.scene
}

export function harbour(scene:Scene,props:Group) {
  function take(part:string){
    const obj=props.getObjectByName('Harbour_'+part)
    if(!(obj instanceof Mesh)||!obj.geometry.getAttribute('color')) throw Error('缺少港口部件 '+part)
    obj.receiveShadow=obj.castShadow=true
    return obj
  }
  const hull=take('Boat'),van=take('Truck'),gear=take('Gear'),cycle=take('Bicycle')
  const bikes=new InstancedMesh(cycle.geometry,cycle.material,2)
  bikes.name='Plaza • bicycles'
  bikes.castShadow=bikes.receiveShadow=true
  for(const [i,x] of [-7.18,-6.34].entries()){
    bikes.setMatrixAt(i,new Matrix4().makeRotationY(Math.PI/2+.035*i).setPosition(x,.60,10.52))
    bikes.setColorAt(i,new Color(i?0xffc296:0xffffff))
  }
  const metal=joinery()
  metal.rod([-7.80,.65,9.90],[-5.70,.65,9.90],.025,0x708690)
  for(let j=0;j<5;j++){
    const x=-7.72+j*.42
    metal.rod([x,.62,10.11],[x,.945,9.86],.018,0x8996a4)
    metal.rod([x,.945,9.86],[x,.62,9.65],.018,0x8996a4)
  }
  metal.build(scene,'Bicycle rack')
  gear.position.set(40.7,1.43,11.6)
  scene.add(hull,van,gear,bikes)
  return (t:number)=>{hull.position.y=.022*Math.sin(t*1.48)+.005*Math.cos(t*2.16)}
}
