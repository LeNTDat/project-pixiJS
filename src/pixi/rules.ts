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
export function derive({ CON, STR, AGI, DEX, INT }: Attributes, c = coefficients, bonus:{criticalChance:number,criticalDamage:number,guard?:typeof guards[keyof typeof guards],weapon?:Weapon} = {criticalChance:0,criticalDamage:0}) {
  const w=bonus.weapon
  const extra=w?weighted(w,{CON,STR,AGI,DEX,INT}):0
  return {
    criticalChance:Math.min(65,5+DEX*.4+AGI*.1+bonus.criticalChance),
    criticalDamage:Math.min(300,150+bonus.criticalDamage),
    knockbackResistance:CON*knockback.resistance+(bonus.guard?.resist??0),
    maxHealth: c.health + CON * c.hpPerCon,
    physicalDefense: CON * c.defense, magicalDefense: CON * c.defense,
    meleeDamageBonus: w && profiles[w].reach ? extra : STR * c.melee, carryWeight: c.capacity + STR * c.weight,
    movementMultiplier: clamp(1 + (AGI - c.agilityBaseline) * c.movement, c.minSpeed, c.maxSpeed),
    dodgeInvulnerabilityMs: clamp(c.dodge + AGI * c.dodgePerAgi, c.minDodge, c.maxDodge),
    rangedAccuracy: Math.min(100, c.accuracy + DEX), rangedDamageBonus: w && profiles[w].speed && !profiles[w].cost ? extra : DEX * c.ranged,
    magicalDamageBonus: (w && profiles[w].cost ? extra : INT * c.magic)+(bonus.guard?.magic??0), maxMana: (bonus.guard?.mana??0)+c.mana + INT * c.manaPerInt,
  }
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
export type Damage = 'physical' | 'magical'
export type GuardItem = keyof typeof guards | 'none'
export type Owner = 'player' | 'dummy'
export type Point = { x: number, y: number }
export type Box = Point & { w: number, h: number }
export type Blade = { hand: Point, tip: Point, radius: number }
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
  criticalChance?:number, criticalDamage?:number, power?:number
  id: number, owner: Owner, type: Damage, raw: number, accuracy?: number, hit: Set<Owner>
}
export const reductions = guards
export function dodging(time: number, stats: Stats) {
  return time >= 80 && time < Math.min(499, 80 + stats.dodgeInvulnerabilityMs)
}
export function resolve(attack: Attack, target: Owner, stats: Stats, dodge: boolean,
  guard: GuardItem, front: boolean, rng = Math.random, timed = false) {
  if (attack.owner === target || attack.hit.has(target)) return
  attack.hit.add(target)
  if (dodge) return { result: 'DODGE', damage: 0 }
  if (attack.accuracy !== undefined && rng() * 100 >= attack.accuracy) return { result: 'MISS', damage: 0 }
  if (guard === 'spellbook'||guard==='orb') front = true
  if (timed && front && guard !== 'none') return { result: 'BLOCK', damage: 0 }
  const reduction = front && guard !== 'none' ? reductions[guard][attack.type] : 0
  const critical = !!attack.criticalChance && rng()*100 < attack.criticalChance
  const raw = attack.raw*(critical ? (attack.criticalDamage??150)/100 : 1)
  const push = (attack.power??0)*100/(100+stats.knockbackResistance)*(reduction?knockback.guardMultiplier:1)
  const defense = attack.type === 'physical' ? stats.physicalDefense : stats.magicalDefense
  return { critical, push, result: reduction ? 'GUARD' : 'HIT', damage: Math.round(raw * (1 - reduction) * 100 / (100 + defense)) }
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
  return triangle(from.hand, from.tip, to.tip) || triangle(from.hand, to.tip, to.hand)
}

