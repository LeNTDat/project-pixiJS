import data from '../assets/enemies/skills.json' with {type:'json'}
import {EnemySkillController,type SkillContext} from './enemySkillCore.ts'

export type SkillClip = {
 ms:number[]
 sheets:{file:string,first:number,count:number}[]
 width:number
 height:number
 anchor:number[]
 poses:{projectileOrigin?:number[]|null,effectOrigin?:number[]|null,off?:number[]|null}[]
}
export type HumanoidSkill = Omit<(typeof data)[number],'clips'>&{clips:Partial<Record<string,SkillClip>>}
export const humanoidSkills:readonly HumanoidSkill[]=data
export const liveSkills=humanoidSkills.filter(skill=>Object.keys(skill.clips).length)
export function skillController(classId:string,weapon:string,species:string,off?:string,cooldowns?:Map<string,number>){
 const requiredOff:Record<string,string[]>={
  'warrior.shield_bash':['shield','big_shield'],
  'defender.shield_wall':['shield','big_shield'],
  'mage.arcane_barrier':['spellbook'],
  'mage.elemental_bolt':['orb'],
  'shaman.curse':['spellbook']
 }
 const available=liveSkills.filter(d=>d.classId===classId&&d.weapon===weapon&&d.clips[species]&&(!requiredOff[d.id]||requiredOff[d.id].includes(off??'')))
 return new EnemySkillController(available.map(d=>({
  id:d.id,classes:[d.classId],ranks:[],weapons:[d.weapon],
  target:targetKind(d),animationRef:d.id,damageType:d.id.startsWith('mage.elemental_')?'elemental':'physical',
  mpCost:d.mp,staminaCost:d.stamina,cooldownMs:d.cooldown,castMs:d.duration,
  minRange:d.profile==='P'?26:0,maxRange:d.geometry.rangePx,
  score:(c:SkillContext)=>d.multiplier*10+c.tier*2-d.stamina*.15
 })),cooldowns)
}
export function targetKind(skill:HumanoidSkill):'self'|'enemy'|'ally'{
 if(['shaman.healing','shaman.empower'].includes(skill.id))return 'ally'
 return skill.target.startsWith('Self')||skill.id==='defender.protective_stance'?'self':'enemy'
}
export function skillFrame(clip:SkillClip,elapsed:number){
 let end=0
 const index=clip.ms.findIndex(ms=>(end+=ms)>elapsed)
 return index<0?clip.ms.length-1:index
}

export function skillContact(skill:HumanoidSkill,dx:number,dy:number){
 if(Math.abs(dx)>skill.geometry.rangePx+12)return false
 if(skill.geometry.shape.startsWith('circle'))return Math.hypot(dx,dy)<=skill.geometry.rangePx+12
 if(dx < -12)return false
 if(skill.geometry.shape.startsWith('frontal arc')){
  return Math.hypot(dx,dy)<=skill.geometry.rangePx+12&&Math.abs(dy)<=Math.max(12,dx*Math.sqrt(3))
 }
 return Math.abs(dy)<=16
}

export function skillTravelFacing(skillId:string,facing:number){
 return skillId==='rogue.retreat'||skillId==='archer.quick_escape'?-facing:facing
}
