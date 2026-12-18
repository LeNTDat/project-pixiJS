import { profiles, weighted, type Weapon } from './arsenal.ts'
import { shieldCovers, unit } from './aim.ts'
import { knockback, gameplayDefaults } from './balance.ts'
import { offense, attributes, clamp, derive, dodging, melee, resolve, shots, contactFraction, sweptBlade } from './rules.ts'
import type { Attack, Blade, Box, GuardItem, Owner, Point, Shot, Stats } from './rules.ts'

export const trainingDefaults = {
  player: { ...attributes }, dummy: { ...attributes },
  hp: null as number | null, physical: null as number | null, magical: null as number | null,
  position: 110, interval: 2400, warning: 700, mode: 'passive' as 'passive' | Shot,
}
export type Training = typeof trainingDefaults
export function dummyStats(config: Training) {
  const stats = derive(config.dummy)
  return { ...stats, maxHealth: config.hp ?? stats.maxHealth,
    physicalDefense: config.physical ?? stats.physicalDefense,
    magicalDefense: config.magical ?? stats.magicalDefense }
}
export class GuardWindow {
  start = -Infinity
  end = -Infinity
  ready = 0
  activate(now: number, windowMs: number, cooldown: number) {
    if (now < this.ready || this.end > now) return
    this.start = now
    this.end = now + windowMs
    this.ready = now + cooldown
  }
  release() { this.end = -Infinity }
  reset() { this.release(); this.ready = 0 }
  active(time: number) { return time >= this.start && time < this.end }
}
export type Fighter = Point & { aim?: Point, arc?: number, facing: number, rollMs: number, guard: GuardItem, defense?: { item: GuardItem, window: GuardWindow, now: number, holdAt: number }, height: number }
export type Projectile = Attack & Point & { kind: Shot, vx: number, vy: number, lifetime: number }
export type Feedback = { id: number, target: Owner, message: string }
export const initialVitals = (config: Training) => ({
  health: derive(config.player).maxHealth, mana: derive(config.player).maxMana,
  dummyHealth: dummyStats(config).maxHealth,
})
export function body(p: Fighter): Box {
  return { x: p.x - 12, y: p.y - p.height, w: 24, h: p.height }
}
export function targetBox(x: number): Box {
  return { x: x - 17, y: -87, w: 34, h: 87 }
}

export class Encounter {
  config: Training
  stats: Stats
  target: Stats
  vitals: ReturnType<typeof initialVitals>
  shots: Projectile[] = []
  blade: Blade | null = null
  private strike?: Attack
  private sequence = 0
  private fired = false
  private attack = 0
  private clock = 0
  private rng: () => number
  private notify: (result: Feedback) => void
  private previous?: Point
  private bonus:NonNullable<Parameters<typeof derive>[2]>={criticalChance:0,criticalDamage:0}
  private impulses: {target:Owner,distance:number,age:number}[]=[]
  private displacement=0
  setBonuses(bonus:typeof this.bonus) {
    this.bonus=bonus
    this.stats=derive(this.config.player,undefined,bonus)
    this.vitals.mana=Math.min(this.stats.maxMana,this.vitals.mana)
  }
  // Integrate the difference of a finite ease-out curve, including partial final ticks.
  advancePush(ms:number, playerX:number, halfWidth:number, grounded=true) {
    let dx=0, dummy=0
    for(let i=this.impulses.length-1;i>=0;i--){
      const impulse=this.impulses[i]
      const before=1-impulse.age/knockback.durationMs
      impulse.age=Math.min(knockback.durationMs,impulse.age+ms)
      const after=1-impulse.age/knockback.durationMs
      const step=impulse.distance*(before*before-after*after)
      if(impulse.target==='player')dx+=step
      else dummy+=step
      if(!after)this.impulses.splice(i,1)
    }
    const gap=this.dummyX-playerX
    if(grounded && Math.abs(gap)>=29 && Math.sign(gap)*(dx-dummy)>Math.abs(gap)-29){
      const ratio=(Math.abs(gap)-29)/Math.abs(dx-dummy)
      dx*=ratio
      dummy*=ratio
    }
    if(dummy) this.displacement=clamp(this.dummyX+dummy,25-halfWidth,halfWidth-25)-this.config.position
    return dx
  }
  dummyX = 0
  aim = -1
  warning = 0

