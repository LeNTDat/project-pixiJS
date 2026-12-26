import {PowerState,type Echo,type PowerHost} from './powers.ts'
import type {Enemy,EnemyManager} from './enemies.ts'
import type {Fighter} from './encounter.ts'
import {Effects} from './status.ts'
import type {Stats} from './rules.ts'
import type {Modifiers} from './equipmentData.ts'
import {elements} from './elements.ts'

export type EffectTarget={fighter:Fighter;stats:Stats;hp:number;effects:Effects}
export const deferredEnemyTraits:Record<string,string>={
 CT07:'Phase 4 pickup',
 LT01:'Enemy melee combos',LT15:'Enemy melee combos',LT12:'Enemy combos and terrain collisions',LT17:'Enemy melee combos',
 LT19:'Enemy melee combos',LT21:'Enemy melee combos',LT23:'Multiple hostile targets',LT25:'Multiple hostile targets',
 LT31:'Multiple hostile targets',
 LT36:'Multiple hostile targets',LT38:'Enemy charge action',LT60:'Enemy melee combos',
}
// Keep the catalogue metadata even when the encounter has no matching event.
export function usableEnemyModifiers(mods:Modifiers){
 return Object.fromEntries(Object.entries(mods).filter(([k])=>!Object.hasOwn(deferredEnemyTraits,k.replace(/\+$/,''))))
}
export function enemyPowers(e:Enemy,m:EnemyManager){
 const neutral=new Effects()
 const stamina:PowerHost['stamina']={
  get value(){return e.stamina},set value(value){e.stamina=value},
  get settings(){return {...m.effectStaminaSettings,stMax:e.stats.maxStamina}},
  get running(){return e.action==='run'},runningCost:1,regenScale:1,
  spend(amount){if(e.stamina<amount)return false;e.spend(amount);return true},
 }
 const host:PowerHost={
  stamina,enemies:m,onReject:()=>{},oneResurrection:e.config.rank==="Boss"||e.config.rank==="Mini Boss",
  get dummyX(){return m.effectTarget?.fighter.x??e.x},
  get target(){return m.effectTarget?.stats??e.stats},
  get stats(){return e.stats},
  get effects(){return {player:e.effects,dummy:m.effectTarget?.effects??neutral}},
  enemyTarget:()=>!!m.effectTarget?.hp&&e.target&&e.alive&&m.outgoing,
  vitals:{
   get health(){return e.hp},set health(value){e.hp=value},
   get mana(){return e.mp},set mana(value){e.mp=value},
   get dummyHealth(){return m.effectTarget?.hp??0},
  },
 }
 const p=new PowerState(host,m.rng)
 p.emit=(echo:Echo)=>{e.recordEquipment(echo.source);m.onEquipmentEcho(e,echo)}
 return p
}

export function enemyModifierStats(e:Enemy,stats:Enemy['stats']){
 const has=(id:string)=>e.config.modifiers?.includes(id)
 const res={...stats.res}
 if(has('EM11'))for(const element of elements)res[element]+=15
 return {...stats,res,
  maxHealth:Math.round(stats.maxHealth*(has('EM08')?1.3:1)),
  maxStamina:Math.round(stats.maxStamina*(has('EM09')?1.2:1)),
  regen:stats.regen*(has('EM09')?1.15:1),
  physicalDefense:stats.physicalDefense*(has('EM07')?1.3:1),
  criticalChance:Math.min(65,stats.criticalChance+(has('EM02')?10:0)),
 }
}
