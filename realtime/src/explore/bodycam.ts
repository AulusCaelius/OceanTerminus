import { Euler, Quaternion, Vector3, type PerspectiveCamera } from 'three'

// The walking motor owns the collision eye. Only displace the rendered pose.
// A full gait cycle has two contacts and a slower side-to-side weight shift.
export function createBodycam(camera:PerspectiveCamera) {
  const origin=new Vector3(), orientation=new Quaternion()
  const offset=new Euler(0,0,0,'YXZ'), tilt=new Quaternion()
  let drop=0, phase=0, strength=0, lean=0, previousYaw=0, initialized=false
  const rollAxis=new Vector3(0,0,1)
  let lastSpeed=0,railLean=0,railLift=0,railDistance=0
  const pose={height:0,sway:0,roll:0,contact:0,railX:0,railY:0}
  function reset(){
    drop=phase=strength=lean=0
    initialized=false
    lastSpeed=railLean=railLift=railDistance=0
    pose.railX=pose.railY=0
    pose.height=pose.sway=pose.roll=pose.contact=0
  }
  function apply(dt:number,travel:number,reduced:boolean,crouch:boolean,seated:boolean,trainSpeed=0) {
    origin.copy(camera.position)
    orientation.copy(camera.quaternion)
    offset.setFromQuaternion(orientation,'YXZ')
    const yaw=offset.y
    const delta=yaw-previousYaw
    pose.contact=0
    if(dt>0) {
      const speed=Math.min(4.75,travel/dt)
      const stride=.56+.17*speed
      const old=phase
      phase+=Math.PI*travel/stride
      if(Math.floor(phase/Math.PI)!==Math.floor(old/Math.PI))pose.contact=Math.min(1,speed/2)
      const weight=Math.min(1,speed/1.55)*(1+.19*Math.max(0,speed-1.6))
      strength+=(weight-strength)*(1-Math.exp(-dt*13))
      const rate=initialized?Math.atan2(Math.sin(delta),Math.cos(delta))/dt:0
      lean+=(Math.max(-1,Math.min(1,rate*.43))-lean)*(1-Math.exp(-dt*9))
      // A body lags acceleration along the track, independent of the look
      // direction. Reject discontinuities from camera cuts or timeline jumps.
      const accel=(trainSpeed-lastSpeed)/dt
      const continuous=initialized && Math.abs(accel)<3
      const force=continuous ? Math.max(-1,Math.min(1,-accel/1.6)) : 0
      railLean+=(force-railLean)*(1-Math.exp(-dt*6))
      const v=Math.abs(trainSpeed)
      railDistance=(railDistance+v*dt)%9.25
      // Each wheel pair crosses the joint 1.24 m apart, as in sound.ts.
      const a=railDistance, b=railDistance-1.24
      const impact=Math.exp(-6*a*a)+Math.exp(-6*b*b)
      const lift=Math.min(1,v/10)*(.004*impact+.0018*Math.sin(a*6*Math.PI/9.25))
      railLift+=(lift-railLift)*(1-Math.exp(-dt*25))
      initialized=true
    }
    lastSpeed=trainSpeed
    previousYaw=yaw
    pose.railX=reduced ? 0 : .009*railLean
    pose.railY=reduced ? 0 : railLift
    // Tuck through the low train doorway. Keep the head inside the collision margin.
    const clearance=seated?0:Math.max(0,Math.min(1,(origin.z-.24)/.72))
    const gain=reduced||seated?0:strength*(crouch?.45:1)*(.36+.64*clearance)
    // 44 cm cushion height + 73 cm seated torso to the eyes.
    const target=seated?.39:crouch?.61:0
    drop+=(target-drop)*(reduced||seated?1:1-Math.exp(-dt*15))
    pose.height=.075*clearance-drop-gain*(.024*Math.cos(2*phase)+.004*Math.cos(4*phase-.6))
    pose.sway=.022*gain*Math.cos(phase-.3)
    pose.roll=.009*gain*Math.cos(phase+.3)+(reduced?0:.012*lean)
    camera.position.x+=Math.cos(yaw)*pose.sway+pose.railX
    camera.position.z-=Math.sin(yaw)*pose.sway
    camera.position.y+=pose.height+pose.railY
    offset.set(.005*gain*Math.sin(2*phase-.4),.003*gain*Math.sin(phase),pose.roll)
    camera.quaternion.multiply(tilt.setFromEuler(offset))
    if(pose.railX)camera.quaternion.premultiply(tilt.setFromAxisAngle(rollAxis,-.52*pose.railX))
  }
  function restore(){
    camera.position.copy(origin)
    camera.quaternion.copy(orientation)
    camera.updateMatrixWorld()
  }
  return {apply,restore,reset,pose}
}
