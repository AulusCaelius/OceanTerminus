import { Vector2 } from 'three'
import type { createExplorer } from '../explore'
import type { joinery } from './kit'
import { cream, green, gold, type Paper } from './paper'

// The harbour trail follows the tested keypress route. Define the surface
// and the verge from the same centreline without placing a road mesh on top.
export const trail=[
  [-27,11],[-26.25,22],[-20.125,25.125],[-21,31.25],[-30.125,31.75],
  [-32.625,35.50],[-34.25,36.25],[-50.25,67.125],[-66,84.5],[-73.10,86],
].map(([x,z])=>new Vector2(x,z))

export function onTrail(x:number,z:number) {
  if(x> -18||x< -75||z<10||z>88)return false
  for(let i=1;i<trail.length;i++){
    const a=trail[i-1],b=trail[i],u=x-a.x,v=z-a.y,dx=b.x-a.x,dz=b.y-a.y
    const t=Math.min(1,Math.max(0,(u*dx+v*dz)/(dx*dx+dz*dz)))
    if((u-dx*t)**2+(v-dz*t)**2<.36)return true
  }
  return false
}

export function trailMarkers(draw:Paper['draw'],trim:ReturnType<typeof joinery>,visitor:ReturnType<typeof createExplorer>){
  // Pack the three arrow variants vertically in the last 380 px of the shop sheet.
  const board=draw(372,378,({rect,text,g,path})=>{
    rect(0,0,400,600,green)
    for(let row=0;row<3;row++){
      g.save();g.translate(0,200*row);g.scale(1,1/3)
      text('灯 台 み ち',152,207,169,cream,229)
      text('LIGHTHOUSE',152,427,101,gold,231)
      g.translate(334,300);g.scale(1,2.97);g.rotate((row-1)*Math.PI/2)
      path(cream,[0,-54,44,-9,32,3,9,-20,9,56,-9,56,-9,-20,-32,3,-44,-9])
      g.restore()
    }
  },.67)
  for(const [i,x,z] of [[0,-27.14,9.72],[1,-27.22,21.15],[3,-19.72,31.43],[4,-30.20,30.46],[6,-35.46,35.80],[7,-51.40,66.53]]){
    const y=visitor.height(x,z)
    const current=trail[i],previous=trail[i-1]||new Vector2(-19.875,9.625),next=trail[i+1]
    const a=Math.atan2(previous.x-current.x,previous.y-current.y),s=Math.sin(a),c=Math.cos(a)
    const turn=((next.x-current.x)*c-(next.y-current.y)*s)/next.distanceTo(current)
    const h=i===7?1.2:1.48
    trim.box([x,y+h*.5-.103,z],.092,h+.38,.092,a,0x694129)
    trim.box([x,y+h+.231,z],.117,.099,.117,a,0x2a4147)
    trim.box([x+s*.076,y+h,z+c*.076],.924,.351,.075,a,0x714631)
    trim.box([x+s*.076,y+h+.18,z+c*.076],.983,.04,.134,a,0x364448)
    const row=Math.abs(turn)<.62?1:turn<0?0:2
    const ink=board(x+s*.12,y+h,z+c*.12,.862,.291,a).getAttribute('uv')
    const top=ink.getY(0),height=top-ink.getY(2)
    for(let j=0;j<ink.count;j++)ink.setY(j,top-(row*height+top-ink.getY(j))/3)
    const dx=.5*Math.abs(c)+.146*Math.abs(s),dz=.5*Math.abs(s)+.146*Math.abs(c)
    visitor.addBox(x-dx,x+dx,z-dz,z+dz)
  }
}
