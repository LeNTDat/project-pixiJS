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

