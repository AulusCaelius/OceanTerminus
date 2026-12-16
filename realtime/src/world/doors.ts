import type { BufferAttribute, Vector3 } from 'three'

// V4 stores both sliding sashes, two fixed sashes and windows under one node.
// Isolate the mobile triangles before the model is released. Preserve the static
// draws and the original wood / glass materials, including their baked lighting.
export function entranceDoors(){
  const moves:((value:number)=>void)[]=[]
  const counts=[0,0]
  let openness=0
  function register(position:BufferAttribute,indices:Uint32Array|Uint16Array,begin:number,end:number){
    const p=position.array
    const inFrame=(i:number)=> p[i]>.839 && p[i]<1.761 &&
      p[i+1]>.814 && p[i+1]<2.676 && p[i+2]>4.015 && p[i+2]<4.058
    const vertices=new Set<number>()
    for(let i=begin;i<end;i+=3){
      const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2]
      if(inFrame(a)&&inFrame(b)&&inFrame(c)){
        counts[Number(p[a]>1.3)]++
        vertices.add(a);vertices.add(b);vertices.add(c)
      }
    }
    if(!vertices.size)return
    const ids=Array.from(vertices),base=ids.map(i=>p[i])
    const first=Math.min(...ids),len=Math.max(...ids)-first+1
    moves.push(value=>{
      for(let i=0;i<ids.length;i++)p[ids[i]]=base[i]+(base[i]<1.3?-.41:.41)*value
      position.addUpdateRange(first,len);position.needsUpdate=true
    })
  }
  function bind() {
    if(counts.some(n=>n!==276))throw Error('站房门扇与工作副本不匹配 '+counts)
    return {
      get open(){return openness},
      update(eye:Vector3,walking:boolean,guard:(amount:number)=>number){
        const dx=(eye.x-1.3)*1.38,dz=eye.z-4.04
        const range=walking?Math.hypot(dx,dz):10
        // Smooth proximity curve. At maximum running speed the aperture is
        // already clear one whole simulation step before reaching the jamb.
        const t=Math.max(0,Math.min(1,(2.26-range)/1.14))
        const next=guard(t*t*(3-2*t))
        if(next===openness)return false
        openness=next
        moves.forEach(move=>move(openness))
        return true
      }
    }
  }
  return {register,bind}
}
