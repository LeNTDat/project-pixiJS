export function frameTimes(source:readonly number[]){
  const times=source.map(ms=>Number.isFinite(ms)&&ms>0?ms:100)
  return times.length?times:[100]
}

// Keep a signed remainder. Adding a tiny negative phase to the full period can
// round to the period itself, where no half-open frame interval exists.
export function strideFrame(phase:number,advanceMs:number,times:readonly number[]){
  const total=times.reduce((sum,ms)=>sum+ms,0)
  const next=phase+advanceMs/total
  const position=Number.isFinite(next)?next%1:0
  if(position<0){
    let edge=0
    for(let index=times.length-1;index>=0;index--){
      edge-=times[index]/total
      if(position>=edge)return {phase:position,index}
    }
    return {phase:position,index:0}
  }
  let edge=0
  for(let index=0;index<times.length-1;index++){
    edge+=times[index]/total
    if(position<edge)return {phase:position,index}
  }
  return {phase:position,index:Math.max(0,times.length-1)}
}

type Gait = 'walk' | 'run'
type Contact = {ms:number, support:string|null, contact:boolean, pushOff:boolean, airborne:boolean}
type GaitSource = {frames:readonly Contact[], measuredStridePx:number, referenceSpeed:number}

function gaitClip(source:GaitSource){
  const times=source.frames.map(frame=>frame.ms)
  const duration=times.reduce((sum,ms)=>sum+ms,0)
  let elapsed=0
  const contacts=source.frames.flatMap(frame=>{
    const time=elapsed
    elapsed+=frame.ms
    return frame.contact?[time/duration]:[]
  })
  // Blend toward the measured stride while preserving the authored rhythm.
  // At reference speed, allow up to 10% faster than the source.
  const stride=Math.max(source.measuredStridePx,source.referenceSpeed*duration/1100)
  return {times,duration,contacts,stride}
}

export function createLocomotionPlayback(sources:Record<Gait,GaitSource>){
  const clips={walk:gaitClip(sources.walk),run:gaitClip(sources.run)}
  let gait:Gait|undefined
  let phase=0
  return {
    reset(){ gait=undefined;phase=0 },
    step(next:Gait, signedDistance:number, elapsedMs:number){
      const clip=clips[next]
      if(gait&&gait!==next){
        const previous=clips[gait].contacts
        const position=phase<0?1+phase:phase
        const foot=position<previous[1]?0:1
        const progress=(position-previous[foot])/((previous[foot+1]??1)-previous[foot])
        phase=clip.contacts[foot]+progress*((clip.contacts[foot+1]??1)-clip.contacts[foot])
      }
      gait=next
      // Keep the same authored frame weights and cap high-speed modifiers.
      const advance=signedDistance/clip.stride*clip.duration
      const limit=Math.max(0,elapsedMs)*1.2
      const result=strideFrame(phase,Math.max(-limit,Math.min(limit,advance)),clip.times)
      phase=result.phase
      return result
    },
  }
}

