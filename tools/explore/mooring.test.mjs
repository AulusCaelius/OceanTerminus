import {test} from 'node:test'
import assert from 'node:assert/strict'
import {load,loadAsset} from './load.mjs'
import {examine} from './eaves.mjs'
import {Box3} from '../../realtime/node_modules/three/build/three.module.js'

// Independently check the shipped boat and its mooring lines at the two
// limits of the actual heave. An x gap also covers every intermediate pose.
async function survey(mounted){
  const {world}=await load(mounted)
  const hull=(await loadAsset('harbour.glb')).getObjectByName('Harbour_Boat')
  world.add(hull)
  const seaWall=o=>o.name.startsWith('Enoshima_Breakwater_Harbor_')
  const pod=o=>o.name==='Enoshima_Tetrapods'
  assert.equal(world.getObjectByName('Enoshima_Breakwater_Harbor').children.length,8)
  const v=world.getObjectByName('Enoshima_Tetrapods').geometry.attributes.position
  assert.equal(v.count,6256)
  const dock=examine(world,seaWall,pod).total
  const boat=[-.027,0,.027].map(y=>{
    hull.position.y=y
    return examine(world,o=>o===hull,pod).total
  })
  const x=new Box3().setFromObject(hull).max.x
  const minX=[],minY=[],maxY=[]
  for(let i=0;i<v.count;i+=68){
    const keys=Array.from({length:68},(_,j)=>i+j)
    const mx=Math.min(...keys.map(j=>v.getX(j)))
    if(mx>0)minX.push(mx)
    minY.push(Math.min(...keys.map(j=>v.getY(j))))
    maxY.push(Math.max(...keys.map(j=>v.getY(j))))
  }
  const clearance=Math.min(...minX)-x
  return {dock,boat,clearance,aboveSea:minY.filter(y=>y>0).length,highBase:Math.max(...minY),lowTop:Math.min(...maxY),east:minX.length}
}

test('Both quays and four moorings are clear of all 92 complete tetrapods',async()=>{
  const raw=await survey(false)
  const current=await survey(true)
  console.log({raw,current})
  assert.ok(raw.dock>0&&raw.boat.every(n=>n>0),'control no longer hits known intersections')
  assert.equal(current.dock,0)
  assert.deepEqual(current.boat,[0,0,0])
  assert.equal(current.east,48)
  assert.ok(current.clearance>0.4)
  assert.ok(current.highBase<=-.119)
  assert.ok(current.lowTop>.6)
})

