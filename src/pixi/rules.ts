import {absorb} from './stamina.ts'
import {elements,multiplier,profile,type Channel,type ElementId,type Profile,type Channels} from './elements.ts'
import {effectiveAttributes,type Modifiers} from './equipmentData.ts'
import { guards,profiles,weighted,type Weapon } from './arsenal.ts'
import { knockback } from './balance.ts'

export const attributes = { CON: 10, STR: 10, AGI: 10, DEX: 10, INT: 10 }
export type Attributes = typeof attributes
export const coefficients = {
  health: 50, hpPerCon: 5, defense: 2, melee: 1.5, capacity: 20, weight: 2,
  movement: .02, agilityBaseline: 10, minSpeed: .5, maxSpeed: 1.5,
  dodge: 200, dodgePerAgi: 4, minDodge: 120, maxDodge: 320,
  accuracy: 75, ranged: 1.2, magic: 1.5, mana: 20, manaPerInt: 3,
}
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export function derive({ CON, STR, AGI, DEX, INT }: Attributes, c = coefficients, bonus:{criticalChance:number,criticalDamage:number,mods?:Modifiers,guard?:typeof guards[keyof typeof guards],weapon?:Weapon,resistances?:Partial<Record<ElementId,number>>} = {criticalChance:0,criticalDamage:0}) {
  const m=bonus.mods??{}
  ;({CON,STR,AGI,DEX,INT}=effectiveAttributes({CON,STR,AGI,DEX,INT},m))
  const w=bonus.weapon
  const extra=w?weighted(w,{CON,STR,AGI,DEX,INT}):0
  return {
    criticalChance:Math.min(65,5+DEX*.4+AGI*.1+bonus.criticalChance),
    criticalDamage:Math.min(300,150+bonus.criticalDamage),
    knockbackResistance:CON*knockback.resistance+(m.resistPush??0)+(bonus.guard?.resist??0),
    maxHealth: Math.round(((m.health??0)+c.health + CON * c.hpPerCon)*(m.S1>=8?1.25:1)*(m.S3>=4?1.2:1)*(m.S6>=2?1.15:1)),
    physicalDefense: ((m.armor??0)+CON * c.defense)*(m.S3>=2?1.15:1), hpRegenPerSecond:(.2+CON*.05+(m.hpRegen??0))*(m.S6>=2?1.25:1), manaRegenPerSecond:(.5+INT*.15+(m.mpRegen??0))*(m.S5>=4?1.3:1), ...profile(),
    meleeDamageBonus: (m.physical??0)+(m.melee??0)+(w && profiles[w].reach ? extra : STR * c.melee), carryWeight: c.capacity + STR * c.weight,
    movementMultiplier: clamp(1 +(m.move??0)/100 + (AGI - c.agilityBaseline) * c.movement, c.minSpeed, c.maxSpeed),
    dodgeInvulnerabilityMs: clamp(c.dodge + AGI * c.dodgePerAgi, c.minDodge, c.maxDodge),
    rangedAccuracy: Math.min(100, c.accuracy + DEX+(m.accuracy??0)), rangedDamageBonus: (m.physical??0)+(m.ranged??0)+(w && profiles[w].speed && !profiles[w].cost ? extra : DEX * c.ranged),
    magicalDamageBonus: (m.magic??0)+(w && profiles[w].cost ? extra : INT * c.magic)+(bonus.guard?.magic??0), maxMana: Math.round(((m.mana??0)+(bonus.guard?.mana??0)+c.mana + INT * c.manaPerInt)*(m.S2>=4?1.25:1)),
  }
}
export function withProfile(stats:Stats,p:Profile,gear:Partial<Record<ElementId,number>>={},mods:Modifiers={}){
  const extra={...p.extra}
  for(const k of elements)if(mods[k])extra[k]=(extra[k]??0)+mods[k]
  const res={...p.res}
  for(const key of elements)res[key]+=gear[key]??0
  return {...stats,...p,res,extra}
}
export type Stats = ReturnType<typeof derive>
export const melee = { slash: 10, swing: 12, smash: 14, heavy: 22, heavy_smash: 28 }
export const shots = {
  bow:{...profiles.bow,image:'arrow',radius:2},
  crossbow:{...profiles.crossbow,image:'bolt',radius:2},
  staff:{...profiles.staff,image:'staff',radius:5},
  staff_1h:{...profiles.staff_1h,image:'staff',radius:5},
  wand:{...profiles.wand,image:'wand',radius:4},
  shuriken:{...profiles.shuriken,image:'shuriken',radius:4},
} as const
export type Shot = keyof typeof shots
export type Damage = Channel
export type GuardItem = keyof typeof guards | 'none'
export type Owner = 'player' | 'dummy'
export type Point = { x: number, y: number }
export type Box = Point & { w: number, h: number }
export type Blade = { hand: Point, tip: Point, radius: number, spearhead?:boolean }
export function polearmBlade(hand:Point,tip:Point):Blade{
  return {hand,tip,radius:2,spearhead:true}
}
export type ActionKey=keyof typeof knockback.base | Weapon
export function power(key:ActionKey, a:Attributes) {
  if (key in profiles) {
    const w=profiles[key as Weapon]
    return w.push+(w.cost?a.INT:w.speed?a.DEX:a.STR)*knockback.perAttribute
  }
  return knockback.base[key as keyof typeof knockback.base]+a.STR*knockback.perAttribute
}
export function equippedPower(kit:import('./combat').Equipment,a:Attributes) {
  if(!kit.enabled)return 0
  return power(kit.main,a)
}
export function offense(stats:Stats,a:Attributes,key:ActionKey) {
  return {criticalChance:stats.criticalChance,criticalDamage:stats.criticalDamage,power:power(key,a)}
}
export type Attack = {
  effectRevision?:number
  staminaDamage?:number
  hitShare?:number
  explosive?:boolean,secondary?:string,originX?:number,final?:boolean,penetration?:number,returning?:boolean,buildup?:number
  criticalChance?:number, criticalDamage?:number, power?:number
  id: number, owner: Owner, type: Damage, channels?:Channels, raw: number, accuracy?: number, hit: Set<Owner>
}
export const reductions = guards
export function dodging(time: number, stats: Stats) {
  return time >= 80 && time < Math.min(499, 80 + stats.dodgeInvulnerabilityMs)
}
export function resolve(attack: Attack, target: Owner, stats: Stats, dodge: boolean,
  guard: GuardItem, front: boolean, rng = Math.random, timed = false,stamina=Infinity,ratio=.5,guardScale=1,heavyGuard=false) {
  if (attack.owner === target || attack.hit.has(target)) return
  attack.hit.add(target)
  if (dodge) return { result: 'DODGE', damage: 0 }
  if (attack.accuracy !== undefined && rng() * 100 >= attack.accuracy) return { result: 'MISS', damage: 0 }
  if (guard === 'spellbook'||guard==='orb') front = true
  if (timed && front && guard !== 'none') return { result: 'BLOCK', damage: 0 }
  const basis=front&&guard!=='none'?(heavyGuard?{physical:.5,elemental:.2}:reductions[guard]):undefined
  const shield=basis&&{physical:Math.min(.95,basis.physical*guardScale),elemental:Math.min(.95,basis.elemental*guardScale)}
  const critical=!!attack.criticalChance && rng()*100<attack.criticalChance
  const factor=critical?(attack.criticalDamage??150)/100:1
  const channels:Channels={}
  let total=0,incoming=0
  for(const key of ['physical',...elements] as const){
    const raw=((attack.channels?.[key]??0)+(attack.type===key?attack.raw:0))*factor
    if(raw<=0)continue
    const defended=key==='physical'
      ?raw*100/(100+stats.physicalDefense)
      :raw*multiplier(key,stats.affinity)*(1-clamp(stats.res[key],-50,80)/100)
    incoming+=defended
    const value=defended*(1-(key==='physical'?shield?.physical??0:shield?.elemental??0))
    channels[key]=value
    total+=value
  }
  const block=absorb(incoming,total,stamina,ratio)
  if(block.damage>total){
    const recovery=(block.damage-total)/(incoming-total)
    for(const k of ['physical',...elements] as const){
      const r=k==='physical'?shield?.physical:shield?.elemental
      if(r&&channels[k])channels[k]*=1+recovery*r/(1-r)
    }
  }
  const push=(attack.power??0)*100/(100+stats.knockbackResistance)*(shield?knockback.guardMultiplier:1)
  return {critical,push,channels,spent:block.spent,result:shield?'GUARD':'HIT',damage:Math.round(block.damage)}
}

