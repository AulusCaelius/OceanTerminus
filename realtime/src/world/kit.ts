import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Matrix3, Matrix4,
  Mesh, MeshStandardMaterial, Quaternion, Vector3, type Material, type Object3D,
} from 'three'
import type { Point } from '../cameras'

/** Bake small architectural trim in one pass. Local x along wall, local z towards the observer (Blender Y). */
export function origin(x:number,y:number,z:number,yaw=0) {
  const s=Math.sin(yaw),c=Math.cos(yaw)
  return (u:number,v:number,d:number):Point=>[x+c*u-s*d,y+v,z-s*u-c*d]
}

export function joinery() {
  const p:number[]=[],n:number[]=[],rgb:number[]=[],indices:number[]=[]
  const cube=new BoxGeometry(),tube=new CylinderGeometry(1,1,1,8)
  const axis=new Vector3(0,1,0), v=new Vector3(),mid=new Vector3(), dir=new Vector3(), rot=new Quaternion()
  const mat=new Matrix4(), normals=new Matrix3(), paint=new Color()
  function stamp(shape:BufferGeometry,transform:Matrix4,hex:number) {
    const base=p.length/3
    const pos=shape.getAttribute('position'),normal=shape.getAttribute('normal'),index=shape.index!
    normals.getNormalMatrix(transform);paint.setHex(hex)
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(transform)
      p.push(v.x,v.y,v.z)
      v.fromBufferAttribute(normal,i).applyNormalMatrix(normals)
      n.push(v.x*32767,v.y*32767,v.z*32767)
      rgb.push(paint.r*65535,paint.g*65535,paint.b*65535)
    }
    for(let i=0;i<index.count;i++)indices.push(index.getX(i)+base)
  }
  function box(at:Point,w:number,h:number,d:number,yaw:number,hex:number) {
    mat.makeRotationY(yaw).scale(v.set(w,h,d)).setPosition(...at)
    stamp(cube,mat,hex)
  }
  function rod(a:Point,b:Point,r:number,hex:number) {
    mid.fromArray(a);dir.fromArray(b).sub(mid)
    const length=dir.length()
    if(length<.001)return
    mid.addScaledVector(dir,.5)
    rot.setFromUnitVectors(axis,dir.normalize())
    stamp(tube,mat.compose(mid,rot,v.set(r,length,r)),hex)
  }
  function build(scene:Object3D,name:string,material:Material=new MeshStandardMaterial({vertexColors:true,roughness:.78})) {
    cube.dispose();tube.dispose()
    const geo=new BufferGeometry()
    geo.setAttribute('position',new BufferAttribute(new Float32Array(p),3))
    geo.setAttribute('normal',new BufferAttribute(new Int16Array(n),3,true))
    geo.setAttribute('color',new BufferAttribute(new Uint16Array(rgb),3,true))
    geo.setIndex(indices);geo.computeBoundingSphere()
    const obj=new Mesh(geo,material)
    obj.castShadow=obj.receiveShadow=true
    obj.name=name;scene.add(obj)
    return obj
  }
  return {box,rod,stamp,build}
}
