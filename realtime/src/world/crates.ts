import {
  Color, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, SphereGeometry, Vector3, type Scene,
} from 'three'
import { joinery, origin } from './kit'

// Preserve the 51 measured 62 × 42 × 28 cm collision volumes on both piers.
// One injection-moulded stackable fish tub supplies every visible instance.
export function fishBoxes(scene:Scene,model:Group){
  const plastic=joinery(),details=joinery()
  const body=0x2674bc,blue=0x4092d8,marine=0x165597,edge=0x60a4dc
  const box=plastic.box
  box([0,.014,0],.583,.026,.383,0,marine)
  for(const sign of [-1,1]){
    box([0,.138,.183*sign],.588,.249,.014,0,body)
    box([0,.243,.194*sign],.617,.014,.029,0,marine)
    box([0,.267,.195*sign],.62,.026,.03,0,edge)
    box([0,.037,.193*sign],.603,.023,.016,0,marine)
    for(let i=-3;i<=3;i++)box([.094*i,.136,.195*sign],.012,.222,.018,0,blue)
    box([.284*sign,.096,0],.018,.172,.381,0,body)
    for(const side of [-1,1]){
      box([.289*sign,.206,.136*side],.025,.052,.115,0,body)
      box([.29*sign,.133,.173*side],.026,.23,.025,0,blue)
    }
    box([.296*sign,.233,0],.026,.019,.393,0,blue)
    box([.296*sign,.267,0],.028,.026,.383,0,edge)
    box([.295*sign,.174,0],.025,.013,.373,0,marine)
    box([.294*sign,.051,0],.02,.014,.381,0,blue)
    box([.297*sign,.117,0],.009,.068,.159,0,0xf9f5dc)
    box([.303*sign,.117,0],.005,.016,.108,0,marine)
  }
  const seed=plastic.build(new Group(),'Pier fish tub',new MeshStandardMaterial({vertexColors:true,roughness:.51}))
  const mesh=new InstancedMesh(seed.geometry,seed.material,51)
  mesh.name='Catch of the day • fish boxes'
  mesh.receiveShadow=mesh.castShadow=true
  let count=0
  const shades=[0xffffff,0xbde8ef,0xc9ddff,0x9ab1d4]
  const matrix=new Matrix4(),oval=new SphereGeometry(1,10,6),scale=new Vector3()
  const vol=model.getObjectByName('Enoshima_Breakwater_Harbor')
  const corners=new Set<string>()
  const key=(x:number,y:number,z:number)=>[x,y,z].map(n=>n.toFixed(3)).join('/')
  vol?.traverse(o=>{
    if(!(o instanceof Mesh)||!o.material.name.endsWith('FishCrateBlue'))return
    const p=o.geometry.getAttribute('position')
    for(let i=0;i<p.count;i++)corners.add(key(p.getX(i),p.getY(i),p.getZ(i)))
  })
  // Same five stacks as mod_environment.py, expressed in Three's frame.
  let matches=0
  for(const [x,z,cols,rows,height,angle] of [[26.6,6.2,3,2,3,8],[32.8,5.8,2,2,2,-12],[25.2,10.8,3,2,3,4],[39.4,10.8,3,2,2,-6],[-20.5,10.6,2,2,2,10]]) {
    const yaw=angle*Math.PI/180
    const base=origin(x,.6,z,yaw)
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const layers=height-((i+j)%2)
      for(let k=0;k<layers;k++){
        const point=base((i-.5*(cols-1))*.67,.28*k,(j-.5*(rows-1))*.47)
        const local=origin(...point,yaw)
        for(const s of [-1,1])for(const t of [-1,1])for(const h of [0,.28]){
          if(corners.has(key(...local(s*.31,h,t*.21))))matches++
        }
        mesh.setMatrixAt(count,matrix.makeRotationY(yaw).setPosition(...point))
        mesh.setColorAt(count,new Color(shades[(i+2*j+k)%4]))
        if(k===layers-1&&(count%3===0||x===39.4)){
          details.box(local(0,.247,0),.54,.023,.341,yaw,0xb2d7de)
          const form=(x:number,y:number,z:number,w:number,h:number,d:number,rot:number,c:number)=>{
            details.stamp(oval,matrix.makeRotationY(yaw+rot).scale(scale.set(w,h,d)).setPosition(...local(x,y,z)),c)
          }
          for(let n=0;n<3;n++){
            const d=(n-1)*.109,sign=n===1?-1:1
            const size=.93+.076*Math.sin(n+count),offset=sign*.041
            form(-offset,.273,d,.16*size,.039,.049,.018,0xb2ccd5)
            form(-offset,.29,d,.156*size,.032,.041,.018,0x36648a)
            form(-offset,.314,d-.007,.103*size,.011,.017,-.041,0x417897)
            form(-offset-sign*.116*size,.305,d,.014,.009,.014,0,0xf3ce79)
            form(-offset-sign*.116*size,.313,d,.009,.006,.009,0,0x172d43)
            const tail=.165*sign*size-offset
            form(tail,.274,d,.069,.016,.017,0,0x508399)
            for(const k of [-1,1])form(tail+.056*sign,.274,d+k*.021,.052,.012,.015,k*.62*sign,0x3d7493)
          }
          for(let piece=0;piece<14;piece++){
            const q=piece+count*3.84
            details.box(local(.245*Math.cos(q),.258,.148*Math.sin(4.4*q)),.038,.027,.043,yaw+q,piece%2?0xd9eff2:0xeef8ff)
          }
        }
        count++
      }
    }
  }
  oval.dispose()
  if(count!==mesh.count||matches!==8*count)throw Error('港口鱼箱定位不匹配 '+matches+'/'+8*count)
  scene.add(mesh)
  details.build(scene,'Aji • morning catch on ice')
  return count
}
