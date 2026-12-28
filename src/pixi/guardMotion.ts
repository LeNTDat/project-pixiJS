import poses from '../assets/guard/poses.json' with {type:'json'}

export type Heavy = Exclude<keyof typeof poses,'polearm'>
type Frame = typeof poses.great_axe[number]
// Ignore the hammer's trailing ground contact during the initial pickup.
export function shieldLevel(frame:Frame){
 if(frame.phase==='Recovery')return 1
 if(frame.back||frame.angle<45||frame.angle>120)return 0
 if(frame.planted)return 1
 // Only the final lowering arc contributes a faint silhouette.
 return Math.min(.72,Math.max(0,(frame.impact[1]-75)/25))
}
function timeline(frames:Frame[]){
 const phase=(name:string)=>{
  const first=frames.findIndex(f=>f.phase===name)
  const ms=frames[first].ms
  const length=frames.filter(f=>f.phase===name).length
  return {first,ms,length,duration:ms*length}
 }
 return {frames,entry:phase('Entry'),ready:phase('Ready'),hit:phase('Impact'),recovery:phase('Recovery')}
}
const tracks={
 great_hammer:timeline(poses.great_hammer),
 great_axe:timeline(poses.great_axe),
 melee_2h:timeline(poses.melee_2h),
}

// Visual time never drives action eligibility. An early hit finishes the lift
// quickly before the recoil. A committed action can interrupt at any frame.
export class GuardMotion {
 private track?:ReturnType<typeof timeline>
 private start=0
 private end=Infinity
 private hit=false
 begin(id:string,now:number){
  this.track=Object.hasOwn(tracks,id)?tracks[id as Heavy]:undefined
  this.start=now
  this.end=Infinity
  this.hit=false
 }
 finish(now:number,hit:boolean){this.end=now;this.hit=hit}
 clear(){this.track=undefined}
 sample(now:number){
  if(!this.track)return
  const {entry,ready,hit,recovery,frames}=this.track
  const elapsed=Math.max(0,now-this.start)
  let after=now-this.end
  const remaining=Math.max(0,entry.duration-(this.end-this.start))
  const settle=Math.min(96,remaining)
  if(after<settle&&elapsed<entry.duration){
   const t=after<0?elapsed:this.end-this.start+after*remaining/settle
   return frames[Math.min(entry.length-1,Math.floor(t/entry.ms))]
  }
  if(after<0)return frames[ready.first+Math.floor((elapsed-entry.duration)/ready.ms)%ready.length]
  after-=settle
  if(this.hit){
   if(after<hit.duration)return frames[hit.first+Math.floor(after/hit.ms)]
   after-=hit.duration
  }
  if(after<recovery.duration)return frames[recovery.first+Math.floor(after/recovery.ms)]
  this.clear()
 }
}
