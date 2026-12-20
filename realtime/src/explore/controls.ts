import { Euler, Vector3, type Object3D, type PerspectiveCamera } from 'three'
import { buildGround } from './ground.ts'
import { aisleZ, createWalk, eyeHeight, seatTarget, trainFloor, type TrainPose } from './walk.ts'

const keys = new Set(['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])
const clampPitch = (pitch: number) => Math.min(1.526,Math.max(-1.526,pitch))

export function createExplorer(camera:PerspectiveCamera,canvas:HTMLCanvasElement,world:Object3D) {
  const ground=buildGround(world)
  const walk=createWalk(ground,camera.position)
  const pressed=new Set<string>()
  const velocity=new Vector3(), wish=new Vector3()
  const rotation=new Euler(0,0,0,'YXZ')
  let active=false, flying=false, yaw=0, pitch=0
  let signal: AbortController | undefined
  let look=-1, joystick=-1, lastX=0, lastY=0, ox=0, oy=0, moveX=0, moveZ=0
  let seated=false,crouched=false,trainOrigin=0,trainPoseRef:TrainPose={x:0,z:aisleZ,yaw:0}
  function seat(){
    if(!active||flying||!walk.boarded)return false
    const p=camera.position
    const cos=Math.cos(trainPoseRef.yaw),sin=Math.sin(trainPoseRef.yaw)
    if(seated){
      resetInput()
      const ox=p.x-trainPoseRef.x,oz=p.z-trainPoseRef.z
      const lx=ox*cos-oz*sin
      p.x=trainPoseRef.x+lx*cos
      p.z=trainPoseRef.z-lx*sin
      seated=false
      return true
    }
    const ox=p.x-trainPoseRef.x,oz=p.z-trainPoseRef.z
    const lx=ox*cos-oz*sin
    const lz=aisleZ+ox*sin+oz*cos
    const target=seatTarget(lx,lz,yaw-trainPoseRef.yaw)
    if(!target)return false
    resetInput()
    const relZ=target.z-aisleZ
    p.set(
      trainPoseRef.x+target.x*cos+relZ*sin,
      trainFloor+eyeHeight,
      trainPoseRef.z-target.x*sin+relZ*cos,
    )
    yaw=target.yaw+trainPoseRef.yaw
    pitch=-.06
    seated=true
    crouched=false
    return true
  }
  let dragged=0
  let originalTouchAction=''

  function release(id:number) {
    if (look===id) look=-1
    if (joystick===id) { joystick=-1; moveX=moveZ=0 }
    if (id>=0 && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
  }

  function resetInput() {
    pressed.clear()
    velocity.set(0,0,0)
    release(look)
    release(joystick)
  }

  function turn(dx:number,dy:number,sensitivity:number) {
    yaw-=dx*sensitivity
    pitch=clampPitch(pitch-dy*sensitivity)
  }

  function down(event:PointerEvent) {
    if (document.pointerLockElement===canvas || event.button!==0) return
    const bounds=canvas.getBoundingClientRect()
    if (bounds.width===0 || bounds.height===0) return
    if (event.pointerType==='touch' && event.clientX<bounds.left+.46*bounds.width && joystick===-1) {
      joystick=event.pointerId
      ox=event.clientX
      oy=event.clientY
    } else if (look===-1) {
      dragged=0
      look=event.pointerId
      lastX=event.clientX
      lastY=event.clientY
    } else return
    canvas.setPointerCapture(event.pointerId)
  }

  function drag(event:PointerEvent) {
    if (event.pointerId===look && document.pointerLockElement!==canvas) {
      dragged+=Math.hypot(event.clientX-lastX,event.clientY-lastY)
      turn(event.clientX-lastX,event.clientY-lastY,event.pointerType==='touch' ? .005 : .003)
      lastX=event.clientX
      lastY=event.clientY
    }
    if (event.pointerId===joystick) {
      const dx=event.clientX-ox,dz=oy-event.clientY
      const r=Math.hypot(dx,dz)
      const magnitude=Math.max(0, Math.min(1,(r-5)/44))
      moveX=r ? dx/r*magnitude : 0
      moveZ=r ? dz/r*magnitude : 0
    }
  }

  function leave() {
    if (!active) return
    seated=crouched=false
    active=false
    signal?.abort()
    signal=undefined
    resetInput()
    canvas.style.touchAction=originalTouchAction
    if (document.pointerLockElement===canvas) document.exitPointerLock()
  }

  function lock(){
    if (!canvas.requestPointerLock || document.pointerLockElement===canvas) return
    try {
      canvas.requestPointerLock()?.then(()=>{
        if (!active && document.pointerLockElement===canvas) document.exitPointerLock()
      }).catch(()=>{})
    } catch { /* drag fallback */ }
  }

  function enter(fly:boolean,grab=true) {
    if (active && flying===fly) return
    if (active) resetInput()
    seated=crouched=false
    flying=fly
    rotation.setFromQuaternion(camera.quaternion,'YXZ')
    pitch=clampPitch(rotation.x)
    yaw=rotation.y
    if (!fly) walk.place()
    if (active) return
    active=true
    originalTouchAction=canvas.style.touchAction
    canvas.style.touchAction='none'
    signal=new AbortController()
    const options={signal:signal.signal}
    window.addEventListener('keydown',e=>{
      if (!keys.has(e.code) || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.target instanceof HTMLElement && e.target.closest('input,select,textarea,dialog,[contenteditable=true]')) return
      e.preventDefault()
      pressed.add(e.code)
    },options)
    window.addEventListener('keyup',e=>pressed.delete(e.code),options)
    window.addEventListener('blur',resetInput,options)
    document.addEventListener('visibilitychange',resetInput,options)
    document.addEventListener('pointerlockchange',()=>{
      if(document.pointerLockElement!==canvas)resetInput()
    },options)
    document.addEventListener('mousemove',e=>{
      if (document.pointerLockElement===canvas) turn(e.movementX,e.movementY,.002)
    },options)
    canvas.addEventListener('pointerdown',down,options)
    canvas.addEventListener('pointermove',drag,options)
    for (const type of ['pointerup','pointercancel','lostpointercapture'] as const) {
      canvas.addEventListener(type,e=>release(e.pointerId),options)
    }
    // Some browsers disallow pointer lock inside embeds. Drag remains functional.
    canvas.addEventListener('click',event=>{
      if(event.pointerType==='mouse' && dragged<5) lock()
    },options)
    if (grab && matchMedia('(pointer:fine)').matches) lock()
  }

  function teleport(x:number,y:number,z:number,tx:number,ty:number,tz:number) {
    resetInput()
    seated=crouched=false
    camera.position.set(x,y,z)
    if (active && !flying) walk.place()
    const p=camera.position
    yaw=Math.atan2(p.x-tx,p.z-tz)
    pitch=clampPitch(Math.atan2(ty-p.y,Math.hypot(tx-p.x,tz-p.z)))
    camera.quaternion.setFromEuler(rotation.set(pitch,yaw,0))
  }

  const held=(code:string) => Number(pressed.has(code))
  function update(delta:number,trainX:number,doorOpen:number,trainPose?:TrainPose) {
    if (!active) return 0
    const dt=Math.min(.12,Math.max(0,delta))
    trainOrigin=trainX
    trainPoseRef=trainPose ?? {x:trainX,z:aisleZ,yaw:0}
    yaw+=(held('ArrowLeft')-held('ArrowRight'))*1.5*dt
    pitch=clampPitch(pitch+(held('ArrowUp')-held('ArrowDown'))*1.3*dt)
    if(seated){
      const travel=walk.move(dt,0,0,trainX,doorOpen,trainPose)
      if(trainPose)yaw+=walk.deltaYaw
      camera.quaternion.setFromEuler(rotation.set(pitch,yaw,0))
      return travel
    }
    camera.quaternion.setFromEuler(rotation.set(pitch,yaw,0))
    const side=held('KeyD')-held('KeyA')+moveX
    const forward=held('KeyW')-held('KeyS')+moveZ
    const fast=held('ShiftLeft') || held('ShiftRight')
    const speed=flying ? (fast ? 22 : 7) : crouched ? .8 : walk.boarded ? 1.18 : (fast ? 4.75 : 1.6)
    const flat=forward*(flying ? Math.cos(pitch) : 1)
    const sin=Math.sin(yaw), cos=Math.cos(yaw)
    wish.set(side*cos-flat*sin,flying ? forward*Math.sin(pitch)+held('KeyE')-held('KeyQ') : 0,-side*sin-flat*cos)
    wish.clampLength(0,1).multiplyScalar(speed)
    velocity.lerp(wish,1-Math.exp(-(walk.boarded && !flying ? 22 : 14)*dt))
    if (velocity.lengthSq()<1e-6) velocity.set(0,0,0)
    if (flying) {
      const p=camera.position.addScaledVector(velocity,dt)
      p.y=Math.max(.24, Math.min(150,p.y))
      return 0
    } else {
      const travel=walk.move(dt,velocity.x*dt,velocity.z*dt,trainX,doorOpen,trainPose)
      if(trainPose){
        yaw+=walk.deltaYaw
        camera.quaternion.setFromEuler(rotation.set(pitch,yaw,0))
      }
      return travel
    }
  }

  return {
    enter,leave,teleport,update,dispose:leave,seat,
    startRide(x:number,trainPose?:TrainPose) {
      const pose=trainPose ?? {x,z:aisleZ,yaw:0}
      walk.startRide(x,trainPose)
      trainOrigin=x
      trainPoseRef=pose
      yaw=Math.PI+pose.yaw
      seat()
      yaw=-1.13+pose.yaw // Look diagonally down the carriage with the sea on the left.
    },
    crouch(){if(!seated)crouched=!crouched},
    get seated(){return seated},get crouched(){return crouched},
    addBox:ground.addBox,addStep:ground.addStep,height:ground.height,stand:ground.stand,
    setHall: (open:number)=>ground.setHall(open,active && !flying ? camera.position : undefined),
    setRoomDoors: ground.setRoomDoors,
    get walking() { return active && !flying },
    get boarded() { return active && !flying && walk.boarded },
  }
}
