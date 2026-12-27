import attachments from '../assets/characters/locomotion-v2/attachments.json' with {type:'json'}
import fittings from '../assets/characters/locomotion-v2/armor-fittings.json' with {type:'json'}

export type ArmorGait = keyof typeof attachments
export type ArmorPose = (typeof attachments.walk)[number]
export type ArmorSide = 'far' | 'near'
type LimbFit = {thigh?:number[],shin?:number[],split?:number,shinRows?:number,boot?:number[],contour?:number[][]}
const parts:Record<number,Record<ArmorSide,LimbFit>>=fittings

export const armorPose = (gait:ArmorGait,index:number):ArmorPose => attachments[gait][index]
export const armorWave = (gait:ArmorGait,index:number) =>
  Math.round(2*Math.sin(index*Math.PI*2/attachments[gait].length))
export const limbFit = (art:number,side:ArmorSide) => parts[art]?.[side]
export const segmentAngle = (from:number[],to:number[]) => Math.atan2(to[1]-from[1],to[0]-from[0])

export const segmentRows = (from:number[],to:number[],pivot:number,available:number,overlap:number) =>
  Math.min(available,Math.max(pivot+1,pivot+Math.round(Math.hypot(to[0]-from[0],to[1]-from[1]))+overlap))

export function bootFitting(foot:number[],sole:number,contour:number[][]){
  const [x,,angle]=foot
  const sin=Math.sin(angle),cos=Math.cos(angle)
  const bottom=Math.max(...contour.map(([u,v])=>u*sin+v*cos))
  // Align the existing sole to the source foot's bottom pixel, including in flight.
  return {x,y:Math.floor(sole-1-bottom),angle}
}
