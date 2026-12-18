import { profiles,guards,duration,weighted,type Weapon } from './arsenal'
import { combos,type Gameplay } from './balance'
import { power,type Attributes } from './rules'
import type { Equipment } from './combat'

export function describe(id:string,player:Attributes,g:Gameplay,kit:Equipment) {
  if(Object.hasOwn(guards,id)){
    const o=guards[id as keyof typeof guards]
    return [o.name,o.weight+' WT','Guard '+o.physical*100+'% physical / '+o.magical*100+'% magic',
      (id==='shield'?g.shieldArc:o.arc)+'°',Math.min(100,Math.round(g.block*o.move/.7*100))+'% movement',
      o.magic && '+'+o.magic+' magic',o.mana && '+'+o.mana+' MP',o.resist && '+'+o.resist+' resistance','Timed block'].filter(Boolean).join(' · ')
  }
  if(!Object.hasOwn(profiles,id))return ''
  const key=id as Weapon,w=profiles[key]
  const combo=combos[key as keyof typeof combos]
  const scale=w.scaling.map((n,i)=>n?['STR','DEX','AGI','INT'][i]+' ×'+n:'').filter(Boolean).join(' + ')
  const extra=weighted(key,player)+(w.cost && !w.twoHanded && kit.off!=='none'?guards[kit.off].magic:0)
  return [w.name,w.weight+' WT',w.base+' base + '+Number(extra.toFixed(2))+' bonus',scale,
    w.reach && w.reach+' px reach',(combo?combo.steps.length+' hits / ':'')+Math.round(duration(key,g))+' ms',
    '+'+w.criticalChance+'% crit','+'+w.criticalDamage+'% crit damage',power(key,player)+' knockback',
    w.cost && w.cost+' MP',w.speed && w.speed+' px/s'].filter(Boolean).join(' · ')
}
