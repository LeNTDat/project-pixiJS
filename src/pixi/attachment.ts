import anchors from '../assets/characters/combat/attachments.json' with {type:'json'}
import type { Weapon, Pose } from './combat'

export function attachment(id:Weapon,pose:Pose) {
  const a=anchors[id as keyof typeof anchors]
  const [x,y]=pose.main
  const end=pose.spell??pose.impact??[x+1,y]
  const grip=pose.secondary
  const angle=a && grip?Math.atan2(y-grip[1],x-grip[0]):Math.atan2(end[1]-y,end[0]-x)
  if(!a) return {angle,tip:id==='fist'?[x,y]:end}
  const length=a.reach
  return {angle,anchor:a.primary,tip:[x+length*Math.cos(angle),y+length*Math.sin(angle)]}
}
