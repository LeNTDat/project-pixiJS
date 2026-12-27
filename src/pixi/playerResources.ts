import type {SealEffect} from './seals.ts'
import {derive} from './rules.ts'
import {playerLevel} from './progression.ts'

export const resourceLevelBonus=(level:number)=>2*(playerLevel(level)-1)
export const naturalStaminaRate=(level:number)=>1+(playerLevel(level)-1)*.015
export function derivePlayer(attributes:Parameters<typeof derive>[0],level:number,bonus?:Parameters<typeof derive>[2]&{seal?:SealEffect}){
 const result=derive(attributes,undefined,bonus)
 const natural=derive(attributes,undefined,bonus&&{...bonus,mods:{...bonus.mods,mpRegen:0,S5:0}}).manaRegenPerSecond
 const setRate=(bonus?.mods?.S5??0)>=4?1.3:1
 return {...result,maxHealth:result.maxHealth+5*(playerLevel(level)-1),maxMana:result.maxMana+resourceLevelBonus(level),
  manaRegenPerSecond:(result.manaRegenPerSecond+natural*(playerLevel(level)-1)*.02*setRate)*(1+(bonus?.seal?.kind==='Recovery'?bonus.seal.manaRegen:0))}
}
