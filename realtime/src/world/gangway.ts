import type { BufferGeometry } from 'three'

// Only called on the v4 Train_Gangway_Bellows primitives. The old model uses
// closed boxes for the pleats. Keep every exterior rib, roof jumper and hose.
// Replace their 32 end caps with a hollow, lined passage in carriage.ts.
export function openBellows(geo:BufferGeometry) {
  const pos=geo.getAttribute('position'),idx=geo.index
  if(!idx)throw Error('折棚需要索引几何体')
  const keep:number[]=[]
  for(let i=0;i<idx.count;i+=3){
    const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2)
    const ya=pos.getY(a),yb=pos.getY(b),yc=pos.getY(c)
    const za=pos.getZ(a),zb=pos.getZ(b),zc=pos.getZ(c)
    if(Math.max(ya,yb,yc)-Math.min(ya,yb,yc)>1.4 &&
       Math.max(za,zb,zc)-Math.min(za,zb,zc)>.7)continue
    keep.push(a,b,c)
  }
  if(keep.length!==idx.count)geo.setIndex(keep)
  return (idx.count-keep.length)/3
}
