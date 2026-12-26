import {broken,scaleBase,type ItemInstance} from './equipmentData'
import { profiles,guards,duration,weighted,type Weapon } from './arsenal'
import { combos,type Gameplay } from './balance'
import { power,type Attributes } from './rules'
import type { Equipment } from './combat'

export function attacksPerSecond(key:Weapon,g:Gameplay){
  const combo=combos[key as keyof typeof combos]
  return combo?combo.steps.reduce((sum,step)=>sum+step.contacts,0)*1000/
    (combo.steps.reduce((sum,step)=>sum+step.ms,0)*duration(key,g)/duration(key)+combo.recovery):1000/duration(key,g)
}
export function describe(id:string,player:Attributes,g:Gameplay,kit:Equipment,item?:ItemInstance) {
  if(Object.hasOwn(guards,id)){
    const o=guards[id as keyof typeof guards]
    return [o.name,o.weight+' WT','Guard '+Math.min(95,scaleBase(item,o.physical*100))+'% physical / '+Math.min(95,scaleBase(item,o.elemental*100))+'% elemental',
      (id==='shield'?g.shieldArc:o.arc)+'°',Math.min(100,Math.round(g.block*o.move/.7*100))+'% movement',
      o.magic && '+'+o.magic+' magic',o.mana && '+'+o.mana+' MP',o.resist && '+'+o.resist+' knockback resistance','Timed block'].filter(Boolean).join(' · ')
  }
  if(!Object.hasOwn(profiles,id))return ''
  const key=id as Weapon,w=profiles[key]
  const scale=w.scaling.map((n,i)=>n?['STR','DEX','AGI','INT'][i]+' ×'+n:'').filter(Boolean).join(' + ')
  const extra=weighted(key,player)+(w.cost && !w.twoHanded && kit.off!=='none'?guards[kit.off].magic:0)
  return [w.name,item&&broken(item)&&'Broken',w.weight+' WT',+scaleBase(item,w.base).toFixed(2)+' base + '+Number(extra.toFixed(2))+' bonus',scale,
    w.reach && 'Range '+w.reach,attacksPerSecond(key,g).toFixed(2)+' attacks/s',
    '+'+w.criticalChance+'% Critical Rate','+'+w.criticalDamage+'% Critical Damage',power(key,player)+' knockback',
    w.cost && w.cost+' MP',w.speed && 'Projectile Speed '+w.speed].filter(Boolean).join(' · ')
}
