import {
  BufferAttribute, CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace,
  type BufferGeometry, type Object3D,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const font='"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif'
export type Paper=ReturnType<typeof paper>
export type Ink=ReturnType<typeof ink>
export type Label=ReturnType<Paper['draw']>

export function ink(g:CanvasRenderingContext2D) {
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{
    g.fillStyle=color;g.fillRect(x,y,w,h)
  }
  const text=(s:string,x:number,y:number,size:number,color:string,max=Infinity,bold=600,family=font)=>{
    g.fillStyle=color;g.font=`${bold} ${size}px ${family}`
    g.textAlign='center';g.textBaseline='middle'
    g.fillText(s,x,y,Number.isFinite(max)?max:4096)
  }
  const path=(color:string,points:number[],stroke=0)=>{
    g.beginPath();g.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
    if(stroke>0){g.lineWidth=stroke;g.strokeStyle=color;g.stroke()}
    else {g.closePath();g.fillStyle=color;g.fill()}
  }
  const circle=(x:number,y:number,r:number,color:string)=>{
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=color;g.fill()
  }
  return {g,rect,text,path,circle}
}

// Print small signs into an atlas once. Leave padding for mip levels, then batch all the surfaces.
export function paper(size=2048) {
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=size
  const ctx=sheet.getContext('2d')!
  const items:BufferGeometry[]=[]
  let px=0,py=0,line=0
  function draw(w:number,h:number,paint:(pen:Ink)=>void,glow=1) {
    if(px+w>size){py+=line;px=0;line=0}
    if(py+h>size)throw Error('图集空间不足')
    const sx=px,sy=py
    px+=w
    line=Math.max(h,line)
    ctx.save();ctx.beginPath();ctx.rect(sx,sy,w,h);ctx.clip()
    ctx.translate(sx,sy);ctx.scale(w/400,h/600)
    paint(ink(ctx));ctx.restore()
    return function place(x:number,y:number,z:number,width:number,height:number,yaw=Math.PI,pitch=0,cols=1,rows=1) {
      const plane=new PlaneGeometry(width,height,cols,rows)
      plane.rotateX(pitch)
      plane.rotateY(yaw)
      plane.translate(x,y,z)
      const uv=plane.getAttribute('uv')
      for(let i=0;i<uv.count;i++) {
        uv.setXY(i,(sx+3+uv.getX(i)*(w-6))/size,1-(sy+3+(1-uv.getY(i))*(h-6))/size)
      }
      plane.userData.glow=glow
      items.push(plane)
      return plane
    }
  }
  function install(parent:Object3D,name:string) {
    const map=new CanvasTexture(sheet)
    map.name=name+' • print atlas'
    map.anisotropy=8; map.colorSpace=SRGBColorSpace
    const material=new MeshStandardMaterial({map,roughness:.78,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.08,alphaTest:.38})
    if(items.some(o=>o.userData.glow!==1)){
      for(const o of items){
        const value=Math.round(255*o.userData.glow)
        o.setAttribute('inkGain',new BufferAttribute(new Uint8Array(o.getAttribute('position').count).fill(value),1,true))
      }
      material.onBeforeCompile=s=>{
        s.vertexShader='attribute float inkGain;varying float vInk;\n'+s.vertexShader
          .replace('#include <project_vertex>','vInk=inkGain;\n#include <project_vertex>')
        s.fragmentShader='varying float vInk;\n'+s.fragmentShader
          .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vInk;')
      }
    }
    const mesh=new Mesh(mergeGeometries(items),material)
    items.forEach(plane=>plane.dispose())
    items.length=0
    mesh.receiveShadow=true
    mesh.name=name;parent.add(mesh)
    return {map,mesh,material}
  }
  return {draw,install}
}
export const navy='#163e4b', red='#c84633', gold='#e5b252',cream='#fff5d9', green='#006453'
export const seaside=(art:Ink,headline:string,english:string,warm=false)=>{
  const {rect,circle,path,text,g}=art
  const sky=g.createLinearGradient(0,0,0,350)
  sky.addColorStop(0,warm?'#e78768':'#3996c7')
  sky.addColorStop(1,warm?'#f9d391':'#c1e7dc')
  g.fillStyle=sky;g.fillRect(0,0,400,600)
  circle(257,255,88,cream)
  path(warm?'#d17059':'#618fac',[0,280,65,233,110,246,174,226,234,264,297,277,365,239,400,259,400,340,0,340])
  path(warm?'#9a4a4e':'#226977',[0,252,47,266,98,272,174,300,272,309,335,289,383,286,400,257,400,340,0,340])
  rect(0,321,400,279,warm?'#507688':'#1b8092')
  for(let i=0;i<13;i++) rect(248+22*Math.sin(i*65)-i*3,325+i*11,61-i*3,4-i*.17,'#f7dc94')
  path(cream,[94,355,160,273,160,352])
  path('#f06744',[166,278,198,352,166,349])
  path(navy,[82,361,209,356,194,373,111,376])
  path(navy,[0,415,122,442,284,469,400,446,400,600,0,600])
  for(let i=0;i<3;i++) {
    const x=70+45*i,y=185-14*i
    path(navy,[x-16,y-5,x,y+2,x+13,y-7],3)
  }
  text(headline,200,88,59,cream,340)
  text(english,200,518,36,cream,348,700,'Georgia')
  text('海 岸 電 鉄   /   S E A S I D E   L I N E',200,564,14,gold,335)
}