  constructor(config: Training, notify: (result: Feedback) => void, rng = Math.random) {
    this.config = config
    this.stats = derive(config.player)
    this.target = dummyStats(config)
    this.vitals = initialVitals(config)
    this.notify = notify
    this.rng = rng
  }

  configure(config: Training) {
    if(config.position!==this.config.position) this.displacement=0
    if (config.mode !== this.config.mode || config.interval !== this.config.interval ||
        config.warning !== this.config.warning || config.position !== this.config.position) {
      this.clock = this.warning = 0
    }
    this.config = config
    this.stats = derive(config.player,undefined,this.bonus)
    this.target = dummyStats(config)
    this.vitals.health = clamp(this.vitals.health, 0, this.stats.maxHealth)
    this.vitals.mana = clamp(this.vitals.mana, 0, this.stats.maxMana)
    this.vitals.dummyHealth = clamp(this.vitals.dummyHealth, 0, this.target.maxHealth)
  }

  reset() {
    this.displacement=0
    this.impulses.length=0
    this.vitals = initialVitals(this.config)
    this.vitals.mana=this.stats.maxMana
    this.shots.length = 0
    this.clock = this.warning = 0
    this.previous = undefined
    this.stop()
  }

  resetDummy() {
    this.displacement=0
    this.impulses=this.impulses.filter(p=>p.target!=='dummy')
    this.vitals.dummyHealth = this.target.maxHealth
    this.clock = this.warning = 0
    this.shots.length = 0
  }

  begin() {
    this.stop()
    this.fired = false
    this.attack = ++this.sequence
    return this.attack
  }

  stop() {
    this.strike = undefined
    this.blade = null
    this.attack = 0
  }

  canCast(kind: Shot) {
    if (shots[kind].cost <= this.vitals.mana) return true
    this.notify({ target: 'player', id: this.attack, message: 'LOW MANA' })
    return false
  }

  release(kind: Shot, origin: Point, facing: number, target?: Point) {
    if (!this.attack || this.fired || !this.vitals.health) return
    this.fired = true
    if (!this.canCast(kind)) return
    this.vitals.mana -= shots[kind].cost
    this.spawn(kind, origin, facing, 'player', this.attack, target)
  }

  private spawn(kind: Shot, origin: Point, facing: number, owner: Owner, id: number, target?: Point) {
    const stats = owner === 'player' ? this.stats : this.target
    const { speed, cost, base } = shots[kind]
    const dir = unit(target ? target.x-origin.x : facing, target ? target.y-origin.y : 0, facing)
    this.shots.push({ ...offense(stats,this.config[owner],kind), ...origin, kind, id, owner, hit: new Set(), lifetime: 5, vx: dir.x * speed, vy: dir.y * speed,
      type: cost ? 'magical' : 'physical', accuracy: cost ? undefined : stats.rangedAccuracy,
      raw: base + weighted(kind,this.config[owner]) + (cost && owner==='player' ? this.bonus.guard?.magic??0 : 0) })
  }

  openWindow(motion: keyof typeof melee, damageScale=1, pushScale=1, weapon?:Weapon) {
    if (!this.attack || this.strike || !this.vitals.health) return
    const attack=offense(this.stats,this.config.player,weapon??motion)
    this.strike = { ...attack, power:attack.power*pushScale, id: this.attack, hit: new Set(), owner: 'player', type: 'physical',
      raw: (weapon ? profiles[weapon].base+weighted(weapon,this.config.player) : melee[motion] + this.stats.meleeDamageBonus)*damageScale }
  }

  closeWindow() {
    this.blade = null
    this.strike = undefined
  }

  swing(next: Blade) {
    if (!this.strike || !this.vitals.health) return
    if (sweptBlade(this.blade ?? next, next, targetBox(this.dummyX))) this.contact(this.strike, 'dummy',undefined,0,next.hand)
    this.blade = next
  }

