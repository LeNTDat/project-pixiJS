import type {Weapon} from './arsenal'
import type {ArmorGait} from './armorLocomotion'
import approved from '../assets/characters/locomotion-v2/animations.json' with {type:'json'}

const frameStarts=Object.fromEntries(Object.entries(approved.clips).map(([name,clip])=>{
  let elapsed=0
  const duration=clip.frames.reduce((sum,frame)=>sum+frame.ms,0)
  return [name,clip.frames.map(frame=>{
    const phase=elapsed/duration
    elapsed+=frame.ms
    return phase
  })]
}))

// Sample the existing carry cycle from the approved stride clock.
export function carryFrame(gait:ArmorGait,index:number,count:number){
  return Math.min(count-1,Math.floor((frameStarts[gait][index]??0)*count))
}

export function carryTranslation(main:Weapon,authored:readonly number[],shoulder:readonly number[]){
  // The dragging poses already place the head relative to the floor. Moving the
  // entire grip vertically with the shoulders would lift or bury the hammer.
  return [shoulder[0]-authored[0],main==='great_hammer'?0:shoulder[1]-authored[1]] as const
}