// Intersect the whole segment with an expanded hurtbox, including parallel edges.
export function contactFraction(a: Point, b: Point, box: Box, radius: number) {
  let lo = 0, hi = 1
  for (const key of ['x', 'y'] as const) {
    const delta = b[key] - a[key]
    const min = box[key] - radius - a[key]
    const max = box[key] + (key === 'x' ? box.w : box.h) + radius - a[key]
    if (!delta) {
      if (min > 0 || max < 0) return false
    } else {
      lo = Math.max(lo, Math.min(min / delta, max / delta))
      hi = Math.min(hi, Math.max(min / delta, max / delta))
      if (lo > hi) return false
    }
  }
  return lo
}

export function swept(a: Point, b: Point, box: Box, radius: number) {
  return contactFraction(a,b,box,radius) !== false
}

export function sweptBlade(from: Blade, to: Blade, box: Box) {
  const center = { x: box.x + box.w / 2, y: box.y + box.h / 2 }
  function triangle(a: Point, b: Point, c: Point) {
    const side = (p: Point, q: Point) => (q.x - p.x) * (center.y - p.y) - (q.y - p.y) * (center.x - p.x)
    const signs = [side(a,b), side(b,c), side(c,a)]
    return signs.every(x => x > 0) || signs.every(x => x < 0) ||
      swept(a,b,box,to.radius) || swept(b,c,box,to.radius) || swept(c,a,box,to.radius)
  }
  if(triangle(from.hand,from.tip,to.tip)||triangle(from.hand,to.tip,to.hand))return true
  if(!to.spearhead)return false
  // Only the last 16 px of the 52 px polearm can graze low targets.
  // Sweep the lower edge of that section without extending the forward tip.
  const lower=(blade:Blade,back:number)=>({
    x:blade.tip.x+(blade.hand.x-blade.tip.x)*back/52,
    y:blade.tip.y+(blade.hand.y-blade.tip.y)*back/52+16,
  })
  const a=lower(from,16),b=lower(from,0),c=lower(to,0),d=lower(to,16)
  return triangle(a,b,c)||triangle(a,c,d)||triangle(from.tip,b,c)||triangle(from.tip,c,to.tip)
}