  // Incoming melee uses the attacker's side, independent of projectile velocity.
  receiveMelee(attack: Attack, blade: Blade, next: Blade, origin: Point | number, player: Fighter) {
    if (sweptBlade(blade,next,body(player))) this.contact(attack,'player',player,0,typeof origin==='number' ? {x:origin,y:player.y-player.height/2} : origin)
  }

  private contact(attack: Attack, target: Owner, player?: Fighter, ago = 0, origin?: Point) {
    const key = target === 'player' ? 'health' : 'dummyHealth'
    if (!this.vitals[key]) return
    const stats = player ? this.stats : this.target
    const incoming = player && origin ? {x:origin.x-player.x,y:origin.y-player.y+player.height/2}
      : 'vx' in attack && 'vy' in attack ? {x:-Number(attack.vx),y:-Number(attack.vy)} : undefined
    const front = player && incoming && shieldCovers(player.facing,
      player.aim ?? {x:player.facing,y:0},incoming,player.arc ?? gameplayDefaults.shieldArc)
    const defense = player?.defense
    const time = (defense?.now ?? 0) - ago
    const timed = defense?.window.active(time)
    const item = defense ? (timed || time >= defense.holdAt ? defense.item : 'none') : player?.guard
    const hit = resolve(attack, target, stats, !!player && dodging(player.rollMs, stats),
      item ?? 'none', !!front, this.rng, timed)
    if (!hit) return
    this.vitals[key] = Math.max(0, this.vitals[key] - hit.damage)
    if(hit.push && this.vitals[key]){
      const x=player?.x??this.dummyX
      const sign=Math.sign(origin ? x-origin.x : 'vx' in attack ? Number(attack.vx) : 0)
      if(sign)this.impulses.push({target,distance:sign*hit.push,age:0})
    }
    const message = (hit.critical?'CRIT ':'')+hit.result + (hit.damage ? ' −' + hit.damage : '') + (!this.vitals[key] ? ' · KO' : '')
    this.notify({ target, id: attack.id, message })
    if (!this.vitals[key]) {
      this.warning = 0
      if (player) this.stop()
    }
  }

  step(ms: number, player: Fighter, halfWidth: number, top: number) {
    const cfg = this.config
    this.dummyX = clamp(cfg.position+this.displacement, 25 - halfWidth, halfWidth - 25)
    const box = body(player)
    const dt = ms / 1000
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const p = this.shots[i]
      const next = { x: p.x + p.vx * Math.min(dt, p.lifetime), y: p.y + p.vy * Math.min(dt, p.lifetime) }
      const incoming = p.owner === 'dummy'
      const bounds = incoming ? box : targetBox(this.dummyX)
      // Relative displacement includes movement of the player during this step.
      const start = incoming && this.previous
        ? { x: p.x + player.x - this.previous.x, y: p.y + player.y - this.previous.y } : p
      const hit = contactFraction(start, next, bounds, shots[p.kind].radius)
      if (hit !== false) this.contact(p, incoming ? 'player' : 'dummy', incoming ? player : undefined, ms - hit * Math.min(ms,p.lifetime*1000))
      p.x = next.x
      p.y = next.y
      p.lifetime -= dt
      if (hit !== false || p.lifetime <= 0 || Math.abs(p.x) > halfWidth || p.y < top || p.y > 0) this.shots.splice(i, 1)
    }
    this.previous = { x: player.x, y: player.y }
    if (!this.vitals.dummyHealth || !this.vitals.health || cfg.mode === 'passive') return
    this.clock += ms
    const warning = Math.min(cfg.warning, cfg.interval)
    if (this.clock >= cfg.interval - warning) {
      if (!this.warning) this.aim = player.x < this.dummyX ? -1 : 1
      this.warning = Math.max(1, cfg.interval - this.clock)
    }
    if (this.clock >= cfg.interval) {
      this.spawn(cfg.mode, { x: this.dummyX, y: -43 }, this.aim, 'dummy', ++this.sequence)
      this.clock %= cfg.interval
      this.warning = 0
    }
  }
}

