import {profiles} from './arsenal.ts'
import cuts from '../assets/characters/combat/combo.json' with {type:'json'}
import base from '../assets/characters/base/animations.json' with {type:'json'}
const front=Math.max(...cuts.sword_cut.frames.map(p=>p.impact[0]))
export const swordEdge=front-base.origin[0]
import anchors from '../assets/characters/combat/attachments.json' with {type:'json'}
import type { Weapon, Pose } from './combat'

export function attachment(id:Weapon,pose:Pose) {
  if(id==='melee_2h'&&pose.angle!==undefined&&pose.impact)
    return {angle:pose.angle*Math.PI/180,tip:pose.impact}
  const a=anchors[(id==='dual_dagger'?'dagger':id) as keyof typeof anchors]
  const [x,y]=pose.main
  const end=pose.spell??pose.impact??[x+1,y]
  const grip=pose.secondary
  const angle=a && grip?Math.atan2(y-grip[1],x-grip[0]):Math.atan2(end[1]-y,end[0]-x)
  if(!a) return {angle,tip:id==='fist'?[x,y]:end}
  // Match the forward envelope of the sword rig, including the wrist.
  const remaining=swordEdge*profiles.cestus.reach/profiles.melee_1h.reach-(x-base.origin[0])
  // Match shallow diagonals without turning a vertical uppercut into a long ray.
  const length=id==='cestus'?Math.max(a.reach,remaining/Math.max(.94,Math.cos(angle))):a.reach
  return {angle,anchor:a.primary,tip:[x+length*Math.cos(angle),y+length*Math.sin(angle)]}
}
