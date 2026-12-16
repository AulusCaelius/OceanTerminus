// Cut at fixed rail times. The interactive film stays at the user's selected hour.
export const runningTime=77
export const light=[15,15,15,15,15,16.5,17.05,17.45,17.50,17.70,17.83,18.20,20.50]

export async function mix(page,frames,fps,src) {
  return page.evaluate(async({frames,fps,src})=>{
    const {buildSoundscape}=await import(src)
    const rate=48000
    const ctx=new OfflineAudioContext(2,rate*frames.length/fps,rate)
    let now=0
    const synth=buildSoundscape(ctx,()=>now)
    synth.volume(true)
    for(const [i,[x,y,z,qx,qy,qz,qw,tx,v,door]] of frames.entries()) {
      now=i/fps
      synth.update(1/fps,{position:{x,y,z},quaternion:{x:qx,y:qy,z:qz,w:qw}},tx,v,door)
      if(i===frames.length-Math.ceil(.25*fps))synth.volume(false)
    }
    const rendered=await ctx.startRendering()
    const left=rendered.getChannelData(0),right=rendered.getChannelData(1)
    const n=rendered.length
    let peak=0,energy=0,separation=0
    for(let i=0;i<n;i++) {
      peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
      energy+=left[i]**2+right[i]**2
      separation+=(left[i]-right[i])**2
    }
    const gain=Math.min(4,.73/peak)
    const pcm=new Uint8Array(n*4),out=new DataView(pcm.buffer)
    for(let i=0;i<n;i++){
      out.setInt16(i*4,Math.round(gain*32767*left[i]),true)
      out.setInt16(i*4+2,Math.round(gain*32767*right[i]),true)
    }
    let bytes=''
    for(let i=0;i<pcm.length;i+=12288) bytes+=btoa(String.fromCharCode(...pcm.subarray(i,i+12288)))
    synth.dispose()
    return {bytes,info:{gain,originalPeak:peak,rms:Math.sqrt(energy/(2*n)),stereoDifference:Math.sqrt(separation/n),rate,samples:n}}
  },{frames,fps,src})
}
