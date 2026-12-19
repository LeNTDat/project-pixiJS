import { knifeBalance, ballistics,gameplayDefaults, type Gameplay } from './balance.ts'
import type { Attributes } from './rules'

type Scaling = [number,number,number,number]
function weapon(name:string, group:string, base:number, duration:number, reach:number, push:number,
  weight:number, criticalChance:number, criticalDamage:number, scaling:Scaling, twoHanded=false,
  speed=0, cost=0) {
  return {name,group,base,duration,reach,push,weight,criticalChance,criticalDamage,scaling,twoHanded,speed,cost}
}
// Damage, ms, logical reach, push, weight, crit %, crit damage %, STR/DEX/AGI/INT, paired, speed, MP.
const swordReach=42, swordDuration=1100
export const profiles = {
  melee_1h: weapon('Dark steel sword','One-handed',10,swordDuration,swordReach,5,3,3,10,[1,.5,0,0]),
  hammer: weapon('Hammer','One-handed',15,1200,37,15,5,0,25,[1.5,0,0,0]),
  mace: weapon('Mace','One-handed',13,1050,38,11,4.5,2,15,[1.5,0,0,0]),
  axe: weapon('Axe','One-handed',14,1350,40,10,4,4,20,[1.5,0,0,0]),
  melee_2h: weapon('Greatsword','Two-handed',22,1300,74,18,7.5,3,30,[1.5,0,0,0],true),
  great_hammer: weapon('Great Hammer','Two-handed',30,1950,60,32,9,0,50,[1.8,0,0,0],true),
  great_axe: weapon('Great Axe','Two-handed',26,1800,63,24,8,5,35,[1.6,0,0,0],true),
  spear: weapon('Spear','Pole weapons',12,1100,72,6,3.5,5,10,[.6,.9,0,0]),
  polearm: weapon('Polearm','Pole weapons',21,1550,82,16,6.5,3,20,[1,.5,0,0],true),
  dagger: weapon('Dagger','Close combat',6,swordDuration/knifeBalance.speed,swordReach*knifeBalance.reach,2,1,15,40,[0,1.2,0,0]),
  dual_dagger: weapon('Dual Dagger','Close combat',7,knifeBalance.pairedMs,swordReach*knifeBalance.reach,3,2,15,40,[0,1.2,0,0],true),
  fist: weapon('Fist','Close combat',3,850,20,4,0,2,0,[.5,0,.3,0]),
  cestus: weapon('Cestus','Close combat',8,900,swordReach,9,2,8,15,[.8,0,.4,0],true),
  bow: weapon('Bow','Ranged',12,700,0,4,2,5,15,[0,1.2,0,0],true,ballistics.bow.speed),
  crossbow: weapon('Crossbow','Ranged',20,1070,0,10,4,8,25,[0,1.2,0,0],true,ballistics.crossbow.speed),
  wand: weapon('Wand','Magic',10,480,0,3,1,5,10,[0,0,0,1.5],false,320,5),
  staff_1h: weapon('Staff 1H','Magic',15,650,0,6,2.5,3,15,[0,0,0,1.5],false,290,7),
  staff: weapon('Staff 2H','Magic',22,850,0,15,3,0,30,[0,0,0,1.7],true,250,10),
  shuriken: weapon('Shuriken','Throwing',7,350,0,2,.5,10,15,[0,.8,.2,0],false,500),
}
export type Weapon = keyof typeof profiles
export const guards = {
  orb:{name:'Orb',physical:.15,elemental:.4,magic:8,mana:10,resist:0,arc:360,move:.9,weight:.5},
  spellbook:{name:'Spellbook',physical:.35,elemental:.7,magic:3,mana:20,resist:5,arc:360,move:.7,weight:1.5},
  shield:{name:'Shield',physical:.7,elemental:.35,magic:0,mana:0,resist:15,arc:120,move:.7,weight:5},
  big_shield:{name:'Big Shield',physical:.85,elemental:.5,magic:0,mana:0,resist:35,arc:160,move:.4,weight:9},
}
export function weighted(id:Weapon,a:Attributes) {
  const [s,d,g,i]=profiles[id].scaling
  return s*a.STR+d*a.DEX+g*a.AGI+i*a.INT
}
export function family(id:Weapon) {
  if(id==='staff_1h') return 'wand'
  if(id==='shuriken') return 'melee_1h'
  if(id==='bow'||id==='crossbow'||id==='wand'||id==='staff') return id
  return profiles[id].twoHanded && id!=='cestus' && id!=='dual_dagger'?'melee_2h':'melee_1h'
}
export function duration(id:Weapon,g:Gameplay=gameplayDefaults) {
  if(id==='melee_2h')return g.greatSword
  if(id==='bow') return g.bow_draw+g.bow_release
  if(id==='crossbow') return g.crossbow_fire+g.crossbow_reload
  if(id==='shuriken') return profiles[id].duration
  const key=id==='staff'?'staff_cast':family(id)==='wand'?'wand_cast':family(id)==='melee_2h'?'heavy':'oneHanded'
  return profiles[id].duration*g[key]/gameplayDefaults[key]
}
